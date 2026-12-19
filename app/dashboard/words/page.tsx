import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import SpeakButton from "@/components/SpeakButton";
import DeleteWordButton from "./delete-word-button";
import { wordColors } from "./colors";

type WordKindKey = "WORDS" | "SENTENCES" | "PATTERNS";

const kindMeta: Record<
  WordKindKey,
  {
    label: string;
    title: string;
    icon: string;
    empty: string;
    addLabel: string;
    addHref: string;
    searchPlaceholder: string;
  }
> = {
  WORDS: {
    label: "শব্দ",
    title: "আমার শব্দ",
    icon: "📘",
    empty: "এখনো কোনো শব্দ নেই। প্রথম শব্দটা যোগ করো!",
    addLabel: "+ নতুন শব্দ",
    addHref: "/dashboard/words/new",
    searchPlaceholder: "শব্দ বা অর্থ খোঁজো",
  },
  SENTENCES: {
    label: "বাক্য",
    title: "আমার বাক্য",
    icon: "💬",
    empty: "এখনো কোনো বাক্য নেই। Discover থেকে বাক্য যোগ করো!",
    addLabel: "+ বাক্য যোগ করো",
    addHref: "/dashboard/discover?kind=sentences",
    searchPlaceholder: "বাক্য বা অর্থ খোঁজো",
  },
  PATTERNS: {
    label: "প্যাটার্ন",
    title: "আমার প্যাটার্ন",
    icon: "🧩",
    empty: "এখনো কোনো প্যাটার্ন নেই। Discover → 🧩 প্যাটার্ন থেকে যোগ করো!",
    addLabel: "+ প্যাটার্ন যোগ করো",
    addHref: "/dashboard/discover?kind=patterns",
    searchPlaceholder: "প্যাটার্ন বা অর্থ খোঁজো",
  },
};

const tabBase =
  "whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition active:scale-95";
const tabActive = `${tabBase} bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25`;
const tabInactive = `${tabBase} text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-neutral-300 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-200`;

