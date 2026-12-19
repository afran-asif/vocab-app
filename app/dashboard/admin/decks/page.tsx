import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import CreateDeckForm from "./create-deck-form";

export default async function AdminDecksPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (!isAdmin(session.user.email)) redirect("/dashboard");

  const decks = await prisma.deck.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { words: true } } },
  });

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-slate-700 via-indigo-700 to-violet-700 text-xl shadow-md shadow-indigo-500/25">
          🛠️
        </span>
        <h1 className="text-xl font-black tracking-tight break-words sm:text-2xl lg:text-3xl">
          Admin: প্যাক
        </h1>
      </div>

      <ul className="flex flex-col divide-y overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/90 shadow-sm dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/70">
        {decks.map((deck) => (
          <li key={deck.id}>
            <Link
              href={`/dashboard/admin/decks/${deck.slug}`}
              className="flex items-center justify-between gap-3 px-4 py-4 transition hover:bg-indigo-50/50 sm:px-5 dark:hover:bg-indigo-950/20"
            >
              <span className="min-w-0 font-bold break-words">{deck.title}</span>
              <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                {deck._count.words} টা{" "}
                {deck.kind === "SENTENCES"
                  ? "বাক্য"
                  : deck.kind === "PATTERNS"
                    ? "প্যাটার্ন"
                    : "শব্দ"}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <CreateDeckForm />
    </div>
  );
}
