"use client";

import { useRef, useState } from "react";
import {
  bulkAddDeckWords,
  deleteDeckWord,
  type DeckWordInput,
} from "../actions";

type ParsedItem = DeckWordInput;

type Result = {
  added: number;
  updated: number;
  skipped: number;
  errors: string[];
} | null;

function sanitize(val: unknown): string {
  return typeof val === "string" ? val.trim() : "";
}

function getField(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    if (key in obj && obj[key] !== null && obj[key] !== undefined) {
      const v = sanitize(obj[key]);
      if (v) return v;
    }
  }
  return "";
}

function parseJsonToWords(rawContent: string, isSentences = false): ParsedItem[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return [];
  }

  const list: ParsedItem[] = [];

  function handleObject(obj: Record<string, unknown>) {
    const termKeys = isSentences
      ? ["term", "pattern", "sentence", "text", "word", "name", "vocabulary", "vocab"]
      : ["term", "word", "name", "vocabulary", "vocab"];
    const rawTerm = getField(obj, termKeys);
    if (!rawTerm) return;
    const term = isSentences ? rawTerm : rawTerm.toLowerCase();

    const meaningBn = getField(obj, [
      "meaningBn",
      "meaning_bn",
      "bengali",
      "bn",
      "bangla",
      "meaningBangla",
    ]);
    const meaning = getField(obj, [
      "meaning",
      "meaningEn",
      "meaning_en",
      "definition",
      "en",
      "english",
    ]);
    const partOfSpeech = isSentences
      ? ""
      : getField(obj, [
          "partOfSpeech",
          "part_of_speech",
          "pos",
          "type",
        ]).toLowerCase();
    const exampleKeys = isSentences
      ? ["example", "exampleSentence", "example_sentence"]
      : ["example", "sentence", "exampleSentence", "example_sentence"];
    const example = getField(obj, exampleKeys);
    const pronunciation = getField(obj, [
      "pronunciation",
      "phonetic",
      "pronounce",
      "ipa",
    ]);

    list.push({
      term,
      ...(meaningBn ? { meaningBn } : {}),
      ...(meaning ? { meaning } : {}),
      ...(partOfSpeech ? { partOfSpeech } : {}),
      ...(example ? { example } : {}),
      ...(pronunciation ? { pronunciation } : {}),
    });
  }

  function handleItem(item: unknown) {
    if (!item) return;
    if (typeof item === "string") {
      const term = isSentences ? item.trim() : item.trim().toLowerCase();
      if (term) list.push({ term });
      return;
    }
    if (typeof item === "object") {
      handleObject(item as Record<string, unknown>);
    }
  }

  if (Array.isArray(parsed)) {
    parsed.forEach(handleItem);
  } else if (typeof parsed === "object" && parsed !== null) {
    const obj = parsed as Record<string, unknown>;
    const arrayKey = Object.keys(obj).find((k) =>
      [
        "words",
        "data",
        "vocabulary",
        "items",
        "terms",
        "deckwords",
        "deck_words",
        "sentences",
      ].includes(k.toLowerCase()) && Array.isArray(obj[k]),
    );

    if (arrayKey) {
      (obj[arrayKey] as unknown[]).forEach(handleItem);
    } else {
      // Key-value dictionary
      for (const [key, val] of Object.entries(obj)) {
        const term = isSentences ? key.trim() : key.toLowerCase();
        if (typeof val === "string") {
          list.push({ term, meaningBn: val.trim() });
        } else if (typeof val === "object" && val !== null) {
          handleObject({ term: key, ...(val as object) });
        } else {
          list.push({ term });
        }
      }
    }
  }

  // Deduplicate and validate
  const map = new Map<string, ParsedItem>();
  for (const item of list) {
    const raw = item.term.trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (map.has(key)) continue;

    if (isSentences) {
      if (raw.length <= 500) map.set(key, { ...item, term: raw });
    } else if (/^[a-z][a-z' -]{0,39}$/.test(key)) {
      map.set(key, { ...item, term: key });
    }
  }

  return Array.from(map.values());
}

