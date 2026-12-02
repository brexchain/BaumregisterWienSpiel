import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

const GRID_SIZE = 16;

type Dir = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type FruitKind = 'apple' | 'cherry' | 'apricot' | 'acorn';

interface Point {
  x: number;
  y: number;
}

interface FoodItem {
  x: number;
  y: number;
  kind: FruitKind;
  ticksLeft?: number;
}

interface RivalLevel {
  name: string;
  title: string;
  targetScore: number;
}

const RIVAL_LEVELS: RivalLevel[] = [
  { name: 'Mila', title: 'Meadow Jogger', targetScore: 80 },
  { name: 'Tobias', title: 'Orchard Scout', targetScore: 160 },
  { name: 'Chef Enzo', title: 'Prater Confectioner', targetScore: 260 },
];

const FRUIT_META: Record<
  FruitKind,
  { label: string; points: number; bg: string; ring: string; dot: string }
> = {
  apple: {
    label: 'Apple',
    points: 10,
    bg: 'bg-rose-500',
    ring: 'border-rose-200',
    dot: 'bg-emerald-300',
  },
  cherry: {
    label: 'Cherry',
    points: 15,
    bg: 'bg-red-500',
    ring: 'border-pink-200',
    dot: 'bg-lime-300',
  },
  apricot: {
    label: 'Apricot',
    points: 20,
    bg: 'bg-amber-500',
    ring: 'border-amber-200',
    dot: 'bg-emerald-300',
  },
  acorn: {
    label: 'Golden Acorn',
    points: 40,
    bg: 'bg-yellow-400',
    ring: 'border-yellow-100',
    dot: 'bg-amber-800',
  },
};

function spawnFood(occupied: Point[], forceAcorn = false): FoodItem {
  const free: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!occupied.some((p) => p.x === x && p.y === y)) {
        free.push({ x, y });
      }
    }
  }
  const pick = free[Math.floor(Math.random() * Math.max(1, free.length))] ?? { x: 8, y: 8 };
  if (forceAcorn) {
    return { x: pick.x, y: pick.y, kind: 'acorn', ticksLeft: 36 };
  }
  const kinds: FruitKind[] = ['apple', 'cherry', 'apricot'];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  return { x: pick.x, y: pick.y, kind };
}

const OPPOSITE: Record<Dir, Dir> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

interface SnakeGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const SnakeGameModal: React.FC<SnakeGameModalProps> = ({ onClose, onAwardPoints }) => {
  const initialSnake: Point[] = [
    { x: 7, y: 8 },
    { x: 6, y: 8 },
    { x: 5, y: 8 },
  ];

  const [snake, setSnake] = useState<Point[]>(initialSnake);
  const [food, setFood] = useState<FoodItem>(() => spawnFood(initialSnake));
  const [bonusAcorn, setBonusAcorn] = useState<FoodItem | null>(null);
  const [score, setScore] = useState(0);
  const [fruitsEaten, setFruitsEaten] = useState(0);
  const [rivalIdx, setRivalIdx] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [statusLine, setStatusLine] = useState('Collect orchard fruits & beat park rivals!');

  const dirRef = useRef<Dir>('RIGHT');
  const nextDirRef = useRef<Dir>('RIGHT');
  const awardedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentRival = RIVAL_LEVELS[Math.min(rivalIdx, RIVAL_LEVELS.length - 1)];

  const commitPoints = useCallback(
    (finalScore: number, beatenCount: number) => {
      if (awardedRef.current || finalScore <= 0) return;
      awardedRef.current = true;
      const parkPts = Math.max(15, Math.round(finalScore * 0.45));
      const bonusTreat = beatenCount >= 1;
      onAwardPoints(
        parkPts,
        `Fruit Snake (${finalScore} pts · ${beatenCount} rival${beatenCount === 1 ? '' : 's'} beaten)`,
        bonusTreat
      );
    },
    [onAwardPoints]
  );

  const resetGame = useCallback(
    (advanceRival = false) => {
      const start: Point[] = [
        { x: 7, y: 8 },
        { x: 6, y: 8 },
        { x: 5, y: 8 },
      ];
      dirRef.current = 'RIGHT';
      nextDirRef.current = 'RIGHT';
      awardedRef.current = false;
      setSnake(start);
      setFood(spawnFood(start));
      setBonusAcorn(null);
      setScore(0);
      setFruitsEaten(0);
      setGameOver(false);
      setPaused(false);
      if (advanceRival) {
        setRivalIdx((i) => Math.min(RIVAL_LEVELS.length - 1, i + 1));
      }
      setStatusLine('Fresh meadow run! Watch your tail.');
    },
    []
  );

