"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReviewOutcome } from "@/lib/srs";
import { reviewWord } from "./actions";
import SpeakButton from "@/components/SpeakButton";
import { colorForTerm } from "../words/colors";

type Card = {
  id: string;
  term: string;
  meaning: string;
  meaningBn?: string | null;
  example: string | null;
  pronunciation: string | null;
  partOfSpeech: string | null;
};

type RatingOption = {
  value: ReviewOutcome;
  icon: string;
  label: string;
  hint: string;
  className: string;
};

const ratings: RatingOption[] = [
  {
    value: "AGAIN",
    icon: "❌",
    label: "মনে নেই",
    hint: "১০ মিনিট পর আবার",
    className:
      "border-rose-400/40 bg-linear-to-br from-rose-500 to-red-600 text-white shadow-lg shadow-rose-500/30 hover:from-rose-400 hover:to-red-500 dark:border-rose-400/30",
  },
  {
    value: "HARD",
    icon: "🤔",
    label: "কষ্টে পেরেছি",
    hint: "মনে করতে কঠিন লেগেছে",
    className:
      "border-amber-400/40 bg-linear-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/30 hover:from-amber-400 hover:to-orange-400 dark:border-amber-400/30",
  },
  {
    value: "GOOD",
    icon: "👍",
    label: "মনে আছে",
    hint: "ঠিকঠাক মনে পড়েছে",
    className:
      "border-emerald-400/40 bg-linear-to-br from-emerald-500 to-green-600 text-white shadow-lg shadow-emerald-500/30 hover:from-emerald-400 hover:to-green-500 dark:border-emerald-400/30",
  },
  {
    value: "EASY",
    icon: "⚡",
    label: "একদম সহজ",
    hint: "মুখস্থ, কোনো কষ্ট হয়নি",
    className:
      "border-sky-400/40 bg-linear-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/30 hover:from-sky-400 hover:to-blue-500 dark:border-sky-400/30",
  },
];

