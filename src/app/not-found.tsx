import Link from "next/link";

export default function NotFound() {
  return (
    <div className="zv-card mx-auto my-16 max-w-md rounded-2xl p-8 text-center">
      <h1 className="text-xl font-semibold tracking-tight">Page not found</h1>
      <p className="mt-2 text-xs text-slate-500 dark:text-zinc-400">
        The requested Zenvault page or tool could not be found.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white dark:bg-indigo-600"
      >
        Return to Workspace
      </Link>
    </div>
  );
}
