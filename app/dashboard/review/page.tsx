import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import ReviewSession from "./review-session";

type KindKey = "WORDS" | "SENTENCES" | "PATTERNS";

const kindMeta: Record<
  KindKey,
  { label: string; unit: string; icon: string; discoverHref: string }
> = {
  WORDS: {
    label: "শব্দ",
    unit: "শব্দ",
    icon: "📘",
    discoverHref: "/dashboard/discover",
  },
  SENTENCES: {
    label: "বাক্য",
    unit: "বাক্য",
    icon: "💬",
    discoverHref: "/dashboard/discover?kind=sentences",
  },
  PATTERNS: {
    label: "প্যাটার্ন",
    unit: "প্যাটার্ন",
    icon: "🧩",
    discoverHref: "/dashboard/discover?kind=patterns",
  },
};

const tabBase =
  "whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition active:scale-95";
const tabActive = `${tabBase} bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25`;
const tabInactive = `${tabBase} text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 dark:text-neutral-300 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-200`;

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const activeKind: KindKey =
    kind === "sentences"
      ? "SENTENCES"
      : kind === "patterns"
        ? "PATTERNS"
        : "WORDS";
  const meta = kindMeta[activeKind];

  const session = await auth();
  if (!session?.user) redirect("/login");

  const now = new Date();

  const [dueWords, dueGrouped] = await Promise.all([
    prisma.word.findMany({
      where: {
        userId: session.user.id,
        kind: activeKind,
        dueAt: { lte: now },
      },
      orderBy: { dueAt: "asc" },
      take: 20,
      select: {
        id: true,
        term: true,
        meaning: true,
        meaningBn: true,
        example: true,
        pronunciation: true,
        partOfSpeech: true,
      },
    }),
    prisma.word.groupBy({
      by: ["kind"],
      where: { userId: session.user.id, dueAt: { lte: now } },
      _count: { _all: true },
    }),
  ]);

  const dueCounts = new Map(
    dueGrouped.map((group) => [group.kind, group._count._all]),
  );

  const tabs = (
    <div className="inline-flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-indigo-100 bg-white/80 p-1 shadow-xs [scrollbar-width:none] dark:border-neutral-800 dark:bg-neutral-900/70">
      <Link
        href="/dashboard/review"
        className={activeKind === "WORDS" ? tabActive : tabInactive}
      >
        📘 শব্দ ({dueCounts.get("WORDS") ?? 0})
      </Link>
      <Link
        href="/dashboard/review?kind=sentences"
        className={activeKind === "SENTENCES" ? tabActive : tabInactive}
      >
        💬 বাক্য ({dueCounts.get("SENTENCES") ?? 0})
      </Link>
      <Link
        href="/dashboard/review?kind=patterns"
        className={activeKind === "PATTERNS" ? tabActive : tabInactive}
      >
        🧩 প্যাটার্ন ({dueCounts.get("PATTERNS") ?? 0})
      </Link>
    </div>
  );

  if (dueWords.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-black tracking-tight sm:text-2xl lg:text-3xl">🔁 Review</h1>
          <Link
            href="/dashboard"
            className="rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
          >
            ← Dashboard
          </Link>
        </div>

        {tabs}

        <div className="relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-3xl border border-indigo-100 bg-linear-to-br from-indigo-50 via-white to-fuchsia-50 px-4 py-12 text-center shadow-sm sm:px-6 sm:py-16 dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-neutral-900/60 dark:to-fuchsia-950/30">
          <span className="pointer-events-none absolute -top-12 -right-10 -z-10 h-36 w-36 rounded-full bg-indigo-400/15 blur-2xl" />
          <span className="pointer-events-none absolute -bottom-12 -left-10 -z-10 h-36 w-36 rounded-full bg-fuchsia-400/15 blur-2xl" />
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-sky-400 via-indigo-500 to-violet-600 text-3xl shadow-lg shadow-indigo-500/25">
            {meta.icon}
          </span>
          <h2 className="text-xl font-black tracking-tight break-words text-gray-900 sm:text-2xl dark:text-white">
            এই {meta.label}গুলো এখন review করার মতো নেই
          </h2>
          <p className="max-w-md text-sm text-gray-600 sm:text-base dark:text-neutral-400">
            এই মুহূর্তে কোনো {meta.unit} due নেই। Discover থেকে নতুন {meta.unit} যোগ
            করো, অথবা অন্য ট্যাব দেখো।
          </p>
          <Link
            href={meta.discoverHref}
            className="inline-flex min-h-11 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-2.5 font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
          >
            {meta.icon} Discover-এ যাও
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 sm:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-black tracking-tight sm:text-2xl lg:text-3xl">
          {meta.icon} Review — {meta.label}
        </h1>
        <Link
          href="/dashboard"
          className="rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
        >
          ← Dashboard
        </Link>
      </div>

      {tabs}

      <ReviewSession words={dueWords} kind={activeKind} />
    </div>
  );
}
