import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import AddWordsForm, { DeleteDeckWordButton } from "./add-words-form";

export default async function AdminDeckPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdmin(session.user.email)) redirect("/dashboard");

  const deck = await prisma.deck.findUnique({
    where: { slug },
    include: { words: { orderBy: { term: "asc" } } },
  });
  if (!deck) notFound();

  const isWords = deck.kind === "WORDS";
  const isSentences = deck.kind === "SENTENCES";
  const isPatterns = deck.kind === "PATTERNS";
  const unit = isSentences ? "বাক্য" : isPatterns ? "প্যাটার্ন" : "শব্দ";
  const words = isWords
    ? deck.words
    : [...deck.words].sort((a, b) => a.id.localeCompare(b.id));

  const generatedCount = isWords
    ? words.filter((w) => w.meaning && w.meaningBn).length
    : words.length;
  const pendingCount = words.length - generatedCount;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 sm:gap-6">
      <Link
        href="/dashboard/admin/decks"
        className="inline-flex items-center gap-1 self-start rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
      >
        ← সব প্যাক
      </Link>

      <div className="min-w-0">
        <h1 className="text-xl font-black tracking-tight break-words sm:text-2xl">
          {deck.title}
        </h1>
        <p className="mt-1 text-sm break-words text-gray-600 dark:text-neutral-400">
          {deck.description} · মোট {words.length}টি {unit}
        </p>
        {isWords && pendingCount > 0 && (
          <p className="mt-2 inline-block rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
            ⏳ {pendingCount}টির details এখনো generate হয়নি — user click করলে তৈরি হবে
          </p>
        )}
      </div>

      <AddWordsForm deckSlug={deck.slug} kind={deck.kind} />

      {words.length > 0 && (
        <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/90 shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/70">
          {words.map((word) => (
            <li
              key={word.id}
              className="flex flex-col gap-2 px-4 py-3.5 transition hover:bg-indigo-50/40 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-5 dark:hover:bg-indigo-950/20"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="font-bold break-words">{word.term}</span>
                  {word.partOfSpeech && (
                    <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                      {word.partOfSpeech}
                    </span>
                  )}
                  {isWords && !word.meaning && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                      pending
                    </span>
                  )}
                </div>
                {word.meaningBn && (
                  <p className="text-sm break-words">{word.meaningBn}</p>
                )}
                {word.meaning && (
                  <p className="text-sm break-words text-gray-500 dark:text-neutral-400">
                    {word.meaning}
                  </p>
                )}
                {isPatterns && word.example && (
                  <p className="text-xs break-words text-gray-500 italic dark:text-neutral-400">
                    উদাহরণ: &ldquo;{word.example}&rdquo;
                  </p>
                )}
              </div>
              <DeleteDeckWordButton
                deckSlug={deck.slug}
                deckWordId={word.id}
                term={word.term}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
