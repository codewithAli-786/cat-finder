// Level configuration & progress persistence.

export interface ChapterDef {
  name: string;
  emoji: string;
  start: number;
  end: number;
  size: (level: number) => number;
}

export const CHAPTERS: ChapterDef[] = [
  { name: "Beginner", emoji: "🐾", start: 1, end: 100, size: () => 5 },
  { name: "Easy", emoji: "🧶", start: 101, end: 300, size: () => 6 },
  { name: "Medium", emoji: "🐟", start: 301, end: 600, size: () => 7 },
  { name: "Hard", emoji: "🌙", start: 601, end: 900, size: () => 8 },
  { name: "Expert", emoji: "👑", start: 901, end: 1000, size: (l) => (l > 970 ? 10 : 9) },
];

export const TOTAL_LEVELS = 1000;

export function chapterFor(level: number): ChapterDef {
  return CHAPTERS.find((c) => level >= c.start && level <= c.end) ?? CHAPTERS[0];
}

export function sizeFor(level: number): number {
  return chapterFor(level).size(level);
}

export function seedFor(level: number): number {
  // deterministic seed per level
  return 0x9e3779b1 ^ (level * 2654435761);
}

// ---- Progress storage ----
export interface LevelResult {
  stars: number; // 0..3
  bestTimeMs?: number;
  completed: boolean;
}

export interface PlayerProgress {
  results: Record<number, LevelResult>;
  coins: number;
  xp: number;
  unlockedSkins: string[];
  activeSkin: string;
  darkMode: boolean;
  sound: boolean;
}

const KEY = "catfinder.progress.v1";

export const DEFAULT_PROGRESS: PlayerProgress = {
  results: {},
  coins: 50,
  xp: 0,
  unlockedSkins: ["calico"],
  activeSkin: "calico",
  darkMode: false,
  sound: true,
};

export function loadProgress(): PlayerProgress {
  if (typeof window === "undefined") return DEFAULT_PROGRESS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_PROGRESS;
    return { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(p: PlayerProgress) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(p));
}

export function highestUnlocked(p: PlayerProgress): number {
  let max = 1;
  for (const k of Object.keys(p.results)) {
    const n = Number(k);
    if (p.results[n]?.completed && n + 1 > max) max = n + 1;
  }
  return Math.min(max, TOTAL_LEVELS);
}

export function computeStars(mistakes: number, hintsUsed: number): number {
  if (mistakes === 0 && hintsUsed === 0) return 3;
  if (mistakes + hintsUsed <= 2) return 2;
  return 1;
}

// Cat skins catalog
export interface CatSkin {
  id: string;
  name: string;
  emoji: string;
  unlockLevel: number;
  price?: number;
}

export const SKINS: CatSkin[] = [
  { id: "calico", name: "Calico", emoji: "🐱", unlockLevel: 1 },
  { id: "tabby", name: "Tabby", emoji: "😺", unlockLevel: 50 },
  { id: "black", name: "Midnight", emoji: "🐈‍⬛", unlockLevel: 100 },
  { id: "tiger", name: "Tiger", emoji: "🐯", unlockLevel: 150 },
  { id: "lion", name: "Lion", emoji: "🦁", unlockLevel: 250 },
  { id: "panda", name: "Panda Cat", emoji: "🐼", unlockLevel: 400, price: 200 },
  { id: "fox", name: "Fox Cat", emoji: "🦊", unlockLevel: 600, price: 300 },
  { id: "ghost", name: "Ghost Cat", emoji: "👻", unlockLevel: 800, price: 500 },
  { id: "crown", name: "Royal Cat", emoji: "👑", unlockLevel: 1000, price: 1000 },
];
