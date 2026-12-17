import Link from "next/link";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { calcStreak } from "@/lib/streak";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) return null;

  const userId = session.user.id;
  const now = new Date();

  const startOfDay = new Date(now);
  startOfDay.setHours(0, 0, 0, 0);

  const streakSince = new Date(now);
  streakSince.setDate(streakSince.getDate() - 90);

  const [total, due, reviewedToday, recentLogs] = await Promise.all([
    prisma.word.count({ where: { userId } }),
    prisma.word.count({ where: { userId, dueAt: { lte: now } } }),
    prisma.reviewLog.count({
      where: { userId, reviewedAt: { gte: startOfDay } },
    }),
    prisma.reviewLog.findMany({
      where: { userId, reviewedAt: { gte: streakSince } },
      select: { reviewedAt: true },
    }),
  ]);

  const streak = calcStreak(recentLogs.map((log) => log.reviewedAt), now);

  const stats = [
    {
      label: "মোট শব্দ",
      value: total,
      icon: "📚",
      card: "border-indigo-200/70 bg-indigo-50/80 dark:border-indigo-900/60 dark:bg-indigo-950/40",
      iconWrap: "bg-indigo-100 dark:bg-indigo-900/60",
      valueColor: "text-indigo-700 dark:text-indigo-200",
    },
    {
      label: "আজ due",
      value: due,
      icon: "⏰",
      card: "border-amber-200/70 bg-amber-50/80 dark:border-amber-900/60 dark:bg-amber-950/30",
      iconWrap: "bg-amber-100 dark:bg-amber-900/50",
      valueColor: "text-amber-700 dark:text-amber-200",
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
    <div className="flex flex-col gap-6 sm:gap-7">
      {/* Colourful hero banner */}
      <div className="relative isolate overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 text-white shadow-lg shadow-indigo-500/25 sm:p-8">
        <div className="pointer-events-none absolute -top-12 -right-10 -z-10 h-44 w-44 rounded-full bg-white/15" />
        <div className="pointer-events-none absolute -bottom-16 right-16 -z-10 h-36 w-36 rounded-full bg-amber-300/25" />
        <span className="pointer-events-none absolute top-5 right-5 -z-10 text-5xl opacity-40 sm:text-6xl">
          📚
        </span>
        <p className="text-[11px] font-bold tracking-widest text-white/70 uppercase">
          আজকের অগ্রগতি
        </p>
        <h1 className="mt-1 text-2xl font-black tracking-tight break-words sm:text-3xl">
          Welcome{session.user.name ? `, ${session.user.name}` : ""} 👋
        </h1>
        <p className="mt-1.5 max-w-md text-sm text-white/85 sm:text-base">
          প্রতিদিন একটু একটু করে শিখলেই ইংরেজি তোমার মন থেকে মনে হয়ে যাবে!
        </p>
      </div>

      {/* Stats — a different colour for each */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className={`rounded-2xl border p-4 shadow-xs ${stat.card}`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-gray-600 dark:text-neutral-300">
                {stat.label}
              </p>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base ${stat.iconWrap}`}
              >
                {stat.icon}
              </span>
            </div>
            <p className={`mt-2 text-2xl font-black sm:text-3xl ${stat.valueColor}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {due > 0 ? (
          <Link
            href="/dashboard/review"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-center font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] sm:min-h-0 sm:py-2.5"
          >
            🔁 Review শুরু করো ({due})
          </Link>
        ) : (
          <Link
            href="/dashboard/words/new"
            className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-center font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] sm:min-h-0 sm:py-2.5"
          >
            ➕ নতুন শব্দ যোগ করো
          </Link>
        )}
        <Link
          href="/dashboard/words"
          className="inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-indigo-100 bg-white/80 px-5 py-3 text-center font-bold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-[0.98] sm:min-h-0 sm:py-2.5 dark:border-neutral-700 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
        >
          📚 আমার শব্দ
        </Link>
      </div>

      {/* Friendly tip */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/25">
        <span className="text-xl leading-none">💡</span>
        <p className="text-sm leading-relaxed text-amber-900/90 dark:text-amber-100/90">
          {due > 0 ? (
            <>
              আজ <b>{due}</b> টা শব্দের review বাকি — সব শেষ করলেই streak বাড়বে!
            </>
          ) : (
            <>আজকের মতো সব review শেষ! নতুন শব্দ যোগ করলে শেখা চলতে থাকবে।</>
          )}
        </p>
      </div>
    </div>
  );
}
