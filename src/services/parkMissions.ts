import {
  BotanyQuizQuestion,
  MissionTargetItem,
  ParkMission,
  ParkWorldData,
  ViennaTree,
} from '../types/vienna';

export interface ParkSuperlatives {
  tallestTree: ViennaTree | null;
  oldestTree: ViennaTree | null;
}

export function getParkSuperlatives(trees: ViennaTree[]): ParkSuperlatives {
  if (trees.length === 0) {
    return { tallestTree: null, oldestTree: null };
  }

  let tallestTree = trees[0];
  for (let i = 1; i < trees.length; i++) {
    const t = trees[i];
    if (
      t.heightMeters > tallestTree.heightMeters ||
      (t.heightMeters === tallestTree.heightMeters &&
        t.trunkCircumferenceCm > tallestTree.trunkCircumferenceCm) ||
      (t.heightMeters === tallestTree.heightMeters &&
        t.trunkCircumferenceCm === tallestTree.trunkCircumferenceCm &&
        t.crownDiameterMeters > tallestTree.crownDiameterMeters)
    ) {
      tallestTree = t;
    }
  }

  const withYear = trees.filter(
    (t) => t.plantingYear !== null && t.plantingYear >= 1750 && t.plantingYear <= 2026
  );

  let oldestTree: ViennaTree | null = null;
  if (withYear.length > 0) {
    oldestTree = withYear[0];
    for (let i = 1; i < withYear.length; i++) {
      const t = withYear[i];
      if (
        t.plantingYear! < oldestTree.plantingYear! ||
        (t.plantingYear === oldestTree.plantingYear &&
          t.trunkCircumferenceCm > oldestTree.trunkCircumferenceCm)
      ) {
        oldestTree = t;
      }
    }
  } else {
    oldestTree = trees[0];
    for (let i = 1; i < trees.length; i++) {
      if (trees[i].trunkCircumferenceCm > oldestTree.trunkCircumferenceCm) {
        oldestTree = trees[i];
      }
    }
  }

  return { tallestTree, oldestTree };
}

function pickClosestCandidate(
  trees: ViennaTree[],
  originX = 0,
  originZ = 0
): ViennaTree | null {
  if (trees.length === 0) return null;
  // Prefer mature fruiting specimens reasonably near center
  const sorted = [...trees].sort((a, b) => {
    const scoreA =
      Math.hypot(a.x - originX, a.z - originZ) - (a.heightMeters >= 5 ? 25 : 0);
    const scoreB =
      Math.hypot(b.x - originX, b.z - originZ) - (b.heightMeters >= 5 ? 25 : 0);
    return scoreA - scoreB;
  });
  return sorted[0];
}

