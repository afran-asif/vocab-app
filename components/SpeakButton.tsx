"use client";

import { useEffect, useState } from "react";

type Props = {
  text: string;
  className?: string;
  variant?: "default" | "large";
};

export default function SpeakButton({
  text,
  className = "",
  variant = "default",
}: Props) {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported("speechSynthesis" in window);
  }, []);

  function speak() {
    const clean = text.trim();
    if (!clean) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = "en-US";
    utterance.rate = 0.9;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);

    window.speechSynthesis.speak(utterance);
  }

  if (!supported) return null;

  const base =
    variant === "large"
      ? "inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-white/40 bg-white/15 text-xl text-white shadow-sm transition hover:bg-white/25 active:scale-95 disabled:opacity-50 sm:h-14 sm:w-14 sm:text-2xl"
      : "inline-flex items-center justify-center rounded-full border border-gray-200 bg-white px-2.5 py-1.5 text-sm shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50 active:scale-95 disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50";

  return (
    <button
      type="button"
      onClick={speak}
      disabled={!text.trim()}
      aria-label={`Pronounce ${text}`}
      title="Pronounce"
      className={`${base} ${speaking ? "animate-pulse" : ""} ${className}`}
    >
      🔊
    </button>
  );
}
