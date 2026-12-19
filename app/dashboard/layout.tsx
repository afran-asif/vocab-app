import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/auth";
import ThemeToggle from "@/components/ThemeToggle";
import InstallPwaButton from "@/components/InstallPwaButton";
import NavLink from "@/components/NavLink";
import { isAdmin } from "@/lib/admin";
import { DAILY_SIZE } from "@/lib/daily-utils";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/75 shadow-xs shadow-indigo-500/5 backdrop-blur-xl dark:border-neutral-800/80 dark:bg-neutral-950/75">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:flex-nowrap sm:gap-x-5 sm:px-6 lg:gap-x-8 lg:px-8 lg:py-3.5">
          <Link href="/dashboard" className="group flex shrink-0 items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-base font-black text-white shadow-md shadow-indigo-500/30 transition group-hover:scale-105 group-active:scale-95 lg:h-10 lg:w-10 lg:text-lg">
              V
            </span>
            <span className="bg-linear-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-lg font-black tracking-tight text-transparent sm:text-xl">
              VOCAB
            </span>
          </Link>

          <nav className="order-last flex w-full items-center gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] sm:order-2 sm:mx-auto sm:w-auto sm:overflow-visible">
            <NavLink href="/dashboard/daily">🎯 Daily {DAILY_SIZE}</NavLink>
            <NavLink href="/dashboard/discover">🧭 Discover</NavLink>
            <NavLink href="/dashboard/words">📚 Saved</NavLink>
            <NavLink href="/dashboard/review">🔁 Review</NavLink>
            {isAdmin(session.user.email) && (
              <NavLink href="/dashboard/admin/decks">🛠️ Admin</NavLink>
            )}
          </nav>

          <div className="ml-auto flex items-center gap-2 text-sm sm:order-3 sm:gap-3">
            <span className="hidden max-w-44 truncate text-xs font-medium text-gray-500 md:inline dark:text-neutral-400">
              {session.user.email}
            </span>
            <InstallPwaButton />
            <ThemeToggle />
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="whitespace-nowrap rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 shadow-xs transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 active:scale-95 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-300"
              >
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">{children}</main>
    </div>
  );
}