  const queueDirection = useCallback((d: Dir) => {
    if (OPPOSITE[dirRef.current] === d) return;
    nextDirRef.current = d;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        queueDirection('UP');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        queueDirection('DOWN');
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        queueDirection('LEFT');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        queueDirection('RIGHT');
      } else if (e.code === 'Space') {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDirection]);

  useEffect(() => {
    if (gameOver || paused) return;
    const speedMs = Math.max(92, 165 - Math.floor(fruitsEaten * 3.5));

    const timer = window.setInterval(() => {
      setSnake((prevSnake) => {
        const dir = nextDirRef.current;
        dirRef.current = dir;
        const head = prevSnake[0];
        const nx = head.x + (dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0);
        const ny = head.y + (dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0);

        const hitsWall = nx < 0 || nx >= GRID_SIZE || ny < 0 || ny >= GRID_SIZE;
        const ateMain = nx === food.x && ny === food.y;
        const ateAcorn = bonusAcorn !== null && nx === bonusAcorn.x && ny === bonusAcorn.y;
        const bodyToCheck = ateMain || ateAcorn ? prevSnake : prevSnake.slice(0, -1);
        const hitsSelf = bodyToCheck.some((p) => p.x === nx && p.y === ny);

        if (hitsWall || hitsSelf) {
          parkAudio.playNpcBonk();
          setGameOver(true);
          const beaten = RIVAL_LEVELS.filter((r) => score >= r.targetScore).length;
          setStatusLine(
            beaten > 0
              ? `Out! Beat ${beaten} park rival${beaten > 1 ? 's' : ''} with ${score} pts!`
              : `Bonk! Scored ${score} pts in the meadow.`
          );
          commitPoints(score, beaten);
          return prevSnake;
        }

        const nextHead = { x: nx, y: ny };
        const grown = ateMain || ateAcorn;
        const nextSnake = grown ? [nextHead, ...prevSnake] : [nextHead, ...prevSnake.slice(0, -1)];

        if (ateMain || ateAcorn) {
          const gained = ateAcorn ? FRUIT_META.acorn.points : FRUIT_META[food.kind].points;
          const nextScore = score + gained;
          const nextEaten = fruitsEaten + 1;
          setScore(nextScore);
          setFruitsEaten(nextEaten);

          const prevBeaten = RIVAL_LEVELS.filter((r) => score >= r.targetScore).length;
          const nowBeaten = RIVAL_LEVELS.filter((r) => nextScore >= r.targetScore).length;
          if (nowBeaten > prevBeaten) {
            parkAudio.playArcadeWin();
            setRivalIdx(Math.min(RIVAL_LEVELS.length - 1, nowBeaten));
            setStatusLine(`Passed ${RIVAL_LEVELS[nowBeaten - 1].name}! Next rival unlocked!`);
          } else {
            parkAudio.playArcadeBlip(!ateAcorn);
            if (ateAcorn) {
              setStatusLine('Golden Acorn! +40 pts!');
            } else {
              setStatusLine(`${FRUIT_META[food.kind].label} +${gained} pts`);
            }
          }

          if (ateMain) {
            const occupied = bonusAcorn ? [...nextSnake, bonusAcorn] : nextSnake;
            setFood(spawnFood(occupied));
            if (!bonusAcorn && nextEaten % 4 === 0) {
              setBonusAcorn(spawnFood(nextSnake, true));
            }
          }
          if (ateAcorn) {
            setBonusAcorn(null);
          }
        } else if (bonusAcorn) {
          const left = (bonusAcorn.ticksLeft ?? 1) - 1;
          if (left <= 0) setBonusAcorn(null);
          else setBonusAcorn({ ...bonusAcorn, ticksLeft: left });
        }

        return nextSnake;
      });
    }, speedMs);

    return () => window.clearInterval(timer);
  }, [bonusAcorn, commitPoints, food, fruitsEaten, gameOver, paused, score]);

