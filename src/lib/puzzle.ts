// Cat Finder puzzle: N×N grid, place 1 cat per row, per column, per region.
// Cats may not touch (including diagonally). Unique solution required.

export type CellState = "empty" | "cat" | "mark";
export type Board = CellState[][];
export type Regions = number[][]; // region id per cell
export type Solution = number[]; // solution[row] = col

export interface Puzzle {
  size: number;
  regions: Regions;
  solution: Solution;
  seed: number;
}

// Seeded RNG (mulberry32)
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function adjacent(r1: number, c1: number, r2: number, c2: number) {
  return Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1 && !(r1 === r2 && c1 === c2);
}

// Generate a valid placement: one per row/col, no king-adjacency.
function generatePlacement(n: number, rand: () => number): Solution | null {
  const sol: number[] = [];
  function bt(row: number): boolean {
    if (row === n) return true;
    const cols = shuffle(
      Array.from({ length: n }, (_, i) => i),
      rand,
    );
    for (const c of cols) {
      if (sol.includes(c)) continue;
      if (row > 0 && Math.abs(sol[row - 1] - c) <= 1) continue;
      sol[row] = c;
      if (bt(row + 1)) return true;
    }
    sol.pop();
    return false;
  }
  return bt(0) ? sol : null;
}

// Grow regions from queen seeds via randomized BFS expansion.
function generateRegions(n: number, sol: Solution, rand: () => number): Regions {
  const regions: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
  // Each queen seeds region equal to its row index
  const frontiers: Array<Array<[number, number]>> = sol.map((c, r) => {
    regions[r][c] = r;
    return [[r, c]];
  });

  const remaining = n * n - n;
  let placed = 0;
  while (placed < remaining) {
    // pick a random region with non-empty frontier
    const ids = shuffle(
      frontiers.map((_, i) => i).filter((i) => frontiers[i].length > 0),
      rand,
    );
    if (ids.length === 0) {
      // fill any unassigned by nearest region (shouldn't happen often)
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (regions[r][c] === -1) {
            // find any neighbor
            const neigh = [
              [r - 1, c],
              [r + 1, c],
              [r, c - 1],
              [r, c + 1],
            ].filter(([nr, nc]) => nr >= 0 && nr < n && nc >= 0 && nc < n && regions[nr][nc] !== -1);
            if (neigh.length) {
              const [nr, nc] = neigh[Math.floor(rand() * neigh.length)];
              regions[r][c] = regions[nr][nc];
              placed++;
            }
          }
        }
      }
      break;
    }
    const rid = ids[0];
    const front = frontiers[rid];
    const idx = Math.floor(rand() * front.length);
    const [r, c] = front[idx];
    // try to expand from (r,c) to a random unassigned neighbor
    const neighbors = shuffle(
      [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ] as Array<[number, number]>,
      rand,
    );
    let expanded = false;
    for (const [nr, nc] of neighbors) {
      if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
      if (regions[nr][nc] !== -1) continue;
      regions[nr][nc] = rid;
      front.push([nr, nc]);
      placed++;
      expanded = true;
      break;
    }
    if (!expanded) {
      front.splice(idx, 1);
    }
  }
  return regions;
}

// Count solutions up to limit. Returns 0,1, or 2 (2 = "multiple").
export function countSolutions(n: number, regions: Regions, limit = 2): number {
  let count = 0;
  const colUsed = new Array(n).fill(false);
  const regUsed = new Array(n).fill(false);
  const placement: number[] = [];

  function bt(row: number): void {
    if (count >= limit) return;
    if (row === n) {
      count++;
      return;
    }
    for (let c = 0; c < n; c++) {
      if (colUsed[c]) continue;
      const rid = regions[row][c];
      if (regUsed[rid]) continue;
      if (row > 0) {
        const pc = placement[row - 1];
        if (Math.abs(pc - c) <= 1) continue;
      }
      colUsed[c] = true;
      regUsed[rid] = true;
      placement.push(c);
      bt(row + 1);
      placement.pop();
      colUsed[c] = false;
      regUsed[rid] = false;
      if (count >= limit) return;
    }
  }
  bt(0);
  return count;
}

export function generatePuzzle(size: number, seed: number): Puzzle {
  const rand = rng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const sol = generatePlacement(size, rand);
    if (!sol) continue;
    for (let rAttempt = 0; rAttempt < 8; rAttempt++) {
      const regions = generateRegions(size, sol, rand);
      const c = countSolutions(size, regions, 2);
      if (c === 1) {
        return { size, regions, solution: sol, seed };
      }
    }
  }
  // Fallback: simple diagonal regions
  const fallbackSize = size;
  const fr = generatePlacement(fallbackSize, rng(seed + 1))!;
  const regions = generateRegions(fallbackSize, fr, rng(seed + 2));
  return { size: fallbackSize, regions, solution: fr, seed };
}

export function checkBoardMistakes(board: Board, regions: Regions): boolean[][] {
  const n = board.length;
  const bad: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const rowCats: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
  const colCats: Array<Array<[number, number]>> = Array.from({ length: n }, () => []);
  const regCats: Map<number, Array<[number, number]>> = new Map();
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c] === "cat") {
        rowCats[r].push([r, c]);
        colCats[c].push([r, c]);
        const rid = regions[r][c];
        if (!regCats.has(rid)) regCats.set(rid, []);
        regCats.get(rid)!.push([r, c]);
      }
    }
  }
  const markBad = (cells: Array<[number, number]>) => {
    if (cells.length > 1) cells.forEach(([r, c]) => (bad[r][c] = true));
  };
  rowCats.forEach(markBad);
  colCats.forEach(markBad);
  regCats.forEach(markBad);
  // adjacency
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (board[r][c] !== "cat") continue;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nr = r + dr,
            nc = c + dc;
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
          if (board[nr][nc] === "cat") {
            bad[r][c] = true;
            bad[nr][nc] = true;
          }
        }
      }
    }
  }
  return bad;
}

export function isSolved(board: Board, solution: Solution): boolean {
  const n = solution.length;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const want = solution[r] === c;
      const have = board[r][c] === "cat";
      if (want !== have) return false;
    }
  }
  return true;
}

export function emptyBoard(n: number): Board {
  return Array.from({ length: n }, () => Array(n).fill("empty" as CellState));
}
