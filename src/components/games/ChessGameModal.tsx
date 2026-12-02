import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Crown, RotateCcw, Sparkles, Trophy, Undo2, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';
import { getActiveChallenger, recordNpcMatchResult } from '../../services/gameChallengers';

type Color = 'w' | 'b';
type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
interface Piece {
  c: Color;
  t: PieceType;
}
type Board = (Piece | null)[][];

interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

interface Move {
  fr: number;
  fc: number;
  tr: number;
  tc: number;
  castle?: 'K' | 'Q';
  promote?: PieceType;
}

const PIECE_GLYPH: Record<Color, Record<PieceType, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

const PIECE_VALUE: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

function createInitialBoard(): Board {
  const back: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];
  const board: Board = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let c = 0; c < 8; c++) {
    board[0][c] = { c: 'b', t: back[c] };
    board[1][c] = { c: 'b', t: 'p' };
    board[6][c] = { c: 'w', t: 'p' };
    board[7][c] = { c: 'w', t: back[c] };
  }
  return board;
}

function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

function inBounds(r: number, c: number) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function isSquareAttacked(board: Board, targetR: number, targetC: number, byColor: Color): boolean {
  // Pawn attacks
  const pawnDir = byColor === 'w' ? 1 : -1; // row where attacking pawn sits relative to target
  for (const dc of [-1, 1]) {
    const pr = targetR + pawnDir;
    const pc = targetC + dc;
    if (inBounds(pr, pc) && board[pr][pc]?.c === byColor && board[pr][pc]?.t === 'p') return true;
  }
  // Knight
  for (const [dr, dc] of [
    [-2, -1],
    [-2, 1],
    [-1, -2],
    [-1, 2],
    [1, -2],
    [1, 2],
    [2, -1],
    [2, 1],
  ]) {
    const nr = targetR + dr;
    const nc = targetC + dc;
    if (inBounds(nr, nc) && board[nr][nc]?.c === byColor && board[nr][nc]?.t === 'n') return true;
  }
  // King
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const kr = targetR + dr;
      const kc = targetC + dc;
      if (inBounds(kr, kc) && board[kr][kc]?.c === byColor && board[kr][kc]?.t === 'k') return true;
    }
  }
  // Orthogonal (Rook / Queen)
  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.c === byColor && (p.t === 'r' || p.t === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  // Diagonal (Bishop / Queen)
  for (const [dr, dc] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    let r = targetR + dr;
    let c = targetC + dc;
    while (inBounds(r, c)) {
      const p = board[r][c];
      if (p) {
        if (p.c === byColor && (p.t === 'b' || p.t === 'q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return false;
}

function findKing(board: Board, color: Color): [number, number] | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.c === color && board[r][c]?.t === 'k') return [r, c];
    }
  }
  return null;
}

function isInCheck(board: Board, color: Color): boolean {
  const k = findKing(board, color);
  if (!k) return false;
  return isSquareAttacked(board, k[0], k[1], color === 'w' ? 'b' : 'w');
}

function applyMoveToState(
  board: Board,
  rights: CastlingRights,
  m: Move
): { board: Board; rights: CastlingRights } {
  const next = cloneBoard(board);
  const nextRights = { ...rights };
  const moving = next[m.fr][m.fc];
  if (!moving) return { board: next, rights: nextRights };

  next[m.fr][m.fc] = null;
  next[m.tr][m.tc] = m.promote ? { c: moving.c, t: m.promote } : moving;

  if (m.castle === 'K') {
    next[m.tr][5] = next[m.tr][7];
    next[m.tr][7] = null;
  } else if (m.castle === 'Q') {
    next[m.tr][3] = next[m.tr][0];
    next[m.tr][0] = null;
  }

  if (moving.t === 'k') {
    if (moving.c === 'w') {
      nextRights.wK = false;
      nextRights.wQ = false;
    } else {
      nextRights.bK = false;
      nextRights.bQ = false;
    }
  }
  if (m.fr === 7 && m.fc === 0) nextRights.wQ = false;
  if (m.fr === 7 && m.fc === 7) nextRights.wK = false;
  if (m.fr === 0 && m.fc === 0) nextRights.bQ = false;
  if (m.fr === 0 && m.fc === 7) nextRights.bK = false;
  if (m.tr === 7 && m.tc === 0) nextRights.wQ = false;
  if (m.tr === 7 && m.tc === 7) nextRights.wK = false;
  if (m.tr === 0 && m.tc === 0) nextRights.bQ = false;
  if (m.tr === 0 && m.tc === 7) nextRights.bK = false;

  return { board: next, rights: nextRights };
}

function generateLegalMoves(board: Board, rights: CastlingRights, color: Color): Move[] {
  const pseudo: Move[] = [];
  const enemy: Color = color === 'w' ? 'b' : 'w';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.c !== color) continue;

      if (p.t === 'p') {
        const dir = color === 'w' ? -1 : 1;
        const startRow = color === 'w' ? 6 : 1;
        const promoRow = color === 'w' ? 0 : 7;
        const r1 = r + dir;
        if (inBounds(r1, c) && !board[r1][c]) {
          pseudo.push({ fr: r, fc: c, tr: r1, tc: c, promote: r1 === promoRow ? 'q' : undefined });
          const r2 = r + dir * 2;
          if (r === startRow && inBounds(r2, c) && !board[r2][c]) {
            pseudo.push({ fr: r, fc: c, tr: r2, tc: c });
          }
        }
        for (const dc of [-1, 1]) {
          const nc = c + dc;
          if (inBounds(r1, nc) && board[r1][nc]?.c === enemy) {
            pseudo.push({
              fr: r,
              fc: c,
              tr: r1,
              tc: nc,
              promote: r1 === promoRow ? 'q' : undefined,
            });
          }
        }
      } else if (p.t === 'n') {
        for (const [dr, dc] of [
          [-2, -1],
          [-2, 1],
          [-1, -2],
          [-1, 2],
          [1, -2],
          [1, 2],
          [2, -1],
          [2, 1],
        ]) {
          const nr = r + dr;
          const nc = c + dc;
          if (inBounds(nr, nc) && board[nr][nc]?.c !== color) {
            pseudo.push({ fr: r, fc: c, tr: nr, tc: nc });
          }
        }
      } else if (p.t === 'k') {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (inBounds(nr, nc) && board[nr][nc]?.c !== color) {
              pseudo.push({ fr: r, fc: c, tr: nr, tc: nc });
            }
          }
        }
        // Castling
        const homeRow = color === 'w' ? 7 : 0;
        if (r === homeRow && c === 4 && !isInCheck(board, color)) {
          const canK = color === 'w' ? rights.wK : rights.bK;
          const canQ = color === 'w' ? rights.wQ : rights.bQ;
          if (
            canK &&
            board[homeRow][7]?.c === color &&
            board[homeRow][7]?.t === 'r' &&
            !board[homeRow][5] &&
            !board[homeRow][6] &&
            !isSquareAttacked(board, homeRow, 5, enemy) &&
            !isSquareAttacked(board, homeRow, 6, enemy)
          ) {
            pseudo.push({ fr: homeRow, fc: 4, tr: homeRow, tc: 6, castle: 'K' });
          }
          if (
            canQ &&
            board[homeRow][0]?.c === color &&
            board[homeRow][0]?.t === 'r' &&
            !board[homeRow][1] &&
            !board[homeRow][2] &&
            !board[homeRow][3] &&
            !isSquareAttacked(board, homeRow, 3, enemy) &&
            !isSquareAttacked(board, homeRow, 2, enemy)
          ) {
            pseudo.push({ fr: homeRow, fc: 4, tr: homeRow, tc: 2, castle: 'Q' });
          }
        }
      } else {
        const dirs =
          p.t === 'r'
            ? [
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1],
              ]
            : p.t === 'b'
            ? [
                [-1, -1],
                [-1, 1],
                [1, -1],
                [1, 1],
              ]
            : [
                [-1, 0],
                [1, 0],
                [0, -1],
                [0, 1],
                [-1, -1],
                [-1, 1],
                [1, -1],
                [1, 1],
              ];
        for (const [dr, dc] of dirs) {
          let nr = r + dr;
          let nc = c + dc;
          while (inBounds(nr, nc)) {
            const target = board[nr][nc];
            if (!target) {
              pseudo.push({ fr: r, fc: c, tr: nr, tc: nc });
            } else {
              if (target.c === enemy) pseudo.push({ fr: r, fc: c, tr: nr, tc: nc });
              break;
            }
            nr += dr;
            nc += dc;
          }
        }
      }
    }
  }

  return pseudo.filter((m) => {
    const { board: nextB } = applyMoveToState(board, rights, m);
    return !isInCheck(nextB, color);
  });
}

