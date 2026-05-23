import { SopBuilder } from "@/components/SopBuilder";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-forest-700">Valley Ridge Group</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">SOP Builder</h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Configure how Valley Ridge should handle leads, presale work, production tasks, and post-sale follow-up. This version is intentionally focused on the builder only.
          </p>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-5 py-6">
        <SopBuilder />
      </div>
    </main>
  );
}
