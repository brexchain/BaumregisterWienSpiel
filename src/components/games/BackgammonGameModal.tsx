import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Dices, RotateCcw, Sparkles, Trophy, Undo2, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';
import { getActiveChallenger, recordNpcMatchResult } from '../../services/gameChallengers';

// Board representation: points[0..23]
// >0 = Player ('w') checkers, <0 = NPC ('b') checkers
// Player ('w') moves 23 -> 0 (Home board: 0..5, bears off < 0)
// NPC ('b') moves 0 -> 23 (Home board: 18..23, bears off >= 24)
interface BgState {
  points: number[];
  barW: number;
  barB: number;
  offW: number;
  offB: number;
}

interface BgMove {
  from: number | 'bar';
  to: number | 'off';
  die: number;
}

function createInitialBgState(): BgState {
  const points = Array(24).fill(0);
  // Standard Backgammon setup
  points[23] = 2;
  points[12] = 5;
  points[7] = 3;
  points[5] = 5;

  points[0] = -2;
  points[11] = -5;
  points[16] = -3;
  points[18] = -5;

  return { points, barW: 0, barB: 0, offW: 0, offB: 0 };
}

function cloneBgState(s: BgState): BgState {
  return {
    points: [...s.points],
    barW: s.barW,
    barB: s.barB,
    offW: s.offW,
    offB: s.offB,
  };
}

function allInHome(s: BgState, side: 'w' | 'b'): boolean {
  if (side === 'w') {
    if (s.barW > 0) return false;
    for (let i = 6; i < 24; i++) {
      if (s.points[i] > 0) return false;
    }
    return true;
  }
  if (s.barB > 0) return false;
  for (let i = 0; i < 18; i++) {
    if (s.points[i] < 0) return false;
  }
  return true;
}

function highestHomePoint(s: BgState, side: 'w' | 'b'): number {
  if (side === 'w') {
    for (let i = 5; i >= 0; i--) {
      if (s.points[i] > 0) return i;
    }
    return -1;
  }
  for (let i = 18; i <= 23; i++) {
    if (s.points[i] < 0) return i;
  }
  return -1;
}

function getMovesForDie(s: BgState, side: 'w' | 'b', die: number): BgMove[] {
  const moves: BgMove[] = [];
  if (side === 'w') {
    if (s.barW > 0) {
      const target = 24 - die;
      if (s.points[target] >= -1) {
        moves.push({ from: 'bar', to: target, die });
      }
      return moves;
    }
    const canBearOff = allInHome(s, 'w');
    const highest = highestHomePoint(s, 'w');
    for (let i = 23; i >= 0; i--) {
      if (s.points[i] <= 0) continue;
      const target = i - die;
      if (target >= 0) {
        if (s.points[target] >= -1) {
          moves.push({ from: i, to: target, die });
        }
      } else if (canBearOff) {
        if (target === -1 || i === highest) {
          moves.push({ from: i, to: 'off', die });
        }
      }
    }
  } else {
    if (s.barB > 0) {
      const target = die - 1;
      if (s.points[target] <= 1) {
        moves.push({ from: 'bar', to: target, die });
      }
      return moves;
    }
    const canBearOff = allInHome(s, 'b');
    const highest = highestHomePoint(s, 'b'); // lowest index in 18..23 (furthest from 24)
    for (let i = 0; i < 24; i++) {
      if (s.points[i] >= 0) continue;
      const target = i + die;
      if (target <= 23) {
        if (s.points[target] <= 1) {
          moves.push({ from: i, to: target, die });
        }
      } else if (canBearOff) {
        if (target === 24 || i === highest) {
          moves.push({ from: i, to: 'off', die });
        }
      }
    }
  }
  return moves;
}

function getAllSingleMoves(s: BgState, side: 'w' | 'b', dice: number[]): BgMove[] {
  const seen = new Set<string>();
  const out: BgMove[] = [];
  const uniqueDice = Array.from(new Set(dice));
  for (const d of uniqueDice) {
    for (const m of getMovesForDie(s, side, d)) {
      const key = `${m.from}->${m.to}`;
      if (!seen.has(key)) {
        seen.add(key);
        out.push(m);
      }
    }
  }
  return out;
}

