import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Layers, RotateCcw, Sparkles, Trophy, X } from 'lucide-react';
import { parkAudio } from '../../audio/parkAudio';
import { getActiveChallenger, recordNpcMatchResult } from '../../services/gameChallengers';

interface DominoTile {
  id: string;
  a: number;
  b: number;
}

interface PlacedDomino {
  id: string;
  left: number;
  right: number;
}

function createShuffledDeck(): DominoTile[] {
  const deck: DominoTile[] = [];
  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      deck.push({ id: `${a}-${b}`, a, b });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function tileSum(hand: DominoTile[]): number {
  return hand.reduce((acc, t) => acc + t.a + t.b, 0);
}

function canPlaySide(
  tile: DominoTile,
  chain: PlacedDomino[],
  side: 'left' | 'right'
): boolean {
  if (chain.length === 0) return true;
  const endVal = side === 'left' ? chain[0].left : chain[chain.length - 1].right;
  return tile.a === endVal || tile.b === endVal;
}

function placeOnChain(
  tile: DominoTile,
  chain: PlacedDomino[],
  side: 'left' | 'right'
): PlacedDomino[] {
  if (chain.length === 0) {
    return [{ id: tile.id, left: tile.a, right: tile.b }];
  }
  if (side === 'left') {
    const endVal = chain[0].left;
    const placed: PlacedDomino =
      tile.b === endVal
        ? { id: tile.id, left: tile.a, right: tile.b }
        : { id: tile.id, left: tile.b, right: tile.a };
    return [placed, ...chain];
  }
  const endVal = chain[chain.length - 1].right;
  const placed: PlacedDomino =
    tile.a === endVal
      ? { id: tile.id, left: tile.a, right: tile.b }
      : { id: tile.id, left: tile.b, right: tile.a };
  return [...chain, placed];
}

const PipHalf: React.FC<{ value: number; compact?: boolean }> = ({ value, compact }) => {
  const dots: Record<number, number[]> = {
    0: [],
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
      className={`grid grid-cols-3 grid-rows-3 ${
        compact ? 'h-6 w-6 p-0.5 gap-[1px]' : 'h-8 w-8 p-1 gap-0.5'
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span
          key={i}
          className={`m-auto rounded-full ${compact ? 'h-1 w-1' : 'h-1.5 w-1.5'} ${
            active.includes(i) ? 'bg-slate-900' : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
};

interface DominoesGameModalProps {
  onClose: () => void;
  onAwardPoints: (points: number, reason: string, bonusTreat?: boolean) => void;
}

export const DominoesGameModal: React.FC<DominoesGameModalProps> = ({
  onClose,
  onAwardPoints,
}) => {
  const [challengerInfo, setChallengerInfo] = useState(() => getActiveChallenger('dominoes'));
  const [promotedBanner, setPromotedBanner] = useState<string | null>(null);

  const [playerHand, setPlayerHand] = useState<DominoTile[]>([]);
  const [npcHand, setNpcHand] = useState<DominoTile[]>([]);
  const [boneyard, setBoneyard] = useState<DominoTile[]>([]);
  const [chain, setChain] = useState<PlacedDomino[]>([]);
  const [turn, setTurn] = useState<'player' | 'npc'>('player');
  const [pendingTile, setPendingTile] = useState<DominoTile | null>(null);
  const [consecutivePasses, setConsecutivePasses] = useState<number>(0);
  const [status, setStatus] = useState<string>('Pick any domino to open the table!');
  const [gameOver, setGameOver] = useState<boolean>(false);

  const awardRef = useRef(onAwardPoints);
  awardRef.current = onAwardPoints;
  const boardEndRef = useRef<HTMLDivElement | null>(null);

  const startNewRound = useCallback(() => {
    const deck = createShuffledDeck();
    setPlayerHand(deck.slice(0, 7));
    setNpcHand(deck.slice(7, 14));
    setBoneyard(deck.slice(14));
    setChain([]);
    setTurn('player');
    setPendingTile(null);
    setConsecutivePasses(0);
    setGameOver(false);
    setPromotedBanner(null);
    setStatus(`Your move vs ${challengerInfo.challenger.name} — tap any tile!`);
  }, [challengerInfo.challenger.name]);

  useEffect(() => {
    startNewRound();
  }, [startNewRound]);

  const finishMatch = useCallback(
    (won: boolean, msg: string) => {
      setGameOver(true);
      const res = recordNpcMatchResult('dominoes', won);
      setChallengerInfo({
        progress: res.progress,
        challenger: res.challenger,
        winsToNext: res.winsToNext,
      });
      if (won) {
        parkAudio.playArcadeWin();
        awardRef.current(190, `Domino victory vs ${challengerInfo.challenger.name}!`, true);
        if (res.promoted) {
          setPromotedBanner(`New Challenger Arrived: ${res.challenger.name} (${res.challenger.skillLabel})!`);
        }
      }
      setStatus(msg);
    },
    [challengerInfo.challenger.name]
  );

  const playableForPlayer = playerHand.some(
    (t) => canPlaySide(t, chain, 'left') || canPlaySide(t, chain, 'right')
  );

  const commitPlayerTile = (tile: DominoTile, side: 'left' | 'right') => {
    if (turn !== 'player' || gameOver) return;
    const nextChain = placeOnChain(tile, chain, side);
    const nextHand = playerHand.filter((t) => t.id !== tile.id);
    parkAudio.playTileClack();
    setChain(nextChain);
    setPlayerHand(nextHand);
    setPendingTile(null);
    setConsecutivePasses(0);

    if (nextHand.length === 0) {
      finishMatch(true, `DOMINO! You emptied your hand first (+190 pts)!`);
      return;
    }
    setTurn('npc');
    setStatus(`${challengerInfo.challenger.name} is eyeing the ends…`);
  };

  const handleTileTap = (tile: DominoTile) => {
    if (turn !== 'player' || gameOver) return;
    const fitsLeft = canPlaySide(tile, chain, 'left');
    const fitsRight = canPlaySide(tile, chain, 'right');
    if (!fitsLeft && !fitsRight) return;

    if (chain.length === 0 || (fitsLeft && !fitsRight)) {
      commitPlayerTile(tile, 'left');
    } else if (fitsRight && !fitsLeft) {
      commitPlayerTile(tile, 'right');
    } else {
      // Matches both ends: let player choose Left or Right
      setPendingTile((prev) => (prev?.id === tile.id ? null : tile));
    }
  };

  const handleDraw = () => {
    if (turn !== 'player' || gameOver || boneyard.length === 0 || playableForPlayer) return;
    const drawn = boneyard[0];
    parkAudio.playTileClack();
    setBoneyard((b) => b.slice(1));
    setPlayerHand((h) => [...h, drawn]);
    setStatus(`Drew [${drawn.a}|${drawn.b}] from boneyard.`);
  };

  const handlePass = () => {
    if (turn !== 'player' || gameOver || playableForPlayer || boneyard.length > 0) return;
    const nextPasses = consecutivePasses + 1;
    setConsecutivePasses(nextPasses);
    if (nextPasses >= 2) {
      const pSum = tileSum(playerHand);
      const nSum = tileSum(npcHand);
      if (pSum <= nSum) {
        finishMatch(true, `Board blocked! You win on lowest pips (${pSum} vs ${nSum})!`);
      } else {
        finishMatch(false, `Board blocked! ${challengerInfo.challenger.name} wins (${nSum} vs ${pSum} pips).`);
      }
      return;
    }
    setTurn('npc');
    setStatus(`You passed — ${challengerInfo.challenger.name}'s turn.`);
  };

  // NPC Turn
  useEffect(() => {
    if (turn !== 'npc' || gameOver) return;
    const tier = challengerInfo.challenger.tier;
    const timer = window.setTimeout(() => {
      let hand = [...npcHand];
      let yard = [...boneyard];

      const findOptions = (curHand: DominoTile[]) => {
        const opts: Array<{ tile: DominoTile; side: 'left' | 'right'; score: number }> = [];
        for (const t of curHand) {
          for (const side of ['left', 'right'] as const) {
            if (!canPlaySide(t, chain, side)) continue;
            let score = t.a + t.b;
            if (tier >= 2 && t.a === t.b) score += 8; // shed doubles early
            if (tier >= 3) {
              // Favor suits NPC holds lots of
              const newEnd =
                side === 'left'
                  ? t.b === chain[0]?.left
                    ? t.a
                    : t.b
                  : t.a === chain[chain.length - 1]?.right
                  ? t.b
                  : t.a;
              const matchCount = curHand.filter((o) => o.a === newEnd || o.b === newEnd).length;
              score += matchCount * 5;
            }
            if (tier === 1) score = Math.random() * 10;
            opts.push({ tile: t, side, score });
          }
        }
        return opts;
      };

      let options = findOptions(hand);
      while (options.length === 0 && yard.length > 0) {
        const drawn = yard.shift()!;
        hand.push(drawn);
        options = findOptions(hand);
      }

      setNpcHand(hand);
      setBoneyard(yard);

      if (options.length === 0) {
        const nextPasses = consecutivePasses + 1;
        setConsecutivePasses(nextPasses);
        if (nextPasses >= 2) {
          const pSum = tileSum(playerHand);
          const nSum = tileSum(hand);
          if (pSum <= nSum) {
            finishMatch(true, `Blocked board! You win (${pSum} vs ${nSum} pips)!`);
          } else {
            finishMatch(false, `Blocked board! ${challengerInfo.challenger.name} wins (${nSum} vs ${pSum} pips).`);
          }
          return;
        }
        setTurn('player');
        setStatus(`${challengerInfo.challenger.name} had to pass — your move!`);
        return;
      }

      options.sort((a, b) => b.score - a.score);
      const pick = options[0];
      const nextChain = placeOnChain(pick.tile, chain, pick.side);
      const nextNpc = hand.filter((t) => t.id !== pick.tile.id);

      parkAudio.playTileClack();
      setChain(nextChain);
      setNpcHand(nextNpc);
      setConsecutivePasses(0);

      if (nextNpc.length === 0) {
        finishMatch(
          false,
          `${challengerInfo.challenger.name} went out first! ${challengerInfo.challenger.loseQuote}`
        );
        return;
      }
      setTurn('player');
      setStatus(`${challengerInfo.challenger.name} played [${pick.tile.a}|${pick.tile.b}] — your turn!`);
    }, 620);

    return () => window.clearTimeout(timer);
  }, [turn, gameOver, npcHand, boneyard, chain, consecutivePasses, playerHand, challengerInfo.challenger, finishMatch]);

  useEffect(() => {
    boardEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'end' });
  }, [chain.length]);

  const leftEnd = chain.length > 0 ? chain[0].left : null;
  const rightEnd = chain.length > 0 ? chain[chain.length - 1].right : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-[min(620px,98vw)] max-h-[94dvh] overflow-y-auto rounded-xl border border-emerald-400/35 bg-[#0f1813] p-3.5 sm:p-4 text-slate-100 shadow-2xl">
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
                  Dominoes · vs {challengerInfo.challenger.name}
                </h2>
                <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-200">
                  {challengerInfo.challenger.skillLabel}
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/90">{status}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Dominoes"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#16231b] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Challenger Streak Bar */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#142019] px-3 py-1.5 text-[11px]">
          <span>
            {challengerInfo.challenger.name} holds{' '}
            <strong className="text-amber-300">{npcHand.length}</strong> tiles · Boneyard:{' '}
            <strong className="text-sky-300">{boneyard.length}</strong>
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

        {/* Felt Table Domino Chain */}
        <div className="mb-3 rounded-xl border-2 border-emerald-700/60 bg-[#173223] p-3 shadow-inner">
          <div className="mb-2 flex items-center justify-between text-[11px] font-mono text-emerald-200/80">
            <span>Left Open: {leftEnd !== null ? leftEnd : 'Any'}</span>
            <span>{chain.length} played</span>
            <span>Right Open: {rightEnd !== null ? rightEnd : 'Any'}</span>
          </div>
          <div className="botanical-scroll flex min-h-[76px] items-center gap-1.5 overflow-x-auto pb-1.5">
            {chain.length === 0 ? (
              <div className="mx-auto text-xs text-emerald-200/65">
                Table clear — tap any domino below to start the chain!
              </div>
            ) : (
              chain.map((d) => (
                <div
                  key={d.id}
                  className="flex shrink-0 items-center rounded-md border border-stone-300 bg-[#fbf8f1] shadow-md"
                >
                  <PipHalf value={d.left} compact />
                  <div className="h-5 w-[1px] bg-stone-400" />
                  <PipHalf value={d.right} compact />
                </div>
              ))
            )}
            <div ref={boardEndRef} />
          </div>
        </div>

        {/* Both-End Picker if Tile Fits Both Ends */}
        {pendingTile && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400/45 bg-amber-950/75 px-3 py-2 text-xs">
            <span className="font-medium text-amber-100">
              [{pendingTile.a}|{pendingTile.b}] fits both ends! Choose where to snap:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => commitPlayerTile(pendingTile, 'left')}
                className="min-h-[34px] rounded-md bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-500"
              >
                Play Left ({leftEnd})
              </button>
              <button
                type="button"
                onClick={() => commitPlayerTile(pendingTile, 'right')}
                className="min-h-[34px] rounded-md bg-sky-600 px-3 py-1 font-semibold text-white hover:bg-sky-500"
              >
                Play Right ({rightEnd})
              </button>
            </div>
          </div>
        )}

        {/* Action Row: Draw / Pass / New */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {turn === 'player' && !gameOver && !playableForPlayer && boneyard.length > 0 && (
              <button
                type="button"
                onClick={handleDraw}
                className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500 animate-pulse"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Draw from Boneyard ({boneyard.length})</span>
              </button>
            )}
            {turn === 'player' && !gameOver && !playableForPlayer && boneyard.length === 0 && (
              <button
                type="button"
                onClick={handlePass}
                className="min-h-[38px] rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
              >
                No Match — Pass Turn
              </button>
            )}
            {turn === 'player' && !gameOver && playableForPlayer && (
              <span className="text-xs text-emerald-300 font-medium">
                Green-bordered tiles match the board!
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={startNewRound}
            className="flex min-h-[36px] items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-3 py-1 text-xs font-medium text-slate-200 hover:bg-[#1f3126]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>New Round</span>
          </button>
        </div>

        {/* Player's Hand */}
        <div className="flex flex-wrap justify-center gap-2 rounded-xl border border-white/10 bg-[#142019] p-2.5">
          {playerHand.map((tile) => {
            const fits =
              turn === 'player' &&
              !gameOver &&
              (canPlaySide(tile, chain, 'left') || canPlaySide(tile, chain, 'right'));
            const isSelected = pendingTile?.id === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                disabled={!fits}
                onClick={() => handleTileTap(tile)}
                className={`flex flex-col items-center rounded-lg border-2 bg-[#fbf8f1] shadow transition-transform ${
                  isSelected
                    ? 'scale-105 border-amber-400 ring-2 ring-amber-400'
                    : fits
                    ? 'border-emerald-400 hover:-translate-y-0.5 active:scale-95'
                    : 'border-stone-400 opacity-50'
                }`}
              >
                <PipHalf value={tile.a} />
                <div className="h-[1px] w-6 bg-stone-400" />
                <PipHalf value={tile.b} />
              </button>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
          <span>Win reward: +190 Park Points &amp; +1 Dog Treat</span>
          <span className="flex items-center gap-1 text-amber-300">
            <Trophy className="h-3.5 w-3.5" />
            <span>2 wins in a row unlocks stronger NPC</span>
          </span>
        </div>
      </div>
    </div>
  );
};
