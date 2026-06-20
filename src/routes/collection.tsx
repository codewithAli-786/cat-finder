import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { loadProgress, saveProgress, SKINS, type PlayerProgress } from "@/lib/levels";

export const Route = createFileRoute("/collection")({
  head: () => ({
    meta: [
      { title: "Collection · Cat Finder" },
      { name: "description", content: "Browse and equip cat skins." },
    ],
  }),
  component: Collection,
});

function Collection() {
  const [p, setP] = useState<PlayerProgress | null>(null);
  useEffect(() => setP(loadProgress()), []);
  if (!p) return null;

  const equip = (id: string) => {
    const np = { ...p, activeSkin: id };
    saveProgress(np);
    setP(np);
  };
  const buy = (id: string, price: number) => {
    if (p.coins < price) return;
    const np = {
      ...p,
      coins: p.coins - price,
      unlockedSkins: [...p.unlockedSkins, id],
      activeSkin: id,
    };
    saveProgress(np);
    setP(np);
  };

  return (
    <div className="min-h-screen paw-bg max-w-md mx-auto px-4 pt-6 pb-10">
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" className="rounded-full bg-card border border-border w-10 h-10 flex items-center justify-center">
          ←
        </Link>
        <h1 className="text-2xl font-bold flex-1">Collection</h1>
        <span className="text-sm font-medium">🪙 {p.coins}</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {SKINS.map((s) => {
          const owned = p.unlockedSkins.includes(s.id);
          const active = p.activeSkin === s.id;
          const canBuy = s.price && p.coins >= s.price;
          return (
            <div
              key={s.id}
              className={`rounded-3xl border bg-card p-4 text-center shadow-cell ${
                active ? "border-primary ring-2 ring-primary/30" : "border-border"
              }`}
            >
              <div className="text-5xl mb-2">{s.emoji}</div>
              <div className="font-semibold">{s.name}</div>
              <div className="text-xs text-muted-foreground mb-3">
                {owned ? "Unlocked" : `Unlocks at Lv ${s.unlockLevel}`}
              </div>
              {owned ? (
                <button
                  onClick={() => equip(s.id)}
                  disabled={active}
                  className="w-full rounded-xl bg-primary text-primary-foreground py-2 text-sm font-medium disabled:opacity-60"
                >
                  {active ? "Equipped" : "Equip"}
                </button>
              ) : s.price ? (
                <button
                  onClick={() => buy(s.id, s.price!)}
                  disabled={!canBuy}
                  className="w-full rounded-xl bg-secondary text-secondary-foreground py-2 text-sm font-medium disabled:opacity-50"
                >
                  Buy 🪙 {s.price}
                </button>
              ) : (
                <div className="text-xs text-muted-foreground">🔒 Locked</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