function applyBgMove(s: BgState, side: 'w' | 'b', m: BgMove): BgState {
  const next = cloneBgState(s);
  if (side === 'w') {
    if (m.from === 'bar') next.barW -= 1;
    else next.points[m.from] -= 1;

    if (m.to === 'off') {
      next.offW += 1;
    } else {
      if (next.points[m.to] === -1) {
        next.points[m.to] = 0;
        next.barB += 1;
      }
      next.points[m.to] += 1;
    }
  } else {
    if (m.from === 'bar') next.barB -= 1;
    else next.points[m.from] += 1;

    if (m.to === 'off') {
      next.offB += 1;
    } else {
      if (next.points[m.to] === 1) {
        next.points[m.to] = 0;
        next.barW += 1;
      }
      next.points[m.to] -= 1;
    }
  }
  return next;
}

function evaluateBgForBlack(s: BgState): number {
  let score = s.offB * 120 - s.offW * 120;
  score += s.barW * 70 - s.barB * 75;
  for (let i = 0; i < 24; i++) {
    const cnt = s.points[i];
    if (cnt < 0) {
      const bCount = -cnt;
      score += bCount * (i * 1.9);
      if (bCount >= 2) score += 22 + (i >= 16 ? 12 : 0); // anchored point / prime
      if (bCount === 1) score -= 24 + (i > 14 ? 8 : 0); // exposed blot
    } else if (cnt > 0) {
      if (cnt === 1) score += 10; // hittable white blot
      if (cnt >= 2) score -= 10;
    }
  }
  return score;
}

