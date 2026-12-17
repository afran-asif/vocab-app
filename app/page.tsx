import Link from "next/link";
import { auth } from "@/auth";
import ThemeToggle from "@/components/ThemeToggle";

const highlights = [
  {
    icon: "🎨",
    label: "রঙিন শব্দ কার্ড",
    wrap: "bg-indigo-100 dark:bg-indigo-950/60",
  },
  {
    icon: "🔊",
    label: "উচ্চারণ শোনো",
    wrap: "bg-sky-100 dark:bg-sky-950/60",
  },
  {
    icon: "🧠",
    label: "ধাপে ধাপে মনে রাখো",
    wrap: "bg-amber-100 dark:bg-amber-950/50",
  },
];

export default async function HomePage() {
  const session = await auth();

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl" />
      <div className="pointer-events-none absolute top-10 -right-24 h-80 w-80 rounded-full bg-fuchsia-400/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />

      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <main className="relative mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-6 px-5 py-20 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/70 bg-white/80 px-4 py-1.5 text-xs font-bold text-indigo-700 shadow-xs backdrop-blur dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300 sm:text-sm">
          ✨ মজায় মজায় ইংরেজি শেখো
        </span>

        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-black tracking-tight sm:text-6xl">
            <span className="bg-linear-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              Vocab App
            </span>
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-gray-600 sm:text-base dark:text-neutral-300">
            রঙিন কার্ডে শব্দ শেখো, 🔊 চেপে উচ্চারণ শোনো, আর ধাপে ধাপে
            নিজেকে পরীক্ষা করে মন থেকে মনে রাখো।
          </p>
        </div>

        <div className="flex w-full flex-wrap justify-center gap-3">
          {session?.user ? (
            <Link
              href="/dashboard"
              className="inline-flex min-h-12 items-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-7 py-3 font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
            >
              Dashboard-এ যাও →
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex min-h-12 items-center rounded-2xl border-2 border-indigo-200 bg-white/80 px-7 py-3 font-bold text-indigo-700 shadow-xs backdrop-blur transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
              >
                Login
              </Link>
              <Link
                href="/register"
                className="inline-flex min-h-12 items-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-7 py-3 font-bold text-white shadow-lg shadow-indigo-500/30 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <div className="grid w-full grid-cols-3 gap-2 sm:gap-3">
          {highlights.map((item) => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/70 bg-white/70 p-3 shadow-xs backdrop-blur dark:border-neutral-800 dark:bg-neutral-900/60"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl text-xl ${item.wrap}`}
              >
                {item.icon}
              </span>
              <span className="text-[11px] leading-tight font-semibold text-gray-700 sm:text-xs dark:text-neutral-300">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