function evaluateBoard(board: Board): number {
  let score = 0; // positive = black advantage
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const centerBonus = (3.5 - Math.abs(3.5 - r)) * 4 + (3.5 - Math.abs(3.5 - c)) * 5;
      const val = PIECE_VALUE[p.t] + (p.t === 'k' ? 0 : centerBonus);
      score += p.c === 'b' ? val : -val;
    }
  }
  return score;
}

function chooseAiMove(
  board: Board,
  rights: CastlingRights,
  difficulty: 'casual' | 'master'
): Move | null {
  const moves = generateLegalMoves(board, rights, 'b');
  if (moves.length === 0) return null;

  if (difficulty === 'casual') {
    // Prefer captures/checks but occasionally play playful moves
    const scored = moves.map((m) => {
      const { board: nb } = applyMoveToState(board, rights, m);
      let s = evaluateBoard(nb) + (Math.random() - 0.5) * 90;
      if (board[m.tr][m.tc]) s += 60;
      if (isInCheck(nb, 'w')) s += 45;
      return { m, s };
    });
    scored.sort((a, b) => b.s - a.s);
    return scored[0].m;
  }

  // Master 2-ply minimax lookahead
  let bestMove = moves[0];
  let bestScore = -Infinity;
  for (const m of moves) {
    const s1 = applyMoveToState(board, rights, m);
    const replies = generateLegalMoves(s1.board, s1.rights, 'w');
    let worstForBlack = Infinity;
    if (replies.length === 0) {
      worstForBlack = isInCheck(s1.board, 'w') ? 100000 : 0;
    } else {
      for (const r of replies) {
        const s2 = applyMoveToState(s1.board, s1.rights, r);
        const ev = evaluateBoard(s2.board);
        if (ev < worstForBlack) worstForBlack = ev;
      }
    }
    const jitter = (Math.random() - 0.5) * 6;
    if (worstForBlack + jitter > bestScore) {
      bestScore = worstForBlack + jitter;
      bestMove = m;
    }
  }
  return bestMove;
}

