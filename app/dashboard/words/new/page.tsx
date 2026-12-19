"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { createWord, lookup, lookupBangla, regenerate, type WordFormState } from "../actions";
import type { DictionaryResult } from "@/lib/dictionary";
import SpeakButton from "@/components/SpeakButton";

const initialState: WordFormState = { error: "" };
const BENGALI_SCRIPT = /[\u0980-\u09FF]/;
type Direction = "en-bn" | "bn-en";

export default function NewWordPage() {
  const [state, formAction, pending] = useActionState(createWord, initialState);
  const [looking, startLookup] = useTransition();
  const [notice, setNotice] = useState("");
  const [lookedUp, setLookedUp] = useState(false);
  const [direction, setDirection] = useState<Direction>("en-bn");
  const [fields, setFields] = useState({
    term: "",
    pronunciation: "",
    partOfSpeech: "",
    meaning: "",
    meaningBn: "",
    example: "",
    tags: "",
  });

  const emptyFields = {
    term: "",
    pronunciation: "",
    partOfSpeech: "",
    meaning: "",
    meaningBn: "",
    example: "",
    tags: "",
  };
  function applyResult(result: DictionaryResult) {
    setFields({
      term: result.term,
      pronunciation: result.pronunciation,
      partOfSpeech: result.partOfSpeech,
      meaning: result.meaning,
      meaningBn: result.meaningBn ?? "",
      example: result.example,
      tags: result.synonyms.join(", "),
    });
    setLookedUp(true);
  }

  function update(key: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function handleLookup() {
    const raw = fields.term.trim();
    if (!raw) {
      setNotice("আগে একটি শব্দ লেখো");
      return;
    }

    // Bangla akkhor thakle Bangla → English, na hole English → Bangla
    const bangla = BENGALI_SCRIPT.test(raw);
    setDirection(bangla ? "bn-en" : "en-bn");

    setNotice("");
    setLookedUp(false);
    setFields((current) => ({ ...emptyFields, term: current.term }));

    startLookup(async () => {
      try {
        const result = bangla ? await lookupBangla(raw) : await lookup(raw);
        if (!result) {
          setNotice(
            bangla
              ? "বাংলা শব্দটা চিনতে পারলাম না — বানান দেখে আবার চেষ্টা করো"
              : "শব্দটা পাওয়া যায়নি — নিজে লিখে নাও",
          );
          return;
        }
        applyResult(result);
      } catch {
        setNotice(
          bangla
            ? "AI এখন কাজ করছে না — একটু পরে চেষ্টা করো বা নিজে লিখে নাও"
            : "Dictionary service এখন কাজ করছে না — পরে চেষ্টা করো বা নিজে লিখে নাও",
        );
      }
    });
  }

  function handleRegenerate() {
    setNotice("");
    startLookup(async () => {
      try {
        const result = await regenerate(fields.term);
        if (!result) {
          setNotice("নতুন করে তৈরি করা গেল না");
          return;
        }
        applyResult(result);
      } catch {
        setNotice("AI এখন কাজ করছে না — পরে চেষ্টা করো");
      }
    });
  }

  const inputClass =
    "min-h-12 w-full rounded-2xl border-2 border-indigo-100 bg-white/90 px-4 py-2.5 text-base text-gray-900 placeholder:text-gray-400 transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden sm:text-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950";

  const labelClass =
    "flex flex-col gap-1.5 text-xs font-bold text-gray-600 dark:text-neutral-300";

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 sm:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-xl shadow-md shadow-indigo-500/25">
            📝
          </span>
          <div>
            <h1 className="text-xl font-black tracking-tight text-gray-900 sm:text-2xl lg:text-3xl dark:text-white">
              নতুন শব্দ
            </h1>
            <p className="text-xs text-gray-500 dark:text-neutral-400">
              শব্দ লেখো → Lookup চাপো → তারপর সেভ করো
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/words"
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
        >
          ← সব শব্দ
        </Link>
      </div>

      <div className="relative isolate flex flex-col gap-5 overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/90 p-4 shadow-sm sm:p-6 dark:border-neutral-800 dark:bg-neutral-900/70">
        <span className="pointer-events-none absolute -top-16 -right-12 -z-10 h-48 w-48 rounded-full bg-indigo-400/10 blur-2xl" />
        <span className="pointer-events-none absolute -bottom-16 -left-12 -z-10 h-40 w-40 rounded-full bg-fuchsia-400/10 blur-2xl" />

        {/* Word lookup row */}
        <div className="flex flex-col gap-2">
          <div
            role="group"
            aria-label="Lookup direction"
            className="inline-flex w-fit rounded-full border border-indigo-100 bg-indigo-50/70 p-1 dark:border-neutral-800 dark:bg-neutral-900/70"
          >
            <button
              type="button"
              onClick={() => {
                setDirection("en-bn");
                setNotice("");
              }}
              aria-pressed={direction === "en-bn"}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                direction === "en-bn"
                  ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25"
                  : "text-indigo-700 hover:bg-white/80 dark:text-indigo-300 dark:hover:bg-neutral-800"
              }`}
            >
              EN → বাংলা
            </button>
            <button
              type="button"
              onClick={() => {
                setDirection("bn-en");
                setNotice("");
              }}
              aria-pressed={direction === "bn-en"}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                direction === "bn-en"
                  ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25"
                  : "text-indigo-700 hover:bg-white/80 dark:text-indigo-300 dark:hover:bg-neutral-800"
              }`}
            >
              বাংলা → EN
            </button>
          </div>

          <label
            htmlFor="new-word-term"
            className="text-xs font-bold text-indigo-700 dark:text-indigo-300"
          >
            {direction === "bn-en" ? "🔤 বাংলা শব্দ" : "🔤 ইংরেজি শব্দ"}
          </label>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-sm text-indigo-400">
                🔍
              </span>
              <input
                id="new-word-term"
                value={fields.term}
                onChange={(event) => update("term", event.target.value)}
                name="term"
                placeholder={direction === "bn-en" ? "যেমন: আপেল" : "যেমন: airport"}
                lang={direction === "bn-en" ? "bn" : "en"}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className={`${inputClass} min-w-0 pl-10`}
              />
            </div>
            <button
              type="button"
              onClick={handleLookup}
              disabled={looking}
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-bold whitespace-nowrap text-indigo-700 transition hover:border-indigo-300 hover:bg-indigo-100 active:scale-95 disabled:opacity-50 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/70"
            >
              {looking ? "খুঁজছি..." : "🔎 Lookup"}
            </button>
            <span className="flex min-h-12 shrink-0 items-center">
              <SpeakButton text={fields.term} />
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-neutral-400">
            বাংলা অক্ষরে লিখলে নিজে থেকেই বাংলা → ইংরেজি lookup হবে।
          </p>
        </div>

        {notice && (
          <p className="rounded-2xl bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            ⚠️ {notice}
          </p>
        )}

        <form
          action={formAction}
          className="flex flex-col gap-4 border-t border-indigo-100/70 pt-5 dark:border-neutral-800"
        >
          <input type="hidden" name="term" value={fields.term} />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              🗣 উচ্চারণ (ঐচ্ছিক)
              <input
                value={fields.pronunciation}
                onChange={(event) => update("pronunciation", event.target.value)}
                name="pronunciation"
                placeholder="Pronunciation"
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              🏷 শব্দের ধরন (ঐচ্ছিক)
              <input
                value={fields.partOfSpeech}
                onChange={(event) => update("partOfSpeech", event.target.value)}
                name="partOfSpeech"
                placeholder="noun / verb / adjective..."
                className={inputClass}
              />
            </label>
          </div>

          <label className={labelClass}>
            🇧🇩 বাংলা অর্থ <span className="text-fuchsia-600 dark:text-fuchsia-400">*</span>
            <input
              value={fields.meaningBn}
              onChange={(event) => update("meaningBn", event.target.value)}
              name="meaningBn"
              required
              placeholder="যেমন: বিমানবন্দর"
              className={`${inputClass} border-fuchsia-200 focus:border-fuchsia-400 focus:ring-fuchsia-100 dark:border-fuchsia-900/60 dark:focus:border-fuchsia-500 dark:focus:ring-fuchsia-950/60`}
            />
          </label>

          <label className={labelClass}>
            📖 English meaning (ঐচ্ছিক)
            <textarea
              value={fields.meaning}
              onChange={(event) => update("meaning", event.target.value)}
              name="meaning"
              rows={2}
              placeholder="Where planes take off and land"
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            💬 Example sentence (ঐচ্ছিক)
            <textarea
              value={fields.example}
              onChange={(event) => update("example", event.target.value)}
              name="example"
              rows={2}
              placeholder="We met at the airport."
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            ✨ Tags (ঐচ্ছিক)
            <input
              value={fields.tags}
              onChange={(event) => update("tags", event.target.value)}
              name="tags"
              placeholder="travel, place, transport"
              className={inputClass}
            />
          </label>

          {state.error && (
            <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 dark:bg-red-950/40 dark:text-red-300">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="min-h-12 rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-3 font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] disabled:opacity-50"
          >
            {pending ? "Saving..." : "💾 Save word"}
          </button>

          {lookedUp && (
            <button
              type="button"
              onClick={handleRegenerate}
              disabled={looking}
              title="অর্থ ভুল মনে হলে এখানে চাপো, নতুন করে তৈরি হবে"
              className="min-h-12 w-full rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-800 transition hover:border-amber-300 hover:bg-amber-100 active:scale-[0.99] disabled:opacity-50 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300 dark:hover:bg-amber-950/50"
            >
              <span className="hidden sm:inline">🔄 ভুল মনে হলে এটা চাপুন</span>
              <span className="sm:hidden">🔄 অর্থ ভুল মনে হলে আবার তৈরি করো</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