export default function ReviewSession({
  words,
  kind,
}: {
  words: Card[];
  kind: "WORDS" | "SENTENCES" | "PATTERNS";
}) {
  const isWords = kind === "WORDS";
  const kindIcon = kind === "SENTENCES" ? "💬" : kind === "PATTERNS" ? "🧩" : "📘";
  const unit = kind === "SENTENCES" ? "বাক্য" : kind === "PATTERNS" ? "প্যাটার্ন" : "শব্দ";
  const prompt =
    kind === "SENTENCES"
      ? "এই বাক্যটার অর্থ কী মনে পড়ছে?"
      : kind === "PATTERNS"
        ? "এই প্যাটার্নটার অর্থ কী মনে পড়ছে?"
        : "এই শব্দের অর্থ কী মনে পড়ছে?";
  const [queue] = useState(words);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);

  const word = queue[index];

  if (!word) {
    return (
      <div className="relative isolate flex flex-col items-center gap-4 overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 px-4 py-14 text-center text-white shadow-xl shadow-indigo-500/25 sm:px-6 sm:py-16">
        <span className="pointer-events-none absolute -top-12 -left-10 -z-10 h-40 w-40 rounded-full bg-white/15" />
        <span className="pointer-events-none absolute -right-12 -bottom-12 -z-10 h-44 w-44 rounded-full bg-amber-300/25" />
        <span className="pointer-events-none absolute top-6 right-8 -z-10 text-4xl opacity-30">
          ✨
        </span>
        <span className="text-6xl">🎉</span>
        <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
          আজকের review শেষ!
        </h1>
        <p className="text-sm text-white/85 sm:text-base">
          মোট {queue.length} টি {unit} সফলভাবে review করেছ। দুর্দান্ত! 🌟
        </p>
        <Link
          href="/dashboard"
          className="inline-flex min-h-12 items-center rounded-full bg-white px-6 py-2.5 font-black text-indigo-700 shadow-lg shadow-black/10 transition hover:bg-indigo-50 active:scale-95"
        >
          Dashboard-এ ফিরে যাও →
        </Link>
      </div>
    );
  }

  async function rate(rating: ReviewOutcome) {
    setSaving(true);
    try {
      await reviewWord(word.id, rating);
      setRevealed(false);
      setIndex((current) => current + 1);
    } finally {
      setSaving(false);
    }
  }

  const progress = (index / queue.length) * 100;
  const colorClass = colorForTerm(word.term);
  // Sentence/pattern entries keep their Bangla meaning in `meaning`.
  const bangla = word.meaningBn || (isWords ? null : word.meaning);
  const english = word.meaningBn ? word.meaning : null;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Counter + progress bar */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-linear-to-r from-indigo-600 to-fuchsia-600 px-3.5 py-1 text-xs font-bold text-white shadow-sm shadow-indigo-500/25">
            🔁 {kindIcon} কার্ড {index + 1} / {queue.length}
          </span>
          <Link
            href="/dashboard"
            className="rounded-full px-3 py-1 text-xs font-semibold text-gray-500 underline-offset-2 transition hover:bg-red-50 hover:text-red-600 hover:underline dark:text-neutral-400 dark:hover:bg-red-950/30 dark:hover:text-red-300"
          >
            সেশন বন্ধ করো
          </Link>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-indigo-100 dark:bg-neutral-800">
          <div
            className="h-full rounded-full bg-linear-to-r from-indigo-500 via-violet-500 to-fuchsia-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Flashcard — the whole card wears the word's own deep colour */}
      <div
        className={`relative isolate flex flex-col gap-4 overflow-hidden rounded-3xl p-5 text-white shadow-xl shadow-black/10 sm:gap-5 sm:p-8 ${colorClass}`}
      >
        <span className="pointer-events-none absolute -top-14 -right-12 -z-10 h-44 w-44 rounded-full bg-white/10" />
        <span className="pointer-events-none absolute -bottom-16 -left-12 -z-10 h-40 w-40 rounded-full bg-black/10" />
        <span className="pointer-events-none absolute top-10 left-8 -z-10 text-3xl opacity-20 sm:text-4xl">
          {revealed ? "💡" : "🤔"}
        </span>

        <div className="flex justify-center">
          <span className="rounded-full bg-white/20 px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase backdrop-blur-xs">
            {revealed ? "✨ উত্তর" : `🤔 ${prompt}`}
          </span>
        </div>

        <div className="flex flex-col items-center gap-2.5 text-center sm:gap-3">
          <h1 className="w-full text-3xl leading-tight font-black tracking-tight break-words sm:text-5xl">
            {word.term}
          </h1>
          {word.pronunciation && (
            <p className="text-sm font-medium text-white/80 sm:text-base">
              /{word.pronunciation}/
            </p>
          )}
          <SpeakButton text={word.term} variant="large" />
        </div>

        {/* Answer */}
        {revealed ? (
          <div className="flex w-full flex-col items-center gap-2 rounded-2xl border border-white/20 bg-white/15 px-4 py-4 text-center backdrop-blur-xs sm:gap-2.5 sm:px-6 sm:py-5">
            {word.partOfSpeech && (
              <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-[11px] font-black tracking-wider text-white uppercase">
                {word.partOfSpeech}
              </span>
            )}

            {bangla && (
              <p className="text-2xl font-black break-words sm:text-3xl">
                {bangla}
              </p>
            )}

            {english && (
              <p className="text-sm break-words text-white/90 sm:text-base">
                {english}
              </p>
            )}

            {word.example && (
              <p className="mt-1 w-full rounded-xl bg-black/15 px-4 py-2.5 text-sm break-words text-white/95 italic sm:text-base">
                &ldquo;{word.example}&rdquo;
              </p>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mx-auto min-h-12 rounded-full bg-white px-8 py-3 font-black text-gray-900 shadow-lg shadow-black/15 transition hover:bg-indigo-50 active:scale-95"
          >
            উত্তর দেখো 👀
          </button>
        )}
      </div>

      {/* Answer rating buttons — bright colour per choice */}
      {revealed && (
        <div className="flex flex-col gap-2.5">
          <p className="text-center text-xs font-semibold text-gray-500 dark:text-neutral-400">
            শব্দটি তোমার কেমন মনে ছিল? রেটিং নির্বাচন করো:
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {ratings.map((rating) => (
              <button
                key={rating.value}
                type="button"
                disabled={saving}
                onClick={() => rate(rating.value)}
                className={`group flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl border p-3 text-center transition-all duration-150 hover:-translate-y-0.5 active:scale-95 disabled:opacity-50 ${rating.className}`}
              >
                <div className="flex items-center gap-1.5 text-sm font-black sm:text-base">
                  <span className="text-lg sm:text-xl">{rating.icon}</span>
                  <span>{rating.label}</span>
                </div>
                <span className="text-[11px] leading-tight font-medium text-white/85 sm:text-xs">
                  {rating.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
