import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Grid3X3, RotateCcw, Sparkles, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';
import { getActiveChallenger, recordNpcMatchResult } from '../../services/gameChallengers';

type LineGameVariant = '3x3' | '4x4' | 'connect4';
type CellMark = 'X' | 'O' | null;

interface VariantConfig {
  id: LineGameVariant;
  label: string;
  rows: number;
  cols: number;
  winLen: number;
  gravity: boolean;
  rewardPts: number;
}

const VARIANTS: Record<LineGameVariant, VariantConfig> = {
  '3x3': {
    id: '3x3',
    label: '3×3 Classic',
    rows: 3,
    cols: 3,
    winLen: 3,
    gravity: false,
    rewardPts: 140,
  },
  '4x4': {
    id: '4x4',
    label: '4×4 Make-a-Line',
    rows: 4,
    cols: 4,
    winLen: 4,
    gravity: false,
    rewardPts: 165,
  },
  connect4: {
    id: 'connect4',
    label: 'Connect-4 Drop',
    rows: 6,
    cols: 7,
    winLen: 4,
    gravity: true,
    rewardPts: 195,
  },
};

function buildWinLines(rows: number, cols: number, winLen: number): number[][] {
  const lines: number[][] = [];
  const dirs = [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      for (const [dr, dc] of dirs) {
        const endR = r + dr * (winLen - 1);
        const endC = c + dc * (winLen - 1);
        if (endR < 0 || endR >= rows || endC < 0 || endC >= cols) continue;
        const line: number[] = [];
        for (let k = 0; k < winLen; k++) {
          line.push((r + dr * k) * cols + (c + dc * k));
        }
        lines.push(line);
      }
    }
  }
  return lines;
}

function checkWinner(
  board: CellMark[],
  lines: number[][]
): { winner: 'X' | 'O' | 'draw' | null; winCells: number[] } {
  for (const line of lines) {
    const first = board[line[0]];
    if (!first) continue;
    if (line.every((idx) => board[idx] === first)) {
      return { winner: first, winCells: line };
    }
  }
  if (board.every((c) => c !== null)) {
    return { winner: 'draw', winCells: [] };
  }
  return { winner: null, winCells: [] };
}

function getLegalMoves(board: CellMark[], cfg: VariantConfig): number[] {
  if (!cfg.gravity) {
    const out: number[] = [];
    for (let i = 0; i < board.length; i++) {
      if (board[i] === null) out.push(i);
    }
    return out;
  }
  const out: number[] = [];
  for (let c = 0; c < cfg.cols; c++) {
    for (let r = cfg.rows - 1; r >= 0; r--) {
      const idx = r * cfg.cols + c;
      if (board[idx] === null) {
        out.push(idx);
        break;
      }
    }
  }
  return out;
}

function scoreBoard(board: CellMark[], lines: number[][], cfg: VariantConfig): number {
  let score = 0;
  for (const line of lines) {
    let oCount = 0;
    let xCount = 0;
    for (const idx of line) {
      if (board[idx] === 'O') oCount++;
      else if (board[idx] === 'X') xCount++;
    }
    if (oCount > 0 && xCount > 0) continue;
    if (oCount === cfg.winLen) return 100000;
    if (xCount === cfg.winLen) return -100000;
    if (oCount > 0) score += Math.pow(6, oCount);
    if (xCount > 0) score -= Math.pow(6, xCount) * 1.12;
  }
  // Center column control bonus
  const midC = Math.floor(cfg.cols / 2);
  for (let r = 0; r < cfg.rows; r++) {
    const m = board[r * cfg.cols + midC];
    if (m === 'O') score += 4;
    else if (m === 'X') score -= 4;
  }
  return score;
}

