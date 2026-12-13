import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import SpeakButton from "@/components/SpeakButton";
import DeleteWordButton from "./delete-word-button";
import { wordColors } from "./colors";

export default async function WordsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const session = await auth();

  if (!session?.user) redirect("/login");

  const words = await prisma.word.findMany({
    where: {
      userId: session.user.id,
      ...(query
        ? {
            OR: [
              { term: { contains: query, mode: "insensitive" } },
              { meaning: { contains: query, mode: "insensitive" } },
              { meaningBn: { contains: query, mode: "insensitive" } },
              { tags: { has: query } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="flex flex-col gap-6">
      {/* Header row: title and add button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
          আমার শব্দ ও বাক্য ({words.length})
        </h1>
        <Link
          href="/dashboard/words/new"
          className="inline-flex items-center rounded-lg bg-black px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-neutral-200 sm:text-sm"
        >
          + নতুন শব্দ
        </Link>
      </div>

      {/* Search form */}
      <form action="/dashboard/words" className="flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder="শব্দ বা অর্থ খোঁজো"
          className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-sm text-gray-900 placeholder:text-gray-400 transition focus:border-black focus:outline-hidden dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-white"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 active:scale-95 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Search
        </button>
      </form>

      {/* Word boxes — one per row, deep colours, big and playful */}
      {words.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 py-12 text-center dark:border-neutral-800">
          <p className="text-sm text-gray-600 dark:text-neutral-400">
            {query
              ? `"${query}" এর সাথে মিলে এমন কোনো শব্দ পাওয়া যায়নি।`
              : "এখনো কোনো শব্দ নেই। প্রথম শব্দটা যোগ করো।"}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-4 sm:gap-5">
          {words.map((word, index) => {
            // Sentence-pack entries keep their Bangla in `meaning`.
            const bangla = word.meaningBn || word.meaning;

            return (
              <li
                key={word.id}
                className={`relative flex flex-col gap-4 rounded-2xl p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-xl sm:gap-5 sm:rounded-3xl sm:p-8 ${
                  wordColors[index % wordColors.length]
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3 sm:gap-5">
                    {/* Playful first-letter badge */}
                    <span className="flex h-12 w-12 shrink-0 select-none items-center justify-center rounded-full bg-white/20 text-xl font-extrabold text-white sm:h-16 sm:w-16 sm:text-3xl">
                      {word.term.trim().charAt(0).toUpperCase()}
                    </span>

                    <div className="min-w-0">
                      <h2 className="text-2xl font-extrabold leading-tight break-words text-white sm:text-4xl">
                        {word.term}
                      </h2>
                      {bangla && (
                        <p className="mt-1 text-base font-semibold text-white/95 sm:mt-2 sm:text-2xl">
                          {bangla}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="relative z-10 flex shrink-0 items-center gap-1.5 sm:gap-2">
                    <SpeakButton text={word.term} variant="large" />
                    <DeleteWordButton wordId={word.id} term={word.term} />
                  </div>
                </div>

                {/* Example sentence */}
                {word.example && (
                  <p className="rounded-xl bg-white/15 px-4 py-3 text-sm italic text-white/90 sm:rounded-2xl sm:px-5 sm:py-4 sm:text-lg">
                    &ldquo;{word.example}&rdquo;
                  </p>
                )}

                {/* Clicking anywhere on the card opens the memorise view */}
                <Link
                  href={`/dashboard/words/${word.id}`}
                  aria-label={`${word.term} — মনে রাখার পেজ`}
                  className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:rounded-3xl"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
