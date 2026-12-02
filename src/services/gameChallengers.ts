import { ParkGameId } from '../types/vienna';

export interface GameChallengerProfile {
  tier: 1 | 2 | 3 | 4;
  name: string;
  title: string;
  badgeText: string;
  badgeBg: string;
  skillLabel: string;
  introQuote: string;
  winQuote: string;
  loseQuote: string;
}

export interface GameProgressRecord {
  winStreak: number;
  totalWins: number;
  currentTier: 1 | 2 | 3 | 4;
}

const STORAGE_KEY = 'vienna-park-npc-challengers-v1';

const CHALLENGER_ROSTERS: Record<ParkGameId, GameChallengerProfile[]> = {
  chess: [
    {
      tier: 1,
      name: 'Klara',
      title: 'Park Bench Amateur',
      badgeText: 'KL',
      badgeBg: '#059669',
      skillLabel: 'Lv 1 · Casual',
      introQuote: '"Hi! I just learned how the knight jumps — play me!"',
      winQuote: '"Whoa, nice checkmate! Wait until my cousin hears!"',
      loseQuote: '"Haha, got your king! Rematch?"',
    },
    {
      tier: 2,
      name: 'Tobias',
      title: 'Gymnasium Chess Club',
      badgeText: 'TB',
      badgeBg: '#0284c7',
      skillLabel: 'Lv 2 · Club Tactics',
      introQuote: '"Klara sent me! Let us see if you spot forks and pins."',
      winQuote: '"Sharp calculation! Calling in our Stadtpark veteran now!"',
      loseQuote: '"Clean endgame! Try guarding your back rank next time!"',
    },
    {
      tier: 3,
      name: 'Frau Hofrat',
      title: 'Stadtpark Champion',
      badgeText: 'FH',
      badgeBg: '#d97706',
      skillLabel: 'Lv 3 · Tactical',
      introQuote: '"Impressive streak! I play every morning with an espresso."',
      winQuote: '"Bravissimo! Only Grandmaster Leopold stands above me!"',
      loseQuote: '"Patience wins in Vienna — let us reset the board!"',
    },
    {
      tier: 4,
      name: 'Leopold',
      title: 'Café Central Großmeister',
      badgeText: 'GM',
      badgeBg: '#e11d48',
      skillLabel: 'Lv 4 · Großmeister',
      introQuote: '"You beat everyone in the park! Now face full 2-ply foresight!"',
      winQuote: '"Unglaublich! You are the new Chess Monarch of Vienna!"',
      loseQuote: '"A worthy battle! Study that tactical sequence and try again!"',
    },
  ],
  backgammon: [
    {
      tier: 1,
      name: 'Lukas',
      title: 'Naschmarkt Dice Kid',
      badgeText: 'LK',
      badgeBg: '#10b981',
      skillLabel: 'Lv 1 · Beginner',
      introQuote: '"Let us roll the dice! Watch out for my lucky doubles!"',
      winQuote: '"Whoa, you raced all your checkers home so fast!"',
      loseQuote: '"Double sixes! Better luck on the next roll!"',
    },
    {
      tier: 2,
      name: 'Aylin',
      title: 'Tavla Café Regular',
      badgeText: 'AY',
      badgeBg: '#0ea5e9',
      skillLabel: 'Lv 2 · Smart Blots',
      introQuote: '"You beat Lukas twice? I never leave easy blots open!"',
      winQuote: '"Clean primes and hits! Wait until Emir shows up!"',
      loseQuote: '"Sent you to the bar! Wanna run it back?"',
    },
    {
      tier: 3,
      name: 'Emir',
      title: 'Donauinsel Tavla Ace',
      badgeText: 'EM',
      badgeBg: '#f59e0b',
      skillLabel: 'Lv 3 · Prime Builder',
      introQuote: '"Two wins in a row against Aylin! Let us build a 6-point wall."',
      winQuote: '"Masterful dice luck and timing! Calling the Grand Uncle!"',
      loseQuote: '"Locked behind my prime! Roll big to break free!"',
    },
    {
      tier: 4,
      name: 'Opa Hasan',
      title: 'Prater Backgammon Legend',
      badgeText: 'OH',
      badgeBg: '#be123c',
      skillLabel: 'Lv 4 · Grandmaster',
      introQuote: '"Fifty years on wooden boards! Show me your sharpest anchors!"',
      winQuote: '"Legend! You conquered the Prater Tavla Crown!"',
      loseQuote: '"Every pip counts! Roll again, young challenger!"',
    },
  ],
  dominoes: [
    {
      tier: 1,
      name: 'Mina',
      title: 'Playground Domino Kid',
      badgeText: 'MN',
      badgeBg: '#10b981',
      skillLabel: 'Lv 1 · Friendly',
      introQuote: '"Click any matching bone to snap it onto the felt table!"',
      winQuote: '"Awesome! Let me call my big brother Maxi!"',
      loseQuote: '"Domino!! I emptied my tray first!"',
    },
    {
      tier: 2,
      name: 'Maxi',
      title: 'Scout Camp Tile Shark',
      badgeText: 'MX',
      badgeBg: '#0284c7',
      skillLabel: 'Lv 2 · High-Pip Shedder',
      introQuote: '"Nice streak! I drop my heavy double-sixes first."',
      winQuote: '"You counted my suits! Oma Greta wants a match!"',
      loseQuote: '"Stuck drawing from the boneyard? Haha!"',
    },
    {
      tier: 3,
      name: 'Oma Greta',
      title: 'Coffeehouse Domino Queen',
      badgeText: 'OG',
      badgeBg: '#d97706',
      skillLabel: 'Lv 3 · Suit Blocker',
      introQuote: '"Tea is poured! Let us see if you can read my open ends."',
      winQuote: '"Splendid play! Only Professor Pip can challenge you now!"',
      loseQuote: '"Blocked you right on the 5s! Fancy another round?"',
    },
    {
      tier: 4,
      name: 'Prof. Pip',
      title: 'Wiener Domino Grandmaster',
      badgeText: 'PP',
      badgeBg: '#e11d48',
      skillLabel: 'Lv 4 · Master Strategist',
      introQuote: '"I track every played pip out of 28 tiles. Ready?"',
      winQuote: '"Flawless table control! Crowned Champion of Dominoes!"',
      loseQuote: '"Locked the board in my favor — try out-counting me next game!"',
    },
  ],
  tictactoe: [
    {
      tier: 1,
      name: 'Basti',
      title: 'First-Grader Challenger',
      badgeText: 'BS',
      badgeBg: '#10b981',
      skillLabel: 'Lv 1 · Playful',
      introQuote: '"Bet I can make a line before you! Pick 3x3, 4x4, or Drop-4!"',
      winQuote: '"Woaaah! Let me get my older sister Lena!"',
      loseQuote: '"Yay! Three in a row! Wanna play again?"',
    },
    {
      tier: 2,
      name: 'Lena',
      title: 'Park Puzzle Whiz',
      badgeText: 'LN',
      badgeBg: '#0284c7',
      skillLabel: 'Lv 2 · Blocks Lines',
      introQuote: '"Two wins in a row? I block every obvious line you try!"',
      winQuote: '"Ooh clever double trap! Here comes Coach Viktor!"',
      loseQuote: '"Spotted your line just in time! Rematch?"',
    },
    {
      tier: 3,
      name: 'Viktor',
      title: 'Prater Arcade Tactician',
      badgeText: 'VK',
      badgeBg: '#f59e0b',
      skillLabel: 'Lv 3 · Fork Hunter',
      introQuote: '"I build double threats so two lines open at once!"',
      winQuote: '"No way, you neutralized my forks! Meet Logic-Bot Ada!"',
      loseQuote: '"Caught you in a fork! Try grabbing the center first!"',
    },
    {
      tier: 4,
      name: 'Ada',
      title: 'Unbeatable Line Queen',
      badgeText: 'AD',
      badgeBg: '#dc2626',
      skillLabel: 'Lv 4 · Minimax Genius',
      introQuote: '"Full lookahead activated. Let us see you force a win!"',
      winQuote: '"Incredible!! You outsmarted the Line Queen of Vienna!"',
      loseQuote: '"Perfect defense and counter-line! One more try?"',
    },
  ],
};

