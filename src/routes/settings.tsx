import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DEFAULT_PROGRESS, loadProgress, saveProgress, type PlayerProgress } from "@/lib/levels";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings · Cat Finder" },
      { name: "description", content: "Preferences and progress controls." },
    ],
  }),
  component: Settings,
});

function Settings() {
  const [p, setP] = useState<PlayerProgress | null>(null);
  useEffect(() => {
    const lp = loadProgress();
    setP(lp);
    if (lp.darkMode) document.documentElement.classList.add("dark");
  }, []);
  if (!p) return null;
  const update = (patch: Partial<PlayerProgress>) => {
    const np = { ...p, ...patch };
    saveProgress(np);
    setP(np);
    if ("darkMode" in patch) {
      document.documentElement.classList.toggle("dark", !!patch.darkMode);
    }
  };

  return (
    <div className="min-h-screen paw-bg max-w-md mx-auto px-4 pt-6 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" className="rounded-full bg-card border border-border w-10 h-10 flex items-center justify-center">
          ←
        </Link>
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>
      <div className="space-y-3">
        <Row label="🌙 Dark mode">
          <Toggle on={p.darkMode} onChange={(v) => update({ darkMode: v })} />
        </Row>
        <Row label="🔊 Sound">
          <Toggle on={p.sound} onChange={(v) => update({ sound: v })} />
        </Row>
        <Row label="🪙 Coins">
          <span className="font-semibold">{p.coins}</span>
        </Row>
        <Row label="⭐ Stars">
          <span className="font-semibold">
            {Object.values(p.results).reduce((s, r) => s + r.stars, 0)}
          </span>
        </Row>
        <button
          onClick={() => {
            if (confirm("Reset all progress?")) {
              saveProgress(DEFAULT_PROGRESS);
              setP(DEFAULT_PROGRESS);
              document.documentElement.classList.remove("dark");
            }
          }}
          className="w-full mt-6 rounded-2xl bg-destructive text-destructive-foreground py-3 font-medium"
        >
          Reset progress
        </button>
        <p className="text-center text-xs text-muted-foreground pt-4">
          Cat Finder v1.0 · Made with 🐾
        </p>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-card border border-border px-4 py-3">
      <span>{label}</span>
      {children}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!on)}
      className={`w-12 h-7 rounded-full transition-colors relative ${
        on ? "bg-primary" : "bg-muted"
      }`}
    >
      <span
        className={`absolute top-1 ${on ? "left-6" : "left-1"} w-5 h-5 rounded-full bg-white transition-all shadow`}
      />
    </button>
  );
}