interface ChessGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const ChessGameModal: React.FC<ChessGameModalProps> = ({ onClose, onAwardPoints }) => {
  const [challengerInfo, setChallengerInfo] = useState(() => getActiveChallenger('chess'));
  const [promotedBanner, setPromotedBanner] = useState<string | null>(null);

  const [board, setBoard] = useState<Board>(createInitialBoard);
  const [rights, setRights] = useState<CastlingRights>({ wK: true, wQ: true, bK: true, bQ: true });
  const [turn, setTurn] = useState<Color>('w');
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [difficulty, setDifficulty] = useState<'casual' | 'master'>(() =>
    challengerInfo.challenger.tier >= 3 ? 'master' : 'casual'
  );
  const [status, setStatus] = useState<string>(
    `Your turn (White) vs ${challengerInfo.challenger.name} — tap a piece to move.`
  );
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [history, setHistory] = useState<Array<{ board: Board; rights: CastlingRights }>>([]);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const legalMoves = turn === 'w' && !gameOver ? generateLegalMoves(board, rights, 'w') : [];
  const selectedMoves = selected
    ? legalMoves.filter((m) => m.fr === selected[0] && m.fc === selected[1])
    : [];

  const resetGame = useCallback(() => {
    setBoard(createInitialBoard());
    setRights({ wK: true, wQ: true, bK: true, bQ: true });
    setTurn('w');
    setSelected(null);
    setLastMove(null);
    setHistory([]);
    setGameOver(false);
    setPromotedBanner(null);
    setStatus(`New Park Match vs ${challengerInfo.challenger.name} — White to move!`);
  }, [challengerInfo.challenger.name]);