function minimax(
  board: CellMark[],
  depth: number,
  maxing: boolean,
  alpha: number,
  beta: number,
  lines: number[][],
  cfg: VariantConfig
): number {
  const res = checkWinner(board, lines);
  if (res.winner === 'O') return 100000 + depth;
  if (res.winner === 'X') return -100000 - depth;
  if (res.winner === 'draw' || depth === 0) return scoreBoard(board, lines, cfg);

  const moves = getLegalMoves(board, cfg);
  if (maxing) {
    let best = -Infinity;
    for (const m of moves) {
      board[m] = 'O';
      const v = minimax(board, depth - 1, false, alpha, beta, lines, cfg);
      board[m] = null;
      if (v > best) best = v;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    board[m] = 'X';
    const v = minimax(board, depth - 1, true, alpha, beta, lines, cfg);
    board[m] = null;
    if (v < best) best = v;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

function chooseNpcMove(
  board: CellMark[],
  lines: number[][],
  cfg: VariantConfig,
  tier: 1 | 2 | 3 | 4
): number | null {
  const moves = getLegalMoves(board, cfg);
  if (moves.length === 0) return null;

  // Tier 1: mostly playful random, occasionally notices win
  if (tier === 1) {
    if (Math.random() < 0.45) {
      for (const m of moves) {
        board[m] = 'O';
        const win = checkWinner(board, lines).winner === 'O';
        board[m] = null;
        if (win) return m;
      }
    }
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Immediate win / block checks for Tier 2+
  for (const m of moves) {
    board[m] = 'O';
    const win = checkWinner(board, lines).winner === 'O';
    board[m] = null;
    if (win) return m;
  }
  for (const m of moves) {
    board[m] = 'X';
    const block = checkWinner(board, lines).winner === 'X';
    board[m] = null;
    if (block) return m;
  }

  if (tier === 2) {
    // 1-ply heuristic + tiny noise
    let bestM = moves[0];
    let bestS = -Infinity;
    for (const m of moves) {
      board[m] = 'O';
      const s = scoreBoard(board, lines, cfg) + (Math.random() - 0.5) * 14;
      board[m] = null;
      if (s > bestS) {
        bestS = s;
        bestM = m;
      }
    }
    return bestM;
  }

  const maxDepth =
    cfg.id === '3x3'
      ? tier === 4
        ? 8
        : 4
      : cfg.id === '4x4'
      ? tier === 4
        ? 4
        : 2
      : tier === 4
      ? 4
      : 2;

  let bestM = moves[0];
  let bestVal = -Infinity;
  const noise = tier === 3 ? 6 : 0;
  for (const m of moves) {
    board[m] = 'O';
    const val =
      minimax(board, maxDepth, false, -Infinity, Infinity, lines, cfg) +
      (Math.random() - 0.5) * noise;
    board[m] = null;
    if (val > bestVal) {
      bestVal = val;
      bestM = m;
    }
  }
  return bestM;
}

interface TicTacToeLineModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const TicTacToeLineModal: React.FC<TicTacToeLineModalProps> = ({
  onClose,
  onAwardPoints,
}) => {
  const [challengerInfo, setChallengerInfo] = useState(() => getActiveChallenger('tictactoe'));
  const [promotedBanner, setPromotedBanner] = useState<string | null>(null);

  const [variant, setVariant] = useState<LineGameVariant>('3x3');
  const cfg = VARIANTS[variant];
  const lines = React.useMemo(
    () => buildWinLines(cfg.rows, cfg.cols, cfg.winLen),
    [cfg.rows, cfg.cols, cfg.winLen]
  );

  const [board, setBoard] = useState<CellMark[]>(() => Array(cfg.rows * cfg.cols).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [winCells, setWinCells] = useState<number[]>([]);
  const [status, setStatus] = useState<string>('Your move (X) — make a line to win!');
  const [gameOver, setGameOver] = useState<boolean>(false);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const resetBoard = useCallback(
    (nextVar: LineGameVariant = variant) => {
      const c = VARIANTS[nextVar];
      setVariant(nextVar);
      setBoard(Array(c.rows * c.cols).fill(null));
      setTurn('X');
      setWinCells([]);
      setGameOver(false);
      setPromotedBanner(null);
      setStatus(`Your move (X) vs ${challengerInfo.challenger.name} — get ${c.winLen} in a line!`);
    },
    [variant, challengerInfo.challenger.name]
  );

  const resolveEnd = useCallback(
    (winner: 'X' | 'O' | 'draw', cells: number[]) => {
      setGameOver(true);
      setWinCells(cells);
      if (winner === 'X') {
        const res = recordNpcMatchResult('tictactoe', true);
        setChallengerInfo({
          progress: res.progress,
          challenger: res.challenger,
          winsToNext: res.winsToNext,
        });
        parkAudio.playArcadeWin();
        awardRef.current(
          cfg.rewardPts,
          `Won ${cfg.label} vs ${challengerInfo.challenger.name}!`,
          true
        );
        if (res.promoted) {
          setPromotedBanner(
            `New Challenger Arrived: ${res.challenger.name} (${res.challenger.skillLabel})!`
          );
        }
        setStatus(`Line complete! You beat ${challengerInfo.challenger.name}!`);
      } else if (winner === 'O') {
        const res = recordNpcMatchResult('tictactoe', false);
        setChallengerInfo({
          progress: res.progress,
          challenger: res.challenger,
          winsToNext: res.winsToNext,
        });
        setStatus(`${res.challenger.name} made the line! ${res.challenger.loseQuote}`);
      } else {
        setStatus(`Draw! Almost had ${challengerInfo.challenger.name} — try again!`);
      }
    },
    [cfg.label, cfg.rewardPts, challengerInfo.challenger.name]
  );

  const handleCellClick = (r: number, c: number) => {
    if (turn !== 'X' || gameOver) return;
    let targetIdx = r * cfg.cols + c;
    if (cfg.gravity) {
      // Drop token into lowest empty row of column c
      let found = -1;
      for (let rr = cfg.rows - 1; rr >= 0; rr--) {
        const idx = rr * cfg.cols + c;
        if (board[idx] === null) {
          found = idx;
          break;
        }
      }
      if (found === -1) return;
      targetIdx = found;
    } else if (board[targetIdx] !== null) {
      return;
    }

    const next = [...board];
    next[targetIdx] = 'X';
    parkAudio.playChessMove();
    setBoard(next);

    const check = checkWinner(next, lines);
    if (check.winner) {
      resolveEnd(check.winner, check.winCells);
      return;
    }
    setTurn('O');
    setStatus(`${challengerInfo.challenger.name} is plotting a line…`);
  };

  useEffect(() => {
    if (turn !== 'O' || gameOver) return;
    const tier = challengerInfo.challenger.tier;
    const timer = window.setTimeout(() => {
      const work = [...board];
      const move = chooseNpcMove(work, lines, cfg, tier);
      if (move === null) {
        resolveEnd('draw', []);
        return;
      }
      work[move] = 'O';
      parkAudio.playChessMove();
      setBoard(work);

      const check = checkWinner(work, lines);
      if (check.winner) {
        resolveEnd(check.winner, check.winCells);
        return;
      }
      setTurn('X');
      setStatus(`Your move (X) — get ${cfg.winLen} in a row!`);
    }, 360);
    return () => window.clearTimeout(timer);
  }, [turn, gameOver, board, lines, cfg, challengerInfo.challenger.tier, resolveEnd]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-[min(500px,96vw)] max-h-[94dvh] overflow-y-auto rounded-xl border border-sky-400/35 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="mb-2.5 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold text-white shadow"
              style={{ backgroundColor: challengerInfo.challenger.badgeBg }}
            >
              {challengerInfo.challenger.badgeText}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display text-base font-semibold text-white">
                  3×3 &amp; Line Master · vs {challengerInfo.challenger.name}
                </h2>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-sky-200">
                  {challengerInfo.challenger.skillLabel}
                </span>
              </div>
              <p className="text-[11px] text-sky-200/90">{status}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3x3 & Line game"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#16231b] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Streak & Challenger Intro */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#142019] px-3 py-1.5 text-[11px]">
          <span className="text-slate-300">{challengerInfo.challenger.title}</span>
          <span className="font-mono text-emerald-300">
            {challengerInfo.challenger.tier >= 4
              ? `Final Boss · ${challengerInfo.progress.totalWins} wins`
              : `Streak ${challengerInfo.progress.winStreak}/2 to next challenger`}
          </span>
        </div>

        {promotedBanner && (
          <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-amber-400/60 bg-amber-950/90 px-3 py-2 text-xs font-semibold text-amber-200">
            <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
            <span>{promotedBanner}</span>
          </div>
        )}

        {/* Mode Switcher */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#16231b] p-1">
            {(['3x3', '4x4', 'connect4'] as LineGameVariant[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => resetBoard(v)}
                className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-semibold ${
                  variant === v
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {VARIANTS[v].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => resetBoard(variant)}
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>

        {/* Grid */}
        <div
          className={`mx-auto grid gap-1.5 rounded-xl border-2 p-2.5 shadow-inner select-none ${
            variant === 'connect4'
              ? 'max-w-[410px] border-sky-600/70 bg-[#123254]'
              : 'max-w-[340px] border-emerald-600/60 bg-[#15241b]'
          }`}
          style={{
            gridTemplateColumns: `repeat(${cfg.cols}, minmax(0, 1fr))`,
          }}
        >
          {board.map((cell, idx) => {
            const r = Math.floor(idx / cfg.cols);
            const c = idx % cfg.cols;
            const isWin = winCells.includes(idx);

            if (cfg.gravity) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleCellClick(r, c)}
                  className={`flex aspect-square items-center justify-center rounded-full border-2 transition-transform active:scale-95 ${
                    isWin
                      ? 'border-amber-300 ring-2 ring-amber-400 scale-105'
                      : 'border-sky-900/80'
                  } ${
                    cell === 'X'
                      ? 'bg-emerald-400 shadow-[inset_0_-3px_0_rgba(6,78,59,0.5)]'
                      : cell === 'O'
                      ? 'bg-rose-500 shadow-[inset_0_-3px_0_rgba(136,19,55,0.5)]'
                      : 'bg-[#09182b] hover:bg-[#112845]'
                  }`}
                />
              );
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleCellClick(r, c)}
                className={`flex aspect-square items-center justify-center rounded-xl border font-display text-2xl sm:text-3xl font-bold transition-all active:scale-95 ${
                  isWin
                    ? 'border-amber-300 bg-amber-500/30 ring-2 ring-amber-400'
                    : 'border-white/15 bg-[#1b2e23] hover:bg-[#22392c]'
                } ${
                  cell === 'X'
                    ? 'text-emerald-300'
                    : cell === 'O'
                    ? 'text-rose-400'
                    : 'text-transparent'
                }`}
              >
                {cell || '.'}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
          <span>Win reward: +{cfg.rewardPts} Park Points &amp; +1 Dog Treat</span>
          <span className="flex items-center gap-1 text-amber-300">
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>2 wins in a row unlocks stronger NPC</span>
          </span>
        </div>
      </div>
    </div>
  );
};
