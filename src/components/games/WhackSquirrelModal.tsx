import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Timer, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

type CritterType = 'squirrel' | 'acorn' | 'toad';

interface BurrowSlot {
  active: boolean;
  type: CritterType;
  hitFlash: 'good' | 'bad' | null;
}

const RIVALS = [
  { name: 'Basti', title: 'Lawn Keeper', target: 120 },
  { name: 'Lena', title: 'Speed Tapper', target: 220 },
  { name: 'Viktor', title: 'Prater Reflex Champ', target: 340 },
];

function emptySlots(): BurrowSlot[] {
  return Array.from({ length: 9 }, () => ({ active: false, type: 'squirrel', hitFlash: null }));
}

interface WhackSquirrelModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const WhackSquirrelModal: React.FC<WhackSquirrelModalProps> = ({
  onClose,
  onAwardPoints,
}) => {
  const [slots, setSlots] = useState<BurrowSlot[]>(emptySlots);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [finished, setFinished] = useState(false);
  const [rivalIdx, setRivalIdx] = useState(0);
  const [statusLine, setStatusLine] = useState('Bonk Squirrels (+15) & Golden Acorns (+30). Avoid Toxic Toads!');

  const awardedRef = useRef(false);
  const scoreRef = useRef(0);
  scoreRef.current = score;

  const rival = RIVALS[Math.min(rivalIdx, RIVALS.length - 1)];

  const finishRound = useCallback(
    (finalScore: number) => {
      if (awardedRef.current) return;
      awardedRef.current = true;
      const beaten = RIVALS.filter((r) => finalScore >= r.target).length;
      if (beaten > 0) parkAudio.playArcadeWin();
      else parkAudio.playComedyHorn();
      if (finalScore > 0) {
        onAwardPoints(
          Math.max(15, Math.round(finalScore * 0.35)),
          `Whac-a-Squirrel (${finalScore} pts · ${beaten}/3 rivals)`,
          beaten >= 1
        );
      }
    },
    [onAwardPoints]
  );

  const resetRound = useCallback(() => {
    awardedRef.current = false;
    setSlots(emptySlots());
    setScore(0);
    setCombo(0);
    setTimeLeft(30);
    setFinished(false);
    setStatusLine('Fresh round! Watch out for Toxic Yew Toads (-20).');
  }, []);

  // 1-second timer
  useEffect(() => {
    if (finished) return;
    const t = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setFinished(true);
          finishRound(scoreRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [finishRound, finished]);

  // Critter pop-up spawner (speeds up as timer drops)
  useEffect(() => {
    if (finished) return;
    const intervalMs = Math.max(360, 680 - (30 - timeLeft) * 10);
    const t = window.setInterval(() => {
      setSlots((prev) => {
        const next = prev.map((s) => ({ ...s, active: false, hitFlash: null }));
        const count = timeLeft < 12 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * 9);
          const roll = Math.random();
          const type: CritterType =
            roll < 0.16 ? 'acorn' : roll < 0.36 ? 'toad' : 'squirrel';
          next[idx] = { active: true, type, hitFlash: null };
        }
        return next;
      });
    }, intervalMs);
    return () => window.clearInterval(t);
  }, [finished, timeLeft]);

  const handleWhack = (idx: number) => {
    if (finished) return;
    const slot = slots[idx];
    if (!slot.active) return;

    if (slot.type === 'toad') {
      parkAudio.playComedyHorn();
      setCombo(0);
      setScore((s) => Math.max(0, s - 20));
      setStatusLine('Oops! Toxic Yew Toad (-20 pts, combo reset)');
      setSlots((prev) =>
        prev.map((s, i) => (i === idx ? { ...s, active: false, hitFlash: 'bad' } : s))
      );
      return;
    }

    const nextCombo = Math.min(4, combo + 1);
    const base = slot.type === 'acorn' ? 30 : 15;
    const gained = base + (nextCombo - 1) * 5;
    const nextScore = score + gained;
    setCombo(nextCombo);
    setScore(nextScore);

    if (slot.type === 'acorn') {
      parkAudio.playGemChime();
      setStatusLine(`Golden Acorn! +${gained} pts (${nextCombo}x streak)`);
    } else {
      parkAudio.playSquirrelChatter();
      setStatusLine(`Boop! +${gained} pts (${nextCombo}x streak)`);
    }

    const beatenNow = RIVALS.filter((r) => nextScore >= r.target).length;
    if (beatenNow > rivalIdx && beatenNow <= RIVALS.length) {
      setRivalIdx(Math.min(RIVALS.length - 1, beatenNow));
    }

    setSlots((prev) =>
      prev.map((s, i) => (i === idx ? { ...s, active: false, hitFlash: 'good' } : s))
    );
  };

  const beatenCount = RIVALS.filter((r) => score >= r.target).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3">
      <div className="w-[min(420px,96vw)] rounded-2xl border border-amber-500/40 bg-[#131811] p-4 text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          <div>
            <h2 className="font-serif text-lg font-semibold text-amber-200">
              Whac-a-Squirrel Meadow
            </h2>
            <p className="text-[11px] text-slate-400">
              Rival {Math.min(rivalIdx + 1, 3)}/3: {rival.name} ({rival.title}) · Target{' '}
              <span className="font-mono text-amber-300 tabular-nums">{rival.target}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              finishRound(score);
              onClose();
            }}
            aria-label="Close Whac-a-Squirrel"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 hover:bg-white/15"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-amber-500/35 bg-amber-950/60 px-2.5 py-1 font-mono font-bold text-amber-200 tabular-nums">
              {score} pts
            </span>
            {combo >= 2 && (
              <span className="rounded-lg border border-emerald-500/35 bg-emerald-950/70 px-2 py-1 font-mono font-semibold text-emerald-200 tabular-nums">
                {combo}x streak
              </span>
            )}
          </div>
          <span
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono font-bold tabular-nums ${
              timeLeft <= 7
                ? 'border-rose-500/50 bg-rose-950/70 text-rose-200'
                : 'border-white/15 bg-white/5 text-slate-200'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            <span>{timeLeft}s</span>
          </span>
        </div>

        <p className="mt-1.5 text-[11px] text-amber-200/90">{statusLine}</p>

        {/* 3x3 Burrow Grid */}
        <div className="relative mt-3 grid grid-cols-3 gap-2.5">
          {slots.map((slot, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleWhack(idx)}
              className={`flex min-h-[88px] flex-col items-center justify-center rounded-2xl border-2 transition-transform active:scale-95 ${
                slot.hitFlash === 'good'
                  ? 'border-emerald-400 bg-emerald-900/60'
                  : slot.hitFlash === 'bad'
                  ? 'border-rose-500 bg-rose-950/80'
                  : slot.active
                  ? slot.type === 'toad'
                    ? 'border-rose-400/70 bg-[#2b1520]'
                    : slot.type === 'acorn'
                    ? 'border-yellow-400/80 bg-[#292410]'
                    : 'border-amber-400/70 bg-[#231d12]'
                  : 'border-white/10 bg-[#1b2217]'
              }`}
            >
              {slot.active ? (
                slot.type === 'squirrel' ? (
                  <div className="flex flex-col items-center gap-1">
                    <svg viewBox="0 0 40 40" className="h-10 w-10">
                      <circle cx="20" cy="22" r="10" fill="#c2652a" />
                      <circle cx="15" cy="12" r="4" fill="#c2652a" />
                      <circle cx="25" cy="12" r="4" fill="#c2652a" />
                      <circle cx="17" cy="20" r="1.8" fill="#111" />
                      <circle cx="23" cy="20" r="1.8" fill="#111" />
                      <ellipse cx="20" cy="24" rx="2.5" ry="1.8" fill="#451a03" />
                    </svg>
                    <span className="text-[10px] font-bold text-amber-200">SQUIRREL +15</span>
                  </div>
                ) : slot.type === 'acorn' ? (
                  <div className="flex flex-col items-center gap-1">
                    <svg viewBox="0 0 40 40" className="h-10 w-10">
                      <ellipse cx="20" cy="23" rx="8" ry="10" fill="#facc15" />
                      <path d="M10 17 Q20 9 30 17 Z" fill="#92400e" />
                      <rect x="18.5" y="7" width="3" height="5" rx="1" fill="#78350f" />
                    </svg>
                    <span className="text-[10px] font-bold text-yellow-200">ACORN +30</span>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1">
                    <svg viewBox="0 0 40 40" className="h-10 w-10">
                      <ellipse cx="20" cy="23" rx="11" ry="9" fill="#9333ea" />
                      <circle cx="15" cy="16" r="3" fill="#f43f5e" />
                      <circle cx="25" cy="16" r="3" fill="#f43f5e" />
                      <path d="M14 27 Q20 23 26 27" stroke="#fda4af" strokeWidth="2" fill="none" />
                    </svg>
                    <span className="text-[10px] font-bold text-rose-300">TOAD -20</span>
                  </div>
                )
              ) : (
                <div className="h-5 w-14 rounded-full bg-[#0d120b] border border-white/10" />
              )}
            </button>
          ))}

          {finished && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-[#0d120c]/94 p-4 text-center">
              <Trophy className="h-8 w-8 text-amber-300" />
              <div className="text-lg font-bold text-white tabular-nums">
                Time&apos;s Up! {score} pts
              </div>
              <div className="text-xs text-emerald-300">
                {beatenCount > 0
                  ? `Beat ${beatenCount}/3 park rivals!`
                  : 'Try to beat 120 pts next round!'}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={resetRound}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold text-slate-100 hover:bg-white/20"
                >
                  <Sparkles className="h-4 w-4 text-emerald-300" />
                  <span>Back to Park</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