  // NPC AI turn (independent of parent callback identity!)
  useEffect(() => {
    if (turn !== 'b' || gameOver) return;
    const timer = window.setTimeout(() => {
      const move = chooseAiMove(board, rights, difficulty);
      if (!move) {
        const check = isInCheck(board, 'b');
        setGameOver(true);
        if (check) {
          parkAudio.playArcadeWin();
          const res = recordNpcMatchResult('chess', true);
          setChallengerInfo({
            progress: res.progress,
            challenger: res.challenger,
            winsToNext: res.winsToNext,
          });
          setDifficulty(res.challenger.tier >= 3 ? 'master' : 'casual');
          if (res.promoted) {
            setPromotedBanner(
              `New Challenger Arrived: ${res.challenger.name} (${res.challenger.skillLabel})!`
            );
          }
          setStatus(`Checkmate! You beat ${challengerInfo.challenger.name}!`);
          awardRef.current(220, `Checkmated ${challengerInfo.challenger.name}!`, true);
        } else {
          setStatus('Stalemate — friendly park draw (+60 pts).');
          awardRef.current(60, 'Chess Stalemate in the Park!');
        }
        return;
      }

      const captured = board[move.tr][move.tc];
      const { board: nb, rights: nr } = applyMoveToState(board, rights, move);
      parkAudio.playChessMove();
      setBoard(nb);
      setRights(nr);
      setLastMove(move);

      const whiteMoves = generateLegalMoves(nb, nr, 'w');
      const whiteInCheck = isInCheck(nb, 'w');
      if (whiteMoves.length === 0) {
        setGameOver(true);
        if (whiteInCheck) {
          const res = recordNpcMatchResult('chess', false);
          setChallengerInfo({
            progress: res.progress,
            challenger: res.challenger,
            winsToNext: res.winsToNext,
          });
          setStatus(`Checkmate! ${res.challenger.name} wins — try Undo or Rematch!`);
        } else {
          setStatus('Stalemate! Draw at the park stone table.');
        }
      } else {
        setTurn('w');
        setStatus(
          whiteInCheck
            ? 'Check! Protect your King.'
            : captured
            ? `${challengerInfo.challenger.name} captured your ${captured.t.toUpperCase()} — your move.`
            : 'Your turn (White).'
        );
      }
    }, 380);
    return () => window.clearTimeout(timer);
  }, [turn, gameOver, board, rights, difficulty, challengerInfo.challenger.name]);

