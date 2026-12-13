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
        className="text-sm text-gray-600 underline hover:text-black dark:text-neutral-400 dark:hover:text-white"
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
          className="rounded-full border border-gray-300 px-5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
        >
          Review শুরু করো →
        </Link>
      </div>
    </div>
  );
}
