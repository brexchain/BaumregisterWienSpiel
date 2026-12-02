import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

const CANVAS_W = 340;
const CANVAS_H = 380;
const PADDLE_W = 78;
const PADDLE_H = 12;
const BALL_R = 6.5;
const COLS = 7;
const ROWS = 5;

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  color: string;
  pts: number;
}

const ROW_CONFIG = [
  { color: '#92400e', hp: 2, pts: 30 }, // Oak bark (2 hits)
  { color: '#fb7185', hp: 1, pts: 20 }, // Wild cherry
  { color: '#fb923c', hp: 1, pts: 15 }, // Wachau apricot
  { color: '#a3e635', hp: 1, pts: 12 }, // Linden leaf
  { color: '#34d399', hp: 1, pts: 10 }, // Park meadow
];

const RIVALS = [
  { name: 'Klara', target: 180 },
  { name: 'Lukas', target: 340 },
  { name: 'Meister Otto', target: 500 },
];

function createBricks(): Brick[] {
  const padX = 12;
  const gap = 5;
  const bw = (CANVAS_W - padX * 2 - gap * (COLS - 1)) / COLS;
  const bh = 18;
  const out: Brick[] = [];
  for (let r = 0; r < ROWS; r++) {
    const cfg = ROW_CONFIG[r];
    for (let c = 0; c < COLS; c++) {
      out.push({
        x: padX + c * (bw + gap),
        y: 34 + r * (bh + gap),
        w: bw,
        h: bh,
        hp: cfg.hp,
        color: cfg.color,
        pts: cfg.pts,
      });
    }
  }
  return out;
}

