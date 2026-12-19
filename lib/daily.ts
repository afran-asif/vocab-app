import type { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "./prisma";
import { lookupWord, type DictionaryResult } from "./dictionary";
import { APP_TIMEZONE, DAILY_SIZE, dateKeyInTz } from "./daily-utils";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

const SET_INCLUDE = {
  items: {
    orderBy: { position: "asc" },
    include: { word: { select: { meaningBn: true } } },
  },
} satisfies Prisma.DailySetInclude;

type DailySetWithItems = Prisma.DailySetGetPayload<{
  include: typeof SET_INCLUDE;
}>;

export type DailyItemView = {
  id: string;
  wordId: string | null;
  position: number;
  term: string;
  done: boolean;
  meaningBn: string | null;
};

export type DailyView = {
  id: string;
  dayNumber: number;
  dateKey: string;
  completed: boolean;
  completedAt: Date | null;
  items: DailyItemView[];
  doneCount: number;
};

// active = today's set is open; completed = today's daily words are all done;
// pending_previous = an older set is still unfinished, so today's is locked;
// empty = the word pool ran out (all deck words already learned).
export type TodayDailyState =
  | "active"
  | "completed"
  | "pending_previous"
  | "empty";

export type TodayDaily = {
  state: TodayDailyState;
  set: DailyView | null;
  todayKey: string;
};

function toView(set: DailySetWithItems): DailyView {
  const items: DailyItemView[] = set.items.map((item) => ({
    id: item.id,
    wordId: item.wordId,
    position: item.position,
    term: item.term,
    done: item.doneAt !== null,
    meaningBn: item.word?.meaningBn?.trim() || null,
  }));

  return {
    id: set.id,
    dayNumber: set.dayNumber,
    dateKey: set.dateKey,
    completed: set.completedAt !== null,
    completedAt: set.completedAt,
    items,
    doneCount: items.filter((item) => item.done).length,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function todayResultFrom(set: DailySetWithItems, todayKey: string): TodayDaily {
  return {
    state: set.completedAt ? "completed" : "active",
    set: toView(set),
    todayKey,
  };
}

// If a daily word was deleted from the user's list, its pending item can no
// longer be opened in the memorise flow. Treat those orphaned items as done
// (and complete the set if nothing else is pending) so future days never lock.
async function settleDeletedDailyItems(userId: string, now: Date) {
  const orphaned = await prisma.dailySetItem.findMany({
    where: { set: { userId }, doneAt: null, wordId: null },
    select: { id: true, setId: true },
  });
  if (orphaned.length === 0) return;

  await prisma.dailySetItem.updateMany({
    where: { id: { in: orphaned.map((item) => item.id) } },
    data: { doneAt: now },
  });

  for (const setId of new Set(orphaned.map((item) => item.setId))) {
    const pending = await prisma.dailySetItem.count({
      where: { setId, doneAt: null },
    });
    if (pending === 0) {
      await prisma.dailySet.updateMany({
        where: { id: setId, completedAt: null },
        data: { completedAt: now },
      });
    }
  }
}

// Returns today's daily set (DAILY_SIZE words), creating (unlocking) it on the first visit of the day.
// Only one set is given per Dhaka calendar day; an unfinished older set must be
// completed first, after which today's daily words unlock.
export async function getOrCreateTodaySet(
  userId: string,
  now: Date = new Date(),
): Promise<TodayDaily> {
  await settleDeletedDailyItems(userId, now);

  const todayKey = dateKeyInTz(now, APP_TIMEZONE);

  // Fast path: today's set already exists.
  const existingToday = await prisma.dailySet.findUnique({
    where: { userId_dateKey: { userId, dateKey: todayKey } },
    include: SET_INCLUDE,
  });
  if (existingToday) return todayResultFrom(existingToday, todayKey);

  const latest = await prisma.dailySet.findFirst({
    where: { userId },
    orderBy: { dayNumber: "desc" },
    include: SET_INCLUDE,
  });

  // An earlier day's daily words are still unfinished — show those to complete first.
  if (latest && !latest.completedAt) {
    return { state: "pending_previous", set: toView(latest), todayKey };
  }

  // Pick the next DAILY_SIZE new words: WORD decks in order (deck createdAt, then row id),
  // skipping words the user already has and words handed out on earlier days.
  const [mine, usedItems, decks] = await Promise.all([
    prisma.word.findMany({ where: { userId }, select: { term: true } }),
    prisma.dailySetItem.findMany({
      where: { set: { userId } },
      select: { term: true },
    }),
    prisma.deck.findMany({
      where: { kind: "WORDS" },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: {
        words: {
          orderBy: { id: "asc" },
          select: {
            term: true,
            meaning: true,
            meaningBn: true,
            example: true,
            partOfSpeech: true,
            pronunciation: true,
          },
        },
      },
    }),
  ]);

  const deckWords = decks.flatMap((deck) => deck.words);
  const skip = new Set<string>([
    ...mine.map((word) => word.term.trim().toLowerCase()),
    ...usedItems.map((item) => item.term.trim().toLowerCase()),
  ]);

  const picked: (typeof deckWords)[number][] = [];
  const seen = new Set<string>();
  for (const word of deckWords) {
    const key = word.term.trim().toLowerCase();
    if (!key || seen.has(key) || skip.has(key)) continue;
    seen.add(key);
    picked.push(word);
    if (picked.length >= DAILY_SIZE) break;
  }

  if (picked.length === 0) {
    return { state: "empty", set: null, todayKey };
  }

  const dayNumber = (latest?.dayNumber ?? 0) + 1;
  const terms = picked.map((word) => word.term);
  // New daily words enter the SRS list due tomorrow, so today's review bucket
  // doesn't fill up with words that haven't been learned yet.
  const dueAt = new Date(now.getTime() + ONE_DAY_MS);

  let created: DailySetWithItems;
  try {
    // All-or-nothing: set + DAILY_SIZE Word rows + items, so a failure never leaves
    // a half-filled set behind.
    created = await prisma.$transaction(
      async (tx) => {
        const set = await tx.dailySet.create({
          data: { userId, dayNumber, dateKey: todayKey },
        });

        await tx.word.createMany({
          data: picked.map((word) => ({
            userId,
            term: word.term,
            meaning: word.meaning ?? "",
            meaningBn: word.meaningBn?.trim() || null,
            example: word.example?.trim() || null,
            partOfSpeech: word.partOfSpeech?.trim() || null,
            pronunciation: word.pronunciation?.trim() || null,
            kind: "WORDS" as const,
            tags: [],
            dueAt,
          })),
          skipDuplicates: true,
        });

        const words = await tx.word.findMany({
          where: { userId, term: { in: terms } },
          select: { id: true, term: true },
        });
        const idByTerm = new Map(words.map((word) => [word.term, word.id]));

        await tx.dailySetItem.createMany({
          data: picked.map((word, index) => ({
            setId: set.id,
            wordId: idByTerm.get(word.term) ?? null,
            position: index + 1,
            term: word.term,
          })),
        });

        return tx.dailySet.findUniqueOrThrow({
          where: { id: set.id },
          include: SET_INCLUDE,
        });
      },
      { timeout: 15000, maxWait: 5000 },
    );
  } catch (error) {
    // Two visits raced to unlock today's set — the other one won, so use it.
    if (isUniqueViolation(error)) {
      const raced = await prisma.dailySet.findUnique({
        where: { userId_dateKey: { userId, dateKey: todayKey } },
        include: SET_INCLUDE,
      });
      if (raced) return todayResultFrom(raced, todayKey);
    }
    throw error;
  }

  return todayResultFrom(created, todayKey);
}

// Date keys (Dhaka YYYY-MM-DD) of every day the user completed all daily words.
// These are the green cells of the tracker.
export async function getCompletedDateKeys(userId: string): Promise<string[]> {
  const sets = await prisma.dailySet.findMany({
    where: { userId, completedAt: { not: null } },
    select: { dateKey: true },
    orderBy: { dateKey: "asc" },
  });
  return sets.map((set) => set.dateKey);
}

// Make sure a WORD entry has English + Bangla details before the memorise flow
// opens it. Missing details (common for the big A1 deck) are looked up on demand
// (AI/dictionary, cached in WordLookup) and written back to the user's Word and
// the matching DeckWord rows so Discover and future days also get them.
export async function ensureWordDetails(userId: string, wordId: string) {
  const word = await prisma.word.findFirst({ where: { id: wordId, userId } });
  if (!word) return null;

  const hasMeaning = Boolean(word.meaning?.trim());
  const hasBangla = Boolean(word.meaningBn?.trim());
  if (word.kind !== "WORDS" || (hasMeaning && hasBangla)) return word;

  let detail: DictionaryResult | null = null;
  try {
    detail = await lookupWord(word.term);
  } catch (error) {
    console.error(`[daily] detail lookup failed for "${word.term}":`, error);
  }
  if (!detail) return word;

  const meaningBn = detail.meaningBn?.trim() || word.meaningBn || null;
  const meaning = hasMeaning ? word.meaning : detail.meaning || word.meaning;
  const example = word.example?.trim()
    ? word.example
    : detail.example?.trim() || word.example;
  const partOfSpeech = word.partOfSpeech?.trim()
    ? word.partOfSpeech
    : detail.partOfSpeech?.trim() || word.partOfSpeech;
  const pronunciation = word.pronunciation?.trim()
    ? word.pronunciation
    : detail.pronunciation?.trim() || word.pronunciation;

  // Backfill the deck source(s) that are still missing Bangla details.
  try {
    const sources = await prisma.deckWord.findMany({
      where: {
        term: { equals: word.term, mode: "insensitive" },
        deck: { kind: "WORDS" },
        OR: [{ meaningBn: null }, { meaningBn: "" }],
      },
      select: { id: true },
    });
    if (sources.length > 0) {
      await prisma.deckWord.updateMany({
        where: { id: { in: sources.map((source) => source.id) } },
        data: {
          meaning: detail.meaning || null,
          meaningBn,
          example: detail.example?.trim() || null,
          partOfSpeech: detail.partOfSpeech?.trim() || null,
          pronunciation: detail.pronunciation?.trim() || null,
        },
      });
    }
  } catch (error) {
    console.error(`[daily] deck backfill failed for "${word.term}":`, error);
  }

  try {
    return await prisma.word.update({
      where: { id: word.id },
      data: {
        meaning,
        meaningBn,
        example,
        partOfSpeech,
        pronunciation,
      },
    });
  } catch (error) {
    console.error(`[daily] word update failed for "${word.term}":`, error);
    return word;
  }
}
