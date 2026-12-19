import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { DAILY_SIZE, dateKeyInTz, formatBnNumber } from "@/lib/daily-utils";
import { calcStreak } from "@/lib/streak";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id;
  const now = new Date();
  const todayKey = dateKeyInTz(now);

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const streakSince = new Date(now);
  streakSince.setDate(streakSince.getDate() - 90);

  const [
    kindCounts,
    kindDueCounts,
    reviewedToday,
    recentLogs,
    dailyToday,
    greenDays,
    pendingDaily,
  ] = await Promise.all([
    prisma.word.groupBy({
      by: ["kind"],
      where: { userId },
      _count: { _all: true },
    }),
    prisma.word.groupBy({
      by: ["kind"],
      where: { userId, dueAt: { lte: now } },
      _count: { _all: true },
    }),
    prisma.reviewLog.count({
      where: { userId, reviewedAt: { gte: startOfDay } },
    }),
    prisma.reviewLog.findMany({
      where: { userId, reviewedAt: { gte: streakSince } },
      select: { reviewedAt: true },
    }),
    prisma.dailySet.findUnique({
      where: { userId_dateKey: { userId, dateKey: todayKey } },
      select: { completedAt: true, items: { select: { doneAt: true } } },
    }),
    prisma.dailySet.count({
      where: { userId, completedAt: { not: null } },
    }),
    prisma.dailySet.findFirst({
      where: { userId, completedAt: null },
      orderBy: { dayNumber: "desc" },
      select: { items: { select: { doneAt: true } } },
    }),
  ]);

  const countMap = new Map(kindCounts.map((group) => [group.kind, group._count._all]));
  const dueMap = new Map(kindDueCounts.map((group) => [group.kind, group._count._all]));

  const total =
    (countMap.get("WORDS") ?? 0) +
    (countMap.get("SENTENCES") ?? 0) +
    (countMap.get("PATTERNS") ?? 0);
  const due =
    (dueMap.get("WORDS") ?? 0) +
    (dueMap.get("SENTENCES") ?? 0) +
    (dueMap.get("PATTERNS") ?? 0);

  const streak = calcStreak(recentLogs.map((log) => log.reviewedAt), now);

  const dailyTotal = dailyToday?.items.length ?? 0;
  const dailyDone = dailyToday?.items.filter((item) => item.doneAt !== null).length ?? 0;
  const dailyCompleted = Boolean(dailyToday?.completedAt);
  const pendingDailyLeft =
    pendingDaily?.items.filter((item) => item.doneAt === null).length ?? 0;

  const dailySizeBn = formatBnNumber(DAILY_SIZE);
  const dailyTotalBn = formatBnNumber(dailyTotal);

  const dailyBanner = dailyCompleted
    ? {
        icon: "✅",
        title: `আজকের ${dailyTotalBn}টা শেষ! ট্র্যাকারে সবুজ উঠেছে 🎉`,
        sub: `🏆 এখন পর্যন্ত মোট ${greenDays} টি সবুজ দিন`,
        cta: "ট্র্যাকার দেখো",
      }
    : dailyToday
      ? {
          icon: "🎯",
          title: `আজ ${dailyDone}/${dailyTotal} টি শব্দ শেখা হয়েছে`,
          sub:
            dailyTotal - dailyDone > 0
              ? `আর ${dailyTotal - dailyDone} টি বাকি — চালিয়ে যাও!`
              : "শেষ ধাপটা বাকি!",
          cta: "চালিয়ে যাও",
        }
      : pendingDailyLeft > 0
        ? {
            icon: "⏳",
            title: `আগের দিনের ${pendingDailyLeft} টি শব্দ বাকি`,
            sub: `ওগুলো শেষ করলেই আজকের নতুন ${dailySizeBn}টা আনলক হবে`,
            cta: "শেষ করো",
          }
        : {
            icon: "🎯",
            title: `আজকের ${dailySizeBn}টা নতুন শব্দ আনলক করো`,
            sub: `প্রতিদিন ${dailySizeBn}টা নতুন শব্দ — শেষ করলেই ট্র্যাকারে সবুজ ✓`,
            cta: "শুরু করো",
          };

  const kindCards = [
    {
      key: "WORDS",
      label: "শব্দ",
      icon: "📘",
      href: "/dashboard/words",
      total: countMap.get("WORDS") ?? 0,
      due: dueMap.get("WORDS") ?? 0,
      card: "border-indigo-200/70 bg-indigo-50/80 hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/60",
      iconWrap: "bg-indigo-100 dark:bg-indigo-900/60",
      valueColor: "text-indigo-700 dark:text-indigo-200",
    },
    {
      key: "SENTENCES",
      label: "বাক্য",
      icon: "💬",
      href: "/dashboard/words?kind=sentences",
      total: countMap.get("SENTENCES") ?? 0,
      due: dueMap.get("SENTENCES") ?? 0,
      card: "border-emerald-200/70 bg-emerald-50/80 hover:border-emerald-300 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:hover:border-emerald-800 dark:hover:bg-emerald-950/50",
      iconWrap: "bg-emerald-100 dark:bg-emerald-900/50",
      valueColor: "text-emerald-700 dark:text-emerald-200",
    },
    {
      key: "PATTERNS",
      label: "প্যাটার্ন",
      icon: "🧩",
      href: "/dashboard/words?kind=patterns",
      total: countMap.get("PATTERNS") ?? 0,
      due: dueMap.get("PATTERNS") ?? 0,
      card: "border-amber-200/70 bg-amber-50/80 hover:border-amber-300 hover:bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 dark:hover:border-amber-800 dark:hover:bg-amber-950/50",
      iconWrap: "bg-amber-100 dark:bg-amber-900/50",
      valueColor: "text-amber-700 dark:text-amber-200",
    },
  ];

  const stats = [
    {
      label: "আজ due",
      value: due,
      icon: "⏰",
      card: "border-sky-200/70 bg-sky-50/80 dark:border-sky-900/60 dark:bg-sky-950/30",
      iconWrap: "bg-sky-100 dark:bg-sky-900/50",
      valueColor: "text-sky-700 dark:text-sky-200",
    },
    {
      label: "আজ review",
      value: reviewedToday,
      icon: "✅",
      card: "border-emerald-200/70 bg-emerald-50/80 dark:border-emerald-900/60 dark:bg-emerald-950/30",
      iconWrap: "bg-emerald-100 dark:bg-emerald-900/50",
      valueColor: "text-emerald-700 dark:text-emerald-200",
    },
    {
      label: "Streak (দিন)",
      value: streak,
      icon: "🔥",
      card: "border-rose-200/70 bg-rose-50/80 dark:border-rose-900/60 dark:bg-rose-950/30",
      iconWrap: "bg-rose-100 dark:bg-rose-900/50",
      valueColor: "text-rose-700 dark:text-rose-200",
    },
  ];

  return (
    <div className="flex flex-col gap-6 lg:gap-8">
      {/* Top row: hero + daily set */}
      <div className="grid gap-5 lg:grid-cols-3 lg:gap-6">
        {/* Colourful hero banner */}
        <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-lg shadow-indigo-500/25 sm:p-8 lg:col-span-2 lg:flex lg:flex-col lg:justify-center lg:p-10">
          <div className="pointer-events-none absolute -top-12 -right-10 -z-10 h-44 w-44 rounded-full bg-white/15 lg:h-64 lg:w-64" />
          <div className="pointer-events-none absolute -bottom-16 right-16 -z-10 h-36 w-36 rounded-full bg-amber-300/25 lg:h-52 lg:w-52" />
          <span className="pointer-events-none absolute top-5 right-5 -z-10 text-5xl opacity-40 sm:text-6xl lg:top-8 lg:right-10 lg:text-8xl">
            📚
          </span>
          <p className="text-[11px] font-bold tracking-widest text-white/70 uppercase">
            আজকের অগ্রগতি
          </p>
          <h1 className="mt-1 text-2xl font-black tracking-tight break-words sm:text-3xl lg:text-4xl">
            Welcome{session.user.name ? `, ${session.user.name}` : ""} 👋
          </h1>
          <p className="mt-1.5 max-w-md text-sm text-white/85 sm:text-base lg:mt-3 lg:max-w-lg lg:text-lg">
            প্রতিদিন একটু একটু করে শিখলেই ইংরেজি তোমার মন থেকে মনে হয়ে যাবে!
          </p>
        </div>

        {/* Daily set — today's progress + green tracker entry point */}
        <Link
          href="/dashboard/daily"
          className={`group relative isolate flex flex-wrap items-center gap-3 overflow-hidden rounded-3xl border-2 p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99] sm:flex-nowrap sm:gap-4 sm:p-5 lg:col-span-1 lg:flex-col lg:items-start lg:justify-between lg:gap-4 lg:p-6 ${
            dailyCompleted
              ? "border-emerald-300/80 bg-linear-to-r from-emerald-100 via-green-50 to-teal-50 dark:border-emerald-800/70 dark:from-emerald-950/50 dark:via-green-950/25 dark:to-teal-950/25"
              : "border-teal-200/80 bg-linear-to-r from-teal-50 via-emerald-50 to-cyan-50 dark:border-teal-900/60 dark:from-teal-950/40 dark:via-emerald-950/25 dark:to-cyan-950/25"
          }`}
        >
          <span className="pointer-events-none absolute -top-8 -right-6 -z-10 h-24 w-24 rounded-full bg-emerald-300/15 lg:h-36 lg:w-36" />
          <span
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br text-2xl shadow-md sm:h-14 sm:w-14 lg:h-16 lg:w-16 lg:text-3xl ${
              dailyCompleted
                ? "from-emerald-400 to-green-600 shadow-emerald-500/30"
                : "from-teal-400 to-emerald-600 shadow-emerald-500/25"
            }`}
          >
            {dailyBanner.icon}
          </span>
          <div className="min-w-0 flex-1 basis-44 lg:flex-none">
            <p className="text-[11px] font-black tracking-widest text-emerald-700/80 uppercase dark:text-emerald-300/80">
              প্রতিদিনের {dailySizeBn} শব্দ
            </p>
            <p className="mt-0.5 text-sm leading-snug font-black break-words text-emerald-950 sm:text-base lg:mt-1.5 lg:text-lg dark:text-emerald-100">
              {dailyBanner.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug font-semibold text-emerald-800/75 sm:text-xs lg:mt-1.5 lg:text-sm dark:text-emerald-200/70">
              {dailyBanner.sub}
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[11px] font-bold whitespace-nowrap text-white shadow-sm transition group-hover:bg-emerald-500 sm:text-xs lg:ml-0 lg:w-full lg:py-2.5 lg:text-center lg:text-sm">
            {dailyBanner.cta} →
          </span>
        </Link>
      </div>

      {/* Collection — separate counts for words, sentences and patterns */}
      <div className="flex flex-col gap-3 lg:gap-4">
        <h2 className="text-sm font-black tracking-tight text-gray-700 lg:text-base dark:text-neutral-200">
          🎒 তোমার সংগ্রহ{" "}
          <span className="font-bold text-gray-400 dark:text-neutral-500">
            · মোট {total} টি
          </span>
        </h2>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-3 lg:gap-5">
          {kindCards.map((card) => (
            <Link
              key={card.key}
              href={card.href}
              className={`group flex flex-col gap-1.5 rounded-2xl border p-4 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] lg:gap-2 lg:p-5 ${card.card}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-gray-600 lg:text-sm dark:text-neutral-300">
                  {card.label}
                </p>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base lg:h-10 lg:w-10 lg:text-xl ${card.iconWrap}`}
                >
                  {card.icon}
                </span>
              </div>
              <p className={`text-2xl font-black sm:text-3xl lg:text-4xl ${card.valueColor}`}>
                {card.total}
              </p>
              <p className="text-[11px] font-semibold text-gray-500 lg:text-xs dark:text-neutral-400">
                {card.due > 0 ? `⏰ ${card.due} টি due` : "✓ সব review করা"}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Bottom row: today stats + actions/tip */}
      <div className="grid gap-5 lg:grid-cols-5 lg:items-start lg:gap-6">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:col-span-3 lg:gap-5">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-2xl border p-3 shadow-xs sm:p-4 lg:p-5 ${stat.card}`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] leading-tight font-semibold text-gray-600 sm:text-xs lg:text-sm dark:text-neutral-300">
                  {stat.label}
                </p>
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-sm sm:h-8 sm:w-8 sm:text-base lg:h-10 lg:w-10 lg:text-lg ${stat.iconWrap}`}
                >
                  {stat.icon}
                </span>
              </div>
              <p className={`mt-2 text-2xl font-black sm:text-3xl lg:mt-3 lg:text-4xl ${stat.valueColor}`}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-4 lg:col-span-2">
          {/* Actions */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:flex-col">
            {due > 0 ? (
              <Link
                href="/dashboard/review"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-center font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] sm:min-h-0 sm:py-2.5 lg:w-full lg:py-3"
              >
                🔁 Review শুরু করো ({due})
              </Link>
            ) : (
              <Link
                href="/dashboard/words/new"
                className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-center font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] sm:min-h-0 sm:py-2.5 lg:w-full lg:py-3"
              >
                ➕ নতুন শব্দ যোগ করো
              </Link>
            )}
            <Link
              href="/dashboard/words"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-indigo-100 bg-white/80 px-5 py-3 text-center font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-[0.98] sm:min-h-0 sm:py-2.5 lg:w-full lg:py-3 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
            >
              📚 আমার শব্দ
            </Link>
          </div>

          {/* Friendly tip */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 lg:p-5 dark:border-amber-900/50 dark:bg-amber-950/25">
            <span className="text-xl leading-none">💡</span>
            <p className="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/90">
              {due > 0 ? (
                <>
                  আজ মোট <b>{due}</b> টা কার্ডের review বাকি — শব্দ, বাক্য আর প্যাটার্নের
                  ট্যাব থেকে আলাদা আলাদাও সেরে ফেলতে পারো!
                </>
              ) : (
                <>আজকের মতো সব review শেষ! নতুন শব্দ যোগ করলে শেখা চলতে থাকবে।</>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
