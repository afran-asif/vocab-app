import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { colorForTerm } from "../colors";
import MemorizeFlow from "./memorize-card";

export default async function WordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) redirect("/login");

  // Scoped to the signed-in user so nobody can open someone else's word.
  const word = await prisma.word.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!word) notFound();

  // A couple of other single words to use as wrong options in the quiz step.
  const others = await prisma.word.findMany({
    where: {
      userId: session.user.id,
      id: { not: word.id },
      NOT: { term: { contains: " " } },
    },
    select: { term: true },
    orderBy: { createdAt: "desc" },
    take: 2,
  });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <Link
        href="/dashboard/words"
        className="inline-flex items-center gap-1 self-start rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
      >
        ← সব শব্দে ফিরে যাও
      </Link>

      <MemorizeFlow
        term={word.term}
        meaningBn={word.meaningBn}
        meaning={word.meaning}
        example={word.example}
        pronunciation={word.pronunciation}
        partOfSpeech={word.partOfSpeech}
        tags={word.tags}
        colorClass={colorForTerm(word.term)}
        distractors={others.map((w) => w.term)}
      />

      <p className="text-center text-xs text-gray-500 dark:text-neutral-500">
        💡 প্রতিদিন Review করলে শব্দটা বেশিদিন মনে থাকবে
      </p>

      <div className="flex justify-center">
        <Link
          href="/dashboard/review"
          className="inline-flex min-h-11 items-center rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95"
        >
          Review শুরু করো →
        </Link>
      </div>
    </div>
  );
}
