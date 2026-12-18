"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { lookupWord } from "@/lib/dictionary";

// On-demand: generate and cache word details for a DeckWord that has no meaning yet.
// Returns the updated DeckWord data.
export async function generateDeckWordDetails(deckWordId: string) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const deckWord = await prisma.deckWord.findUnique({
    where: { id: deckWordId },
    include: { deck: { select: { slug: true, kind: true } } },
  });
  if (!deckWord) return null;

  // Sentence and pattern decks are entered manually — never run dictionary/AI lookup on them.
  if (deckWord.deck?.kind !== "WORDS") return deckWord;

  // Already has details
  if (deckWord.meaning && deckWord.meaningBn) return deckWord;

  const result = await lookupWord(deckWord.term);
  if (!result) return deckWord; // couldn't generate, return as-is

  const updated = await prisma.deckWord.update({
    where: { id: deckWordId },
    data: {
      meaning: result.meaning,
      meaningBn: result.meaningBn ?? "",
      example: result.example || null,
      partOfSpeech: result.partOfSpeech || null,
      pronunciation: result.pronunciation || null,
    },
  });

  // Revalidate with slug so the server page also reflects new data
  if (deckWord.deck?.slug) {
    revalidatePath(`/dashboard/discover/${deckWord.deck.slug}`);
  }

  return updated;
}

// Add one or all words from a deck to the user's word list.
// Words are added with whatever details exist — if details are missing, we generate them first.
export async function addDeckWords(deckSlug: string, deckWordId?: string) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const userId = session.user.id;

  const deck = await prisma.deck.findUnique({
    where: { slug: deckSlug },
    include: { words: true },
  });
  if (!deck) return { added: 0 };

  const isSentenceDeck = deck.kind === "SENTENCES";
  const isPatternDeck = deck.kind === "PATTERNS";

  const candidates = deckWordId
    ? deck.words.filter((word) => word.id === deckWordId)
    : deck.words;

  // Skip words user already has
  const mine = await prisma.word.findMany({
    where: { userId },
    select: { term: true },
  });
  const have = new Set(mine.map((word) => word.term.toLowerCase()));
  const toAdd = candidates.filter((word) => !have.has(word.term.toLowerCase()));

  if (toAdd.length === 0) return { added: 0 };

  // Fast & safe word resolution:
  // - If adding a single word: generate on-demand if details are missing.
  // - If bulk adding: save immediately without blocking on dozens of AI calls to avoid timeout crashes.
  const isSingle = Boolean(deckWordId);
  const resolved: Array<{
    term: string;
    meaning: string;
    meaningBn: string | null;
    example: string | null;
    partOfSpeech: string | null;
    pronunciation: string | null;
  }> = [];

  for (const word of toAdd) {
    // Sentence decks: the sentence is the term, the Bangla meaning is entered
    // manually in meaningBn. Put Bangla into `meaning` (and leave meaningBn null)
    // so review shows it exactly once. No dictionary/AI lookup, no example/POS.
    if (isSentenceDeck) {
      resolved.push({
        term: word.term,
        meaning: word.meaningBn || word.meaning || word.term,
        meaningBn: null,
        example: null,
        partOfSpeech: null,
        pronunciation: null,
      });
      continue;
    }

    // Pattern decks: the pattern template is `term`, the Bangla explanation
    // is `meaningBn`, and `example` is a sample sentence. No AI lookup.
    if (isPatternDeck) {
      resolved.push({
        term: word.term,
        meaning: word.meaning || "",
        meaningBn: word.meaningBn || null,
        example: word.example ?? null,
        partOfSpeech: null,
        pronunciation: null,
      });
      continue;
    }

    if (word.meaning && word.meaningBn) {
      resolved.push({
        term: word.term,
        meaning: word.meaning,
        meaningBn: word.meaningBn,
        example: word.example ?? null,
        partOfSpeech: word.partOfSpeech ?? null,
        pronunciation: word.pronunciation ?? null,
      });
      continue;
    }

    if (isSingle) {
      // Generate on-demand for single word
      const lookup = await lookupWord(word.term);
      const meaning = lookup?.meaning ?? "";
      const meaningBn = lookup?.meaningBn ?? null;

      // Persist back to DeckWord so future users get it for free
      if (lookup) {
        await prisma.deckWord.update({
          where: { id: word.id },
          data: {
            meaning,
            meaningBn: meaningBn ?? "",
            example: lookup.example || null,
            partOfSpeech: lookup.partOfSpeech || null,
            pronunciation: lookup.pronunciation || null,
          },
        });
      }

      resolved.push({
        term: word.term,
        meaning: meaning || word.meaning || "",
        meaningBn: meaningBn ?? word.meaningBn ?? null,
        example: lookup?.example ?? word.example ?? null,
        partOfSpeech: lookup?.partOfSpeech ?? word.partOfSpeech ?? null,
        pronunciation: lookup?.pronunciation ?? word.pronunciation ?? null,
      });
    } else {
      // Bulk add: save immediately with whatever details exist
      resolved.push({
        term: word.term,
        meaning: word.meaning || "",
        meaningBn: word.meaningBn || null,
        example: word.example ?? null,
        partOfSpeech: word.partOfSpeech ?? null,
        pronunciation: word.pronunciation ?? null,
      });
    }
  }

  const result = await prisma.word.createMany({
    data: resolved.map((word) => ({
      userId,
      term: word.term,
      meaning: word.meaning,      // always a string now (empty string if generation failed)
      meaningBn: word.meaningBn,
      example: word.example,
      partOfSpeech: word.partOfSpeech,
      pronunciation: word.pronunciation,
      tags: [],
      kind: deck.kind,
    })),
    skipDuplicates: true,
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/words");
  revalidatePath("/dashboard/discover");
  revalidatePath(`/dashboard/discover/${deckSlug}`);

  return { added: result.count };
}
