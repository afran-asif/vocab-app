import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const deckGradients = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-cyan-500",
  "from-emerald-500 to-teal-500",
  "from-amber-500 to-orange-500",
  "from-rose-500 to-pink-500",
  "from-fuchsia-500 to-purple-500",
];

const tabBase =
  "whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition active:scale-95";
const tabActive = `${tabBase} bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25`;
const tabInactive = `${tabBase} text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-neutral-300 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-200`;

type DeckKindKey = "WORDS" | "SENTENCES" | "PATTERNS";

const kindMeta: Record<
  DeckKindKey,
  {
    icon: string;
    tile: string;
    deckIcon: string;
    description: string;
    empty: string;
  }
> = {
  WORDS: {
    icon: "🧭",
    tile: "from-sky-400 via-indigo-500 to-violet-600",
    deckIcon: "📘",
    description:
      "তৈরি করা শব্দের প্যাক থেকে এক ক্লিকে নিজের তালিকায় শব্দ যোগ করো।",
    empty: "এখনো কোনো প্যাক নেই।",
  },
  SENTENCES: {
    icon: "💬",
    tile: "from-emerald-400 via-teal-500 to-cyan-600",
    deckIcon: "💬",
    description:
      "দৈনন্দিন ব্যবহারের গুরুত্বপূর্ণ বাক্য — এক ক্লিকেই নিজের তালিকায় যোগ করো।",
    empty: "এখনো কোনো বাক্যের প্যাক নেই।",
  },
  PATTERNS: {
    icon: "🧩",
    tile: "from-amber-400 via-orange-500 to-rose-500",
    deckIcon: "🧩",
    description:
      "বাক্য গঠনের ছাঁচ/প্যাটার্ন শেখো — ___ জায়গায় শব্দ বসিয়ে হাজারো বাক্য বলো।",
    empty: "এখনো কোনো প্যাটার্নের প্যাক নেই।",
  },
};

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { kind } = await searchParams;
  const activeKind: DeckKindKey =
    kind === "sentences"
      ? "SENTENCES"
      : kind === "patterns"
        ? "PATTERNS"
        : "WORDS";
  const meta = kindMeta[activeKind];
  const isSentences = activeKind === "SENTENCES";
  const isPatterns = activeKind === "PATTERNS";

  const [decks, myWords] = await Promise.all([
    prisma.deck.findMany({
      where: { kind: activeKind },
      orderBy: { createdAt: "asc" },
      include: { words: { select: { term: true } } },
    }),
    prisma.word.findMany({
      where: { userId: session.user.id },
      select: { term: true },
    }),
  ]);

  const have = new Set(myWords.map((word) => word.term.toLowerCase()));

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <div className="flex items-start gap-3 sm:gap-4">
        <span
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${meta.tile} text-2xl shadow-md shadow-indigo-500/25 lg:h-14 lg:w-14 lg:text-3xl`}
        >
          {meta.icon}
        </span>
        <div>
          <h1 className="text-2xl font-black tracking-tight lg:text-3xl">Discover</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-600 lg:text-base dark:text-neutral-400">
            {meta.description}
          </p>
        </div>
      </div>

      <div className="inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-indigo-100 bg-white/80 p-1 shadow-xs [scrollbar-width:none] dark:border-neutral-800 dark:bg-neutral-900/70">
        <Link
          href="/dashboard/discover"
          className={activeKind === "WORDS" ? tabActive : tabInactive}
        >
          📘 শব্দ
        </Link>
        <Link
          href="/dashboard/discover?kind=sentences"
          className={isSentences ? tabActive : tabInactive}
        >
          💬 বাক্য
        </Link>
        <Link
          href="/dashboard/discover?kind=patterns"
          className={isPatterns ? tabActive : tabInactive}
        >
          🧩 প্যাটার্ন
        </Link>
      </div>

      {decks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-indigo-200 bg-white/70 px-4 py-12 text-center dark:border-indigo-900/60 dark:bg-neutral-900/50">
          <span className="text-4xl">{meta.icon}</span>
          <p className="text-sm font-semibold text-gray-700 sm:text-base dark:text-neutral-300">
            {meta.empty}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {decks.map((deck, index) => {
            const total = deck.words.length;
            const added = deck.words.filter((word) =>
              have.has(word.term.toLowerCase()),
            ).length;
            const gradient = deckGradients[index % deckGradients.length];
            const percent = total > 0 ? Math.round((added / total) * 100) : 0;
            const done = total > 0 && added === total;

            return (
              <li key={deck.id}>
                <Link
                  href={`/dashboard/discover/${deck.slug}`}
                  className="group flex h-full flex-col gap-3 rounded-3xl border border-indigo-100/80 bg-white/90 p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-500/10 lg:gap-4 lg:p-6 dark:border-neutral-800 dark:bg-neutral-900/70 dark:hover:border-indigo-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br ${gradient} text-xl text-white shadow-md lg:h-12 lg:w-12 lg:text-2xl`}
                    >
                      {meta.deckIcon}
                    </span>
                    {deck.level && (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {deck.level}
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-extrabold text-gray-900 transition group-hover:text-indigo-700 lg:text-xl dark:text-white dark:group-hover:text-indigo-300">
                      {deck.title}
                    </h2>
                    <p className="mt-1 text-sm break-words text-gray-600 dark:text-neutral-400">
                      {deck.description}
                    </p>
                  </div>

                  {/* Progress */}
                  <div className="mt-auto flex flex-col gap-1.5 pt-1">
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-neutral-800">
                      <div
                        className={`h-full rounded-full bg-linear-to-r ${gradient} transition-all`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                    <p
                      className={`text-xs font-semibold ${
                        done
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-gray-500 dark:text-neutral-400"
                      }`}
                    >
                      {done
                        ? `✓ সব ${total}টা যোগ করা হয়েছে`
                        : `${added}/${total} যোগ করা হয়েছে`}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