function chooseAiSequence(s: BgState, dice: number[], tier: 1 | 2 | 3 | 4): BgMove[] {
  const results: Array<{ moves: BgMove[]; state: BgState }> = [];

  const dfs = (cur: BgState, remDice: number[], acc: BgMove[]) => {
    let anyMove = false;
    const triedDice = new Set<number>();
    for (let i = 0; i < remDice.length; i++) {
      const d = remDice[i];
      if (triedDice.has(d)) continue;
      triedDice.add(d);
      const legal = getMovesForDie(cur, 'b', d);
      if (legal.length === 0) continue;
      anyMove = true;
      const nextRem = [...remDice];
      nextRem.splice(i, 1);
      // Cap branching if doubles (4 dice) so AI stays instant
      const cap = remDice.length > 2 ? legal.slice(0, 6) : legal;
      for (const m of cap) {
        dfs(applyBgMove(cur, 'b', m), nextRem, [...acc, m]);
        if (results.length > 90) return;
      }
    }
    if (!anyMove && acc.length > 0) {
      results.push({ moves: acc, state: cur });
    }
  };

  dfs(s, dice, []);
  if (results.length === 0) return [];

  // Keep sequences using the maximum possible dice count
  const maxLen = Math.max(...results.map((r) => r.moves.length));
  const bestLen = results.filter((r) => r.moves.length === maxLen);

  if (tier === 1) {
    return bestLen[Math.floor(Math.random() * bestLen.length)].moves;
  }

  let best = bestLen[0];
  let bestScore = -Infinity;
  const noise = tier === 2 ? 32 : tier === 3 ? 10 : 0;
  for (const cand of bestLen) {
    const score = evaluateBgForBlack(cand.state) + (Math.random() - 0.5) * noise;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best.moves;
}

const PipDie: React.FC<{ value: number; used?: boolean }> = ({ value, used }) => {
  const dots: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = dots[value] ?? [];
  return (
    <div
      className={`grid h-9 w-9 grid-cols-3 grid-rows-3 gap-0.5 rounded-lg border p-1.5 shadow ${
        used
          ? 'border-white/10 bg-[#1b2920] opacity-40'
          : 'border-amber-200/70 bg-[#fbf7eb]'
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`m-auto h-1.5 w-1.5 rounded-full ${
            active.includes(i) ? (used ? 'bg-slate-400' : 'bg-slate-900') : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

interface BackgammonGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const BackgammonGameModal: React.FC<BackgammonGameModalProps> = ({
  onClose,
  onAwardPoints,
}) => {
  const [challengerInfo, setChallengerInfo] = useState(() => getActiveChallenger('backgammon'));
  const [promotedBanner, setPromotedBanner] = useState<string | null>(null);

  const [bg, setBg] = useState<BgState>(createInitialBgState);
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [rolledDice, setRolledDice] = useState<number[]>([]);
  const [remDice, setRemDice] = useState<number[]>([]);
  const [turnStartBg, setTurnStartBg] = useState<BgState | null>(null);
  const [selectedFrom, setSelectedFrom] = useState<number | 'bar' | null>(null);
  const [status, setStatus] = useState<string>('Roll the dice to start!');
  const [gameOver, setGameOver] = useState<boolean>(false);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const legalMoves = turn === 'w' && !gameOver ? getAllSingleMoves(bg, 'w', remDice) : [];
  const movesFromSelected =
    selectedFrom !== null ? legalMoves.filter((m) => m.from === selectedFrom) : [];

  const resetMatch = useCallback(() => {
    setBg(createInitialBgState());
    setTurn('w');
    setRolledDice([]);
    setRemDice([]);
    setTurnStartBg(null);
    setSelectedFrom(null);
    setGameOver(false);
    setPromotedBanner(null);
    setStatus(`Your turn vs ${challengerInfo.challenger.name} — tap Roll Dice!`);
  }, [challengerInfo.challenger.name]);

  const finishMatch = useCallback((won: boolean) => {
    setGameOver(true);
    const res = recordNpcMatchResult('backgammon', won);
    setChallengerInfo({
      progress: res.progress,
      challenger: res.challenger,
      winsToNext: res.winsToNext,
    });
    if (won) {
      parkAudio.playArcadeWin();
      awardRef.current(210, `Won Park Backgammon vs ${challengerInfo.challenger.name}!`, true);
      if (res.promoted) {
        setPromotedBanner(`New Challenger Arrived: ${res.challenger.name} (${res.challenger.skillLabel})!`);
      }
      setStatus(`Victory! You bore off all 15 checkers!`);
    } else {
      setStatus(`${res.challenger.name} bore off all 15 checkers — ${res.challenger.loseQuote}`);
    }
  }, [challengerInfo.challenger.name]);

  const handlePlayerRoll = () => {
    if (turn !== 'w' || gameOver || remDice.length > 0) return;
    parkAudio.playDiceRoll();
    const d1 = 1 + Math.floor(Math.random() * 6);
    const d2 = 1 + Math.floor(Math.random() * 6);
    const dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
    setRolledDice(dice);
    setTurnStartBg(cloneBgState(bg));
    setSelectedFrom(null);

    const moves = getAllSingleMoves(bg, 'w', dice);
    if (moves.length === 0) {
      setRemDice([]);
      setStatus(`Rolled ${d1} & ${d2} — blocked! Passing to ${challengerInfo.challenger.name}…`);
      window.setTimeout(() => {
        setTurn('b');
      }, 850);
    } else {
      setRemDice(dice);
      setStatus(
        d1 === d2
          ? `Double ${d1}s! Tap a glowing checker to move 4 times.`
          : `Rolled ${d1} & ${d2} — tap a highlighted checker.`
      );
    }
  };

  const executePlayerMove = (move: BgMove) => {
    if (turn !== 'w' || gameOver) return;
    const nextBg = applyBgMove(bg, 'w', move);
    const nextDice = [...remDice];
    const idx = nextDice.indexOf(move.die);
    if (idx !== -1) nextDice.splice(idx, 1);

    parkAudio.playTileClack();
    setBg(nextBg);
    setSelectedFrom(null);

    if (nextBg.offW >= 15) {
      setRemDice([]);
      finishMatch(true);
      return;
    }

    if (nextDice.length === 0) {
      setRemDice([]);
      setTurnStartBg(null);
      setTurn('b');
      setStatus(`${challengerInfo.challenger.name} is rolling…`);
      return;
    }

    const more = getAllSingleMoves(nextBg, 'w', nextDice);
    if (more.length === 0) {
      setRemDice([]);
      setTurnStartBg(null);
      setStatus(`No legal moves left for [${nextDice.join(', ')}] — passing turn.`);
      window.setTimeout(() => setTurn('b'), 800);
    } else {
      setRemDice(nextDice);
      setStatus(`${nextDice.length} move${nextDice.length > 1 ? 's' : ''} left (${nextDice.join(', ')}).`);
    }
  };

  const handleUndoTurn = () => {
    if (turn !== 'w' || !turnStartBg || gameOver) return;
    setBg(turnStartBg);
    setRemDice([...rolledDice]);
    setSelectedFrom(null);
    setStatus(`Turn moves reset — replay ${rolledDice.join(', ')}.`);
  };

  // NPC Turn
  useEffect(() => {
    if (turn !== 'b' || gameOver) return;
    const tier = challengerInfo.challenger.tier;
    const timer = window.setTimeout(() => {
      parkAudio.playDiceRoll();
      const d1 = 1 + Math.floor(Math.random() * 6);
      const d2 = 1 + Math.floor(Math.random() * 6);
      const dice = d1 === d2 ? [d1, d1, d1, d1] : [d1, d2];
      setRolledDice(dice);

      const seq = chooseAiSequence(bg, dice, tier);
      if (seq.length === 0) {
        setStatus(`${challengerInfo.challenger.name} rolled ${d1} & ${d2} (blocked) — your roll!`);
        setTurn('w');
        return;
      }

      let cur = bg;
      for (const m of seq) {
        cur = applyBgMove(cur, 'b', m);
      }
      parkAudio.playTileClack();
      setBg(cur);

      if (cur.offB >= 15) {
        finishMatch(false);
        return;
      }

      setTurn('w');
      setStatus(
        `${challengerInfo.challenger.name} rolled ${d1} & ${d2} (${seq.length} moves) — your roll!`
      );
    }, 650);
    return () => window.clearTimeout(timer);
  }, [turn, gameOver, bg, challengerInfo.challenger, finishMatch]);

  const renderPointColumn = (pointIdx: number, isTop: boolean) => {
    const count = bg.points[pointIdx];
    const side = count > 0 ? 'w' : count < 0 ? 'b' : null;
    const absCount = Math.abs(count);
    const isSourceLegal = legalMoves.some((m) => m.from === pointIdx);
    const targetMove = movesFromSelected.find((m) => m.to === pointIdx);
    const isSelected = selectedFrom === pointIdx;
    const isDarkTri = pointIdx % 2 === 1;

    return (
      <button
        key={pointIdx}
        type="button"
        onClick={() => {
          if (turn !== 'w' || gameOver) return;
          if (targetMove) {
            executePlayerMove(targetMove);
            return;
          }
          if (isSourceLegal) {
            setSelectedFrom((prev) => (prev === pointIdx ? null : pointIdx));
          } else {
            setSelectedFrom(null);
          }
        }}
        className={`relative flex h-28 sm:h-32 flex-1 flex-col ${
          isTop ? 'justify-start pt-1' : 'justify-end pb-1'
        } items-center transition-colors ${
          isSelected
            ? 'bg-emerald-500/35'
            : targetMove
            ? 'bg-amber-400/28 ring-1 ring-inset ring-amber-300'
            : isSourceLegal
            ? 'hover:bg-emerald-500/15'
            : ''
        }`}
      >
        {/* Triangle backdrop */}
        <svg
          viewBox="0 0 20 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0.5 inset-y-0 h-full w-[calc(100%-4px)] opacity-75"
        >
          <polygon
            points={isTop ? '0,0 20,0 10,74' : '0,80 20,80 10,6'}
            fill={isDarkTri ? '#2f4b38' : '#785a3a'}
          />
        </svg>

        {/* Checkers stack */}
        <div
          className={`relative z-10 flex ${
            isTop ? 'flex-col' : 'flex-col-reverse'
          } items-center gap-0.5`}
        >
          {Array.from({ length: Math.min(absCount, 5) }, (_, idx) => (
            <span
              key={idx}
              className={`flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full border text-[9px] font-bold shadow ${
                side === 'w'
                  ? 'border-emerald-200 bg-[#f1f7ed] text-emerald-950'
                  : 'border-amber-200/80 bg-[#c2410c] text-amber-50'
              } ${
                isSourceLegal && idx === Math.min(absCount, 5) - 1
                  ? 'ring-2 ring-emerald-400'
                  : ''
              }`}
            >
              {idx === 4 && absCount > 5 ? absCount : ''}
            </span>
          ))}
        </div>

        {targetMove && (
          <span
            className={`absolute ${
              isTop ? 'bottom-1.5' : 'top-1.5'
            } z-20 h-3 w-3 rounded-full bg-amber-300 ring-2 ring-amber-500`}
          />
        )}
      </button>
    );
  };

  const bearOffMove = movesFromSelected.find((m) => m.to === 'off');
  const canClickBar = legalMoves.some((m) => m.from === 'bar');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-[min(640px,98vw)] max-h-[94dvh] overflow-y-auto rounded-xl border border-amber-400/35 bg-[#0f1813] p-3.5 sm:p-4 text-slate-100 shadow-2xl">
        {/* Header & Challenger */}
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
                  Backgammon · vs {challengerInfo.challenger.name}
                </h2>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-200">
                  {challengerInfo.challenger.skillLabel}
                </span>
              </div>
              <p className="text-[11px] text-amber-200/90">{status}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Backgammon"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#16231b] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Streak & Promotion Banner */}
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

        {/* Controls Bar */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayerRoll}
              disabled={turn !== 'w' || gameOver || remDice.length > 0}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              <Dices className="h-4 w-4" />
              <span>Roll Dice</span>
            </button>
            <div className="flex items-center gap-1.5">
              {rolledDice.map((d, idx) => {
                const usedCount =
                  rolledDice.filter((x) => x === d).length -
                  remDice.filter((x) => x === d).length;
                const seenSameBefore = rolledDice.slice(0, idx).filter((x) => x === d).length;
                return <PipDie key={idx} value={d} used={seenSameBefore < usedCount} />;
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {bearOffMove && (
              <button
                type="button"
                onClick={() => executePlayerMove(bearOffMove)}
                className="min-h-[38px] rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
              >
                Bear Off ({bearOffMove.die})
              </button>
            )}
            <button
              type="button"
              onClick={handleUndoTurn}
              disabled={!turnStartBg || turn !== 'w' || gameOver}
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126] disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span>Undo</span>
            </button>
            <button
              type="button"
              onClick={resetMatch}
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>
        </div>

        {/* Backgammon Board */}
        <div className="rounded-xl border-2 border-amber-800/75 bg-[#1b291f] p-1.5 sm:p-2 shadow-inner select-none">
          {/* Top Half: 12..17 | Bar | 18..23 */}
          <div className="flex items-stretch gap-1">
            <div className="flex flex-1 gap-0.5 rounded bg-[#142018] p-0.5">
              {[12, 13, 14, 15, 16, 17].map((i) => renderPointColumn(i, true))}
            </div>
            {/* Center Bar */}
            <button
              type="button"
              onClick={() => {
                if (canClickBar) setSelectedFrom((p) => (p === 'bar' ? null : 'bar'));
              }}
              className={`flex w-8 sm:w-10 flex-col items-center justify-center gap-1 rounded bg-[#2d1e12] text-[10px] font-mono ${
                selectedFrom === 'bar'
                  ? 'ring-2 ring-emerald-400'
                  : canClickBar
                  ? 'ring-1 ring-amber-400'
                  : ''
              }`}
              title="Center Bar (hit checkers)"
            >
              <span className="text-[9px] text-amber-200/70">BAR</span>
              {bg.barW > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-emerald-200 bg-[#f1f7ed] font-bold text-emerald-950">
                  {bg.barW}
                </span>
              )}
              {bg.barB > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-amber-200 bg-[#c2410c] font-bold text-white">
                  {bg.barB}
                </span>
              )}
            </button>
            <div className="flex flex-1 gap-0.5 rounded bg-[#142018] p-0.5">
              {[18, 19, 20, 21, 22, 23].map((i) => renderPointColumn(i, true))}
            </div>
          </div>

          <div className="my-1 flex items-center justify-between px-2 text-[10px] font-mono text-slate-400">
            <span>You move clockwise → Home (bottom-right)</span>
            <span>
              Off: You {bg.offW}/15 · {challengerInfo.challenger.name} {bg.offB}/15
            </span>
          </div>

          {/* Bottom Half: 11..6 | Bar | 5..0 */}
          <div className="flex items-stretch gap-1">
            <div className="flex flex-1 gap-0.5 rounded bg-[#142018] p-0.5">
              {[11, 10, 9, 8, 7, 6].map((i) => renderPointColumn(i, false))}
            </div>
            <div className="flex w-8 sm:w-10 items-center justify-center rounded bg-[#2d1e12] text-[9px] text-amber-200/60">
              HOME
            </div>
            <div className="flex flex-1 gap-0.5 rounded bg-[#142018] p-0.5">
              {[5, 4, 3, 2, 1, 0].map((i) => renderPointColumn(i, false))}
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>Win reward: +210 Park Points &amp; +1 Dog Treat</span>
          <span className="flex items-center gap-1 text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            <span>2 wins in a row unlocks stronger NPC</span>
          </span>
        </div>
      </div>
    </div>
  );
};
