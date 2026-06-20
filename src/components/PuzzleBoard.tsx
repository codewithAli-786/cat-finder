import { useEffect, useMemo, useRef, useState } from "react";
import type { Board, CellState, Puzzle } from "@/lib/puzzle";
import { checkBoardMistakes, emptyBoard, isSolved } from "@/lib/puzzle";
import { cn } from "@/lib/utils";

interface Props {
  puzzle: Puzzle;
  skinEmoji: string;
  onSolved: (info: { mistakes: number; hintsUsed: number; timeMs: number }) => void;
  onMistake?: () => void;
}

const REGION_CLASSES = [
  "bg-region-1",
  "bg-region-2",
  "bg-region-3",
  "bg-region-4",
  "bg-region-5",
  "bg-region-6",
  "bg-region-7",
  "bg-region-8",
  "bg-region-9",
  "bg-region-10",
];

export interface PuzzleBoardHandle {
  undo: () => void;
  restart: () => void;
  hint: () => void;
}

export function PuzzleBoard({
  puzzle,
  skinEmoji,
  onSolved,
  controls,
}: Props & {
  controls?: (api: {
    undo: () => void;
    restart: () => void;
    hint: () => void;
    mistakes: number;
    hintsUsed: number;
    elapsedMs: number;
    solved: boolean;
  }) => void;
}) {
  const n = puzzle.size;
  const [board, setBoard] = useState<Board>(() => emptyBoard(n));
  const [history, setHistory] = useState<Board[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  const [solved, setSolved] = useState(false);
  const lastMistakeRef = useRef(0);

  useEffect(() => {
    if (solved) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [solved]);

  const bad = useMemo(() => checkBoardMistakes(board, puzzle.regions), [board, puzzle.regions]);

  useEffect(() => {
    if (solved) return;
    if (isSolved(board, puzzle.solution)) {
      setSolved(true);
      onSolved({ mistakes, hintsUsed, timeMs: Date.now() - startedAt });
    }
  }, [board, puzzle.solution, solved, mistakes, hintsUsed, startedAt, onSolved]);

  const push = (next: Board) => {
    setHistory((h) => [...h.slice(-50), board]);
    setBoard(next);
  };

  const cycle = (r: number, c: number) => {
    if (solved) return;
    const cur = board[r][c];
    const next: CellState = cur === "empty" ? "mark" : cur === "mark" ? "cat" : "empty";
    const nb = board.map((row) => row.slice());
    nb[r][c] = next;
    push(nb);
    if (next === "cat" && puzzle.solution[r] !== c) {
      const t = Date.now();
      if (t - lastMistakeRef.current > 400) {
        setMistakes((m) => m + 1);
        lastMistakeRef.current = t;
      }
    }
  };

  const undo = () => {
    setHistory((h) => {
      if (!h.length) return h;
      const prev = h[h.length - 1];
      setBoard(prev);
      return h.slice(0, -1);
    });
  };
  const restart = () => {
    setHistory([]);
    setBoard(emptyBoard(n));
  };
  const hint = () => {
    if (solved) return;
    // place a correct cat on a row that doesn't have one yet
    for (let r = 0; r < n; r++) {
      const correctC = puzzle.solution[r];
      if (board[r][correctC] !== "cat") {
        const nb = board.map((row) => row.slice());
        nb[r][correctC] = "cat";
        push(nb);
        setHintsUsed((x) => x + 1);
        return;
      }
    }
  };

  useEffect(() => {
    controls?.({
      undo,
      restart,
      hint,
      mistakes,
      hintsUsed,
      elapsedMs: (solved ? startedAt : now) && now - startedAt,
      solved,
    });
  });

  return (
    <div
      className="grid gap-1.5 p-2 rounded-3xl bg-card shadow-soft border border-border"
      style={{
        gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
        width: "min(92vw, 480px)",
        aspectRatio: "1 / 1",
      }}
    >
      {board.map((row, r) =>
        row.map((cell, c) => {
          const rid = puzzle.regions[r][c] % REGION_CLASSES.length;
          const isBad = bad[r][c];
          return (
            <button
              key={`${r}-${c}`}
              onClick={() => cycle(r, c)}
              className={cn(
                "relative flex items-center justify-center rounded-xl shadow-cell select-none transition-transform active:scale-95",
                REGION_CLASSES[rid],
                isBad && "ring-2 ring-destructive ring-offset-1 ring-offset-background",
              )}
              style={{ fontSize: `clamp(14px, ${50 / n}vw, 32px)` }}
              aria-label={`cell ${r + 1},${c + 1}`}
            >
              {cell === "cat" && (
                <span className="animate-pop drop-shadow-sm">{skinEmoji}</span>
              )}
              {cell === "mark" && (
                <span className="text-foreground/40 text-lg font-bold">×</span>
              )}
            </button>
          );
        }),
      )}
    </div>
  );
}
