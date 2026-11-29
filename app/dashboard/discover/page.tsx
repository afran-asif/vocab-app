import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const { kind } = await searchParams;
  const isSentences = kind === "sentences";
  const activeKind = isSentences ? "SENTENCES" : "WORDS";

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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Discover</h1>
        <p className="mt-1 text-sm text-gray-600 dark:text-neutral-400">
          {isSentences
            ? "দৈনন্দিন ব্যবহারের গুরুত্বপূর্ণ বাক্য — এক ক্লিকে নিজের তালিকায় যোগ করো।"
            : "তৈরি করা শব্দের প্যাক থেকে এক ক্লিকে নিজের তালিকায় শব্দ যোগ করো।"}
        </p>
      </div>

      <div className="flex gap-2">
        <Link
          href="/dashboard/discover"
          className={
            isSentences
              ? "rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 transition hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900"
              : "rounded-full bg-black px-4 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-black"
          }
        >
          শব্দ
        </Link>
        <Link
          href="/dashboard/discover?kind=sentences"
          className={
            isSentences
              ? "rounded-full bg-black px-4 py-1.5 text-sm font-medium text-white dark:bg-white dark:text-black"
              : "rounded-full border border-gray-300 px-4 py-1.5 text-sm text-gray-600 transition hover:bg-gray-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900"
          }
        >
          বাক্য
        </Link>
      </div>

      {decks.length === 0 ? (
        <p className="text-gray-600 dark:text-neutral-400">
          {isSentences ? "এখনো কোনো বাক্যের প্যাক নেই।" : "এখনো কোনো প্যাক নেই।"}
        </p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {decks.map((deck) => {
            const total = deck.words.length;
            const added = deck.words.filter((word) =>
              have.has(word.term.toLowerCase()),
            ).length;

            return (
              <li key={deck.id}>
                <Link
                  href={`/dashboard/discover/${deck.slug}`}
                  className="flex h-full flex-col gap-2 rounded-xl border border-gray-200 p-4 transition hover:bg-gray-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-semibold">{deck.title}</h2>
                    {deck.level && (
                      <span className="rounded bg-gray-100 px-2 py-0.5 text-xs dark:bg-neutral-800">
                        {deck.level}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 dark:text-neutral-400">
                    {deck.description}
                  </p>
                  <p className="mt-auto text-xs text-gray-500">
                    {added === total
                      ? `✓ সব ${total}টা যোগ করা হয়েছে`
                      : `${added}/${total} যোগ করা হয়েছে`}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
