import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ensureWordDetails } from "@/lib/daily";
import { DAILY_SIZE, formatBnNumber } from "@/lib/daily-utils";
import { colorForTerm } from "../colors";
import MemorizeFlow from "./memorize-card";

export default async function WordDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ daily?: string }>;
}) {
  const { id } = await params;
  const { daily: dailyParam } = await searchParams;
  const session = await auth();
  if (!session?.user) redirect("/login");

  const userId = session.user.id;

  // Scoped to the signed-in user so nobody can open someone else's word.
  const found = await prisma.word.findFirst({
    where: { id, userId },
  });

  if (!found) notFound();

  // Missing details (common for the big A1 deck, e.g. fresh daily words) are
  // filled on demand and cached, so the memorise flow always has a Bangla meaning.
  const word = (await ensureWordDetails(userId, found.id)) ?? found;

  // Daily mode: only when opened via ?daily=1 and the word is still pending
  // in the user's current unfinished daily set.
  let daily: {
    itemId: string;
    nextHref: string | null;
    remaining: number;
    total: number;
  } | null = null;

  if (dailyParam === "1") {
    const item = await prisma.dailySetItem.findFirst({
      where: {
        wordId: word.id,
        doneAt: null,
        set: { userId, completedAt: null },
      },
      include: {
        set: {
          include: {
            items: {
              orderBy: { position: "asc" },
              select: { id: true, wordId: true, position: true, doneAt: true },
            },
          },
        },
      },
    });

    if (item) {
      const pendingOthers = item.set.items.filter(
        (other) =>
          other.doneAt === null && other.id !== item.id && other.wordId !== null,
      );
      const next =
        pendingOthers.find((other) => other.position > item.position) ??
        pendingOthers[0] ??
        null;

      daily = {
        itemId: item.id,
        nextHref: next ? `/dashboard/words/${next.wordId}?daily=1` : null,
        remaining: item.set.items.filter((other) => other.doneAt === null).length,
        total: item.set.items.length,
      };
    }
  }

  const fromDaily = dailyParam === "1";
  const dailyTotalBn = formatBnNumber(daily?.total ?? DAILY_SIZE);

  // A couple of other single words to use as wrong options in the quiz step.
  const others = await prisma.word.findMany({
    where: {
      userId,
      kind: "WORDS",
      id: { not: word.id },
      NOT: { term: { contains: " " } },
    },
    select: { term: true },
    orderBy: { createdAt: "desc" },
    take: 2,
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href={fromDaily ? "/dashboard/daily" : "/dashboard/words"}
        className="inline-flex items-center gap-1 self-start rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
      >
        {fromDaily ? `← আজকের ${dailyTotalBn} শব্দ` : "← সব শব্দে ফিরে যাও"}
      </Link>

      {daily && (
        <p className="self-start rounded-full bg-linear-to-r from-indigo-100 to-violet-100 px-3.5 py-1.5 text-xs font-bold text-indigo-700 dark:from-indigo-950/70 dark:to-violet-950/60 dark:text-indigo-300">
          🎯 আজকের {dailyTotalBn} শব্দের একটা — শেষ করলেই ✓
        </p>
      )}

      <MemorizeFlow
        key={word.id}
        term={word.term}
        meaningBn={word.meaningBn}
        meaning={word.meaning}
        example={word.example}
        pronunciation={word.pronunciation}
        partOfSpeech={word.partOfSpeech}
        tags={word.tags}
        colorClass={colorForTerm(word.term)}
        distractors={others.map((other) => other.term)}
        daily={daily}
      />

      <p className="text-center text-xs text-gray-500 dark:text-neutral-500">
        {fromDaily
          ? `💡 শেষ করলেই আজকের ${dailyTotalBn} শব্দের তালিকায় ✓ পড়ে যাবে`
          : "💡 প্রতিদিন Review করলে শব্দটা বেশিদিন মনে থাকবে"}
      </p>

      {!fromDaily && (
        <div className="flex justify-center">
          <Link
            href="/dashboard/review"
            className="inline-flex min-h-11 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
          >
            Review শুরু করো →
          </Link>
        </div>
      )}
    </div>
  );
}
