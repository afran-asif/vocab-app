import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import AddButton, { WordCard } from "./add-button";

export default async function DeckPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user) redirect("/login");

  const [deck, myWords] = await Promise.all([
    prisma.deck.findUnique({
      where: { slug },
      include: { words: { orderBy: { term: "asc" } } },
    }),
    prisma.word.findMany({
      where: { userId: session.user.id },
      select: { term: true },
    }),
  ]);

  if (!deck) notFound();

  const isWords = deck.kind === "WORDS";
  const isSentences = deck.kind === "SENTENCES";
  const isPatterns = deck.kind === "PATTERNS";
  const unit = isSentences ? "বাক্য" : isPatterns ? "প্যাটার্ন" : "শব্দ";
  // Sentences and patterns keep their authored order (cuid is time-ordered);
  // words stay alphabetical.
  const words = isWords
    ? deck.words
    : [...deck.words].sort((a, b) => a.id.localeCompare(b.id));
  const backHref = isSentences
    ? "/dashboard/discover?kind=sentences"
    : isPatterns
      ? "/dashboard/discover?kind=patterns"
      : "/dashboard/discover";
  const have = new Set(myWords.map((word) => word.term.toLowerCase()));
  const remaining = words.filter((word) => !have.has(word.term.toLowerCase()));
  const generatedCount = words.filter((w) => w.meaning && w.meaningBn).length;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 sm:gap-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
        >
          ← সব প্যাক
        </Link>
        {deck.level && (
          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {deck.level}
          </span>
        )}
      </div>

      <div className="relative isolate overflow-hidden rounded-3xl border border-indigo-100/80 bg-linear-to-br from-indigo-50 via-white to-fuchsia-50 p-5 shadow-sm sm:p-6 dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-neutral-900/70 dark:to-fuchsia-950/30">
        <span className="pointer-events-none absolute -top-12 -right-10 -z-10 h-36 w-36 rounded-full bg-indigo-400/15 blur-2xl" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight break-words lg:text-3xl">{deck.title}</h1>
            <p className="mt-1 text-sm text-gray-600 dark:text-neutral-400">
              {deck.description}
            </p>
            <p className="mt-1 text-xs text-gray-500 dark:text-neutral-500">
              {words.length}টি {unit}
              {isWords && generatedCount < words.length && (
                <> · {words.length - generatedCount}টির details এখনো তৈরি হয়নি (click করলে হবে)</>
              )}
            </p>
          </div>
          {/* {remaining.length > 0 ? (
            <AddButton
              deckSlug={deck.slug}
              label={`সব যোগ করো (${remaining.length})`}
              primary
            />
          ) : (
            <span className="shrink-0 self-start rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              ✓ সব যোগ করা হয়েছে
            </span>
          )} */}
        </div>
      </div>

      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/90 shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/70">
        {words.map((word) => (
          <WordCard
            key={word.id}
            word={word}
            deckSlug={deck.slug}
            kind={deck.kind}
            alreadyAdded={have.has(word.term.toLowerCase())}
          />
        ))}
      </ul>
    </div>
  );
}
