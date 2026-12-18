"use client";

import { useEffect, useState, useTransition } from "react";
import { addDeckWords, generateDeckWordDetails } from "../actions";
import SpeakButton from "@/components/SpeakButton";

type DeckWordData = {
  id: string;
  term: string;
  meaning: string | null;
  meaningBn: string | null;
  example: string | null;
  partOfSpeech: string | null;
  pronunciation: string | null;
};

// A single word row that shows details on expand, generating them on-demand if needed.
export function WordCard({
  word,
  deckSlug,
  kind,
  alreadyAdded,
}: {
  word: DeckWordData;
  deckSlug: string;
  kind: "WORDS" | "SENTENCES" | "PATTERNS";
  alreadyAdded: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<DeckWordData>(word);
  const [generating, startGenerate] = useTransition();
  const [adding, startAdd] = useTransition();
  const [added, setAdded] = useState(alreadyAdded);
  const [error, setError] = useState("");

  const isWords = kind === "WORDS";
  const isSentences = kind === "SENTENCES";
  const isPatterns = kind === "PATTERNS";
  const hasDetails = isWords
    ? Boolean(details.meaning && details.meaningBn)
    : Boolean(details.meaningBn || details.meaning);

  // Keep the card in sync when a bulk "add all" updates the server page.
  useEffect(() => {
    if (alreadyAdded) setAdded(true);
  }, [alreadyAdded]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    // Trigger generation if opening and no details yet (word decks only)
    if (next && !hasDetails && !generating && isWords) {
      startGenerate(async () => {
        try {
          const updated = await generateDeckWordDetails(word.id);
          if (updated) setDetails(updated as DeckWordData);
        } catch {
          // silently fail — user can still add the word
        }
      });
    }
  }

  function handleAdd() {
    setError("");
    startAdd(async () => {
      try {
        await addDeckWords(deckSlug, word.id);
        setAdded(true);
      } catch {
        setError("যোগ করা গেল না, আবার চেষ্টা করো");
      }
    });
  }

  return (
    <li className="border-b last:border-b-0 dark:border-neutral-800">
      {/* Header row — always visible */}
      <div
        className="flex cursor-pointer flex-col gap-2 px-3 py-3 transition-colors hover:bg-indigo-50/50 sm:flex-row sm:items-start sm:justify-between sm:gap-3 sm:px-4 dark:hover:bg-indigo-950/20"
        onClick={handleToggle}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-100 to-violet-100 text-sm font-extrabold text-indigo-700 select-none dark:from-indigo-950/70 dark:to-violet-950/70 dark:text-indigo-300">
            {isSentences
              ? "💬"
              : isPatterns
                ? "🧩"
                : details.term.trim().charAt(0).toUpperCase()}
          </span>

          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-base font-bold break-words text-gray-900 dark:text-white">
                {details.term}
              </span>
              {isWords && details.pronunciation && (
                <span className="text-xs text-gray-500 dark:text-neutral-400">
                  /{details.pronunciation}/
                </span>
              )}
              {isWords && details.partOfSpeech && (
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                  {details.partOfSpeech}
                </span>
              )}
            </div>

            {/* Preview: show meaningBn even when collapsed if available */}
            {!open && details.meaningBn && (
              <p className="text-sm font-semibold break-words text-gray-900 dark:text-neutral-100">
                {details.meaningBn}
              </p>
            )}
          </div>
        </div>

        {/* Mobile: actions sit on their own row, right-aligned under the word. */}
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto sm:pt-0.5">
          <span onClick={(e) => e.stopPropagation()}>
            <SpeakButton text={details.term} />
          </span>
          {added ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
              ✓ যোগ করা আছে
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleAdd(); }}
              disabled={adding}
              className="rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100 active:scale-95 disabled:opacity-50 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-950"
            >
              {adding ? "..." : "+ Add"}
            </button>
          )}
          <span className="text-xs text-gray-400">{open ? "▲" : "▼"}</span>
        </div>
      </div>

      {/* Expandable details — same style as words page */}
      {open && (
        <div className="flex flex-col gap-0.5 border-t bg-indigo-50/40 px-3 py-3 sm:px-4 dark:border-neutral-800 dark:bg-neutral-900/40">
          {generating && !hasDetails ? (
            <div className="flex items-center gap-2 py-1 text-sm text-gray-400">
              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-gray-400 border-t-transparent" />
              তৈরি হচ্ছে...
            </div>
          ) : hasDetails ? (
            <div className="flex min-w-0 flex-col gap-1.5 text-sm">
              {details.meaningBn && (
                <p className="break-words">
                  <span className="font-semibold text-gray-500 dark:text-neutral-400">অর্থ: </span>
                  <span className="font-semibold text-gray-900 dark:text-neutral-100">{details.meaningBn}</span>
                </p>
              )}
              {details.meaning && (
                <p className="break-words text-gray-600 dark:text-neutral-400">
                  <span className="font-semibold text-gray-500 dark:text-neutral-400">English: </span>
                  {details.meaning}
                </p>
              )}
              {!isSentences && details.example && (
                <p className="text-gray-500 dark:text-neutral-500">
                  <span className="font-semibold not-italic text-gray-500 dark:text-neutral-400">
                    {isPatterns ? "উদাহরণ: " : "বাক্য: "}
                  </span>
                  <span className="italic">&ldquo;{details.example}&rdquo;</span>
                </p>
              )}
              {isWords && details.pronunciation && (
                <p className="text-gray-400 dark:text-neutral-500">
                  <span className="font-semibold text-gray-500 dark:text-neutral-400">উচ্চারণ: </span>
                  {details.pronunciation}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-400">Details পাওয়া যায়নি।</p>
          )}
          {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
        </div>
      )}
    </li>
  );
}

// "Add all" button for the deck header
type AddButtonProps = {
  deckSlug: string;
  deckWordId?: string;
  label: string;
  primary?: boolean;
};

export default function AddButton({ deckSlug, deckWordId, label, primary }: AddButtonProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  function handleClick() {
    setError("");
    startTransition(async () => {
      try {
        await addDeckWords(deckSlug, deckWordId);
      } catch {
        setError("যোগ করা গেল না, আবার চেষ্টা করো");
      }
    });
  }

  return (
    <div className="flex w-full flex-col gap-1 sm:w-auto sm:items-end">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={
          primary
            ? "min-h-11 w-full rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95 disabled:opacity-50 sm:min-h-0 sm:w-auto sm:py-2"
            : "min-h-11 w-full rounded-full border border-indigo-200 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 active:scale-95 disabled:opacity-50 sm:min-h-0 sm:w-auto sm:py-2 dark:border-indigo-900 dark:bg-neutral-900 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
        }
      >
        {pending ? "তৈরি হচ্ছে..." : label}
      </button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}
