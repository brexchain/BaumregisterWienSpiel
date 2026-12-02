import React, { useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

interface FallingItem {
  x: number;
  y: number;
  vy: number;
  kind: 'chestnut' | 'apple' | 'acorn' | 'poison' | 'cone';
  emoji: string;
  pts: number;
}

interface CatcherGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const CatcherGameModal: React.FC<CatcherGameModalProps> = ({ onClose, onAwardPoints }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(35);
  const [finished, setFinished] = useState(false);
  const [runId, setRunId] = useState(0);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let basketX = W / 2;
    const basketW = 74;
    const basketH = 22;
    const keys: Record<string, boolean> = {};
    let items: FallingItem[] = [];
    let spawnTimer = 0;
    let gameSec = 35;
    let curScore = 0;
    let curLives = 3;
    let done = false;
    let raf = 0;
    let lastTs = performance.now();

    const finishGame = () => {
      if (done) return;
      done = true;
      setFinished(true);
      if (curScore > 0) {
        parkAudio.playArcadeWin();
        awardRef.current(curScore, 'Maroni Stand Harvest!', curScore >= 180);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keys[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      basketX = Math.max(basketW / 2, Math.min(W - basketW / 2, relX));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);

    const loop = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      if (!done) {
        gameSec = Math.max(0, gameSec - dt);
        setTimeLeft(Math.ceil(gameSec));
        if (gameSec <= 0) {
          finishGame();
        }

        const dir =
          (keys['ArrowRight'] || keys['KeyD'] ? 1 : 0) -
          (keys['ArrowLeft'] || keys['KeyA'] ? 1 : 0);
        basketX = Math.max(basketW / 2, Math.min(W - basketW / 2, basketX + dir * 320 * dt));

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 0.42;
          const r = Math.random();
          let item: Omit<FallingItem, 'x' | 'y'>;
          if (r < 0.34) {
            item = { vy: 160 + Math.random() * 60, kind: 'chestnut', emoji: '🌰', pts: 15 };
          } else if (r < 0.58) {
            item = { vy: 175 + Math.random() * 65, kind: 'apple', emoji: '🍎', pts: 20 };
          } else if (r < 0.68) {
            item = { vy: 215 + Math.random() * 60, kind: 'acorn', emoji: '🌟', pts: 45 };
          } else if (r < 0.85) {
            item = { vy: 185 + Math.random() * 75, kind: 'poison', emoji: '☠️', pts: -1 };
          } else {
            item = { vy: 195 + Math.random() * 70, kind: 'cone', emoji: '🌲', pts: -1 };
          }
          items.push({
            ...item,
            x: 24 + Math.random() * (W - 48),
            y: -20,
          });
        }

        const kept: FallingItem[] = [];
        for (const it of items) {
          it.y += it.vy * dt;
          const caught =
            it.y >= H - 46 &&
            it.y <= H - 14 &&
            Math.abs(it.x - basketX) <= basketW * 0.54;
          if (caught) {
            if (it.pts > 0) {
              curScore += it.pts;
              setScore(curScore);
              parkAudio.playTokenPickup();
            } else {
              curLives -= 1;
              setLives(curLives);
              parkAudio.playHurt();
              if (curLives <= 0) {
                finishGame();
              }
            }
            continue;
          }
          if (it.y < H + 30) kept.push(it);
        }
        items = kept;
      }

      // Draw crisp park orchard canvas
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0f2419');
      grad.addColorStop(1, '#183623');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Ground lawn strip
      ctx.fillStyle = '#254e31';
      ctx.fillRect(0, H - 16, W, 16);

      // Basket
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(basketX - basketW / 2, H - 40, basketW, basketH, 6);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Items
      ctx.font = '24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const it of items) {
        ctx.fillText(it.emoji, it.x, it.y);
      }

      if (!done) {
        raf = requestAnimationFrame(loop);
      }
    };

    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
    };
  }, [runId]);

  const restart = () => {
    setScore(0);
    setLives(3);
    setTimeLeft(35);
    setFinished(false);
    setRunId((n) => n + 1);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(460px,96vw)] rounded-xl border border-amber-400/40 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Secret Maroni Stand · Fruit &amp; Chestnut Catcher
              </h2>
              <p className="text-[11px] text-slate-400">
                Move mouse or A/D — Catch 🌰🍎🌟 · Dodge ☠️🌲!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Catcher"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-mono font-semibold text-amber-300 tabular-nums">
            Harvest: {score} pts
          </span>
          <span className="flex items-center gap-1 text-rose-400">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`h-3.5 w-3.5 ${i < lives ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
              />
            ))}
          </span>
          <span className="font-mono text-emerald-300 tabular-nums">{timeLeft}s</span>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/15">
          <canvas
            ref={canvasRef}
            width={420}
            height={340}
            className="block w-full touch-none cursor-ew-resize"
          />
          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-4 text-center">
              <Trophy className="h-8 w-8 text-amber-400 mb-1" />
              <div className="font-display text-lg font-semibold text-white">
                Harvest Complete!
              </div>
              <div className="text-xs text-emerald-300 mb-3 tabular-nums">
                You harvested {score} Park Points!
              </div>
              <button
                onClick={restart}
                className="flex items-center gap-1.5 rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Play Again</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
