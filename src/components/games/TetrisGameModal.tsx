import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, RotateCw, Sparkles, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

const COLS = 10;
const ROWS = 20;

interface ShapeDef {
  id: string;
  color: string;
  matrix: number[][];
}

const TETROMINOES: ShapeDef[] = [
  { id: 'I', color: '#22d3ee', matrix: [[1, 1, 1, 1]] },
  {
    id: 'O',
    color: '#facc15',
    matrix: [
      [1, 1],
      [1, 1],
    ],
  },
  {
    id: 'T',
    color: '#a855f7',
    matrix: [
      [0, 1, 0],
      [1, 1, 1],
    ],
  },
  {
    id: 'S',
    color: '#4ade80',
    matrix: [
      [0, 1, 1],
      [1, 1, 0],
    ],
  },
  {
    id: 'Z',
    color: '#fb7185',
    matrix: [
      [1, 1, 0],
      [0, 1, 1],
    ],
  },
  {
    id: 'J',
    color: '#60a5fa',
    matrix: [
      [1, 0, 0],
      [1, 1, 1],
    ],
  },
  {
    id: 'L',
    color: '#fb923c',
    matrix: [
      [0, 0, 1],
      [1, 1, 1],
    ],
  },
];

interface HighScoreEntry {
  name: string;
  quip: string;
  score: number;
  isPlayer?: boolean;
}

const FUNNY_PARK_HIGHSCORES: HighScoreEntry[] = [
  { name: 'W. A. Mozart', quip: 'Eine kleine Blockmusik', score: 1850 },
  { name: 'Kaiserin Sisi', quip: 'Only lands T-Spins', score: 1320 },
  { name: 'Welsbach Taube', quip: 'Pecked Spacebar', score: 890 },
  { name: 'Kaffeehaus Ober', quip: 'Stacked 4 Melanges', score: 540 },
  { name: 'Hundezone Bello', quip: 'Good boy line clears', score: 260 },
];

function randomPiece(): ShapeDef {
  return TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)];
}

function rotateCW(m: number[][]): number[][] {
  const rows = m.length;
  const cols = m[0].length;
  const out: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[c][rows - 1 - r] = m[r][c];
    }
  }
  return out;
}

function createEmptyGrid(): (string | null)[][] {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function collides(grid: (string | null)[][], matrix: number[][], px: number, py: number): boolean {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue;
      const gx = px + c;
      const gy = py + r;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return true;
      if (gy >= 0 && grid[gy][gx]) return true;
    }
  }
  return false;
}

interface TetrisGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const TetrisGameModal: React.FC<TetrisGameModalProps> = ({ onClose, onAwardPoints }) => {
  const [grid, setGrid] = useState<(string | null)[][]>(createEmptyGrid);
  const [cur, setCur] = useState<{ def: ShapeDef; matrix: number[][]; x: number; y: number }>(() => {
    const def = randomPiece();
    return { def, matrix: def.matrix, x: 3, y: 0 };
  });
  const [nextDef, setNextDef] = useState<ShapeDef>(randomPiece);
  const [holdDef, setHoldDef] = useState<ShapeDef | null>(null);
  const [canHold, setCanHold] = useState(true);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const stateRef = useRef({ grid, cur, nextDef, holdDef, canHold, score, lines, gameOver });
  stateRef.current = { grid, cur, nextDef, holdDef, canHold, score, lines, gameOver };

  const level = Math.floor(lines / 6) + 1;

