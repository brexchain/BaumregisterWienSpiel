import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, Flag, Grid3X3, Lightbulb, RotateCcw, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

interface SudokuPuzzle {
  size: 4 | 9;
  boxR: number;
  boxC: number;
  solution: number[][];
  given: boolean[][];
  board: number[][];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateSudoku(size: 4 | 9): SudokuPuzzle {
  const boxR = size === 4 ? 2 : 3;
  const boxC = size === 4 ? 2 : 3;
  const nums = shuffle(Array.from({ length: size }, (_, i) => i + 1));

  const pattern = (r: number, c: number) =>
    (boxR * (r % boxR) + Math.floor(r / boxR) + c) % size;

  const rBase = Array.from({ length: boxR }, (_, i) => i);
  const rowOrder = shuffle(rBase).flatMap((g) => shuffle(rBase).map((r) => g * boxR + r));
  const colOrder = shuffle(rBase).flatMap((g) => shuffle(rBase).map((c) => g * boxC + c));

  const solution: number[][] = rowOrder.map((r) => colOrder.map((c) => nums[pattern(r, c)]));
  const keepRatio = size === 4 ? 0.52 : 0.44;
  const given: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
  const board: number[][] = Array.from({ length: size }, () => Array(size).fill(0));

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (Math.random() < keepRatio) {
        given[r][c] = true;
        board[r][c] = solution[r][c];
      }
    }
  }

  return { size, boxR, boxC, solution, given, board };
}

interface SudokuGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const SudokuGameModal: React.FC<SudokuGameModalProps> = ({ onClose, onAwardPoints }) => {
  const [mode, setMode] = useState<4 | 9>(4);
  const [puzzle, setPuzzle] = useState<SudokuPuzzle>(() => generateSudoku(4));
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [hintsLeft, setHintsLeft] = useState(3);
  const [seconds, setSeconds] = useState(0);
  const [solved, setSolved] = useState(false);
  const [surrendered, setSurrendered] = useState(false);
  const [checkResult, setCheckResult] = useState<{ wrongKeys: Set<string>; message: string } | null>(
    null
  );

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const startNew = (newSize: 4 | 9) => {
    setMode(newSize);
    setPuzzle(generateSudoku(newSize));
    setSelected(null);
    setHintsLeft(3);
    setSeconds(0);
    setSolved(false);
    setSurrendered(false);
    setCheckResult(null);
  };