  const handleSquareClick = (r: number, c: number) => {
    if (turn !== 'w' || gameOver) return;

    const matchingMove = selectedMoves.find((m) => m.tr === r && m.tc === c);
    if (matchingMove) {
      const captured = board[r][c];
      setHistory((prev) => [...prev, { board: cloneBoard(board), rights: { ...rights } }]);
      const { board: nb, rights: nr } = applyMoveToState(board, rights, matchingMove);
      parkAudio.playChessMove();
      setBoard(nb);
      setRights(nr);
      setSelected(null);
      setLastMove(matchingMove);
      if (captured) {
        onAwardPoints(25, 'Chess capture!');
      }

      const blackMoves = generateLegalMoves(nb, nr, 'b');
      const blackInCheck = isInCheck(nb, 'b');
      if (blackMoves.length === 0) {
        setGameOver(true);
        if (blackInCheck) {
          parkAudio.playArcadeWin();
          const res = recordNpcMatchResult('chess', true);
          setChallengerInfo({
            progress: res.progress,
            challenger: res.challenger,
            winsToNext: res.winsToNext,
          });
          setDifficulty(res.challenger.tier >= 3 ? 'master' : 'casual');
          if (res.promoted) {
            setPromotedBanner(
              `New Challenger Arrived: ${res.challenger.name} (${res.challenger.skillLabel})!`
            );
          }
          setStatus(`Checkmate! You beat ${challengerInfo.challenger.name}!`);
          onAwardPoints(220, `Checkmated ${challengerInfo.challenger.name}!`, true);
        } else {
          setStatus('Stalemate — friendly draw!');
          onAwardPoints(60, 'Chess Stalemate in the Park!');
        }
      } else {
        setTurn('b');
        setStatus(
          blackInCheck
            ? `Check! ${challengerInfo.challenger.name} is thinking…`
            : `${challengerInfo.challenger.name} is thinking…`
        );
      }
      return;
    }

    const clicked = board[r][c];
    if (clicked && clicked.c === 'w') {
      setSelected([r, c]);
    } else {
      setSelected(null);
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || turn === 'b') return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev.board);
    setRights(prev.rights);
    setSelected(null);
    setLastMove(null);
    setGameOver(false);
    setTurn('w');
    setStatus('Move undone — your turn (White).');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(500px,96vw)] rounded-xl border border-amber-400/35 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        <div className="mb-2.5 flex items-center justify-between gap-2">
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
                  Schach im Park · vs {challengerInfo.challenger.name}
                </h2>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                  {challengerInfo.challenger.skillLabel}
                </span>
              </div>
              <p className="text-[11px] text-amber-200/85">{status}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Chess"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#142019] px-3 py-1.5 text-[11px]">
          <span className="flex items-center gap-1 text-slate-300">
            <Crown className="h-3.5 w-3.5 text-amber-400" />
            <span>{challengerInfo.challenger.title}</span>
          </span>
          <span className="font-mono text-emerald-300">
            {challengerInfo.challenger.tier >= 4
              ? `Final Boss · ${challengerInfo.progress.totalWins} wins`
              : `Streak ${challengerInfo.progress.winStreak}/2 to next NPC`}
          </span>
        </div>

        {promotedBanner && (
          <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-amber-400/60 bg-amber-950/90 px-3 py-2 text-xs font-semibold text-amber-200">
            <Sparkles className="h-4 w-4 text-amber-300 shrink-0" />
            <span>{promotedBanner}</span>
          </div>
        )}

        {/* Difficulty & Controls */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
            <button
              onClick={() => setDifficulty('casual')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                difficulty === 'casual' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Park Stroller
            </button>
            <button
              onClick={() => setDifficulty('master')}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                difficulty === 'master' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Kaffeehaus Master
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={history.length === 0 || turn === 'b'}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126] disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
            <button
              onClick={resetGame}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* 8x8 Chess Board */}
        <div className="mx-auto grid aspect-square w-full max-w-[400px] grid-cols-8 overflow-hidden rounded-lg border-2 border-amber-700/70 shadow-inner select-none">
          {board.map((row, r) =>
            row.map((piece, c) => {
              const isDark = (r + c) % 2 === 1;
              const isSelected = selected?.[0] === r && selected?.[1] === c;
              const isTarget = selectedMoves.some((m) => m.tr === r && m.tc === c);
              const isLast =
                (lastMove?.fr === r && lastMove?.fc === c) ||
                (lastMove?.tr === r && lastMove?.tc === c);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => handleSquareClick(r, c)}
                  className={`relative flex items-center justify-center text-2xl sm:text-3xl leading-none transition-colors ${
                    isSelected
                      ? 'bg-emerald-500/80'
                      : isLast
                      ? isDark
                        ? 'bg-amber-700/70'
                        : 'bg-amber-300/70'
                      : isDark
                      ? 'bg-[#4b6b50]'
                      : 'bg-[#e7dfc8]'
                  }`}
                >
                  {isTarget && !piece && (
                    <span className="h-3 w-3 rounded-full bg-emerald-900/55 ring-2 ring-emerald-300" />
                  )}
                  {isTarget && piece && (
                    <span className="absolute inset-1 rounded-full border-2 border-rose-500" />
                  )}
                  {piece && (
                    <span
                      className={
                        piece.c === 'w'
                          ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]'
                          : 'text-slate-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.4)]'
                      }
                    >
                      {PIECE_GLYPH[piece.c][piece.t]}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
          <span>Win reward: +220 Park Points &amp; +1 Dog Treat</span>
          <span className="flex items-center gap-1 text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            <span>Auto-Queen promotion</span>
          </span>
        </div>
      </div>
    </div>
  );
};