  const lockPiece = useCallback(
    (
      piece: { def: ShapeDef; matrix: number[][]; x: number; y: number },
      targetGrid: (string | null)[][],
      dropBonus = 0
    ) => {
      const merged = targetGrid.map((row) => [...row]);
      for (let r = 0; r < piece.matrix.length; r++) {
        for (let c = 0; c < piece.matrix[r].length; c++) {
          if (!piece.matrix[r][c]) continue;
          const gy = piece.y + r;
          const gx = piece.x + c;
          if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
            merged[gy][gx] = piece.def.color;
          }
        }
      }

      const kept = merged.filter((row) => row.some((cell) => cell === null));
      const cleared = ROWS - kept.length;
      while (kept.length < ROWS) kept.unshift(Array(COLS).fill(null));

      const linePts = cleared > 0 ? ([0, 80, 180, 340, 560][cleared] ?? cleared * 150) : 0;
      const totalAdd = linePts + dropBonus;

      if (cleared > 0) {
        parkAudio.playLineClear();
        setLines((l) => l + cleared);
        awardRef.current(
          linePts,
          `Tetris ${cleared} line${cleared > 1 ? 's' : ''} cleared!`,
          cleared >= 3
        );
      } else {
        parkAudio.playChessMove();
      }

      if (totalAdd > 0) {
        setScore((s) => {
          const ns = s + totalAdd;
          setBestScore((b) => Math.max(b, ns));
          return ns;
        });
      }

      const incoming = stateRef.current.nextDef;
      const nextOne = randomPiece();
      const spawnX = Math.floor((COLS - incoming.matrix[0].length) / 2);

      if (collides(kept, incoming.matrix, spawnX, 0)) {
        setGrid(kept);
        setGameOver(true);
        return;
      }

      setGrid(kept);
      setCur({ def: incoming, matrix: incoming.matrix, x: spawnX, y: 0 });
      setNextDef(nextOne);
      setCanHold(true);
    },
    []
  );

  const stepDown = useCallback(() => {
    const s = stateRef.current;
    if (s.gameOver) return;
    if (!collides(s.grid, s.cur.matrix, s.cur.x, s.cur.y + 1)) {
      setCur({ ...s.cur, y: s.cur.y + 1 });
    } else {
      lockPiece(s.cur, s.grid, 4);
    }
  }, [lockPiece]);

  const moveX = useCallback((dx: number) => {
    const s = stateRef.current;
    if (s.gameOver) return;
    if (!collides(s.grid, s.cur.matrix, s.cur.x + dx, s.cur.y)) {
      setCur({ ...s.cur, x: s.cur.x + dx });
    }
  }, []);

  const rotate = useCallback(() => {
    const s = stateRef.current;
    if (s.gameOver) return;
    const rotated = rotateCW(s.cur.matrix);
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collides(s.grid, rotated, s.cur.x + kick, s.cur.y)) {
        setCur({ ...s.cur, matrix: rotated, x: s.cur.x + kick });
        return;
      }
    }
  }, []);

  const hardDrop = useCallback(() => {
    const s = stateRef.current;
    if (s.gameOver) return;
    let ny = s.cur.y;
    while (!collides(s.grid, s.cur.matrix, s.cur.x, ny + 1)) {
      ny++;
    }
    const distance = Math.max(0, ny - s.cur.y);
    lockPiece({ ...s.cur, y: ny }, s.grid, 6 + distance * 2);
  }, [lockPiece]);

  const holdPiece = useCallback(() => {
    const s = stateRef.current;
    if (s.gameOver || !s.canHold) return;
    const active = s.cur.def;
    if (!s.holdDef) {
      const incoming = s.nextDef;
      setHoldDef(active);
      setCur({
        def: incoming,
        matrix: incoming.matrix,
        x: Math.floor((COLS - incoming.matrix[0].length) / 2),
        y: 0,
      });
      setNextDef(randomPiece());
    } else {
      const swap = s.holdDef;
      setHoldDef(active);
      setCur({
        def: swap,
        matrix: swap.matrix,
        x: Math.floor((COLS - swap.matrix[0].length) / 2),
        y: 0,
      });
    }
    setCanHold(false);
  }, []);

  const restart = () => {
    const first = randomPiece();
    setGrid(createEmptyGrid());
    setCur({ def: first, matrix: first.matrix, x: 3, y: 0 });
    setNextDef(randomPiece());
    setHoldDef(null);
    setCanHold(true);
    setScore(0);
    setLines(0);
    setGameOver(false);
  };

  // Automatic gravity tick — completely stable!
  useEffect(() => {
    if (gameOver) return;
    const ms = Math.max(115, 560 - (level - 1) * 52);
    const id = window.setInterval(stepDown, ms);
    return () => window.clearInterval(id);
  }, [level, gameOver, stepDown]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        moveX(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        moveX(1);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        stepDown();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        rotate();
      } else if (e.code === 'Space') {
        e.preventDefault();
        hardDrop();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        holdPiece();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [moveX, stepDown, rotate, hardDrop, holdPiece]);

  // Compute ghost drop Y
  let ghostY = cur.y;
  while (!collides(grid, cur.matrix, cur.x, ghostY + 1)) {
    ghostY++;
  }

  const playerHigh = Math.max(score, bestScore);
  const leaderboard = [
    ...FUNNY_PARK_HIGHSCORES,
    { name: 'You (Ranger)', quip: playerHigh >= 1000 ? 'Vienna Block Legend!' : 'Live run', score: playerHigh, isPlayer: true },
  ].sort((a, b) => b.score - a.score);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(640px,97vw)] rounded-xl border border-emerald-400/35 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Botanic Tetris · Park Arcade
              </h2>
              <p className="text-[11px] text-slate-400">
                Arrows / WASD Move &amp; Rotate · ↓ Soft Drop · Space Hard Drop · C Hold
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Tetris"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-center gap-4">
          {/* Playfield */}
          <div className="relative grid grid-cols-10 gap-[1px] rounded-lg border border-white/15 bg-[#192820] p-1 shrink-0">
            {Array.from({ length: ROWS }).map((_, r) =>
              Array.from({ length: COLS }).map((__, c) => {
                let color = grid[r][c];
                let isGhost = false;

                const pr = r - cur.y;
                const pc = c - cur.x;
                if (
                  pr >= 0 &&
                  pr < cur.matrix.length &&
                  pc >= 0 &&
                  pc < cur.matrix[0].length &&
                  cur.matrix[pr][pc]
                ) {
                  color = cur.def.color;
                } else {
                  const gr = r - ghostY;
                  if (
                    gr >= 0 &&
                    gr < cur.matrix.length &&
                    pc >= 0 &&
                    pc < cur.matrix[0].length &&
                    cur.matrix[gr][pc] &&
                    !color
                  ) {
                    isGhost = true;
                  }
                }

                return (
                  <div
                    key={`${r}-${c}`}
                    className="h-4 w-4 sm:h-[19px] sm:w-[19px] rounded-[2px]"
                    style={{
                      backgroundColor: color
                        ? color
                        : isGhost
                        ? 'rgba(255,255,255,0.16)'
                        : '#0b120e',
                      boxShadow: color ? 'inset 0 0 0 1px rgba(255,255,255,0.28)' : undefined,
                    }}
                  />
                );
              })
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-black/82 p-3 text-center">
                <Trophy className="h-7 w-7 text-amber-400 mb-1" />
                <div className="font-display text-base font-semibold text-white">Round Complete!</div>
                <div className="text-xs text-emerald-300 mb-3 tabular-nums">
                  {score} pts · {lines} lines
                </div>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={restart}
                  className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  Play Again
                </button>
              </div>
            )}
          </div>

          {/* Side stats + Funny Viennese Highscore List */}
          <div className="flex w-full sm:w-56 flex-col gap-2.5 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="font-mono text-base font-semibold text-amber-300 tabular-nums">
                  {score}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Lines {lines} · Lv {level}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
                <div className="mb-1 text-[11px] text-slate-400">Next</div>
                <div className="flex flex-col items-center gap-[2px] min-h-[34px] justify-center">
                  {nextDef.matrix.map((row, r) => (
                    <div key={r} className="flex gap-[2px]">
                      {row.map((cell, c) => (
                        <div
                          key={c}
                          className="h-3 w-3 rounded-[2px]"
                          style={{ backgroundColor: cell ? nextDef.color : 'transparent' }}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={holdPiece}
                className="rounded-lg border border-white/10 bg-[#142019] p-2 text-left hover:border-emerald-400/40"
              >
                <div className="mb-1 text-[11px] text-slate-400">Hold (C)</div>
                {holdDef ? (
                  <div className="flex flex-col items-center gap-[2px] min-h-[24px] justify-center">
                    {holdDef.matrix.map((row, r) => (
                      <div key={r} className="flex gap-[2px]">
                        {row.map((cell, c) => (
                          <div
                            key={c}
                            className="h-2.5 w-2.5 rounded-[2px]"
                            style={{ backgroundColor: cell ? holdDef.color : 'transparent' }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500">Empty</div>
                )}
              </button>

              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={restart}
                className="rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-2 font-medium text-slate-200 hover:bg-[#1f3126]"
              >
                Restart
              </button>
            </div>

            {/* Funny Park Leaderboard */}
            <div className="rounded-lg border border-amber-500/25 bg-[#131e18] p-2.5">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                <span>Park Pavilion Highscores</span>
              </div>
              <div className="space-y-1">
                {leaderboard.map((entry, idx) => (
                  <div
                    key={entry.name}
                    className={`flex items-center justify-between gap-2 rounded px-1.5 py-1 text-[11px] ${
                      entry.isPlayer
                        ? 'bg-emerald-900/60 border border-emerald-400/40 text-emerald-100'
                        : 'text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">
                        {idx + 1}. {entry.name}
                      </div>
                      <div className="text-[10px] text-slate-400 truncate">{entry.quip}</div>
                    </div>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums shrink-0">
                      {entry.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Touch / Click Arcade Buttons */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => moveX(-1)}
            className="rounded-lg border border-white/15 bg-[#16231b] p-2 text-slate-200 hover:bg-[#1f3126]"
            aria-label="Move Left"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={rotate}
            className="rounded-lg border border-white/15 bg-[#16231b] p-2 text-slate-200 hover:bg-[#1f3126]"
            aria-label="Rotate"
          >
            <RotateCw className="h-4 w-4" />
          </button>
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={stepDown}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-2 text-xs text-slate-200 hover:bg-[#1f3126]"
            aria-label="Soft Drop"
          >
            <ArrowDown className="h-4 w-4" />
            <span>Drop</span>
          </button>
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => moveX(1)}
            className="rounded-lg border border-white/15 bg-[#16231b] p-2 text-slate-200 hover:bg-[#1f3126]"
            aria-label="Move Right"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={hardDrop}
            className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Slam Drop (Space)
          </button>
        </div>
      </div>
    </div>
  );
};