interface BreakoutGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const BreakoutGameModal: React.FC<BreakoutGameModalProps> = ({
  onClose,
  onAwardPoints,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');

  const stateRef = useRef({
    paddleX: (CANVAS_W - PADDLE_W) / 2,
    ballX: CANVAS_W / 2,
    ballY: CANVAS_H - 54,
    vx: 2.7,
    vy: -3.1,
    bricks: createBricks(),
    score: 0,
    lives: 3,
    moveLeft: false,
    moveRight: false,
    ended: false,
  });

  const awardedRef = useRef(false);

  const commitReward = useCallback(
    (finalScore: number, won: boolean) => {
      if (awardedRef.current || finalScore <= 0) return;
      awardedRef.current = true;
      const beaten = RIVALS.filter((r) => finalScore >= r.target).length;
      const pts = Math.max(20, Math.round(finalScore * 0.35) + (won ? 35 : 0));
      onAwardPoints(
        pts,
        `Chestnut Breaker (${finalScore} pts · ${beaten}/3 rivals)`,
        won || beaten >= 1
      );
    },
    [onAwardPoints]
  );

  const resetGame = useCallback(() => {
    awardedRef.current = false;
    stateRef.current = {
      paddleX: (CANVAS_W - PADDLE_W) / 2,
      ballX: CANVAS_W / 2,
      ballY: CANVAS_H - 54,
      vx: (Math.random() > 0.5 ? 1 : -1) * 2.7,
      vy: -3.1,
      bricks: createBricks(),
      score: 0,
      lives: 3,
      moveLeft: false,
      moveRight: false,
      ended: false,
    };
    setScore(0);
    setLives(3);
    setStatus('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stateRef.current.moveLeft = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') stateRef.current.moveRight = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') stateRef.current.moveLeft = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') stateRef.current.moveRight = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const st = stateRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');

      if (!st.ended) {
        if (st.moveLeft) st.paddleX = Math.max(8, st.paddleX - 5.2);
        if (st.moveRight) st.paddleX = Math.min(CANVAS_W - PADDLE_W - 8, st.paddleX + 5.2);

        st.ballX += st.vx;
        st.ballY += st.vy;

        if (st.ballX - BALL_R <= 0) {
          st.ballX = BALL_R;
          st.vx = Math.abs(st.vx);
          parkAudio.playArcadeBlip(false);
        } else if (st.ballX + BALL_R >= CANVAS_W) {
          st.ballX = CANVAS_W - BALL_R;
          st.vx = -Math.abs(st.vx);
          parkAudio.playArcadeBlip(false);
        }

        if (st.ballY - BALL_R <= 0) {
          st.ballY = BALL_R;
          st.vy = Math.abs(st.vy);
          parkAudio.playArcadeBlip(false);
        }

        // Paddle collision
        const paddleY = CANVAS_H - 28;
        if (
          st.vy > 0 &&
          st.ballY + BALL_R >= paddleY &&
          st.ballY - BALL_R <= paddleY + PADDLE_H &&
          st.ballX >= st.paddleX - 4 &&
          st.ballX <= st.paddleX + PADDLE_W + 4
        ) {
          const hitOffset = (st.ballX - (st.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2);
          st.vx = hitOffset * 4.2;
          st.vy = -Math.min(4.8, Math.abs(st.vy) * 1.02);
          st.ballY = paddleY - BALL_R;
          parkAudio.playPingPong(1.1);
        }

        // Brick collisions
        for (let i = 0; i < st.bricks.length; i++) {
          const b = st.bricks[i];
          if (b.hp <= 0) continue;
          if (
            st.ballX + BALL_R > b.x &&
            st.ballX - BALL_R < b.x + b.w &&
            st.ballY + BALL_R > b.y &&
            st.ballY - BALL_R < b.y + b.h
          ) {
            b.hp -= 1;
            st.vy = -st.vy;
            if (b.hp <= 0) {
              st.score += b.pts;
              setScore(st.score);
              parkAudio.playArcadeBlip(true);
            } else {
              parkAudio.playTileClack();
            }
            break;
          }
        }

        if (st.bricks.every((b) => b.hp <= 0)) {
          st.ended = true;
          setStatus('won');
          parkAudio.playArcadeWin();
          commitReward(st.score, true);
        } else if (st.ballY - BALL_R > CANVAS_H) {
          st.lives -= 1;
          setLives(st.lives);
          if (st.lives <= 0) {
            st.ended = true;
            setStatus('lost');
            parkAudio.playNpcBonk();
            commitReward(st.score, false);
          } else {
            parkAudio.playPlonk();
            st.ballX = st.paddleX + PADDLE_W / 2;
            st.ballY = CANVAS_H - 54;
            st.vx = (Math.random() > 0.5 ? 1 : -1) * 2.7;
            st.vy = -3.1;
          }
        }
      }

      if (ctx) {
        ctx.fillStyle = '#0d1812';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        for (const b of st.bricks) {
          if (b.hp <= 0) continue;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 4);
          ctx.fill();
          if (b.hp === 2) {
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        // Paddle
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.roundRect(st.paddleX, CANVAS_H - 28, PADDLE_W, PADDLE_H, 6);
        ctx.fill();

        // Chestnut ball
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(st.ballX, st.ballY, BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffedd5';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [commitReward]);

  const beatenCount = RIVALS.filter((r) => score >= r.target).length;
  const nextRival = RIVALS[Math.min(beatenCount, RIVALS.length - 1)];

  const movePaddleFromPointer = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const relX = ((clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
    stateRef.current.paddleX = Math.max(
      8,
      Math.min(CANVAS_W - PADDLE_W - 8, relX - PADDLE_W / 2)
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="w-[min(410px,96vw)] rounded-2xl border border-orange-500/40 bg-[#101712] p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h2 className="font-serif text-lg font-semibold text-orange-200">
              Chestnut Brick Breaker
            </h2>
            <p className="text-[11px] text-slate-400">
              Next Rival: {nextRival.name} · Target{' '}
              <span className="font-mono text-amber-300 tabular-nums">{nextRival.target}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              commitReward(score, status === 'won');
              onClose();
            }}
            aria-label="Close Chestnut Brick Breaker"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-orange-500/35 bg-orange-950/60 px-2.5 py-1 font-mono font-bold text-orange-200 tabular-nums">
              {score} pts
            </span>
            <span className="rounded-lg border border-emerald-500/35 bg-emerald-950/60 px-2 py-1 font-mono text-emerald-200 tabular-nums">
              Rivals: {beatenCount}/3
            </span>
          </div>
          <span className="rounded-lg border border-rose-500/35 bg-rose-950/60 px-2.5 py-1 font-mono font-semibold text-rose-200 tabular-nums">
            Lives: {lives}
          </span>
        </div>

        <div className="relative mt-2.5 flex justify-center">
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            onPointerDown={(e) => movePaddleFromPointer(e.clientX)}
            onPointerMove={(e) => {
              if (e.buttons > 0 || e.pointerType === 'touch') {
                movePaddleFromPointer(e.clientX);
              }
            }}
            style={{ touchAction: 'none' }}
            className="w-full max-w-[340px] rounded-xl border border-white/15"
          />

          {status !== 'playing' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-xl bg-[#0b120e]/92 p-4 text-center">
              <Trophy className="h-8 w-8 text-amber-300" />
              <div className="text-base font-bold text-white tabular-nums">
                {status === 'won' ? 'Orchard Cleared!' : 'Chestnut Dropped!'} · {score} pts
              </div>
              <div className="text-xs text-emerald-300">
                {beatenCount > 0
                  ? `Beat ${beatenCount}/3 park rivals!`
                  : 'Drag or tap arrows to bounce chestnuts!'}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetGame}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-white/20"
                >
                  <span>Back to Park</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Mobile Paddle Buttons */}
        <div className="mt-3 flex items-center justify-center gap-4">
          <button
            type="button"
            onPointerDown={() => {
              stateRef.current.moveLeft = true;
            }}
            onPointerUp={() => {
              stateRef.current.moveLeft = false;
            }}
            onPointerLeave={() => {
              stateRef.current.moveLeft = false;
            }}
            aria-label="Move Paddle Left"
            className="flex h-11 w-24 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-orange-600"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => {
              stateRef.current.moveRight = true;
            }}
            onPointerUp={() => {
              stateRef.current.moveRight = false;
            }}
            onPointerLeave={() => {
              stateRef.current.moveRight = false;
            }}
            aria-label="Move Paddle Right"
            className="flex h-11 w-24 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-orange-600"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