function readAll(): Record<ParkGameId, GameProgressRecord> {
  const fallback: Record<ParkGameId, GameProgressRecord> = {
    chess: { winStreak: 0, totalWins: 0, currentTier: 1 },
    backgammon: { winStreak: 0, totalWins: 0, currentTier: 1 },
    dominoes: { winStreak: 0, totalWins: 0, currentTier: 1 },
    tictactoe: { winStreak: 0, totalWins: 0, currentTier: 1 },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    for (const id of ['chess', 'backgammon', 'dominoes', 'tictactoe'] as ParkGameId[]) {
      if (parsed[id]) {
        fallback[id] = {
          winStreak: Number(parsed[id].winStreak) || 0,
          totalWins: Number(parsed[id].totalWins) || 0,
          currentTier: Math.min(4, Math.max(1, Number(parsed[id].currentTier) || 1)) as 1 | 2 | 3 | 4,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function writeAll(state: Record<ParkGameId, GameProgressRecord>) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function getGameProgress(gameId: ParkGameId): GameProgressRecord {
  return readAll()[gameId];
}

export function getChallengerForTier(
  gameId: ParkGameId,
  tier: 1 | 2 | 3 | 4
): GameChallengerProfile {
  return CHALLENGER_ROSTERS[gameId][tier - 1];
}

export function getActiveChallenger(gameId: ParkGameId): {
  progress: GameProgressRecord;
  challenger: GameChallengerProfile;
  winsToNext: number;
} {
  const progress = getGameProgress(gameId);
  const challenger = getChallengerForTier(gameId, progress.currentTier);
  const winsToNext = progress.currentTier >= 4 ? 0 : 2 - (progress.winStreak % 2);
  return { progress, challenger, winsToNext };
}

/**
 * Records a win/loss vs the park NPC. Every 2 wins in a row summons a new, more skilled NPC!
 */
export function recordNpcMatchResult(
  gameId: ParkGameId,
  won: boolean
): {
  progress: GameProgressRecord;
  challenger: GameChallengerProfile;
  promoted: boolean;
  winsToNext: number;
} {
  const all = readAll();
  const prev = all[gameId];
  let nextStreak = won ? prev.winStreak + 1 : 0;
  let nextTier = prev.currentTier;
  let promoted = false;

  if (won && nextStreak >= 2 && prev.currentTier < 4) {
    // Advance every 2 consecutive wins!
    nextTier = (prev.currentTier + 1) as 1 | 2 | 3 | 4;
    nextStreak = 0;
    promoted = true;
  }

  const updated: GameProgressRecord = {
    winStreak: nextStreak,
    totalWins: prev.totalWins + (won ? 1 : 0),
    currentTier: nextTier,
  };
  all[gameId] = updated;
  writeAll(all);

  return {
    progress: updated,
    challenger: getChallengerForTier(gameId, updated.currentTier),
    promoted,
    winsToNext: updated.currentTier >= 4 ? 0 : 2 - updated.winStreak,
  };
}

const SPORT_LEAGUE_KEY = 'vienna-park-sport-league-v1';

interface SportLeagueRecord {
  tabletennisWins: number;
  basketballWins: number;
  footballWins: number;
  snowballWins: number;
}

function readSportLeague(): SportLeagueRecord {
  try {
    const raw = localStorage.getItem(SPORT_LEAGUE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        tabletennisWins: Number(p.tabletennisWins) || 0,
        basketballWins: Number(p.basketballWins) || 0,
        footballWins: Number(p.footballWins) || 0,
        snowballWins: Number(p.snowballWins) || 0,
      };
    }
  } catch {
    // ignore
  }
  return { tabletennisWins: 0, basketballWins: 0, footballWins: 0, snowballWins: 0 };
}

export function recordSportLeagueWin(kind: 'tabletennis' | 'basketball' | 'football' | 'snowball') {
  const cur = readSportLeague();
  if (kind === 'tabletennis') cur.tabletennisWins += 1;
  else if (kind === 'basketball') cur.basketballWins += 1;
  else if (kind === 'football') cur.footballWins += 1;
  else cur.snowballWins += 1;
  try {
    localStorage.setItem(SPORT_LEAGUE_KEY, JSON.stringify(cur));
  } catch {
    // ignore
  }
}

export function computeLeagueRankTitle(totalWins: number): { rankTitle: string; nextRankWins: number } {
  if (totalWins >= 12) return { rankTitle: 'Wien Legend', nextRankWins: 12 };
  if (totalWins >= 7) return { rankTitle: 'Bezirk Champion', nextRankWins: 12 };
  if (totalWins >= 3) return { rankTitle: 'Grätzl Pro', nextRankWins: 7 };
  return { rankTitle: 'Park Rookie', nextRankWins: 3 };
}

export function getLeagueSummary() {
  const boards = readAll();
  const sports = readSportLeague();
  const gameOrder: Array<{ id: ParkGameId; label: string }> = [
    { id: 'chess', label: 'Schach (Chess)' },
    { id: 'backgammon', label: 'Tavla (Backgammon)' },
    { id: 'dominoes', label: 'Dominoes' },
    { id: 'tictactoe', label: '3x3 & Line' },
  ];
  const entries: Array<{
    id: string;
    label: string;
    challengerName: string;
    tier: 1 | 2 | 3 | 4;
    wins: number;
    streak: number;
  }> = gameOrder.map((g) => {
    const prog = boards[g.id];
    const ch = getChallengerForTier(g.id, prog.currentTier);
    return {
      id: g.id,
      label: g.label,
      challengerName: ch.name,
      tier: prog.currentTier,
      wins: prog.totalWins,
      streak: prog.winStreak,
    };
  });
  entries.push(
    {
      id: 'tabletennis',
      label: 'Ping-Pong Court',
      challengerName: 'Ping-Pong Lukas',
      tier: Math.min(4, 1 + Math.floor(sports.tabletennisWins / 2)) as 1 | 2 | 3 | 4,
      wins: sports.tabletennisWins,
      streak: sports.tabletennisWins,
    },
    {
      id: 'basketball',
      label: '3-Point Shootout',
      challengerName: 'Court Shooter Maxi',
      tier: Math.min(4, 1 + Math.floor(sports.basketballWins / 2)) as 1 | 2 | 3 | 4,
      wins: sports.basketballWins,
      streak: sports.basketballWins,
    },
    {
      id: 'football',
      label: 'Football Penalties',
      challengerName: 'Keeper Karim',
      tier: Math.min(4, 1 + Math.floor(sports.footballWins / 2)) as 1 | 2 | 3 | 4,
      wins: sports.footballWins,
      streak: sports.footballWins,
    },
    {
      id: 'snowball',
      label: 'Winter Snowball Duel',
      challengerName: 'Frosty Olaf',
      tier: Math.min(4, 1 + Math.floor(sports.snowballWins / 2)) as 1 | 2 | 3 | 4,
      wins: sports.snowballWins,
      streak: sports.snowballWins,
    }
  );
  const totalWins = entries.reduce((sum, e) => sum + e.wins, 0);
  const { rankTitle, nextRankWins } = computeLeagueRankTitle(totalWins);
  return {
    rankTitle,
    totalWins,
    nextRankWins,
    crownUnlocked: totalWins >= 3,
    scooterPaintUnlocked: totalWins >= 5,
    legendUnlocked: totalWins >= 12,
    entries,
  };
}