function parseCsvToWords(content: string, isSentences = false): ParsedItem[] {
  const lines = content
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const results: ParsedItem[] = [];

  // Check if first row is header
  const firstRow = lines[0].toLowerCase();
  const hasHeader =
    firstRow.includes("term") ||
    firstRow.includes("word") ||
    firstRow.includes("meaning") ||
    firstRow.includes("sentence");
  const startIndex = hasHeader ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];

    if (isSentences) {
      // Sentences contain commas, so only split on TAB or " | ".
      const parts = line
        .split(/\t|\s\|\s/)
        .map((p) => p.trim().replace(/^["']|["']$/g, ""));
      const term = parts[0];
      if (term) {
        const item: ParsedItem = { term };
        if (parts[1]) item.meaningBn = parts[1];
        results.push(item);
      }
      continue;
    }

    const parts = line.split(",").map((p) => p.trim());
    if (parts.length > 0) {
      const term = parts[0].toLowerCase().replace(/^["']|["']$/g, "");
      if (/^[a-z][a-z' -]{0,39}$/.test(term)) {
        const item: ParsedItem = { term };
        if (parts[1]) item.meaningBn = parts[1].replace(/^["']|["']$/g, "");
        if (parts[2]) item.meaning = parts[2].replace(/^["']|["']$/g, "");
        if (parts[3]) item.partOfSpeech = parts[3].replace(/^["']|["']$/g, "");
        results.push(item);
      }
    }
  }

  // Deduplicate
  const map = new Map<string, ParsedItem>();
  for (const r of results) {
    const key = r.term.toLowerCase();
    if (!map.has(key)) map.set(key, r);
  }
  return Array.from(map.values());
}

function parseRawTextToWords(text: string, isSentences = false): ParsedItem[] {
  if (isSentences) {
    // One sentence per line. Commas/semicolons are part of the sentence.
    const map = new Map<string, ParsedItem>();
    for (const line of text.split(/\r?\n/)) {
      const raw = line.trim();
      if (!raw || raw.length > 500) continue;
      const key = raw.toLowerCase();
      if (!map.has(key)) map.set(key, { term: raw });
    }
    return Array.from(map.values());
  }

  return Array.from(
    new Set(
      text
        .split(/[\n,;]+/)
        .map((t) => t.trim().toLowerCase())
        .filter((t) => /^[a-z][a-z' -]{0,39}$/.test(t)),
    ),
  ).map((term) => ({ term }));
}

export default function AddWordsForm({
  deckSlug,
  kind = "WORDS",
}: {
  deckSlug: string;
  kind?: "WORDS" | "SENTENCES" | "PATTERNS";
}) {
  const isSentences = kind === "SENTENCES";
  const isPatterns = kind === "PATTERNS";
  const isText = isSentences || isPatterns;
  const unit = isSentences ? "বাক্য" : isPatterns ? "প্যাটার্ন" : "শব্দ";
  const [activeTab, setActiveTab] = useState<"file" | "text">("file");
  const [text, setText] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<Result>(null);

  // File state
  const [fileName, setFileName] = useState("");
  const [fileWords, setFileWords] = useState<ParsedItem[]>([]);
  const [fileError, setFileError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setFileError("");
    setResult(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content) {
        setFileError("ফাইলটি খালি ছিল।");
        setFileWords([]);
        return;
      }

      let parsed: ParsedItem[] = [];
      const lowerName = file.name.toLowerCase();

      if (lowerName.endsWith(".json")) {
        parsed = parseJsonToWords(content, isText);
        if (parsed.length === 0) {
          setFileError(
            isSentences
              ? "JSON ফাইল থেকে কোনো বাক্য খুঁজে পাওয়া যায়নি। array বা term/sentence ফিল্ড আছে কিনা দেখুন।"
              : isPatterns
                ? "JSON ফাইল থেকে কোনো প্যাটার্ন খুঁজে পাওয়া যায়নি। array বা term/pattern ফিল্ড আছে কিনা দেখুন।"
                : "JSON ফাইল থেকে কোনো ইংরেজি শব্দ খুঁজে পাওয়া যায়নি। নিশ্চিত করুন ফাইলটিতে array বা term/word ফিল্ড রয়েছে।",
          );
        }
      } else if (lowerName.endsWith(".csv")) {
        parsed = parseCsvToWords(content, isText);
        if (parsed.length === 0) {
          setFileError(
            isSentences
              ? "CSV ফাইল থেকে কোনো বাক্য পড়া যায়নি। প্রতি লাইনে একটি বাক্য দিন।"
              : isPatterns
                ? "CSV ফাইল থেকে কোনো প্যাটার্ন পড়া যায়নি। প্রতি লাইনে একটি প্যাটার্ন দিন।"
                : "CSV ফাইল থেকে কোনো বৈধ শব্দ পড়া যায়নি।",
          );
        }
      } else {
        // .txt or generic
        parsed = parseRawTextToWords(content, isText);
        if (parsed.length === 0) {
          setFileError(`ফাইলটিতে কোনো বৈধ ${unit} পাওয়া যায়নি।`);
        }
      }

      setFileWords(parsed);
    };

    reader.onerror = () => {
      setFileError("ফাইলটি পড়তে সমস্যা হয়েছে।");
    };

    reader.readAsText(file);
    event.target.value = "";
  }

  async function handleImportFile() {
    if (fileWords.length === 0) return;

    setRunning(true);
    setResult(null);

    // Send in batches of 500 to stay well under the 4MB server action body limit
    const BATCH = 500;
    let totalAdded = 0;
    let totalUpdated = 0;
    let totalSkipped = 0;
    const allErrors: string[] = [];

    try {
      for (let i = 0; i < fileWords.length; i += BATCH) {
        const batch = fileWords.slice(i, i + BATCH);
        const res = await bulkAddDeckWords(deckSlug, batch);
        totalAdded += res.added;
        totalUpdated += res.updated;
        totalSkipped += res.skipped;
        allErrors.push(...res.errors);
      }
      const res = { added: totalAdded, updated: totalUpdated, skipped: totalSkipped, errors: allErrors };
      setResult(res);
      if (res.added > 0 || res.updated > 0) {
        setFileWords([]);
        setFileName("");
      }
    } catch {
      setResult({ added: 0, updated: 0, skipped: 0, errors: ["সার্ভার এরর, আবার চেষ্টা করুন"] });
    } finally {
      setRunning(false);
    }
  }

  async function handleRunText() {
    const words = parseRawTextToWords(text, isText);
    if (words.length === 0) return;

    setRunning(true);
    setResult(null);
    try {
      const res = await bulkAddDeckWords(deckSlug, words);
      setResult(res);
      if (res.added > 0) setText("");
    } catch {
      setResult({ added: 0, updated: 0, skipped: 0, errors: ["সার্ভার এরর, আবার চেষ্টা করুন"] });
    } finally {
      setRunning(false);
    }
  }

  const textTerms = parseRawTextToWords(text, isText);
  const wordsWithMeaning = fileWords.filter((w) => w.meaningBn || w.meaning);

  return (
    <div className="relative isolate flex flex-col gap-4 overflow-hidden rounded-3xl border border-indigo-100/80 bg-white/90 p-4 shadow-sm sm:p-5 dark:border-neutral-800 dark:bg-neutral-900/70">
      <span className="pointer-events-none absolute -top-16 -right-12 -z-10 h-44 w-44 rounded-full bg-indigo-400/10 blur-2xl" />

      <div className="flex flex-col gap-3 border-b border-indigo-100/70 pb-4 sm:flex-row sm:items-center sm:justify-between dark:border-neutral-800">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-linear-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-lg shadow-md shadow-indigo-500/20">
            {isSentences ? "💬" : isPatterns ? "🧩" : "📥"}
          </span>
          <h2 className="text-base font-black text-gray-900 sm:text-lg dark:text-white">
            {unit} যোগ করো
          </h2>
        </div>
        <div className="grid w-full grid-cols-2 gap-1 rounded-full border border-indigo-100 bg-indigo-50/70 p-1 text-xs font-bold sm:flex sm:w-auto dark:border-neutral-800 dark:bg-neutral-800/70">
          <button
            type="button"
            onClick={() => setActiveTab("file")}
            className={`whitespace-nowrap rounded-full px-3 py-2 transition active:scale-95 sm:px-4 sm:py-1.5 ${
              activeTab === "file"
                ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-sm"
                : "text-indigo-700/70 hover:bg-white/70 hover:text-indigo-700 dark:text-neutral-300 dark:hover:bg-neutral-700/60 dark:hover:text-white"
            }`}
          >
            📂 <span className="sm:hidden">ফাইল</span>
            <span className="hidden sm:inline">ফাইল আপলোড (JSON/CSV/TXT)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("text")}
            className={`whitespace-nowrap rounded-full px-3 py-2 transition active:scale-95 sm:px-4 sm:py-1.5 ${
              activeTab === "text"
                ? "bg-linear-to-r from-indigo-600 to-violet-600 text-white shadow-sm"
                : "text-indigo-700/70 hover:bg-white/70 hover:text-indigo-700 dark:text-neutral-300 dark:hover:bg-neutral-700/60 dark:hover:text-white"
            }`}
          >
            ✍️ <span className="sm:hidden">টেক্সট</span>
            <span className="hidden sm:inline">টেক্সট লিখে যোগ</span>
          </button>
        </div>
      </div>

      {activeTab === "file" ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-2xl border-2 border-dashed border-indigo-200 bg-linear-to-br from-indigo-50/70 via-white/60 to-fuchsia-50/60 p-5 text-center transition hover:border-indigo-300 hover:from-indigo-50 sm:p-6 dark:border-indigo-900/60 dark:from-indigo-950/30 dark:via-neutral-900/40 dark:to-fuchsia-950/20 dark:hover:border-indigo-800">
            <input
              ref={fileRef}
              type="file"
              accept=".json,.csv,.txt"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="flex flex-col items-center gap-2">
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/90 text-2xl shadow-sm dark:bg-neutral-900/80">
                📄
              </span>
              <p className="text-sm font-bold text-gray-900 dark:text-neutral-100">
                JSON, CSV বা TXT ফাইল নির্বাচন করো
              </p>
              <p className="max-w-md text-xs leading-relaxed text-gray-500 dark:text-neutral-400">
                {isSentences
                  ? "প্রতি লাইনে একটি বাক্য, তারপর TAB বা | দিয়ে বাংলা অর্থ (ঐচ্ছিক)"
                  : isPatterns
                    ? "প্রতি লাইনে একটি প্যাটার্ন, TAB বা | দিয়ে বাংলা ব্যাখ্যা; চাইলে example-ও দেওয়া যায়"
                    : "JSON-এ বাংলা অর্থ থাকলে সেটিও সরাসরি সেভ হবে"}
              </p>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={running}
                className="mt-2 min-h-11 rounded-full bg-linear-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-95 disabled:opacity-50"
              >
                ফাইল ব্রাউজ করো
              </button>
            </div>
          </div>

          {fileError && (
            <div className="rounded-2xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {fileError}
            </div>
          )}

          {fileWords.length > 0 && (
            <div className="flex flex-col gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 dark:border-neutral-800 dark:bg-neutral-900/40">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-black break-words text-gray-900 dark:text-white">
                    {fileName}
                  </span>
                  <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-gray-500 dark:text-neutral-400">
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                      ✓ {fileWords.length}টি {unit} পাওয়া গেছে
                    </span>
                    {wordsWithMeaning.length > 0 && (
                      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-bold text-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
                        {wordsWithMeaning.length}টির অর্থ অন্তর্ভুক্ত আছে
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFileWords([]);
                    setFileName("");
                  }}
                  className="rounded-full px-2.5 py-1 text-xs font-semibold text-gray-500 underline-offset-2 transition hover:bg-red-50 hover:text-red-600 hover:underline dark:hover:bg-red-950/30 dark:hover:text-red-300"
                >
                  বাতিল
                </button>
              </div>

              {/* Preview table */}
              <div className="max-h-56 overflow-x-auto overflow-y-auto rounded-xl border border-indigo-100 bg-white p-2 text-xs dark:border-neutral-800 dark:bg-neutral-950">
                <table className="w-full table-fixed text-left">
                  <thead>
                    <tr className="border-b border-indigo-100 text-indigo-700/80 dark:border-neutral-800 dark:text-indigo-300/80">
                      <th className="w-7 pb-1.5 font-bold">#</th>
                      <th className="pb-1.5 font-bold">
                        {isSentences ? "Sentence" : isPatterns ? "Pattern" : "Word"}
                      </th>
                      <th
                        className={`${isPatterns ? "w-[28%]" : "w-[38%]"} pb-1.5 font-bold`}
                      >
                        বাংলা অর্থ
                      </th>
                      {isPatterns && (
                        <th className="w-[30%] pb-1.5 font-bold">উদাহরণ</th>
                      )}
                      {!isText && <th className="w-14 pb-1.5 font-bold">POS</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50 dark:divide-neutral-800">
                    {fileWords.slice(0, 15).map((w, idx) => (
                      <tr key={idx}>
                        <td className="py-1.5 pr-1 align-top text-gray-400">{idx + 1}</td>
                        <td className="py-1.5 pr-1 align-top font-bold break-words">{w.term}</td>
                        <td className="py-1.5 pr-1 align-top break-words text-gray-600 dark:text-neutral-300">
                          {w.meaningBn || (
                            <span className="text-gray-400 italic">
                              {isText ? "-" : "(on-demand)"}
                            </span>
                          )}
                        </td>
                        {isPatterns && (
                          <td className="py-1.5 pr-1 align-top break-words text-gray-500 italic dark:text-neutral-400">
                            {w.example || "-"}
                          </td>
                        )}
                        {!isText && (
                          <td className="py-1.5 align-top text-gray-400">
                            {w.partOfSpeech || "-"}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {fileWords.length > 15 && (
                  <p className="pt-2 text-center text-xs font-medium text-indigo-600/70 dark:text-indigo-300/70">
                    ... আরও {fileWords.length - 15}টি {unit} রয়েছে
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleImportFile}
                disabled={running}
                className="min-h-12 w-full rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-50"
              >
                {running
                  ? "সেভ হচ্ছে..."
                  : `সবগুলো ${unit} (${fileWords.length}টি) ডেকে যোগ করো`}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="rounded-2xl bg-sky-50/80 px-4 py-2.5 text-xs leading-relaxed font-medium text-sky-800 dark:bg-sky-950/30 dark:text-sky-200">
            💡{" "}
            {isSentences
              ? "প্রতি লাইনে একটি করে বাক্য লিখুন। বাক্যের ভেতরে কমা থাকতে পারে।"
              : isPatterns
                ? "প্রতি লাইনে একটি করে প্যাটার্ন লিখুন (যেমন: I want to ___ )। ___ এর জায়গায় যেকোনো শব্দ/কাজ বসবে।"
                : "প্রতি লাইনে একটি করে শব্দ লিখুন অথবা কমা দিয়ে লিখুন।"}
          </p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={6}
            disabled={running}
            placeholder={
              isSentences
                ? "How are you doing?\nI'm on my way.\nCould you please help me?"
                : isPatterns
                  ? "I want to ___\nCould you please ___?\nI am going to ___\nIt is important to ___"
                  : "airport\nluggage\npassport\n\nঅথবা: airport, luggage, passport"
            }
            className="min-h-36 rounded-2xl border-2 border-indigo-100 bg-white/90 p-3.5 font-mono text-base text-gray-900 placeholder:text-gray-400 transition focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 focus:outline-hidden sm:text-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950"
          />
          {text.trim() && (
            <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              ✨ {textTerms.length}টি অনন্য {unit} পাওয়া গেছে
            </p>
          )}
          <button
            type="button"
            onClick={handleRunText}
            disabled={running || textTerms.length === 0}
            className="min-h-12 w-full rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.99] disabled:opacity-50"
          >
            {running
              ? "যোগ হচ্ছে..."
              : `Add ${textTerms.length > 0 ? textTerms.length + "টি" : ""} ${unit}`}
          </button>
        </div>
      )}

      {result && (
        <div
          className={`flex flex-col gap-1 rounded-2xl px-4 py-3 text-xs leading-relaxed font-semibold ${
            result.errors.length > 0
              ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-300"
              : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          }`}
        >
          {result.added > 0 && (
            <p>✓ {result.added}টি নতুন {unit} সফলভাবে যোগ হয়েছে</p>
          )}
          {result.updated > 0 && (
            <p>
              ✓ {result.updated}টি {unit}ের তথ্য{" "}
              {isSentences
                ? "(বাংলা অর্থ)"
                : isPatterns
                  ? "(বাংলা ব্যাখ্যা/উদাহরণ)"
                  : "(অর্থ/উদাহরণ)"}{" "}
              আপডেট করা হয়েছে
            </p>
          )}
          {result.skipped > 0 && (
            <p>↩ {result.skipped}টি {unit} আগেই হুবহু ছিল, স্কিপ করা হয়েছে</p>
          )}
          {result.errors.map((err, i) => (
            <p key={i}>✗ {err}</p>
          ))}
        </div>
      )}
    </div>
  );
}

export function DeleteDeckWordButton({
  deckSlug,
  deckWordId,
  term,
}: {
  deckSlug: string;
  deckWordId: string;
  term: string;
}) {
  const [pending, setPending] = useState(false);

  async function handleDelete() {
    if (!window.confirm(`"${term}" প্যাক থেকে মুছে ফেলবে?`)) return;
    setPending(true);
    await deleteDeckWord(deckSlug, deckWordId);
    setPending(false);
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="min-h-10 shrink-0 self-end rounded-full border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-bold whitespace-nowrap text-red-600 transition hover:border-red-300 hover:bg-red-100 active:scale-95 disabled:opacity-50 sm:self-auto dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
    >
      {pending ? "..." : "🗑 Remove"}
    </button>
  );
}