export function buildParkMissions(data: ParkWorldData): ParkMission[] {
  const currentYear = new Date().getFullYear();
  const { tallestTree, oldestTree } = getParkSuperlatives(data.trees);
  const missions: ParkMission[] = [];

  // 1. Tallest Giant in the Park
  if (tallestTree) {
    const floors = Math.max(2, Math.round(tallestTree.heightMeters / 3.2));
    missions.push({
      id: 'mission-tallest',
      kind: 'tallest',
      title: 'Summit Check · Highest Tree',
      subtitle: `Find ${tallestTree.germanName} (${tallestTree.heightText})`,
      learningFact: `This towering ${tallestTree.germanName} rises ~${Math.round(
        tallestTree.heightMeters
      )} m tall — roughly as high as a ${floors}-story Viennese Gründerzeit building! Walk within 9 m or click it to study its canopy.`,
      rewardPts: 160,
      accentHex: '#f59e0b',
      completed: false,
      targets: [
        {
          id: `t-tallest-${tallestTree.id}`,
          label: `${tallestTree.germanName} (${tallestTree.heightText})`,
          sublabel: `${tallestTree.latinName} · Trunk ${tallestTree.trunkCircumferenceCm} cm`,
          badge: 'Highest Giant',
          x: tallestTree.x,
          z: tallestTree.z,
          tree: tallestTree,
          completed: false,
        },
      ],
    });
  }

  // 2. Oldest Living Veteran Tree
  if (oldestTree) {
    const age = oldestTree.plantingYear ? currentYear - oldestTree.plantingYear : null;
    const isSameAsTallest = tallestTree && oldestTree.id === tallestTree.id;
    missions.push({
      id: 'mission-oldest',
      kind: 'oldest',
      title: 'Time Capsule · Oldest Tree',
      subtitle: age
        ? `Visit ${oldestTree.germanName} (Planted ${oldestTree.plantingYear})`
        : `Visit veteran ${oldestTree.germanName} (${oldestTree.trunkCircumferenceCm} cm trunk)`,
      learningFact: age
        ? `Planted in ${oldestTree.plantingYear} (${age} years ago), this ${oldestTree.germanName} has watched over ${data.parkName} across generations${
            isSameAsTallest ? ' — and it is ALSO the tallest giant here!' : '.'
          }`
        : `With a massive ${oldestTree.trunkCircumferenceCm} cm trunk circumference, this veteran ${oldestTree.germanName} anchors the park’s old-growth ecosystem.`,
      rewardPts: 160,
      accentHex: '#a78bfa',
      completed: false,
      targets: [
        {
          id: `t-oldest-${oldestTree.id}`,
          label: oldestTree.germanName,
          sublabel: age
            ? `Planted ${oldestTree.plantingYear} (${age} yrs old)`
            : `Veteran Trunk ${oldestTree.trunkCircumferenceCm} cm`,
          badge: 'Oldest Veteran',
          x: oldestTree.x,
          z: oldestTree.z,
          tree: oldestTree,
          completed: false,
        },
      ],
    });
  }

  // 3. Edible Orchard & Nut Hunt: Haselnuss · Kirsche · Apfel · Birne (+ fallback edible species)
  const fruitTargets: MissionTargetItem[] = [];
  const usedIds = new Set<string>();

  const haselnuss = pickClosestCandidate(
    data.trees.filter(
      (t) =>
        t.genus.toLowerCase() === 'corylus' ||
        /hasel|baumhasel/i.test(`${t.germanName} ${t.rawSpecies}`)
    )
  );
  if (haselnuss) {
    usedIds.add(haselnuss.id);
    fruitTargets.push({
      id: `fruit-hazel-${haselnuss.id}`,
      label: `Haselnuss · ${haselnuss.germanName}`,
      sublabel: 'Look for fringed husks & double-toothed heart leaves',
      badge: 'Haselnuss',
      x: haselnuss.x,
      z: haselnuss.z,
      tree: haselnuss,
      completed: false,
    });
  }

  const kirsche = pickClosestCandidate(
    data.trees.filter((t) => {
      const full = `${t.rawSpecies} ${t.latinName} ${t.germanName}`.toLowerCase();
      if (full.includes('laurocerasus') || full.includes('kirschlorbeer')) return false;
      return (
        t.genus.toLowerCase() === 'prunus' &&
        (full.includes('avium') ||
          full.includes('cerasus') ||
          full.includes('kirsch') ||
          full.includes('serrulata'))
      );
    })
  );
  if (kirsche) {
    usedIds.add(kirsche.id);
    fruitTargets.push({
      id: `fruit-cherry-${kirsche.id}`,
      label: `Kirsche · ${kirsche.germanName}`,
      sublabel: 'Horizontal bark bands & ruby cherry clusters (discard pits)',
      badge: 'Kirsche',
      x: kirsche.x,
      z: kirsche.z,
      tree: kirsche,
      completed: false,
    });
  }

  const apfel = pickClosestCandidate(
    data.trees.filter(
      (t) =>
        t.genus.toLowerCase() === 'malus' ||
        /apfel/i.test(`${t.germanName} ${t.rawSpecies}`)
    )
  );
  if (apfel) {
    usedIds.add(apfel.id);
    fruitTargets.push({
      id: `fruit-apple-${apfel.id}`,
      label: `Apfel · ${apfel.germanName}`,
      sublabel: 'Spot red-gold apples in the rounded crown',
      badge: 'Apfel',
      x: apfel.x,
      z: apfel.z,
      tree: apfel,
      completed: false,
    });
  }

  const birne = pickClosestCandidate(
    data.trees.filter(
      (t) =>
        t.genus.toLowerCase() === 'pyrus' ||
        /birn/i.test(`${t.germanName} ${t.rawSpecies}`)
    )
  );
  if (birne) {
    usedIds.add(birne.id);
    fruitTargets.push({
      id: `fruit-pear-${birne.id}`,
      label: `Birne · ${birne.germanName}`,
      sublabel: 'Glossy dark leaves & golden-green hanging pears',
      badge: 'Birne',
      x: birne.x,
      z: birne.z,
      tree: birne,
      completed: false,
    });
  }

  // Top up up to 4 targets if any of Haselnuss/Kirsche/Apfel/Birne wasn't planted in this specific park
  if (fruitTargets.length < 4) {
    const extraEdibleOrder = ['juglans', 'castanea', 'cornus', 'morus', 'sambucus', 'tilia'];
    for (const genusKey of extraEdibleOrder) {
      if (fruitTargets.length >= 4) break;
      const cand = pickClosestCandidate(
        data.trees.filter((t) => !usedIds.has(t.id) && t.genus.toLowerCase() === genusKey)
      );
      if (cand) {
        usedIds.add(cand.id);
        fruitTargets.push({
          id: `fruit-extra-${cand.id}`,
          label: cand.germanName,
          sublabel: cand.botanical.edibleParts || cand.botanical.recognitionTip,
          badge: 'Edible Find',
          x: cand.x,
          z: cand.z,
          tree: cand,
          completed: false,
        });
      }
    }
  }

  if (fruitTargets.length > 0) {
    missions.push({
      id: 'mission-fruits',
      kind: 'fruits',
      title: 'Edible Fruit & Nut Hunt',
      subtitle: 'Discover Haselnuss, Kirsche, Apfel & Birne',
      learningFact:
        'Vienna’s public parks hold real fruiting trees — from Haselnuss & Walnuss to Wild Cherry, Apfel, Birne, and Dirndl! Walk up to each tree or press E to forage & check its close-up leaf.',
      rewardPts: 250,
      accentHex: '#22c55e',
      completed: false,
      targets: fruitTargets,
    });
  }

  // 4. Poison Scout (Safety Learning Mission)
  const poisonSpecimen = pickClosestCandidate(
    data.trees.filter((t) => t.botanical.edibility === 'poisonous')
  );
  if (poisonSpecimen) {
    missions.push({
      id: 'mission-poison',
      kind: 'poison',
      title: 'Toxic Lookalike Safety Scout',
      subtitle: `Identify ${poisonSpecimen.germanName} safely`,
      learningFact:
        poisonSpecimen.botanical.toxicWarning ||
        'Knowing toxic urban trees (like Yew, Golden Chain, or Horse Chestnut) keeps you and dogs safe while foraging.',
      rewardPts: 140,
      accentHex: '#ef4444',
      completed: false,
      targets: [
        {
          id: `poison-${poisonSpecimen.id}`,
          label: poisonSpecimen.germanName,
          sublabel: poisonSpecimen.botanical.recognitionTip,
          badge: 'Poison Check',
          x: poisonSpecimen.x,
          z: poisonSpecimen.z,
          tree: poisonSpecimen,
          completed: false,
        },
      ],
    });
  }

  // 5. Park Heritage & Drinking Fountain
  const heritageTargets: MissionTargetItem[] = [];
  if (data.landmarks.length > 0) {
    const lm = data.landmarks[0];
    heritageTargets.push({
      id: `lm-${lm.id}`,
      label: lm.name,
      sublabel: lm.categoryLabel,
      badge: 'Heritage',
      x: lm.x,
      z: lm.z,
      landmark: lm,
      completed: false,
    });
  }
  if (data.fountains.length > 0) {
    const f = data.fountains[0];
    heritageTargets.push({
      id: `fountain-${f.id}`,
      label: f.typeText || 'Wasserbrunnen',
      sublabel: 'Refill stamina with Vienna alpine spring water',
      badge: 'Brunnen',
      x: f.x,
      z: f.z,
      fountain: f,
      completed: false,
    });
  }
  if (heritageTargets.length > 0) {
    missions.push({
      id: 'mission-heritage',
      kind: 'heritage',
      title: 'Vienna Heritage & Brunnen',
      subtitle: 'Explore park history & refresh at a fountain',
      learningFact:
        'Vienna’s parks pair historic museums & monuments with free mountain-spring Trinkbrunnen fed from the Schneeberg & Rax Alps!',
      rewardPts: 140,
      accentHex: '#38bdf8',
      completed: false,
      targets: heritageTargets,
    });
  }

  return missions;
}

