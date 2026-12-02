import { AchievementDef, AchievementProgressState } from '../types/vienna';

export const ACHIEVEMENTS_STORAGE_KEY = 'vienna-baumkataster-achievements-v1';

export const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    id: 'first-tree',
    title: 'First Leaf Identified',
    description: 'Walk up to or inspect your first cataloged Vienna Baumkataster tree.',
    category: 'botany',
    rewardPts: 50,
    target: 1,
  },
  {
    id: 'trees-10',
    title: 'Park Naturalist',
    description: 'Discover 10 distinct Vienna trees during your park walks.',
    category: 'botany',
    rewardPts: 120,
    target: 10,
  },
  {
    id: 'trees-30',
    title: 'Urban Dendrologist',
    description: 'Catalog and inspect 30 different trees across Vienna.',
    category: 'botany',
    rewardPts: 250,
    target: 30,
  },
  {
    id: 'forage-1',
    title: 'First Harvest',
    description: 'Forage an edible tree like Haselnuss, Kirsche, Apfel, or Dirndl.',
    category: 'botany',
    rewardPts: 75,
    target: 1,
  },
  {
    id: 'forage-5',
    title: 'Vienna Forager',
    description: 'Safely forage 5 edible park specimens.',
    category: 'botany',
    rewardPts: 180,
    target: 5,
  },
  {
    id: 'poison-check',
    title: 'Toxic Lookalike Scout',
    description: 'Inspect or safely clear a poisonous specimen such as Eibe or Goldregen.',
    category: 'botany',
    rewardPts: 100,
    target: 1,
  },
  {
    id: 'building-1',
    title: 'Architectural Curious',
    description: 'Inspect a public building or monument to learn when, by whom, and why it was built.',
    category: 'buildings',
    rewardPts: 80,
    target: 1,
  },
  {
    id: 'buildings-3',
    title: 'Vienna Heritage Historian',
    description: 'Uncover the builder & history of 3 public buildings or landmarks.',
    category: 'buildings',
    rewardPts: 200,
    target: 3,
  },
  {
    id: 'wc-visit',
    title: 'Relief Navigator',
    description: 'Locate and check in at an official MA 48 public WC Anlage.',
    category: 'parklife',
    rewardPts: 60,
    target: 1,
  },
  {
    id: 'fountain-drink',
    title: 'Alpine Spring Sip',
    description: 'Drink from a Viennese Wasserbrunnen to restore stamina.',
    category: 'parklife',
    rewardPts: 60,
    target: 1,
  },
  {
    id: 'dog-treat',
    title: 'Hundezone Diplomat',
    description: 'Calm patrolling Hundezone dogs with a dog treat.',
    category: 'parklife',
    rewardPts: 80,
    target: 1,
  },
  {
    id: 'sport-win',
    title: 'Park Court Champion',
    description: 'Win a Table Tennis, Basketball 3-Point, Football, or Fitness challenge.',
    category: 'parklife',
    rewardPts: 150,
    target: 1,
  },
  {
    id: 'acorns-5',
    title: 'Golden Acorn Hunter',
    description: 'Collect 5 Golden Acorns hidden beneath Vienna’s park canopies.',
    category: 'explorer',
    rewardPts: 160,
    target: 5,
  },
  {
    id: 'gyro-walk',
    title: '360° Phone Walker',
    description: 'Activate Phone Gyro Look mode to turn around naturally with your phone.',
    category: 'explorer',
    rewardPts: 75,
    target: 1,
  },
  {
    id: 'tram-ride',
    title: 'Bim Conductor',
    description: 'Step into the cab and drive a Wiener Straßenbahn around the park.',
    category: 'explorer',
    rewardPts: 100,
    target: 1,
  },
  {
    id: 'parks-2',
    title: 'District Hopper',
    description: 'Explore 2 different Viennese parks (or use GPS My Current Park).',
    category: 'explorer',
    rewardPts: 140,
    target: 2,
  },
  {
    id: 'steps-1000',
    title: 'Park Fitness Walker',
    description: 'Walk 1,000 steps while enjoying Vienna’s trees and paths.',
    category: 'explorer',
    rewardPts: 140,
    target: 1000,
  },
  {
    id: 'route-1',
    title: 'Guided Trailblazer',
    description: 'Follow a trajectory route to a chosen point of interest.',
    category: 'explorer',
    rewardPts: 110,
    target: 1,
  },
];

