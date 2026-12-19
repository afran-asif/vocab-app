"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type NavigatorWithStandalone = Navigator & { standalone?: boolean };

function isStandaloneMode(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as NavigatorWithStandalone).standalone === true
  );
}

function isIosDevice(): boolean {
  const ua = navigator.userAgent;
  if (/iphone|ipad|ipod/i.test(ua)) return true;
  // iPadOS 13+ desktop-class Safari
  return navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
}

export default function InstallPwaButton() {
  const [mounted, setMounted] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [isIos, setIsIos] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (isStandaloneMode()) {
      setInstalled(true);
      return;
    }

    setIsIos(isIosDevice());

    const onPrompt = (event: Event) => {
      // Browser-er default mini-infobar bondho kore amader button theke dekhai
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function handleClick() {
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === "accepted") setInstalled(true);
      } catch (error) {
        console.error("[pwa] install prompt failed:", error);
      } finally {
        setPromptEvent(null);
      }
      return;
    }

    if (isIos) setShowIosHelp(true);
  }

  // Server render-e kichu dekhai na (hydration mismatch egulo).
  if (!mounted || installed || (!promptEvent && !isIos)) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="মোবাইলে অ্যাপের মতো ইনস্টল করো"
        aria-label="Install Vocab app"
        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-indigo-100 bg-white/80 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-indigo-700 shadow-xs transition hover:bg-indigo-50 active:scale-95 dark:border-indigo-900/60 dark:bg-neutral-900/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50"
      >
        📲 <span className="hidden min-[420px]:inline">Install</span>
      </button>

      {showIosHelp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          onClick={() => setShowIosHelp(false)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-xs sm:items-center"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-indigo-100 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-900"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-lg font-black text-white shadow-md shadow-indigo-500/25">
                V
              </span>
              <div>
                <h2
                  id="ios-install-title"
                  className="text-base font-black text-gray-900 dark:text-white"
                >
                  iPhone-এ Install করো
                </h2>
                <p className="text-xs text-gray-500 dark:text-neutral-400">
                  Safari থেকে মাত্র ৩ ধাপে
                </p>
              </div>
            </div>

            <ol className="flex flex-col gap-2 rounded-2xl bg-indigo-50/70 p-3.5 text-sm font-semibold text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-black text-white">
                  ১
                </span>
                <span>
                  নিচের টুলবারে{" "}
                  <span className="font-black whitespace-nowrap">Share ⬆️</span>{" "}
                  বাটনে চাপো
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-black text-white">
                  ২
                </span>
                <span>
                  তালিকা থেকে{" "}
                  <span className="font-black">Add to Home Screen</span> বেছে নাও
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-black text-white">
                  ৩
                </span>
                <span>
                  কোণায় <span className="font-black">Add</span> চাপো — হোম
                  স্ক্রিনে Vocab আইকন চলে আসবে 🎉
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosHelp(false)}
              className="min-h-11 rounded-2xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98]"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}
