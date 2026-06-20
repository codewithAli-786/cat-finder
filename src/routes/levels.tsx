import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CHAPTERS, highestUnlocked, loadProgress, type PlayerProgress } from "@/lib/levels";

export const Route = createFileRoute("/levels")({
  head: () => ({
    meta: [
      { title: "Level Map · Cat Finder" },
      { name: "description", content: "Browse all 1000 cozy cat puzzles by chapter." },
    ],
  }),
  component: Levels,
});

function Levels() {
  const [p, setP] = useState<PlayerProgress | null>(null);
  useEffect(() => setP(loadProgress()), []);
  const unlocked = p ? highestUnlocked(p) : 1;

  return (
    <div className="min-h-screen paw-bg pb-16 max-w-md mx-auto px-4 pt-6">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" className="rounded-full bg-card border border-border w-10 h-10 flex items-center justify-center">
          ←
        </Link>
        <h1 className="text-2xl font-bold">Level Map</h1>
      </div>

      {CHAPTERS.map((ch) => {
        const total = ch.end - ch.start + 1;
        const done = p
          ? Object.keys(p.results).filter((k) => {
              const n = Number(k);
              return n >= ch.start && n <= ch.end && p.results[n]?.completed;
            }).length
          : 0;
        return (
          <section key={ch.name} className="mb-6">
            <div className="flex items-baseline justify-between mb-2 px-1">
              <h2 className="text-lg font-semibold">
                {ch.emoji} {ch.name}
              </h2>
              <span className="text-xs text-muted-foreground">
                {done} / {total}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: Math.min(50, total) }, (_, i) => {
                // Show first 50 of each chapter for performance, plus completed beyond
                const lvl = ch.start + i;
                const r = p?.results[lvl];
                const isUnlocked = lvl <= unlocked;
                return (
                  <LevelChip key={lvl} level={lvl} stars={r?.stars ?? 0} unlocked={isUnlocked} />
                );
              })}
            </div>
            {total > 50 && (
              <p className="text-center text-xs text-muted-foreground mt-3">
                +{total - 50} more levels in this chapter
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}

function LevelChip({ level, stars, unlocked }: { level: number; stars: number; unlocked: boolean }) {
  if (!unlocked) {
    return (
      <div className="aspect-square rounded-2xl bg-muted/60 border border-border flex flex-col items-center justify-center text-muted-foreground">
        <span className="text-lg">🔒</span>
        <span className="text-[10px]">{level}</span>
      </div>
    );
  }
  return (
    <Link
      to="/play/$level"
      params={{ level: String(level) }}
      className="aspect-square rounded-2xl bg-card border border-border flex flex-col items-center justify-center active:scale-95 transition-transform shadow-cell"
    >
      <span className="text-sm font-semibold">{level}</span>
      <span className="text-[10px] leading-none">
        {stars > 0 ? "⭐".repeat(stars) : "·"}
      </span>
    </Link>
  );
}
