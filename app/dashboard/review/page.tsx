import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import ReviewSession from "./review-session";

export default async function ReviewPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const dueWords = await prisma.word.findMany({
    where: {
      userId: session.user.id,
      dueAt: { lte: new Date() },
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
  });

  if (dueWords.length === 0) {
    return (
      <div className="relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-3xl border border-indigo-100 bg-linear-to-br from-indigo-50 via-white to-fuchsia-50 px-4 py-12 text-center shadow-sm sm:px-6 sm:py-16 dark:border-indigo-900/50 dark:from-indigo-950/40 dark:via-neutral-900/60 dark:to-fuchsia-950/30">
        <span className="pointer-events-none absolute -top-12 -right-10 -z-10 h-36 w-36 rounded-full bg-indigo-400/15 blur-2xl" />
        <span className="pointer-events-none absolute -bottom-12 -left-10 -z-10 h-36 w-36 rounded-full bg-fuchsia-400/15 blur-2xl" />
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-linear-to-br from-sky-400 via-indigo-500 to-violet-600 text-3xl shadow-lg shadow-indigo-500/25">
          🌤️
        </span>
        <h1 className="text-xl font-black tracking-tight break-words text-gray-900 sm:text-2xl dark:text-white">
          এখন review করার মতো কিছু নেই
        </h1>
        <p className="text-sm text-gray-600 sm:text-base dark:text-neutral-400">
          নতুন শব্দ যোগ করো, অথবা কাল আবার এসো।
        </p>
        <Link
          href="/dashboard/words/new"
          className="inline-flex min-h-11 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-2.5 font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
        >
          শব্দ যোগ করো
        </Link>
      </div>
    );
  }

  return <ReviewSession words={dueWords} />;
}