export function generateBotanyQuiz(data: ParkWorldData): BotanyQuizQuestion[] {
  const { tallestTree, oldestTree } = getParkSuperlatives(data.trees);
  const questions: BotanyQuizQuestion[] = [];

  if (tallestTree) {
    questions.push({
      id: 'quiz-tallest',
      prompt: `Which tree species holds the height record in ${data.parkName} (${tallestTree.heightText})?`,
      options: [
        tallestTree.germanName,
        tallestTree.genus.toLowerCase() === 'cornus' ? 'Rotbuche (Fagus)' : 'Dirndlstrauch (Cornus)',
        tallestTree.genus.toLowerCase() === 'malus' ? 'Eibe (Taxus)' : 'Zierapfel (Malus)',
      ],
      correctIndex: 0,
      explanation: `${tallestTree.germanName} (${tallestTree.latinName}) reaches ${tallestTree.heightText} with a ${tallestTree.trunkCircumferenceCm} cm trunk.`,
    });
  }

  if (oldestTree && oldestTree.plantingYear) {
    const yr = oldestTree.plantingYear;
    questions.push({
      id: 'quiz-oldest',
      prompt: `In what year was ${data.parkName}’s oldest cataloged tree (${oldestTree.germanName}) planted?`,
      options: [String(yr + 38), String(yr), String(Math.min(2024, yr + 64))],
      correctIndex: 1,
      explanation: `Planted in ${yr}, this veteran ${oldestTree.germanName} is ${
        new Date().getFullYear() - yr
      } years old today.`,
    });
  }

  questions.push({
    id: 'quiz-chestnut',
    prompt: 'Two chestnut trees grow in Vienna: Rosskastanie (Aesculus) and Edelkastanie (Castanea). Which one gives edible Maroni?',
    options: [
      'Edelkastanie — long toothed leaves & ultra-spiny urchin burrs',
      'Rosskastanie — big 7-finger palm leaves & smooth green spike balls',
      'Both are equally safe to eat raw off the ground',
    ],
    correctIndex: 0,
    explanation:
      'Only Edelkastanie (Sweet Chestnut) yields edible Maroni! Horse Chestnut (Rosskastanie) contains toxic aesculin.',
  });

  questions.push({
    id: 'quiz-yew',
    prompt: 'Why is the European Yew (Eibe / Taxus baccata) marked with a red Poison Ring?',
    options: [
      'Its bark stains hiking boots',
      'Needles, bark, and the black seed inside its red berry are deadly toxic',
      'It attracts Hundezone guard dogs',
    ],
    correctIndex: 1,
    explanation:
      'Yew contains lethal taxine alkaloids in every woody/green part and inside its berry seed.',
  });

  questions.push({
    id: 'quiz-hasel',
    prompt: 'How can you recognize a Turkish Hazel / Haselnuss (Corylus) in Vienna’s parks?',
    options: [
      'Paper-white bark & weeping golden twigs',
      'Corky pale-gray bark, broad serrated heart leaves & nuts in fringed husks',
      'Fan-shaped two-lobed golden leaves with no midrib',
    ],
    correctIndex: 1,
    explanation:
      'Corylus colurna (Baumhasel) has corky pale bark and clusters of hazelnuts wrapped in spiky fringed husks!',
  });

  return questions;
}