export default async function WordsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kind?: string }>;
}) {
  const { q, kind } = await searchParams;
  const query = q?.trim() ?? "";
  const activeKind: WordKindKey =
    kind === "sentences"
      ? "SENTENCES"
      : kind === "patterns"
        ? "PATTERNS"
        : "WORDS";
  const meta = kindMeta[activeKind];
  const kindParam = kind === "sentences" ? "sentences" : kind === "patterns" ? "patterns" : "";

  const session = await auth();
  if (!session?.user) redirect("/login");

  const [words, grouped] = await Promise.all([
    prisma.word.findMany({
      where: {
        userId: session.user.id,
        kind: activeKind,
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
    }),
    prisma.word.groupBy({
      by: ["kind"],
      where: { userId: session.user.id },
      _count: { _all: true },
    }),
  ]);

  const counts = new Map(grouped.map((group) => [group.kind, group._count._all]));

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      {/* Header row: title + count + add button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-xl font-black tracking-tight text-gray-900 sm:text-2xl lg:text-3xl dark:text-white">
            {meta.icon} {meta.title}
          </h1>
          <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-extrabold text-indigo-700 sm:text-sm dark:bg-indigo-950/60 dark:text-indigo-300">
            {counts.get(activeKind) ?? 0} টি
          </span>
        </div>
        <Link
          href={meta.addHref}
          className="inline-flex min-h-10 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95 sm:text-sm"
        >
          {meta.addLabel}
        </Link>
      </div>

      {/* Kind tabs + Search */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between lg:gap-5">
      {/* Kind tabs */}
      <div className="inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-indigo-100 bg-white/80 p-1 shadow-xs [scrollbar-width:none] dark:border-neutral-800 dark:bg-neutral-900/70">
        <Link
          href="/dashboard/words"
          className={activeKind === "WORDS" ? tabActive : tabInactive}
        >
          📘 শব্দ ({counts.get("WORDS") ?? 0})
        </Link>
        <Link
          href="/dashboard/words?kind=sentences"
          className={activeKind === "SENTENCES" ? tabActive : tabInactive}
        >
          💬 বাক্য ({counts.get("SENTENCES") ?? 0})
        </Link>
        <Link
          href="/dashboard/words?kind=patterns"
          className={activeKind === "PATTERNS" ? tabActive : tabInactive}
        >
          🧩 প্যাটার্ন ({counts.get("PATTERNS") ?? 0})
        </Link>
      </div>

      {/* Search form */}
      <form action="/dashboard/words" className="flex gap-2 lg:w-96 lg:shrink-0">
        {kindParam && <input type="hidden" name="kind" value={kindParam} />}
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-gray-400">
            🔍
          </span>
          <input
            name="q"
            defaultValue={query}
            placeholder={meta.searchPlaceholder}
            className="min-h-12 w-full rounded-2xl border-2 border-indigo-100 bg-white/90 py-2 pr-4 pl-10 text-base text-gray-900 shadow-xs placeholder:text-gray-400 transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden sm:min-h-11 sm:text-sm dark:border-neutral-800 dark:bg-neutral-900/80 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950"
          />
        </div>
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95 sm:min-h-11"
        >
          Search
        </button>
      </form>
      </div>

      {/* Word boxes — 1 per row on mobile, 2 columns on desktop, deep colours, big and playful */}
      {words.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 px-4 py-12 text-center dark:border-indigo-900/60 dark:bg-neutral-900/50">
          <span className="text-4xl">{query ? "🔍" : meta.icon}</span>
          <p className="text-sm font-semibold text-gray-700 sm:text-base dark:text-neutral-300">
            {query
              ? `"${query}" এর সাথে মিলে এমন কোনো ${meta.label} পাওয়া যায়নি।`
              : meta.empty}
          </p>
          {query ? (
            <Link
              href={kindParam ? `/dashboard/words?kind=${kindParam}` : "/dashboard/words"}
              className="text-sm font-bold text-indigo-600 underline underline-offset-2 hover:text-indigo-500 dark:text-indigo-300"
            >
              সব {meta.label} দেখো
            </Link>
          ) : (
            <Link
              href={meta.addHref}
              className="inline-flex min-h-10 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
            >
              {meta.addLabel}
            </Link>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
          {words.map((word, index) => {
            // Sentence entries keep their Bangla in `meaning`.
            const bangla = word.meaningBn || word.meaning;

            return (
              <li
                key={word.id}
                className={`group relative isolate flex h-full flex-col gap-4 overflow-hidden rounded-3xl p-4 shadow-lg shadow-black/5 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99] min-[400px]:p-5 sm:gap-5 sm:p-8 ${
                  wordColors[index % wordColors.length]
                }`}
              >
                {/* Playful background bubbles */}
                <span className="pointer-events-none absolute -top-12 -right-10 -z-10 h-36 w-36 rounded-full bg-white/10" />
                <span className="pointer-events-none absolute -bottom-14 -left-10 -z-10 h-32 w-32 rounded-full bg-black/10" />

                {/* Mobile: badge + actions on row 1, full-width word on row 2.
                    sm+: badge, word and actions all on one row. */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-3 sm:flex-nowrap sm:items-start sm:gap-x-5">
                  {/* Playful first-letter badge */}
                  <span className="order-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 text-lg font-extrabold text-white ring-2 ring-white/30 select-none sm:h-16 sm:w-16 sm:text-3xl">
                    {activeKind === "WORDS"
                      ? word.term.trim().charAt(0).toUpperCase()
                      : meta.icon}
                  </span>

                  <div className="order-3 w-full min-w-0 sm:order-2 sm:w-auto sm:flex-1">
                    <h2 className="text-2xl leading-tight font-extrabold break-words text-white sm:text-4xl">
                      {word.term}
                    </h2>
                    {bangla && (
                      <p className="mt-1 text-base font-semibold text-white/95 sm:mt-2 sm:text-2xl">
                        {bangla}
                      </p>
                    )}
                  </div>

                  <div className="relative z-10 order-2 ml-auto flex shrink-0 items-center gap-1.5 sm:order-3 sm:ml-0 sm:gap-2">
                    <SpeakButton text={word.term} variant="large" />
                    <DeleteWordButton wordId={word.id} term={word.term} />
                  </div>
                </div>

                {/* Example sentence */}
                {word.example && (
                  <p className="rounded-2xl bg-white/15 px-4 py-3 text-[15px] leading-relaxed break-words text-white/95 italic sm:px-5 sm:py-4 sm:text-lg">
                    &ldquo;{word.example}&rdquo;
                  </p>
                )}

                {/* Subtle cue that the whole card can be tapped */}
                <span className="pointer-events-none relative z-10 mt-auto self-end rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold text-white transition group-hover:bg-white/30 sm:text-sm">
                  শিখো →
                </span>

                {/* Clicking anywhere on the card opens the memorise view */}
                <Link
                  href={`/dashboard/words/${word.id}`}
                  aria-label={`${word.term} — মনে রাখার পেজ`}
                  className="absolute inset-0 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                />
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
