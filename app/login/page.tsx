"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ThemeToggle from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    function reset() {
      setGoogleLoading(false);
    }

    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirect: false,
    });

    setLoading(false);

    if (result?.error) {
      setError("Email বা password ভুল");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    try {
      await signIn("google", { callbackUrl: "/dashboard" });
    } catch {
      setGoogleLoading(false);
    }
  }

  const inputClass =
    "min-h-12 rounded-xl border-2 border-indigo-100 bg-white/90 px-4 py-2.5 text-base text-gray-900 placeholder:text-gray-400 transition focus:border-indigo-400 focus:outline-hidden focus:ring-4 focus:ring-indigo-100 sm:text-sm dark:border-neutral-700 dark:bg-neutral-900/80 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus:border-indigo-500 dark:focus:ring-indigo-950";

  return (
    <div className="relative min-h-dvh">
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle />
      </div>

      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-5 px-4 py-20 sm:px-6">
        <div className="flex flex-col gap-6 rounded-3xl border border-white/70 bg-white/85 p-6 shadow-xl shadow-indigo-500/10 backdrop-blur sm:p-8 dark:border-neutral-800 dark:bg-neutral-900/75 dark:shadow-black/40">
          <div className="flex flex-col items-start gap-1">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-2xl font-black text-white shadow-lg shadow-indigo-500/30">
              V
            </span>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-gray-900 dark:text-white">
              আবার স্বাগতম! 👋
            </h1>
            <p className="text-sm text-gray-600 dark:text-neutral-400">
              Vocab App-এ লগইন করে শেখা চালিয়ে যাও।
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            <input
              name="email"
              type="email"
              required
              placeholder="Email"
              className={inputClass}
            />
            <input
              name="password"
              type="password"
              required
              placeholder="Password"
              className={inputClass}
            />

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-600 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="min-h-12 rounded-xl bg-linear-to-r from-indigo-600 to-violet-600 px-4 py-3 font-bold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] disabled:opacity-50"
            >
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <div className="flex items-center gap-3 text-xs font-medium text-gray-400 dark:text-neutral-500">
            <span className="h-px flex-1 bg-gray-200 dark:bg-neutral-800" />
            অথবা
            <span className="h-px flex-1 bg-gray-200 dark:bg-neutral-800" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={googleLoading}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 border-indigo-100 bg-white px-4 py-2.5 text-sm font-bold text-gray-800 transition hover:border-indigo-200 hover:bg-indigo-50 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
          >
            {googleLoading ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
                Google-এ নিয়ে যাচ্ছি...
              </>
            ) : (
              "Google দিয়ে চালিয়ে যাও"
            )}
          </button>

          <p className="text-center text-sm text-gray-600 dark:text-neutral-400">
            Account নেই?{" "}
            <Link
              href="/register"
              className="font-bold text-indigo-600 underline underline-offset-2 hover:text-indigo-500 dark:text-indigo-300"
            >
              Register
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
