import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  getCompletedDateKeys,
  getOrCreateTodaySet,
} from "@/lib/daily";
import {
  DAILY_SIZE,
  TRACKER_WEEKS,
  WEEKDAYS_BN,
  buildTrackerCells,
  calcGreenStreak,
  formatBnNumber,
  formatDateBn,
} from "@/lib/daily-utils";
import { colorForTerm } from "../words/colors";

const backPill =
  "rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50";

export default async function DailyPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const today = await getOrCreateTodaySet(session.user.id);
  const completedKeys = await getCompletedDateKeys(session.user.id);
  const completedSet = new Set(completedKeys);

  const { state, set, todayKey } = today;
  const cells = buildTrackerCells(todayKey, completedSet);
  const streak = calcGreenStreak(completedSet, todayKey);
  const totalGreen = completedKeys.length;

  const doneCount = set?.doneCount ?? 0;
  const totalCount = set?.items.length ?? 0;
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const isCompleted = state === "completed";
  const isPendingPrevious = state === "pending_previous";

  const totalBn = formatBnNumber(totalCount);
  const dailySizeBn = formatBnNumber(DAILY_SIZE);

  const hero = isCompleted
    ? {
        gradient:
          "bg-linear-to-br from-emerald-500 via-green-600 to-teal-600 shadow-emerald-500/25",
        emoji: "🏆",
        badge: `🎉 দিন ${set?.dayNumber} সম্পন্ন · ${set ? formatDateBn(set.dateKey) : ""}`,
        title: `আজকের ${totalBn} শব্দ শেষ!`,
        subtitle: `ট্র্যাকারে আজকের ঘর সবুজ হয়ে গেছে ✅ আগামীকাল আবার ${dailySizeBn}টা নতুন শব্দ আনলক হবে — তখন আবার এসো!`,
      }
    : isPendingPrevious
      ? {
          gradient:
            "bg-linear-to-br from-amber-500 via-orange-500 to-rose-500 shadow-orange-500/25",
          emoji: "⏳",
          badge: `আগের দিনের সেট · ${set ? formatDateBn(set.dateKey) : ""}`,
          title: `আগের ${totalBn} শব্দ এখনো বাকি`,
          subtitle: `আগের সেটটা শেষ করলেই আজকের নতুন ${dailySizeBn} শব্দ আনলক হবে — চলো বাকিগুলো সেরে ফেলি!`,
        }
      : {
          gradient:
            "bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 shadow-indigo-500/25",
          emoji: "🎯",
          badge: `দিন ${set?.dayNumber ?? 1} · ${set ? formatDateBn(set.dateKey) : ""}`,
          title: `আজকের ${totalBn} শব্দ`,
          subtitle:
            totalCount > 0 && totalCount < DAILY_SIZE
              ? `ভাণ্ডারে আর মাত্র ${totalBn} টা নতুন শব্দ বাকি — সবগুলো শেষ করলেই ট্র্যাকারে সবুজ!`
              : `আজকের জন্য ${dailySizeBn}টা নতুন শব্দ আনলক হয়েছে — একটা একটা করে শেষ করো, শেষ হলেই ট্র্যাকারে সবুজ ✓!`,
        };

  const tracker = (
    <section className="flex flex-col gap-4 rounded-3xl border border-emerald-100 bg-white/90 p-4 shadow-sm sm:p-6 dark:border-emerald-900/50 dark:bg-neutral-900/70">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-black tracking-tight text-gray-900 sm:text-xl dark:text-white">
            🗓️ সবুজ ট্র্যাকার
          </h2>
          <p className="mt-0.5 text-xs text-gray-500 sm:text-sm dark:text-neutral-400">
            যেদিন {dailySizeBn}টা শব্দ শেষ করবে, সেদিনের ঘর সবুজ ✓ হয়ে উঠবে
          </p>
        </div>
        <div className="flex gap-2">
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-1.5 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
            <span className="block text-[10px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
              🔥 স্ট্রিক
            </span>
            <span className="block text-base font-black whitespace-nowrap text-emerald-700 dark:text-emerald-300">
              {streak} দিন
            </span>
          </div>
          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50 px-3 py-1.5 text-center dark:border-emerald-900/60 dark:bg-emerald-950/40">
            <span className="block text-[10px] font-bold text-emerald-700/80 dark:text-emerald-300/80">
              🏆 মোট সবুজ
            </span>
            <span className="block text-base font-black whitespace-nowrap text-emerald-700 dark:text-emerald-300">
              {totalGreen} দিন
            </span>
          </div>
        </div>
      </div>

      {/* Weekday header + calendar cells */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEKDAYS_BN.map((label) => (
          <div
            key={label}
            className="text-center text-[10px] font-bold text-gray-500 sm:text-xs dark:text-neutral-400"
          >
            {label}
          </div>
        ))}
        {cells.map((cell) => {
          const label = `${formatDateBn(cell.key)}${
            cell.completed
              ? ` — ✓ ${dailySizeBn} শব্দ শেষ`
              : cell.isFuture
                ? " — এখনো আসেনি"
                : cell.isToday
                  ? " — আজ, বাকি আছে"
                  : " — হয়নি"
          }`;

          return (
            <div
              key={cell.key}
              title={label}
              aria-label={label}
              className={`flex aspect-square items-center justify-center rounded-xl text-sm font-extrabold transition sm:text-base ${
                cell.completed
                  ? "bg-linear-to-br from-emerald-400 to-green-600 text-white shadow-md shadow-emerald-500/30"
                  : cell.isToday
                    ? "bg-emerald-50 text-emerald-700 ring-2 ring-emerald-400 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-500"
                    : cell.isFuture
                      ? "bg-gray-50 text-gray-300 dark:bg-neutral-900/50 dark:text-neutral-700"
                      : "bg-gray-100 text-gray-400 dark:bg-neutral-800 dark:text-neutral-500"
              }`}
            >
              {cell.completed ? "✓" : cell.day}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-gray-500 sm:text-xs dark:text-neutral-400">
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-md bg-linear-to-br from-emerald-400 to-green-600" />
          {dailySizeBn}টা শেষ (সবুজ)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-md bg-emerald-50 ring-2 ring-emerald-400 dark:bg-emerald-950/40" />
          আজ
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-md bg-gray-100 dark:bg-neutral-800" />
          বাকি / হয়নি
        </span>
        <span className="ml-auto text-gray-400 dark:text-neutral-500">
          শেষ {TRACKER_WEEKS} সপ্তাহ
        </span>
      </div>
    </section>
  );

  return (
    <div className="flex flex-col gap-5 sm:gap-6 lg:gap-8">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-black tracking-tight text-gray-900 sm:text-2xl lg:text-3xl dark:text-white">
          🎯 প্রতিদিনের {dailySizeBn} শব্দ
        </h1>
        <Link href="/dashboard" className={backPill}>
          ← Dashboard
        </Link>
      </div>

      {state === "empty" || !set ? (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 sm:gap-6">
          <div className="relative isolate flex flex-col items-center gap-3 overflow-hidden rounded-3xl border-2 border-dashed border-emerald-300 bg-linear-to-br from-emerald-50 to-teal-50 px-4 py-12 text-center dark:border-emerald-900/60 dark:from-emerald-950/30 dark:to-teal-950/20">
            <span className="text-5xl">🏆</span>
            <h2 className="text-xl font-black tracking-tight text-emerald-900 sm:text-2xl dark:text-emerald-200">
              সব শব্দ তুমি শিখে ফেলেছ!
            </h2>
            <p className="max-w-md text-sm text-emerald-800/80 sm:text-base dark:text-emerald-200/70">
              ভাণ্ডারের সব শব্দ দৈনিক তালিকায় চলে এসেছে — নতুন শব্দ যোগ হলে
              পরের দিন আনলক হবে।
            </p>
            <Link
              href="/dashboard/discover"
              className="inline-flex min-h-11 items-center rounded-full bg-linear-to-r from-emerald-600 to-teal-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition hover:from-emerald-500 hover:to-teal-500 active:scale-95"
            >
              🧭 Discover দেখো
            </Link>
          </div>
          {tracker}
        </div>
      ) : (
        <div className="grid gap-5 sm:gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start lg:gap-6">
          {/* Left column: today's progress + word cards */}
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
            {/* Hero: today's status + progress */}
            <div
              className={`relative isolate overflow-hidden rounded-3xl p-5 text-white shadow-lg sm:p-7 lg:p-8 ${hero.gradient}`}
            >
              <span className="pointer-events-none absolute -top-12 -right-10 -z-10 h-40 w-40 rounded-full bg-white/10 lg:h-52 lg:w-52" />
              <span className="pointer-events-none absolute -bottom-14 -left-10 -z-10 h-36 w-36 rounded-full bg-black/10 lg:h-44 lg:w-44" />
              <span className="pointer-events-none absolute top-3 right-5 -z-10 text-6xl opacity-25 select-none sm:text-7xl lg:text-8xl">
                {hero.emoji}
              </span>

              <div className="flex flex-col gap-3 sm:gap-4">
                <span className="w-fit rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wide uppercase">
                  {hero.badge}
                </span>
                <div>
                  <h2 className="text-2xl leading-tight font-black break-words sm:text-3xl lg:text-4xl">
                    {hero.title}
                  </h2>
                  <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base lg:max-w-xl">
                    {hero.subtitle}
                  </p>
                </div>

                {totalCount > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold sm:text-sm">
                      <span>
                        {isPendingPrevious
                          ? "আগের সেটের অগ্রগতি"
                          : isCompleted
                            ? "সবগুলো শেষ"
                            : "আজকের অগ্রগতি"}
                      </span>
                      <span>
                        {doneCount} / {totalCount} টি শেষ
                      </span>
                    </div>
                    <div className="h-3 overflow-hidden rounded-full bg-white/25">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isCompleted ? "bg-emerald-200" : "bg-white"
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Today's word cards */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-black tracking-tight text-gray-900 sm:text-lg dark:text-white">
                  {isPendingPrevious
                    ? `📅 ${formatDateBn(set.dateKey)}-এর ${totalBn} শব্দ`
                    : isCompleted
                      ? `✅ আজকের ${totalBn} শব্দ`
                      : `📝 আজকের ${totalBn} শব্দ`}
                </h2>
                <span className="text-xs font-semibold text-gray-500 sm:text-sm dark:text-neutral-400">
                  {doneCount}/{totalCount} শেষ
                </span>
              </div>

              <ul className="flex flex-col gap-3">
                {set.items.map((item) => {
                  const href = item.wordId
                    ? `/dashboard/words/${item.wordId}${item.done ? "" : "?daily=1"}`
                    : null;

                  const body = (
                    <>
                      <span className="pointer-events-none absolute -top-8 -right-8 -z-10 h-24 w-24 rounded-full bg-white/10" />
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20 text-base font-extrabold ring-2 ring-white/30 select-none sm:h-12 sm:w-12 sm:text-lg">
                        {item.done ? "✓" : item.position}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-lg leading-snug font-extrabold break-words text-white sm:text-xl">
                          {item.term}
                        </p>
                        {item.meaningBn && (
                          <p className="mt-0.5 text-sm font-semibold break-words text-white/90 sm:text-base">
                            {item.meaningBn}
                          </p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold whitespace-nowrap sm:px-3.5 sm:text-xs ${
                          item.done
                            ? "bg-emerald-300 text-emerald-950"
                            : "bg-white/20 text-white"
                        }`}
                      >
                        {item.done ? "✓ শিখেছি" : "শিখো →"}
                      </span>
                    </>
                  );

                  const cardClass = `relative isolate flex items-center gap-3 overflow-hidden rounded-2xl px-4 py-3.5 shadow-md shadow-black/10 sm:gap-4 sm:px-5 sm:py-4 lg:px-6 lg:py-5 ${colorForTerm(item.term)}`;

                  return (
                    <li key={item.id}>
                      {href ? (
                        <Link
                          href={href}
                          aria-label={
                            item.done
                              ? `${item.term} — আবার প্র্যাকটিস করো`
                              : `${item.term} — আজকের ${item.position} নম্বর শব্দ, শিখতে ক্লিক করো`
                          }
                          className={`${cardClass} transition duration-200 hover:-translate-y-0.5 hover:shadow-lg active:scale-[0.99]`}
                        >
                          {body}
                        </Link>
                      ) : (
                        <div className={cardClass}>{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Right column: green tracker (sticky on desktop) */}
          <div className="min-w-0 lg:sticky lg:top-24">{tracker}</div>
        </div>
      )}
    </div>
  );
}
