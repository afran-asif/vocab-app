export default function WordDetailLoading() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <span className="h-8 w-40 animate-pulse rounded-full bg-indigo-100 dark:bg-neutral-800" />

      <div className="flex min-h-72 animate-pulse flex-col items-center justify-center gap-3 rounded-3xl bg-linear-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-8 text-center text-white shadow-lg shadow-indigo-500/25">
        <span className="text-4xl">📖</span>
        <p className="text-sm font-bold sm:text-base">
          শব্দের অর্থ তৈরি হচ্ছে… একটু অপেক্ষা করো
        </p>
      </div>
    </div>
  );
}
