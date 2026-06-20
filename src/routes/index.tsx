import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { highestUnlocked, loadProgress, type PlayerProgress } from "@/lib/levels";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cat Finder — Cozy paw-logic puzzles" },
      {
        name: "description",
        content:
          "A cute logic puzzle game. Place one cat per row, column, and colored region. 1000+ relaxing levels.",
      },
      { property: "og:title", content: "Cat Finder — Cozy paw-logic puzzles" },
      {
        property: "og:description",
        content: "Place one cat per row, column, and region. 1000+ cozy levels.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [p, setP] = useState<PlayerProgress | null>(null);
  useEffect(() => setP(loadProgress()), []);
  const next = p ? highestUnlocked(p) : 1;

  return (
    <div className="min-h-screen paw-bg flex flex-col items-center px-6 py-10 max-w-md mx-auto">
      <div className="mt-6 mb-2 text-6xl animate-wiggle">🐾</div>
      <h1 className="text-4xl font-bold mb-1">Cat Finder</h1>
      <p className="text-muted-foreground text-sm mb-8">
        One cat per row, column &amp; region.
      </p>

      {p && (
        <div className="w-full flex gap-3 mb-6">
          <Stat label="Coins" value={`🪙 ${p.coins}`} />
          <Stat label="Level" value={`Lv ${Math.min(next, 1000)}`} />
          <Stat
            label="Stars"
            value={`⭐ ${Object.values(p.results).reduce((s, r) => s + (r.stars ?? 0), 0)}`}
          />
        </div>
      )}

      <div className="w-full flex flex-col gap-3">
        <Link
          to="/play/$level"
          params={{ level: String(next) }}
          className="w-full rounded-2xl bg-primary text-primary-foreground py-4 text-center text-lg font-semibold shadow-soft active:scale-[0.98] transition-transform"
        >
          ▶ Continue · Level {next}
        </Link>
        <Link
          to="/levels"
          className="w-full rounded-2xl bg-card border border-border py-3.5 text-center font-medium active:scale-[0.98] transition-transform"
        >
          🗺 Level Map
        </Link>
        <Link
          to="/play/$level"
          params={{ level: String(Math.floor(Math.random() * 1000) + 1) }}
          className="w-full rounded-2xl bg-card border border-border py-3.5 text-center font-medium active:scale-[0.98] transition-transform"
        >
          🎲 Daily / Random
        </Link>
        <Link
          to="/collection"
          className="w-full rounded-2xl bg-card border border-border py-3.5 text-center font-medium active:scale-[0.98] transition-transform"
        >
          🐱 Collection
        </Link>
        <Link
          to="/settings"
          className="w-full rounded-2xl bg-card border border-border py-3.5 text-center font-medium active:scale-[0.98] transition-transform"
        >
          ⚙ Settings
        </Link>
      </div>

      <p className="mt-auto pt-8 text-xs text-muted-foreground">Made with paws &amp; love</p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-card border border-border px-3 py-2 text-center">
      <div className="text-base font-semibold">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
    </div>
  );
}
