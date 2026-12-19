"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import SpeakButton from "@/components/SpeakButton";
import { formatBnNumber } from "@/lib/daily-utils";
import {
  completeDailyItem,
  type DailyCompleteResult,
} from "@/app/dashboard/daily/actions";

type DailyInfo = {
  itemId: string;
  // Next pending daily word (with ?daily=1), or null when this is the last one.
  nextHref: string | null;
  remaining: number;
  total: number;
};

type Props = {
  term: string;
  meaningBn: string | null;
  meaning: string;
  example: string | null;
  pronunciation: string | null;
  partOfSpeech: string | null;
  tags: string[];
  colorClass: string;
  distractors: string[];
  daily?: DailyInfo | null;
};

type Step = "see" | "meaning" | "example" | "recall";

const stepTitles: Record<Step, string> = {
  see: "দেখো ও শোনো",
  meaning: "অর্থ মনে করো",
  example: "বাক্যে চিনো",
  recall: "নিজে লেখো",
};

const nextBtn =
  "rounded-full bg-white px-6 py-3 text-sm font-bold text-gray-900 shadow-sm transition hover:bg-white/90 active:scale-95 sm:py-2.5 sm:text-base";
const ghostBtn =
  "rounded-full border border-white/40 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/15 active:scale-95 sm:py-2.5";

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[.,!?'"’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default function MemorizeFlow({
  term,
  meaningBn,
  meaning,
  example,
  pronunciation,
  partOfSpeech,
  tags,
  colorClass,
  distractors,
  daily = null,
}: Props) {
  const isSentence = /\s/.test(term.trim()) || /[.?!]$/.test(term.trim());

  // Keep the initial daily info for this word's lifetime, even if the server
  // re-renders the page after the item is marked done.
  const [dailyInfo] = useState<DailyInfo | null>(daily);
  const [dailyResult, setDailyResult] = useState<DailyCompleteResult | null>(
    null,
  );
  const [dailyPending, startDaily] = useTransition();
  const dailySent = useRef(false);
  const dailyTotalBn = dailyInfo ? formatBnNumber(dailyInfo.total) : "";

  // Build the step list for this particular word.
  const steps: Step[] = ["see", "meaning"];
  if (example) steps.push("example");
  steps.push("recall");

  const [stepIndex, setStepIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [checked, setChecked] = useState(false);

  // Sentence-pack entries keep their Bangla in `meaning`.
  const bangla = meaningBn || meaning || "অর্থ এখনো তৈরি হয়নি";
  const english = meaningBn ? meaning : null;

  const step = steps[stepIndex] as Step | undefined;
  const isDone = stepIndex >= steps.length;

  function submitDaily() {
    if (!dailyInfo || dailySent.current) return;
    dailySent.current = true;
    startDaily(async () => {
      try {
        const result = await completeDailyItem(dailyInfo.itemId);
        setDailyResult(result);
        if (!result.ok) dailySent.current = false;
      } catch {
        dailySent.current = false;
        setDailyResult({ ok: false });
      }
    });
  }

  // Finishing the last step = this daily word is done. Mark it on the server.
  useEffect(() => {
    if (isDone && dailyInfo && !dailySent.current) {
      submitDaily();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone, dailyInfo]);

  // Deterministic option order (no hydration mismatch).
  const optionWords = (() => {
    const pool = [term, ...distractors.filter((d) => d !== term)].slice(0, 3);
    const correctAt = term.length % pool.length;
    const rest = pool.slice(1);
    rest.splice(correctAt, 0, term);
    return rest;
  })();

  const blanked = example
    ? example.replace(
        new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"),
        "____",
      )
    : "";

  function next() {
    setStepIndex((i) => i + 1);
  }

  function back() {
    setStepIndex((i) => Math.max(0, i - 1));
  }

  function restart() {
    setStepIndex(0);
    setRevealed(false);
    setPicked(null);
    setTyped("");
    setChecked(false);
  }

  const isCorrect =
    step === "recall" && !isSentence
      ? normalize(typed) === normalize(term)
      : false;

  return (
    <div
      className={`relative isolate flex flex-col gap-5 overflow-hidden rounded-3xl p-5 text-white shadow-xl shadow-black/10 sm:gap-6 sm:p-10 ${colorClass}`}
    >
      {/* Playful background bubbles */}
      <span className="pointer-events-none absolute -top-14 -right-12 -z-10 h-44 w-44 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute -bottom-16 -left-12 -z-10 h-40 w-40 rounded-full bg-black/10" />

      {/* Progress */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold tracking-wider text-white uppercase">
            {isDone
              ? "সম্পন্ন 🎉"
              : `ধাপ ${stepIndex + 1}/${steps.length}${step ? ` · ${stepTitles[step]}` : ""}`}
          </span>
          {stepIndex > 0 && !isDone && (
            <button
              type="button"
              onClick={back}
              className="rounded-full px-2.5 py-1 text-xs font-semibold text-white/80 underline hover:bg-white/10 hover:text-white"
            >
              ← পিছনে
            </button>
          )}
        </div>
        <div className="flex gap-1.5">
          {steps.map((_, i) => (
            <span
              key={i}
              className={`h-2 flex-1 rounded-full transition ${
                isDone || i <= stepIndex ? "bg-white" : "bg-white/25"
              } ${i === stepIndex && !isDone ? "animate-pulse" : ""}`}
            />
          ))}
        </div>
      </div>

      {/* Step: see & hear */}
      {step === "see" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="flex h-14 w-14 select-none items-center justify-center rounded-full bg-white/20 text-2xl font-extrabold sm:h-20 sm:w-20 sm:text-4xl">
            {term.trim().charAt(0).toUpperCase()}
          </span>
          <h1 className="w-full text-4xl font-extrabold leading-tight break-words sm:text-6xl">
            {term}
          </h1>
          {pronunciation && (
            <p className="text-sm text-white/75 sm:text-base">
              /{pronunciation}/
            </p>
          )}
          <SpeakButton text={term} variant="large" />
          <p className="text-sm text-white/80 sm:text-base">
            🔊 চেপে শোনো, তারপর জোরে জোরে পড়ো
          </p>
          <button type="button" onClick={next} className={nextBtn}>
            পড়েছি →
          </button>
        </div>
      )}

      {/* Step: recall the meaning */}
      {step === "meaning" && (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className="text-sm text-white/80 sm:text-base">
            এই শব্দটার অর্থ কী মনে পড়ছে?
          </p>
          <p className="text-3xl font-extrabold break-words sm:text-5xl">
            {term}
          </p>

          {!revealed ? (
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className={nextBtn}
            >
              অর্থ দেখো 👀
            </button>
          ) : (
            <div className="flex w-full flex-col items-center gap-2">
              <p className="text-2xl font-bold sm:text-3xl">{bangla}</p>
              {english && (
                <p className="text-sm text-white/85 sm:text-base">{english}</p>
              )}
              <button type="button" onClick={next} className={`${nextBtn} mt-2`}>
                এগিয়ে যাও →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step: pick the word in a sentence */}
      {step === "example" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-white/85 sm:text-base">
            বাক্যের শূন্যস্থানে কোন শব্দটি বসবে?
          </p>
          <p className="w-full rounded-xl bg-white/15 px-4 py-3 text-base italic leading-relaxed break-words sm:rounded-2xl sm:px-5 sm:py-4 sm:text-lg">
            &ldquo;{blanked}&rdquo;
          </p>

          <div className="grid gap-2 sm:grid-cols-3">
            {optionWords.map((option) => {
              const answered = picked !== null;
              const isRight = option === term;
              const isPicked = option === picked;

              let style =
                "break-words rounded-xl bg-white/15 px-4 py-3.5 text-base font-semibold transition hover:bg-white/25 active:scale-95";
              if (answered && isRight) {
                style = "break-words rounded-xl bg-white px-4 py-3.5 text-base font-bold text-gray-900";
              } else if (answered && isPicked && !isRight) {
                style =
                  "break-words rounded-xl bg-black/30 px-4 py-3.5 text-base font-semibold text-white/60 line-through";
              } else if (answered) {
                style =
                  "break-words rounded-xl bg-white/10 px-4 py-3.5 text-base font-semibold text-white/50";
              }

              return (
                <button
                  key={option}
                  type="button"
                  disabled={answered}
                  onClick={() => setPicked(option)}
                  className={style}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {picked !== null && (
            <div className="flex flex-col gap-3">
              <p className="text-sm font-semibold sm:text-base">
                {picked === term
                  ? "🎉 একদম ঠিক!"
                  : `সঠিক উত্তর: ${term}`}
              </p>
              <button type="button" onClick={next} className={nextBtn}>
                এগিয়ে যাও →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step: write / recall from Bangla */}
      {step === "recall" && (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-white/85 sm:text-base">
            {isSentence
              ? "বাংলা অর্থ দেখে ইংরেজি বাক্যটি মনে করার চেষ্টা করো"
              : "বাংলা অর্থ দেখে ইংরেজি শব্দটি লেখো"}
          </p>
          <p className="text-2xl font-bold sm:text-3xl">{bangla}</p>

          {isSentence ? (
            <div className="flex flex-col gap-3">
              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className={`${nextBtn} self-start`}
                >
                  উত্তর দেখো 👀
                </button>
              ) : (
                <>
                  <p className="rounded-xl bg-white/15 px-4 py-3 text-base font-semibold break-words sm:text-lg">
                    {term}
                  </p>
                  <button type="button" onClick={next} className={`${nextBtn} self-start`}>
                    শেষ করো →
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              <input
                value={typed}
                onChange={(e) => {
                  setTyped(e.target.value);
                  setChecked(false);
                }}
                placeholder="Type the English word"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={checked && isCorrect}
                className="w-full rounded-xl bg-white/95 px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 focus:outline-hidden focus:ring-2 focus:ring-white"
              />
              {!checked ? (
                <button
                  type="button"
                  onClick={() => setChecked(true)}
                  disabled={!typed.trim()}
                  className={`${nextBtn} self-start disabled:cursor-not-allowed disabled:opacity-50`}
                >
                  চেক করো
                </button>
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-sm font-semibold sm:text-base">
                    {isCorrect ? "🎉 একদম ঠিক!" : `সঠিক উত্তর: ${term}`}
                  </p>
                  <button type="button" onClick={next} className={`${nextBtn} self-start`}>
                    শেষ করো →
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Done */}
      {isDone && (
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="text-5xl">
            {dailyInfo && dailyResult?.ok && dailyResult.dayCompleted
              ? "🏆"
              : "🎉"}
          </span>
          <h2 className="text-2xl font-extrabold break-words sm:text-3xl">
            {term}
          </h2>
          <p className="text-sm text-white/85 sm:text-base">
            তুমি {steps.length} ধাপে শব্দটা মনে করলে!
          </p>

          {dailyInfo && (
            <div className="flex w-full max-w-md flex-col items-center gap-2">
              {dailyResult?.ok ? (
                <div className="flex w-full flex-col items-center gap-1.5 rounded-2xl bg-white/15 px-4 py-3">
                  <p className="text-sm font-bold sm:text-base">
                    ✓ আজকের {dailyTotalBn} শব্দের তালিকায় যোগ হয়েছে
                  </p>
                  {dailyResult.dayCompleted ? (
                    <p className="text-sm font-bold text-emerald-100 sm:text-base">
                      🎉 আজকের {dailyTotalBn}টা শেষ! ট্র্যাকারে আজকের ঘর সবুজ হয়ে গেছে ✅
                    </p>
                  ) : (
                    <p className="text-xs text-white/85 sm:text-sm">
                      আর {dailyResult.remaining} টি বাকি — চালিয়ে যাও!
                    </p>
                  )}
                </div>
              ) : dailyResult && !dailyResult.ok ? (
                <div className="flex w-full flex-col items-center gap-2 rounded-2xl bg-white/15 px-4 py-3">
                  <p className="text-sm font-semibold sm:text-base">
                    ⚠️ সেভ করা যায়নি — আবার চেষ্টা করো
                  </p>
                  <button
                    type="button"
                    onClick={submitDaily}
                    disabled={dailyPending}
                    className={`${nextBtn} disabled:opacity-60`}
                  >
                    আবার চেষ্টা করো
                  </button>
                </div>
              ) : (
                <p className="text-xs text-white/80 sm:text-sm">
                  ⏳ আজকের তালিকায় যোগ হচ্ছে…
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            {dailyInfo ? (
              <>
                {dailyResult?.ok ? (
                  <Link
                    href={dailyInfo.nextHref ?? "/dashboard/daily"}
                    className={nextBtn}
                  >
                    {dailyInfo.nextHref
                      ? "পরের শব্দ →"
                      : `🎯 আজকের ${dailyTotalBn} শব্দ দেখো`}
                  </Link>
                ) : dailyResult && !dailyResult.ok ? null : (
                  <span className={`${nextBtn} opacity-70`}>
                    ⏳ সেভ হচ্ছে…
                  </span>
                )}
                <button type="button" onClick={restart} className={ghostBtn}>
                  আবার প্র্যাকটিস করো
                </button>
                <Link href="/dashboard/daily" className={ghostBtn}>
                  ← আজকের {dailyTotalBn} শব্দ
                </Link>
              </>
            ) : (
              <>
                <button type="button" onClick={restart} className={ghostBtn}>
                  আবার শুরু করো
                </button>
                <Link href="/dashboard/review" className={nextBtn}>
                  Review শুরু করো →
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {tags.length > 0 && !isDone && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px]"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
