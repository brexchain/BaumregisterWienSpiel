import {
  GratzelNewspaperIssue,
  ParkKioskItemId,
  SideQuestId,
  SideQuestState,
} from '../types/vienna';

export interface ParkKioskMenuItem {
  id: ParkKioskItemId;
  title: string;
  subtitle: string;
  priceEur: number;
  requiresFruit: number;
  requiresWild: number;
  karmaDelta: number;
  scorePts: number;
}

export const PARK_KIOSK_MENU: ParkKioskMenuItem[] = [
  {
    id: 'maroni',
    title: 'Heiße Maroni',
    subtitle: 'Roasted chestnuts & nuts fresh from the copper brazier',
    priceEur: 5,
    requiresFruit: 1,
    requiresWild: 0,
    karmaDelta: 4,
    scorePts: 55,
  },
  {
    id: 'holunder-spritz',
    title: 'Holunder Lemonade',
    subtitle: 'Chilled elderflower orchard spritz for park walkers',
    priceEur: 4,
    requiresFruit: 1,
    requiresWild: 0,
    karmaDelta: 5,
    scorePts: 50,
  },
  {
    id: 'wald-teller',
    title: 'Wald-Grill Spezial',
    subtitle: 'Smoked forest BBQ platter served with rustic bread',
    priceEur: 9,
    requiresFruit: 0,
    requiresWild: 1,
    karmaDelta: 3,
    scorePts: 95,
  },
];

export const SIDE_QUEST_CATALOG: Record<
  SideQuestId,
  {
    id: SideQuestId;
    title: string;
    giver: string;
    description: string;
    goal: number;
    rewardEur: number;
    rewardPts: number;
  }
> = {
  'museum-cog': {
    id: 'museum-cog',
    title: 'Stolen Brass Cog · Technisches Museum',
    giver: 'Chief Curator Dr. Hofer',
    description:
      'A cheeky park squirrel ran off with an antique brass clockwork cog from Technisches Museum! Find the glinting cog in the park and bring peace back to the curator.',
    goal: 1,
    rewardEur: 12,
    rewardPts: 280,
  },
  'species-survey': {
    id: 'species-survey',
    title: 'Vienna Botanical Canopy Survey',
    giver: 'MA 42 City Botanist',
    description:
      'Inspect or forage 5 distinct tree genera across the park so Vienna MA 42 can log seasonal vitality.',
    goal: 5,
    rewardEur: 10,
    rewardPts: 240,
  },
  'market-delivery': {
    id: 'market-delivery',
    title: 'Grätzl Street Stand Hustle',
    giver: 'Schwendermarkt Baker',
    description:
      'Open your Pop-Up Park Stand and serve 3 delicious orders (Maroni, Holunder, or Wald-Grill) to hungry strollers.',
    goal: 3,
    rewardEur: 14,
    rewardPts: 260,
  },
};

export function createInitialSideQuestState(id: SideQuestId): SideQuestState {
  const def = SIDE_QUEST_CATALOG[id];
  return {
    id: def.id,
    title: def.title,
    giver: def.giver,
    description: def.description,
    stepText:
      id === 'museum-cog'
        ? 'Locate the spinning Golden Brass Cog in the park and pick it up'
        : id === 'species-survey'
        ? 'Inspect 5 different tree species (click trees around you)'
        : 'Serve 3 customers from your Pop-Up Park Stand',
    progress: 0,
    goal: def.goal,
    rewardEur: def.rewardEur,
    rewardPts: def.rewardPts,
  };
}

let newspaperSeq = 1;

export function buildGratzelNewspaperIssue(params: {
  parkName: string;
  tag: GratzelNewspaperIssue['tag'];
  headline: string;
  subhead: string;
  body: string;
}): GratzelNewspaperIssue {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return {
    id: `gz-${Date.now()}-${Math.random()}`,
    issueNumber: newspaperSeq++,
    headline: params.headline,
    subhead: params.subhead,
    body: params.body,
    tag: params.tag,
    timestampLabel: `${hh}:${mm} CET`,
    parkName: params.parkName,
  };
}
