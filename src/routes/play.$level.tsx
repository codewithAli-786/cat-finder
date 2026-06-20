import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PuzzleBoard } from "@/components/PuzzleBoard";
import { generatePuzzle } from "@/lib/puzzle";
import {
  chapterFor,
  computeStars,
  loadProgress,
  saveProgress,
  seedFor,
  sizeFor,
  SKINS,
  TOTAL_LEVELS,
} from "@/lib/levels";

export const Route = createFileRoute("/play/$level")({
  head: ({ params }) => ({
    meta: [
      { title: `Level ${params.level} · Cat Finder` },
      { name: "description", content: `Solve Cat Finder level ${params.level}.` },
    ],
  }),
  component: Play,
});

function Play() {
  const { level } = Route.useParams();
  const navigate = useNavigate();
  const lvl = Math.max(1, Math.min(TOTAL_LEVELS, Number(level) || 1));
  const ch = chapterFor(lvl);
  const size = sizeFor(lvl);
  const puzzle = useMemo(() => generatePuzzle(size, seedFor(lvl)), [size, lvl]);

  const [progress] = useState(() => loadProgress());
  const skin = SKINS.find((s) => s.id === progress.activeSkin) ?? SKINS[0];

  const [victory, setVictory] = useState<null | {
    stars: number;
    mistakes: number;
    hintsUsed: number;
    timeMs: number;
  }>(null);

  const apiRef = useRef<{
    undo: () => void;
    restart: () => void;
    hint: () => void;
    mistakes: number;
    hintsUsed: number;
    elapsedMs: number;
    solved: boolean;
  } | null>(null);

  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setVictory(null);
    apiRef.current = null;
  }, [lvl]);

  const handleSolved = (info: { mistakes: number; hintsUsed: number; timeMs: number }) => {
    const stars = computeStars(info.mistakes, info.hintsUsed);
    const p = loadProgress();
    const prev = p.results[lvl];
    const reward = prev?.completed ? 5 : 20 + stars * 10;
    p.results[lvl] = {
      stars: Math.max(stars, prev?.stars ?? 0),
      completed: true,
      bestTimeMs: prev?.bestTimeMs ? Math.min(prev.bestTimeMs, info.timeMs) : info.timeMs,
    };
    p.coins += reward;
    p.xp += 10 + stars * 5;
    // unlock skin every 50 levels
    const unlock = SKINS.find((s) => s.unlockLevel === lvl);
    if (unlock && !p.unlockedSkins.includes(unlock.id)) p.unlockedSkins.push(unlock.id);
    saveProgress(p);
    setVictory({ stars, ...info });
  };

  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  return (
    <div className="min-h-screen paw-bg max-w-md mx-auto px-4 pt-4 pb-6 flex flex-col">
      {/* Top bar */}
      <div className="flex items-center justify-between mb-3">
        <Link
          to="/"
          className="rounded-full bg-card border border-border w-10 h-10 flex items-center justify-center"
          aria-label="Home"
        >
          ←
        </Link>
        <div className="text-center">
          <div className="text-xs text-muted-foreground">
            {ch.emoji} {ch.name}
          </div>
          <div className="font-semibold">Level {lvl}</div>
        </div>
        <Link
          to="/settings"
          className="rounded-full bg-card border border-border w-10 h-10 flex items-center justify-center"
          aria-label="Settings"
        >
          ⚙
        </Link>
      </div>

      {/* Stats row */}
      <div className="flex gap-2 mb-4 text-sm">
        <Chip>⏱ {apiRef.current ? fmt(apiRef.current.elapsedMs) : "0:00"}</Chip>
        <Chip>❌ {apiRef.current?.mistakes ?? 0}</Chip>
        <Chip>💡 {apiRef.current?.hintsUsed ?? 0}</Chip>
        <Chip>🪙 {progress.coins}</Chip>
      </div>

      <p className="text-center text-xs text-muted-foreground mb-3" key={tick > -1 ? "x" : "y"}>
        Tap: empty → ✕ mark → 🐱 cat → empty
      </p>

      <div className="flex justify-center mb-5">
        <PuzzleBoard
          key={lvl}
          puzzle={puzzle}
          skinEmoji={skin.emoji}
          onSolved={handleSolved}
          controls={(api) => {
            apiRef.current = api;
          }}
        />
      </div>

      {/* Actions */}
      <div className="grid grid-cols-4 gap-2 mt-auto">
        <ActionBtn onClick={() => apiRef.current?.undo()} label="Undo" icon="↶" />
        <ActionBtn onClick={() => apiRef.current?.hint()} label="Hint" icon="💡" />
        <ActionBtn onClick={() => apiRef.current?.restart()} label="Restart" icon="↻" />
        <ActionBtn
          onClick={() => navigate({ to: "/levels" })}
          label="Levels"
          icon="🗺"
        />
      </div>

      {victory && (
        <VictoryModal
          level={lvl}
          stars={victory.stars}
          timeMs={victory.timeMs}
          mistakes={victory.mistakes}
          onNext={() =>
            navigate({ to: "/play/$level", params: { level: String(Math.min(lvl + 1, TOTAL_LEVELS)) } })
          }
          onReplay={() => {
            setVictory(null);
            apiRef.current?.restart();
          }}
        />
      )}
    </div>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex-1 text-center rounded-xl bg-card border border-border py-1.5 text-xs font-medium">
      {children}
    </span>
  );
}

function ActionBtn({ onClick, label, icon }: { onClick: () => void; label: string; icon: string }) {
  return (
    <button
      onClick={onClick}
      className="rounded-2xl bg-card border border-border py-3 flex flex-col items-center gap-0.5 active:scale-95 transition-transform shadow-cell"
    >
      <span className="text-xl">{icon}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </button>
  );
}

function VictoryModal({
  level,
  stars,
  timeMs,
  mistakes,
  onNext,
  onReplay,
}: {
  level: number;
  stars: number;
  timeMs: number;
  mistakes: number;
  onNext: () => void;
  onReplay: () => void;
}) {
  const fmt = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 animate-pop">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl p-6 shadow-soft border border-border">
        <div className="text-center">
          <div className="text-6xl mb-2 animate-wiggle">😻</div>
          <h2 className="text-2xl font-bold">Purr-fect!</h2>
          <p className="text-sm text-muted-foreground">Level {level} complete</p>
          <div className="flex justify-center gap-1 my-4 text-4xl">
            {[1, 2, 3].map((i) => (
              <span key={i} className={i <= stars ? "" : "opacity-20 grayscale"}>
                ⭐
              </span>
            ))}
          </div>
          <div className="flex justify-around text-sm mb-6">
            <div>
              <div className="font-semibold">{fmt(timeMs)}</div>
              <div className="text-xs text-muted-foreground">Time</div>
            </div>
            <div>
              <div className="font-semibold">{mistakes}</div>
              <div className="text-xs text-muted-foreground">Mistakes</div>
            </div>
            <div>
              <div className="font-semibold">+{20 + stars * 10}🪙</div>
              <div className="text-xs text-muted-foreground">Reward</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={onReplay}
              className="flex-1 rounded-2xl bg-secondary text-secondary-foreground py-3 font-medium"
            >
              Replay
            </button>
            <button
              onClick={onNext}
              className="flex-[2] rounded-2xl bg-primary text-primary-foreground py-3 font-semibold shadow-soft"
            >
              Next Level →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