export function createInitialAchievementState(): AchievementProgressState {
  return {
    unlockedIds: [],
    unlockedAt: {},
    treesDiscoveredTotal: 0,
    foragedTotal: 0,
    poisonCheckedTotal: 0,
    fountainsVisitedTotal: 0,
    wcVisitedTotal: 0,
    buildingsInspectedIds: [],
    treatsTossedTotal: 0,
    sportWinsTotal: 0,
    acornsTotal: 0,
    parksVisitedIds: [],
    stepsTotal: 0,
    routesCompletedTotal: 0,
    usedGyroLook: false,
    usedTram: false,
    usedBoat: false,
  };
}

export function loadAchievementState(): AchievementProgressState {
  try {
    const raw = localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY);
    if (!raw) return createInitialAchievementState();
    const parsed = JSON.parse(raw);
    return {
      ...createInitialAchievementState(),
      ...parsed,
      unlockedIds: Array.isArray(parsed.unlockedIds) ? parsed.unlockedIds : [],
      unlockedAt: parsed.unlockedAt && typeof parsed.unlockedAt === 'object' ? parsed.unlockedAt : {},
      buildingsInspectedIds: Array.isArray(parsed.buildingsInspectedIds)
        ? parsed.buildingsInspectedIds
        : [],
      parksVisitedIds: Array.isArray(parsed.parksVisitedIds) ? parsed.parksVisitedIds : [],
    };
  } catch {
    return createInitialAchievementState();
  }
}

export function saveAchievementState(state: AchievementProgressState): void {
  try {
    localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getAchievementProgressValue(
  id: string,
  state: AchievementProgressState
): number {
  switch (id) {
    case 'first-tree':
    case 'trees-10':
    case 'trees-30':
      return state.treesDiscoveredTotal;
    case 'forage-1':
    case 'forage-5':
      return state.foragedTotal;
    case 'poison-check':
      return state.poisonCheckedTotal;
    case 'building-1':
    case 'buildings-3':
      return state.buildingsInspectedIds.length;
    case 'wc-visit':
      return state.wcVisitedTotal;
    case 'fountain-drink':
      return state.fountainsVisitedTotal;
    case 'dog-treat':
      return state.treatsTossedTotal;
    case 'sport-win':
      return state.sportWinsTotal;
    case 'acorns-5':
      return state.acornsTotal;
    case 'gyro-walk':
      return state.usedGyroLook ? 1 : 0;
    case 'tram-ride':
      return state.usedTram ? 1 : 0;
    case 'parks-2':
      return state.parksVisitedIds.length;
    case 'steps-1000':
      return state.stepsTotal;
    case 'route-1':
      return state.routesCompletedTotal;
    default:
      return 0;
  }
}

export function evaluateNewUnlocks(
  state: AchievementProgressState
): { nextState: AchievementProgressState; newlyUnlocked: AchievementDef[] } {
  const unlockedSet = new Set(state.unlockedIds);
  const newlyUnlocked: AchievementDef[] = [];
  const nextUnlockedAt = { ...state.unlockedAt };
  const now = Date.now();

  for (const def of ACHIEVEMENT_DEFS) {
    if (unlockedSet.has(def.id)) continue;
    const val = getAchievementProgressValue(def.id, state);
    if (val >= def.target) {
      unlockedSet.add(def.id);
      nextUnlockedAt[def.id] = now;
      newlyUnlocked.push(def);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextState: state, newlyUnlocked: [] };
  }

  return {
    nextState: {
      ...state,
      unlockedIds: Array.from(unlockedSet),
      unlockedAt: nextUnlockedAt,
    },
    newlyUnlocked,
  };
}

export function getExplorerRank(unlockedCount: number): string {
  if (unlockedCount >= 14) return 'Grand Master of Vienna Parks';
  if (unlockedCount >= 10) return 'Senior Botanical Ranger';
  if (unlockedCount >= 6) return 'Vienna Park Naturalist';
  if (unlockedCount >= 3) return 'Botanical Scout';
  return 'Park Stroller';
}
