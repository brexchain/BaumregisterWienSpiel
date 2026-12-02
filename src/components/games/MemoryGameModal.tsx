import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';

interface CardItem {
  id: number;
  pairId: string;
  emoji: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const CARD_PAIRS = [
  { pairId: 'chestnut', emoji: '🌰', label: 'Chestnut' },
  { pairId: 'cherry', emoji: '🍒', label: 'Cherry' },
  { pairId: 'ginkgo', emoji: '🍂', label: 'Ginkgo' },
  { pairId: 'yew', emoji: '☠️', label: 'Toxic Yew' },
  { pairId: 'tram', emoji: '🚋', label: 'Bim Tram' },
  { pairId: 'dog', emoji: '🐕', label: 'Hundezone' },
  { pairId: 'water', emoji: '⛲', label: 'Brunnen' },
  { pairId: 'squirrel', emoji: '🐿️', label: 'Squirrel' },
];

function createDeck(): CardItem[] {
  const doubled = [...CARD_PAIRS, ...CARD_PAIRS].map((p, idx) => ({
    ...p,
    id: idx,
    flipped: false,
    matched: false,
  }));
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

interface MemoryGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const MemoryGameModal: React.FC<MemoryGameModalProps> = ({ onClose, onAwardPoints }) => {
  const [cards, setCards] = useState<CardItem[]>(createDeck);
  const [openIndices, setOpenIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [combo, setCombo] = useState(0);
  const [locked, setLocked] = useState(false);
  const [won, setWon] = useState(false);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;

  const reset = () => {
    setCards(createDeck());
    setOpenIndices([]);
    setMoves(0);
    setCombo(0);
    setLocked(false);
    setWon(false);
  };

  useEffect(() => {
    if (openIndices.length !== 2) return;
    const [aIdx, bIdx] = openIndices;
    const a = cards[aIdx];
    const b = cards[bIdx];

    setLocked(true);
    setMoves((m) => m + 1);

    if (a.pairId === b.pairId) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      parkAudio.playTokenPickup();
      const updated = cards.map((c, idx) =>
        idx === aIdx || idx === bIdx ? { ...c, matched: true } : c
      );
      setCards(updated);
      setOpenIndices([]);
      setLocked(false);

      if (updated.every((c) => c.matched)) {
        setWon(true);
        parkAudio.playArcadeWin();
        const bonus = Math.max(120, 320 - moves * 8);
        awardRef.current(bonus, 'Secret Squirrel Memory Master!', true);
      }
    } else {
      setCombo(0);
      const timer = window.setTimeout(() => {
        setCards((prev) =>
          prev.map((c, idx) =>
            idx === aIdx || idx === bIdx ? { ...c, flipped: false } : c
          )
        );
        setOpenIndices([]);
        setLocked(false);
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [openIndices, cards, combo, moves]);

  const flipCard = (idx: number) => {
    if (locked || won) return;
    const target = cards[idx];
    if (target.flipped || target.matched) return;
    parkAudio.playChessMove();
    setCards((prev) => prev.map((c, i) => (i === idx ? { ...c, flipped: true } : c)));
    setOpenIndices((prev) => [...prev, idx]);
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(460px,96vw)] rounded-xl border border-emerald-400/40 bg-[#0f1813] p-4 text-slate-100 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Secret Stump · Squirrel Memory Blitz
              </h2>
              <p className="text-[11px] text-emerald-300 tabular-nums">
                Pairs {matchedPairs}/8 · Moves {moves} {combo >= 2 ? `· ${combo}× Streak!` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Memory Blitz"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {cards.map((card, idx) => {
            const revealed = card.flipped || card.matched;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => flipCard(idx)}
                className={`flex h-20 flex-col items-center justify-center rounded-xl border text-center transition-all ${
                  card.matched
                    ? 'border-emerald-400/60 bg-emerald-950/75 text-emerald-100'
                    : revealed
                    ? 'border-amber-400/60 bg-[#1a2c22] text-white'
                    : 'border-white/15 bg-[#132018] text-emerald-400/70 hover:border-emerald-400/45 hover:bg-[#192c21]'
                }`}
              >
                {revealed ? (
                  <>
                    <span className="text-2xl leading-none">{card.emoji}</span>
                    <span className="mt-1 text-[10px] font-medium text-slate-300">{card.label}</span>
                  </>
                ) : (
                  <span className="font-display text-lg font-bold">?</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <button
            onClick={reset}
            className="flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#16231b] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Shuffle Deck</span>
          </button>
          {won && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Trophy className="h-4 w-4" />
              <span>Cleared! Park Score &amp; Treat added!</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