  const beatenCount = RIVAL_LEVELS.filter((r) => score >= r.targetScore).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="w-[min(420px,96vw)] rounded-2xl border border-emerald-500/40 bg-[#0d1611] p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h2 className="font-serif text-lg font-semibold text-emerald-200">
              Orchard Fruit Snake
            </h2>
            <p className="text-[11px] text-slate-400">
              Rival {Math.min(rivalIdx + 1, 3)}/3: {currentRival.name} ({currentRival.title}) · Target{' '}
              <span className="font-mono text-amber-300 tabular-nums">{currentRival.targetScore}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              commitPoints(score, beatenCount);
              onClose();
            }}
            aria-label="Close Fruit Snake"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/60 px-2.5 py-1 font-mono font-bold text-emerald-200 tabular-nums">
              Score: {score}
            </div>
            <div className="rounded-lg border border-amber-500/30 bg-amber-950/60 px-2.5 py-1 font-mono text-amber-200 tabular-nums">
              Rivals: {beatenCount}/3
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="min-h-[36px] rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-white/10"
          >
            {paused ? 'Resume' : 'Pause'}
          </button>
        </div>

        <p className="mt-1.5 text-[11px] text-emerald-300/90">{statusLine}</p>

        {/* 16x16 Meadow Grid */}
        <div
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.hypot(dx, dy) < 18) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              queueDirection(dx > 0 ? 'RIGHT' : 'LEFT');
            } else {
              queueDirection(dy > 0 ? 'DOWN' : 'UP');
            }
          }}
          className="relative mx-auto mt-2.5 grid aspect-square w-full max-w-[300px] grid-cols-16 grid-rows-16 gap-[1px] rounded-xl border border-emerald-500/35 bg-[#122017] p-1 select-none"
        >
          {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, idx) => {
            const x = idx % GRID_SIZE;
            const y = Math.floor(idx / GRID_SIZE);
            const segIdx = snake.findIndex((p) => p.x === x && p.y === y);
            const isHead = segIdx === 0;
            const isBody = segIdx > 0;
            const isMainFood = food.x === x && food.y === y;
            const isAcorn = bonusAcorn !== null && bonusAcorn.x === x && bonusAcorn.y === y;

            return (
              <div
                key={idx}
                className={`flex items-center justify-center rounded-[3px] ${
                  isHead
                    ? 'bg-emerald-300'
                    : isBody
                    ? 'bg-emerald-500/85'
                    : (x + y) % 2 === 0
                    ? 'bg-[#17291d]'
                    : 'bg-[#132318]'
                }`}
              >
                {isMainFood && (
                  <span
                    className={`h-3 w-3 rounded-full border ${FRUIT_META[food.kind].bg} ${
                      FRUIT_META[food.kind].ring
                    }`}
                  />
                )}
                {isAcorn && (
                  <span className="h-3.5 w-3.5 rounded-full border border-yellow-100 bg-yellow-400 animate-pulse" />
                )}
              </div>
            );
          })}

          {(gameOver || paused) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-xl bg-[#0a110d]/90 p-4 text-center">
              {gameOver ? (
                <>
                  <Trophy className="h-7 w-7 text-amber-300" />
                  <div className="text-base font-bold text-white tabular-nums">
                    Final Score: {score}
                  </div>
                  <div className="text-xs text-emerald-300">
                    {beatenCount > 0
                      ? `Beat ${beatenCount} park rival${beatenCount > 1 ? 's' : ''}!`
                      : 'Keep munching apples & apricots!'}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => resetGame(false)}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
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
                </>
              ) : (
                <>
                  <Sparkles className="h-6 w-6 text-emerald-300" />
                  <div className="text-sm font-semibold text-white">Game Paused</div>
                  <button
                    type="button"
                    onClick={() => setPaused(false)}
                    className="min-h-[44px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Resume
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Mobile D-Pad */}
        <div className="mt-3 flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => queueDirection('UP')}
            aria-label="Snake Up"
            className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-emerald-700"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => queueDirection('LEFT')}
              aria-label="Snake Left"
              className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-emerald-700"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => queueDirection('DOWN')}
              aria-label="Snake Down"
              className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-emerald-700"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => queueDirection('RIGHT')}
              aria-label="Snake Right"
              className="flex h-11 w-14 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-slate-100 active:bg-emerald-700"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
