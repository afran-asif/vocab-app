import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "অফলাইন — Vocab",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-linear-to-br from-indigo-100 via-violet-50 to-fuchsia-100 px-4 py-10 dark:from-indigo-950/60 dark:via-neutral-950 dark:to-fuchsia-950/40">
      <span className="pointer-events-none absolute -top-20 -right-16 -z-10 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />
      <span className="pointer-events-none absolute -bottom-20 -left-16 -z-10 h-72 w-72 rounded-full bg-indigo-400/20 blur-3xl" />

      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl border border-white/70 bg-white/90 p-7 text-center shadow-xl shadow-indigo-500/10 dark:border-neutral-800 dark:bg-neutral-900/80">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-3xl shadow-lg shadow-indigo-500/25">
          📡
        </span>
        <h1 className="text-xl font-black tracking-tight text-gray-900 dark:text-white">
          ইন্টারনেট নেই!
        </h1>
        <p className="text-sm leading-relaxed text-gray-600 dark:text-neutral-300">
          Vocab অ্যাপ ইনস্টল হয়ে গেছে, কিন্তু শব্দ আনতে ইন্টারনেট লাগবে।
          কানেকশন ফিরে এলে আবার চেষ্টা করো।
        </p>
        <a
          href="/dashboard"
          className="mt-1 inline-flex min-h-12 w-full items-center justify-center rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98]"
        >
          🔄 আবার চেষ্টা করো
        </a>
      </div>
    </main>
  );
}