  useEffect(() => {
    if (solved || surrendered) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [solved, surrendered]);

  const hasConflict = (board: number[][], r: number, c: number, val: number): boolean => {
    if (val === 0) return false;
    for (let i = 0; i < puzzle.size; i++) {
      if (i !== c && board[r][i] === val) return true;
      if (i !== r && board[i][c] === val) return true;
    }
    const br = Math.floor(r / puzzle.boxR) * puzzle.boxR;
    const bc = Math.floor(c / puzzle.boxC) * puzzle.boxC;
    for (let rr = br; rr < br + puzzle.boxR; rr++) {
      for (let cc = bc; cc < bc + puzzle.boxC; cc++) {
        if ((rr !== r || cc !== c) && board[rr][cc] === val) return true;
      }
    }
    return false;
  };

  const setCellValue = (val: number) => {
    if (!selected || solved || surrendered) return;
    const [r, c] = selected;
    if (puzzle.given[r][c]) return;

    const nextBoard = puzzle.board.map((row) => [...row]);
    nextBoard[r][c] = val;
    setCheckResult(null);
    parkAudio.playChessMove();

    let allCorrect = true;
    for (let rr = 0; rr < puzzle.size; rr++) {
      for (let cc = 0; cc < puzzle.size; cc++) {
        if (nextBoard[rr][cc] === 0 || hasConflict(nextBoard, rr, cc, nextBoard[rr][cc])) {
          allCorrect = false;
        }
      }
    }

    setPuzzle({ ...puzzle, board: nextBoard });
    if (allCorrect) {
      setSolved(true);
      parkAudio.playArcadeWin();
      const pts = puzzle.size === 9 ? 220 : 120;
      awardRef.current(pts, `Solved ${puzzle.size}×${puzzle.size} Park Sudoku!`, true);
    }
  };

  const handleCheckBoard = () => {
    if (solved || surrendered) return;
    const wrong = new Set<string>();
    let filledCount = 0;
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (puzzle.given[r][c]) continue;
        const val = puzzle.board[r][c];
        if (val !== 0) {
          filledCount++;
          if (val !== puzzle.solution[r][c]) {
            wrong.add(`${r}-${c}`);
          }
        }
      }
    }
    if (wrong.size > 0) {
      parkAudio.playHurt();
      setCheckResult({
        wrongKeys: wrong,
        message: `${wrong.size} incorrect number${wrong.size > 1 ? 's' : ''} highlighted in red.`,
      });
    } else if (filledCount === 0) {
      setCheckResult({
        wrongKeys: wrong,
        message: 'Fill in a few numbers first, then tap Check!',
      });
    } else {
      parkAudio.playForage();
      setCheckResult({
        wrongKeys: wrong,
        message: `All ${filledCount} entered numbers are 100% correct so far!`,
      });
    }
  };

  const handleSurrender = () => {
    if (solved || surrendered) return;
    parkAudio.playChop();
    setPuzzle({
      ...puzzle,
      board: puzzle.solution.map((row) => [...row]),
    });
    setSurrendered(true);
    setCheckResult({
      wrongKeys: new Set(),
      message: 'Surrendered — full correct solution revealed in amber!',
    });
  };

  const useHint = () => {
    if (hintsLeft <= 0 || solved || surrendered) return;
    const empties: Array<[number, number]> = [];
    for (let r = 0; r < puzzle.size; r++) {
      for (let c = 0; c < puzzle.size; c++) {
        if (puzzle.board[r][c] !== puzzle.solution[r][c]) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return;
    const [hr, hc] =
      selected && puzzle.board[selected[0]][selected[1]] !== puzzle.solution[selected[0]][selected[1]]
        ? selected
        : empties[Math.floor(Math.random() * empties.length)];

    const nextBoard = puzzle.board.map((row) => [...row]);
    nextBoard[hr][hc] = puzzle.solution[hr][hc];
    setHintsLeft((h) => h - 1);
    setSelected([hr, hc]);
    setCheckResult(null);
    parkAudio.playForage();

    const done = nextBoard.every((row, rr) =>
      row.every((v, cc) => v === puzzle.solution[rr][cc])
    );
    setPuzzle({ ...puzzle, board: nextBoard });
    if (done) {
      setSolved(true);
      parkAudio.playArcadeWin();
      awardRef.current(puzzle.size === 9 ? 180 : 100, 'Completed Park Sudoku!', true);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected || solved || surrendered) return;
      const num = Number(e.key);
      if (num >= 1 && num <= puzzle.size) {
        setCellValue(num);
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        setCellValue(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(480px,96vw)] rounded-xl border border-sky-400/35 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Grid3X3 className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Park Sudoku · Brain Bench
              </h2>
              <p className="text-[11px] text-slate-400 tabular-nums">
                Time {mins}:{secs} · Hints {hintsLeft}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Sudoku"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
            <button
              onClick={() => startNew(4)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                mode === 4 ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              4×4 Quick
            </button>
            <button
              onClick={() => startNew(9)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                mode === 9 ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              9×9 Classic
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleCheckBoard}
              disabled={solved || surrendered}
              className="flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70 disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Check</span>
            </button>
            <button
              onClick={useHint}
              disabled={hintsLeft <= 0 || solved || surrendered}
              className="flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-950/60 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/70 disabled:opacity-40"
            >
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Hint ({hintsLeft})</span>
            </button>
            <button
              onClick={handleSurrender}
              disabled={solved || surrendered}
              className="flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-950/60 px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-rose-900/70 disabled:opacity-40"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>Surrender</span>
            </button>
            <button
              onClick={() => startNew(mode)}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>
        </div>

        <div
          className="mx-auto grid aspect-square w-full max-w-[360px] overflow-hidden rounded-lg border-2 border-sky-500/40 bg-[#0b120e]"
          style={{ gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))` }}
        >
          {puzzle.board.map((row, r) =>
            row.map((val, c) => {
              const isGiven = puzzle.given[r][c];
              const isSel = selected?.[0] === r && selected?.[1] === c;
              const isCheckedWrong = checkResult?.wrongKeys.has(`${r}-${c}`) ?? false;
              const bad =
                isCheckedWrong || (!isGiven && val !== 0 && hasConflict(puzzle.board, r, c, val));
              const boxBorderRight =
                (c + 1) % puzzle.boxC === 0 && c < puzzle.size - 1
                  ? 'border-r-2 border-r-sky-400/50'
                  : 'border-r border-r-white/10';
              const boxBorderBottom =
                (r + 1) % puzzle.boxR === 0 && r < puzzle.size - 1
                  ? 'border-b-2 border-b-sky-400/50'
                  : 'border-b border-b-white/10';

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => setSelected([r, c])}
                  className={`flex items-center justify-center font-mono font-semibold transition-colors ${
                    puzzle.size === 4 ? 'text-xl' : 'text-sm sm:text-base'
                  } ${boxBorderRight} ${boxBorderBottom} ${
                    isSel
                      ? 'bg-sky-600/45 text-white'
                      : bad
                      ? 'bg-red-950/85 text-red-300'
                      : surrendered && !isGiven
                      ? 'bg-amber-950/60 text-amber-300'
                      : isGiven
                      ? 'bg-[#15221a] text-emerald-200'
                      : 'bg-[#0d1611] text-sky-300 hover:bg-[#17261d]'
                  }`}
                >
                  {val || ''}
                </button>
              );
            })
          )}
        </div>

        {/* Number Pad */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: puzzle.size }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              onClick={() => setCellValue(num)}
              className="h-8 w-8 rounded-lg border border-white/15 bg-[#16231b] font-mono text-sm font-semibold text-white hover:bg-sky-600"
            >
              {num}
            </button>
          ))}
          <button
            onClick={() => setCellValue(0)}
            aria-label="Clear cell"
            className="flex h-8 items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 text-xs text-slate-300 hover:bg-red-900/50"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        </div>

        {checkResult && !solved && (
          <div
            className={`mt-3 flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
              surrendered
                ? 'border-amber-500/45 bg-amber-950/50 text-amber-200'
                : checkResult.wrongKeys.size > 0
                ? 'border-red-500/45 bg-red-950/50 text-red-200'
                : 'border-emerald-500/45 bg-emerald-950/50 text-emerald-200'
            }`}
          >
            <span>{checkResult.message}</span>
            {surrendered && (
              <button
                onClick={() => startNew(mode)}
                className="rounded bg-sky-600 px-2.5 py-1 font-semibold text-white hover:bg-sky-500"
              >
                New Board
              </button>
            )}
          </div>
        )}

        {solved && (
          <div className="mt-3 flex items-center justify-between rounded-lg border border-emerald-500/45 bg-emerald-950/60 px-3 py-2 text-xs text-emerald-200">
            <span className="flex items-center gap-1.5 font-semibold">
              <Trophy className="h-4 w-4 text-amber-400" />
              <span>Puzzle Solved! Points &amp; Treat awarded!</span>
            </span>
            <button
              onClick={() => startNew(mode)}
              className="rounded bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-500"
            >
              Next Puzzle
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
