"use client";

import { useActionState } from "react";
import { createDeck, type DeckFormState } from "./actions";

const initialState: DeckFormState = { error: "" };

const fieldBase =
  "min-h-12 rounded-xl border-2 border-indigo-100 bg-white/90 px-4 py-2.5 text-base text-gray-900 placeholder:text-gray-400 transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden sm:min-h-11 sm:text-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950";

export default function CreateDeckForm() {
  const [state, formAction, pending] = useActionState(createDeck, initialState);

  return (
    <form
      action={formAction}
      className="flex flex-col gap-3.5 rounded-3xl border border-indigo-100/80 bg-white/90 p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900/70"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-100 to-violet-100 text-lg dark:from-indigo-950/70 dark:to-violet-950/70">
          ✨
        </span>
        <h2 className="text-lg font-extrabold">নতুন প্যাক</h2>
      </div>
      <input
        name="title"
        required
        placeholder="Title (English-এ, যেমন: Travel Words)"
        className={fieldBase}
      />
      <textarea
        name="description"
        required
        rows={2}
        placeholder="বর্ণনা (বাংলায়)"
        className={fieldBase}
      />
      <input
        name="level"
        placeholder="Level (optional, যেমন: Beginner)"
        className={fieldBase}
      />
      <select name="kind" defaultValue="WORDS" className={fieldBase}>
        <option value="WORDS">📘 শব্দের প্যাক (Words)</option>
        <option value="SENTENCES">💬 বাক্যের প্যাক (Sentences)</option>
        <option value="PATTERNS">🧩 বাক্য প্যাটার্ন (Sentence Patterns)</option>
      </select>
      {state.error && (
        <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 dark:bg-red-950/40 dark:text-red-300">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-50 sm:py-2.5"
      >
        {pending ? "Creating..." : "প্যাক তৈরি করো"}
      </button>
    </form>
  );
}
