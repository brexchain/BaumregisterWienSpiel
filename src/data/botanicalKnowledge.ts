import {
  BarkStyle,
  BotanicalAccentKind,
  BotanicalProfile,
  CanopyStyle,
  EdibilityCategory,
  FruitVisualKind,
  HeightTierInfo,
  HeightTierKey,
  LeafShape,
} from '../types/vienna';

export const HEIGHT_TIERS: Record<HeightTierKey, HeightTierInfo> = {
  over35: {
    key: 'over35',
    label: 'Over 35 m (Monumental)',
    shortLabel: '> 35 m',
    rangeText: '> 35 m',
    mapColor: '#F59E0B',
    threeColor: '#D97706',
    iconScale: 1.7,
    order: 5,
  },
  '20to35': {
    key: '20to35',
    label: '20 – 35 m (Canopy Giant)',
    shortLabel: '20–35 m',
    rangeText: '21–35 m',
    mapColor: '#10B981',
    threeColor: '#059669',
    iconScale: 1.35,
    order: 4,
  },
  '10to20': {
    key: '10to20',
    label: '10 – 20 m (Mature)',
    shortLabel: '10–20 m',
    rangeText: '11–20 m',
    mapColor: '#22C55E',
    threeColor: '#16A34A',
    iconScale: 1.05,
    order: 3,
  },
  '5to10': {
    key: '5to10',
    label: '5 – 10 m (Mid-Story)',
    shortLabel: '5–10 m',
    rangeText: '6–10 m',
    mapColor: '#84CC16',
    threeColor: '#65A30D',
    iconScale: 0.78,
    order: 2,
  },
  '0to5': {
    key: '0to5',
    label: '0 – 5 m (Sapling / Shrub)',
    shortLabel: '0–5 m',
    rangeText: '0–5 m',
    mapColor: '#A3E635',
    threeColor: '#84CC16',
    iconScale: 0.56,
    order: 1,
  },
};

export const HEIGHT_TIER_LIST: HeightTierInfo[] = [
  HEIGHT_TIERS.over35,
  HEIGHT_TIERS['20to35'],
  HEIGHT_TIERS['10to20'],
  HEIGHT_TIERS['5to10'],
  HEIGHT_TIERS['0to5'],
];

export const EDIBILITY_META: Record<
  EdibilityCategory,
  {
    label: string;
    shortLabel: string;
    color: string;
    bgClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  edible: {
    label: 'Edible',
    shortLabel: 'Edible',
    color: '#22C55E',
    bgClass: 'bg-emerald-950/90',
    borderClass: 'border-emerald-500/40',
    textClass: 'text-emerald-300',
  },
  conditional: {
    label: 'Conditionally Edible',
    shortLabel: 'Conditional',
    color: '#F59E0B',
    bgClass: 'bg-amber-950/90',
    borderClass: 'border-amber-500/40',
    textClass: 'text-amber-300',
  },
  'non-edible': {
    label: 'Non-Edible',
    shortLabel: 'Non-Edible',
    color: '#94A3B8',
    bgClass: 'bg-slate-900/90',
    borderClass: 'border-slate-500/40',
    textClass: 'text-slate-300',
  },
  poisonous: {
    label: 'Poisonous / Toxic',
    shortLabel: 'Poisonous',
    color: '#EF4444',
    bgClass: 'bg-red-950/90',
    borderClass: 'border-red-500/45',
    textClass: 'text-red-300',
  },
};

export function classifyHeightTier(heightCode: number, heightText: string): {
  tier: HeightTierKey;
  meters: number;
} {
  if (heightCode === 8 || />\s*35/.test(heightText)) return { tier: 'over35', meters: 38 };
  if (heightCode === 7 || /31-35/.test(heightText)) return { tier: '20to35', meters: 33 };
  if (heightCode === 6 || /26-30/.test(heightText)) return { tier: '20to35', meters: 28 };
  if (heightCode === 5 || /21-25/.test(heightText)) return { tier: '20to35', meters: 23 };
  if (heightCode === 4 || /16-20/.test(heightText)) return { tier: '10to20', meters: 18 };
  if (heightCode === 3 || /11-15/.test(heightText)) return { tier: '10to20', meters: 13 };
  if (heightCode === 2 || /6-10/.test(heightText)) return { tier: '5to10', meters: 8 };
  if (heightCode === 1 || /0-5/.test(heightText)) return { tier: '0to5', meters: 4 };
  return { tier: '5to10', meters: 8 };
}

export function parseCrownMeters(crownCode: number, crownText: string): number {
  const match = crownText?.match(/(\d+)\s*-\s*(\d+)/);
  if (match) return (Number(match[1]) + Number(match[2])) / 2;
  if (crownText?.includes('>')) {
    const num = Number(crownText.replace(/[^\d]/g, ''));
    if (num > 0) return num + 2;
  }
  const map: Record<number, number> = { 1: 2.5, 2: 5, 3: 8, 4: 11, 5: 14, 6: 17, 7: 20 };
  return map[crownCode] ?? 6;
}

export function parseSpeciesName(raw: string): {
  latinName: string;
  germanName: string;
  genus: string;
} {
  const cleaned = (raw || 'Unbekannte Baumart').trim();
  const parenMatch = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  const latinPart = (parenMatch ? parenMatch[1] : cleaned)
    .replace(/'[^']+'/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const germanName = parenMatch ? parenMatch[2].trim() : cleaned;
  const tokens = latinPart.split(/\s+/).filter(Boolean);
  const firstClean = (tokens[0] || '').toLowerCase();
  const rawGenus =
    firstClean === 'x' || firstClean === '×'
      ? (tokens[1] || 'unknown').toLowerCase()
      : firstClean || 'unknown';
  const genus = rawGenus.replace(/^[×x]/i, '').trim() || 'unknown';
  return { latinName: latinPart, germanName, genus };
}

const CONIFER_GENERA = new Set([
  'pinus',
  'picea',
  'abies',
  'larix',
  'taxus',
  'cedrus',
  'thuja',
  'chamaecyparis',
  'cupressus',
  'pseudotsuga',
  'tsuga',
  'metasequoia',
  'sequoiadendron',
  'juniperus',
  'taxodium',
]);

interface GenusRule {
  edibility: EdibilityCategory;
  summary: string;
  recognitionTip: string;
  edibleParts?: string;
  toxicWarning?: string;
  season?: string;
  foliageHex: string;
  barkStyle?: BarkStyle;
  canopyStyle?: CanopyStyle;
  accentKind?: BotanicalAccentKind;
}

const GENUS_RULES: Record<string, GenusRule> = {
  cornus: {
    edibility: 'edible',
    summary:
      'Cornelian Cherry ("Dirndlstrauch") is prized across Lower Austria and Vienna for tart ruby fruits rich in vitamin C.',
    recognitionTip:
      'Look for bright ruby-red oval berries (late summer) or early yellow blossoms on gnarled multi-stem bark.',
    edibleParts: 'Ripe dark-red fruits (raw when soft, jams, Dirndlsaft, liqueurs).',
    season: 'August – October',
    foliageHex: '#4f823f',
    accentKind: 'red-berries',
  },
  juglans: {
    edibility: 'edible',
    summary:
      'Walnut trees produce nutrient-dense nuts; unripe green walnuts are also gathered around June for traditional Viennese Nusslikör.',
    recognitionTip:
      'Smooth pale-gray bark with dark fissures, large compound leaves that smell spicy when crushed, and round green husks.',
    edibleParts: 'Ripe kernels (autumn), unripe green fruits (June for schnapps/syrup).',
    season: 'June & September – October',
    foliageHex: '#55823d',
    accentKind: 'walnuts',
  },
  corylus: {
    edibility: 'edible',
    summary:
      'Turkish Hazel ("Baumhasel" / "Haselnuss") is widely planted along Vienna parks and produces sweet edible hazelnuts inside bristly fringed husks.',
    recognitionTip:
      'Corky pale-gray furrowed bark, heart-shaped serrated leaves, and clustered hazelnuts tucked inside spiky leaf-like husks.',
    edibleParts: 'Roasted or raw hazelnut kernels (August – October).',
    season: 'August – October',
    foliageHex: '#51803e',
    accentKind: 'hazelnuts',
  },
  castanea: {
    edibility: 'edible',
    summary:
      'Sweet Chestnut ("Edelkastanie") yields Vienna’s beloved autumn "Maroni", roasted at street stands from October onward.',
    recognitionTip:
      'Long toothed lance-shaped leaves and ultra-spiny sea-urchin green burrs holding 2–3 shiny brown nuts.',
    edibleParts: 'Starchy nuts inside spiny burrs (roast or boil before eating).',
    season: 'October – November',
    foliageHex: '#497537',
    accentKind: 'chestnut-burrs',
  },
  morus: {
    edibility: 'edible',
    summary:
      'Mulberry trees bear sweet blackberry-like fruits; historic specimens still fruit generously in Vienna’s parks.',
    recognitionTip:
      'Variable lobed or mitten-shaped glossy leaves and dark-purple or creamy berries tucked along twigs.',
    edibleParts: 'Fully ripe white, red, or black berries.',
    season: 'June – August',
    foliageHex: '#598740',
    accentKind: 'purple-berries',
  },
  malus: {
    edibility: 'edible',
    summary:
      'Park and wild apple trees ("Apfelbaum" / "Zierapfel") produce crisp aromatic apples & crabapples prized for cider, strudel, and pectin-rich jellies.',
    recognitionTip:
      'Spreading rounded crown with soft oval serrated leaves, blush-white blossoms, and red-gold hanging apples.',
    edibleParts: 'Crisp fruit flesh (eat fresh when ripe or bake; discard seeds).',
    season: 'August – October',
    foliageHex: '#5b8a47',
    accentKind: 'apples',
  },
  pyrus: {
    edibility: 'edible',
    summary:
      'Wild and ornamental pear trees ("Birnbaum") yield sweet-aromatic pears with classic teardrop silhouette.',
    recognitionTip:
      'Upright pyramidal crown, dark checkered bark, glossy rounded leaves, and hanging yellow-green pears.',
    edibleParts: 'Ripe juicy fruits (fresh, dried "Kletzen", or poached).',
    season: 'August – October',
    foliageHex: '#548244',
    accentKind: 'pears',
  },
  carya: {
    edibility: 'edible',
    summary:
      'Shagbark Hickory ("Hickorynussbaum") is a prized walnut relative producing sweet, rich edible hickory nuts.',
    recognitionTip:
      'Long shaggy peeling bark strips, large 5–7 leaflet compound leaves, and thick 4-ribbed green nut husks.',
    edibleParts: 'Sweet rich nut kernels inside thick 4-part husks (autumn).',
    season: 'September – October',
    foliageHex: '#54803e',
    accentKind: 'walnuts',
  },
  pterocarya: {
    edibility: 'non-edible',
    summary:
      'Caucasian Wingnut ("Kaukasische Flügelnuss") forms sweeping multi-trunk crowns with long hanging chains of winged green nuts.',
    recognitionTip:
      'Long feathery compound leaves and dramatic 30cm pendulous curtains of winged green nutlets.',
    foliageHex: '#568542',
    accentKind: 'golden-pods',
  },
  cydonia: {
    edibility: 'edible',
    summary:
      'Quince ("Quittenbaum") produces intensely fragrant golden pear-shaped fruits baked into Viennese Quittenkäse and jellies.',
    recognitionTip:
      'Gnarled twisting branches, woolly-white leaf undersides, and fuzzy bright golden fruits.',
    edibleParts: 'Aromatic golden fruits (always cook/bake before eating).',
    season: 'September – November',
    foliageHex: '#5a8646',
    accentKind: 'pears',
  },
  ficus: {
    edibility: 'edible',
    summary:
      'Common Fig ("Feigenbaum") thrives in sheltered sunny Vienna courtyards and parks, yielding honey-sweet figs.',
    recognitionTip:
      'Thick 3–5 lobed sandpaper-textured leaves, smooth gray bark, and teardrop figs along twigs.',
    edibleParts: 'Soft ripe purple or green figs.',
    season: 'August – October',
    foliageHex: '#4f7f3e',
    accentKind: 'pears',
  },
  mespilus: {
    edibility: 'edible',
    summary:
      'Medlar ("Mispel") is a heritage orchard tree whose russet fruits soften ("blet") after late autumn frosts into spiced-apple paste.',
    recognitionTip:
      'Broad velvety leaves and distinctive open-crowned russet pomes.',
    edibleParts: 'Softened late-autumn fruits after frost or storage.',
    season: 'October – November',
    foliageHex: '#517d3e',
    accentKind: 'apples',
  },
  sambucus: {
    edibility: 'edible',
    summary:
      'Black Elder ("Holunder") is a cornerstone of Austrian foraging: fragrant cream blossoms for "Hollersaft" and dark berries for jam.',
    recognitionTip:
      'Pinnate opposite leaves, corky tan stems, flat umbrellas of cream flowers, or drooping purple-black berry clusters.',
    edibleParts: 'Blossoms (tea, syrup, fritters); ripe black berries ONLY when cooked.',
    toxicWarning: 'Unripe berries, leaves, bark, and raw seeds contain sambunigrin — always cook berries.',
    season: 'May – June & August – September',
    foliageHex: '#4c7b3d',
    accentKind: 'purple-berries',
  },
  tilia: {
    edibility: 'edible',
    summary:
      'Linden ("Linde") is one of Vienna’s most iconic park trees. Fragrant summer blossoms make classic herbal tea, and young spring leaves make tender salad greens.',
    recognitionTip:
      'Symmetrical heart-shaped leaves, dense dome crown, and pale cream-gold blossoms hanging from ribbon-like bracts.',
    edibleParts: 'Blossoms with bracts (calming tea) & translucent young spring leaves.',
    season: 'April – July',
    foliageHex: '#528742',
    accentKind: 'cream-blossoms',
  },
  crataegus: {
    edibility: 'edible',
    summary:
      'Hawthorn ("Weißdorn") offers edible young spring leaves and mealy autumn red haws used in teas and jellies.',
    recognitionTip:
      'Thorny twigs, deeply lobed small leaves, and bright clusters of crimson berries ("haws") in autumn.',
    edibleParts: 'Young leaves, blossoms, and ripe berry flesh (avoid crushing hard seeds).',
    season: 'May & September – October',
    foliageHex: '#4f7a3c',
    accentKind: 'red-berries',
  },
  sorbus: {
    edibility: 'edible',
    summary:
      'Rowan ("Eberesche") & Service Tree ("Speierling") fruits are tart raw but sweeten after frost or cooking.',
    recognitionTip:
      'Feathery compound leaves and bright orange-red berry clusters standing out against green foliage.',
    edibleParts: 'Ripe berries after frost and thorough cooking.',
    toxicWarning: 'Raw berries contain parasorbic acid until cooked or frozen.',
    season: 'September – November',
    foliageHex: '#57823e',
    accentKind: 'red-berries',
  },
  amelanchier: {
    edibility: 'edible',
    summary:
      'Juneberry ("Felsenbirne") bears sweet, blueberry-like purple pomes with an almond-hinted seed.',
    recognitionTip:
      'Graceful multi-stem silhouette with starry white spring blooms and dark purple summer berries.',
    edibleParts: 'Ripe dark-purple berries (raw or baked).',
    season: 'June – July',
    foliageHex: '#5c8449',
    accentKind: 'purple-berries',
  },
  celtis: {
    edibility: 'edible',
    summary:
      'Mediterranean Hackberry ("Zürgelbaum") thrives in Vienna’s warm summers and produces small sweet, date-flavored drupes.',
    recognitionTip:
      'Smooth elephant-gray bark with warty ridges and asymmetrical 3-veined rough leaves.',
    edibleParts: 'Thin sweet pulp of ripe dark-purple fruits (spit out the hard pit).',
    season: 'September – November',
    foliageHex: '#4c7940',
    barkStyle: 'beech',
  },
  fagus: {
    edibility: 'edible',
    summary:
      'European Beech ("Rotbuche") yields triangular beechnuts and mild, lemony young leaves in early spring.',
    recognitionTip:
      'Smooth silver-gray elephant-skin trunk, wavy-edged glossy leaves, and pointed cigar-shaped buds.',
    edibleParts: 'Young translucent spring leaves; roasted beechnut kernels (small quantities).',
    toxicWarning: 'Raw beechnuts contain fagin — roast before eating and consume sparingly.',
    season: 'April & October',
    foliageHex: '#497839',
    barkStyle: 'beech',
  },
  diospyros: {
    edibility: 'edible',
    summary:
      'Persimmon / Date-Plum ("Kaki / Dattelpflaume") bears honey-sweet orange autumn fruits that hang like glowing lanterns after leaf fall.',
    recognitionTip: 'Glossy dark-green leathery leaves and bright tangerine-orange tomato-like fruits in autumn.',
    edibleParts: 'Soft fully ripe orange-red fruits (eat raw or dried).',
    season: 'October – December',
    foliageHex: '#4b7e3c',
    accentKind: 'apricots',
  },
  asimina: {
    edibility: 'edible',
    summary:
      'Pawpaw ("Indianerbanane") produces creamy tropical-flavored green-yellow fruits tasting like mango meets banana.',
    recognitionTip: 'Large drooping tropical-looking leaves (up to 25 cm) and plump green-gold oblong fruits.',
    edibleParts: 'Creamy yellow custard pulp when soft (discard large brown seeds).',
    season: 'September – October',
    foliageHex: '#598a42',
    accentKind: 'pears',
  },
  ziziphus: {
    edibility: 'edible',
    summary: 'Jujube ("Chinesische Dattel / Brustbeere") yields crisp apple-like fruits turning chewy date-sweet.',
    recognitionTip: 'Glossy 3-veined bright-green leaves on zigzag twigs and shiny mahogany-brown oval fruits.',
    edibleParts: 'Fresh crisp green-gold or dried dark-brown fruits (spit pit).',
    season: 'September – October',
    foliageHex: '#5c8c46',
    accentKind: 'plums',
  },
  hippophae: {
    edibility: 'edible',
    summary: 'Sea Buckthorn ("Sanddorn") packs branches with vitamin-C-rich bright orange tart berries.',
    recognitionTip: 'Silvery-narrow willow-like leaves and dense clusters of neon-orange berries.',
    edibleParts: 'Bright orange berries (juice, syrup, jam).',
    season: 'August – October',
    foliageHex: '#6c8d6a',
    accentKind: 'red-berries',
  },
  rosa: {
    edibility: 'edible',
    summary: 'Wild Dog Rose ("Hagebutte / Heckenrose") produces vitamin-rich rosehips prized for Austrian Hagebuttenmarmelade.',
    recognitionTip: 'Pinnate toothed leaflets, fragrant five-petal roses, and bright scarlet oval hips.',
    edibleParts: 'Red fruit flesh & petals (scrape out itchy inner seeds/hairs).',
    season: 'September – November',
    foliageHex: '#548241',
    accentKind: 'red-berries',
  },
  ribes: {
    edibility: 'edible',
    summary: 'Currant / Ribisel ("Johannisbeere") produces translucent ruby, white, or black summer berries.',
    recognitionTip: 'Palmately 3–5 lobed aromatic leaves and hanging strings of juicy translucent berries.',
    edibleParts: 'Fresh ripe berries.',
    season: 'June – August',
    foliageHex: '#578642',
    accentKind: 'red-berries',
  },
  rubus: {
    edibility: 'edible',
    summary: 'Blackberry & Raspberry ("Brombeere / Himbeere") yield sweet juicy aggregate berries along sunny park edges.',
    recognitionTip: 'Compound toothed leaflets with white undersides and clusters of dark-purple or red berries.',
    edibleParts: 'Fresh ripe berries & dried young leaves for tea.',
    season: 'July – September',
    foliageHex: '#4f7d3d',
    accentKind: 'purple-berries',
  },
  elaeagnus: {
    edibility: 'edible',
    summary: 'Oleaster / Silverberry ("Ölweide") bears speckled tart-sweet red berries rich in lycopene.',
    recognitionTip: 'Shimmering silvery-scaled leaves and speckled scarlet-orange oblong berries.',
    edibleParts: 'Ripe speckled berries & fragrant spring nectar.',
    season: 'September – October',
    foliageHex: '#6f8f6f',
    accentKind: 'red-berries',
  },

  // === CONDITIONALLY EDIBLE ===
  prunus: {
    edibility: 'conditional',
    summary:
      'Stone-fruit genus spanning sweet cherries, plums, and bird cherries — note that Cherry Laurel (Prunus laurocerasus) is poisonous.',
    recognitionTip:
      'Horizontal glossy lenticel bands on reddish-brown bark and abundant pink or white spring blossoms.',
    edibleParts: 'Ripe flesh of sweet/sour cherries and plums (discard pits).',
    toxicWarning: 'Leaves, bark, and crushed pits contain cyanogenic glycosides.',
    season: 'June – September',
    foliageHex: '#5b8245',
    accentKind: 'pink-blossoms',
  },
  robinia: {
    edibility: 'conditional',
    summary:
      'Black Locust ("Scheinakazie") produces fragrant white flower clusters used for tempura-style "Akazienblüten-Kücherl", though the rest of the tree is toxic.',
    recognitionTip:
      'Deeply rope-furrowed bark, feathery compound leaves, paired thorns, and drooping white sweet-scented blossom clusters.',
    edibleParts: 'ONLY the fragrant white flower petals (remove green calyx/stems).',
    toxicWarning: 'Bark, leaves, roots, and seeds contain toxic lectins (robin & phasin).',
    season: 'May – June (blossoms only)',
    foliageHex: '#638e49',
    accentKind: 'cream-blossoms',
  },
  ginkgo: {
    edibility: 'conditional',
    summary:
      'Living fossil tree celebrated across Vienna’s parks; seeds are eaten in East Asian cuisine only after shelling and roasting.',
    recognitionTip:
      'Unmistakable fan-shaped two-lobed leaves that turn brilliant butter-gold in autumn.',
    edibleParts: 'Roasted inner nut kernels in small amounts.',
    toxicWarning: 'Fleshy outer seed coat causes skin irritation; raw seeds contain ginkgotoxin.',
    season: 'October – November',
    foliageHex: '#eab308',
    canopyStyle: 'ginkgo',
  },
  quercus: {
    edibility: 'conditional',
    summary:
      'Oak ("Eiche") acorns are rich in starch and historically roasted as coffee substitute or flour after leaching tannins.',
    recognitionTip:
      'Thick rugged fissured trunk, sturdy gnarled horizontal branches, and classic lobed oak leaves with acorns.',
    edibleParts: 'Acorn kernels ONLY after thorough water leaching.',
    toxicWarning: 'Raw acorns are intensely astringent and toxic in quantity due to tannins.',
    season: 'September – November',
    foliageHex: '#3e6b34',
  },
  acer: {
    edibility: 'conditional',
    summary:
      'Maple ("Ahorn") trees dominate Auer-Welsbach-Park; early spring sap and young shoots are edible, though Sycamore maple seeds are toxic to horses/dogs.',
    recognitionTip:
      'Opposite palm-shaped 5-lobed leaves and twin-winged "helicopter" samara seeds.',
    edibleParts: 'Early spring sap & tender young shoots.',
    toxicWarning: 'Acer pseudoplatanus seeds contain hypoglycin A — avoid seeds.',
    season: 'March – May',
    foliageHex: '#50823e',
  },
  pinus: {
    edibility: 'conditional',
    summary:
      'Pine ("Kiefer / Föhre") needles make vitamin-C tea and Stone Pine ("Zirbe") cones flavor iconic Austrian Zirbenschnaps.',
    recognitionTip:
      'Tall bare orange-brown upper bark and an unmistakable flat-topped tufted pine canopy.',
    edibleParts: 'Young bright-green spring tips, needle tea, and pine nuts.',
    toxicWarning: 'Distinguish from Yew (Taxus) which lacks bundled long needles and resin scent.',
    season: 'Spring & Autumn',
    foliageHex: '#2f5f3a',
    barkStyle: 'pine',
    canopyStyle: 'pine',
  },
  picea: {
    edibility: 'conditional',
    summary:
      'Spruce ("Fichte") bright-green May tips ("Maiwipferl") are harvested in Austria for citrusy syrup and honey.',
    recognitionTip:
      'Classic Christmas-tree tiered spire with stiff square needles attached to tiny woody pegs.',
    edibleParts: 'Fresh tender light-green spring shoot tips ("Maiwipferl").',
    season: 'April – May',
    foliageHex: '#285233',
    barkStyle: 'pine',
    canopyStyle: 'spruce',
  },
  larix: {
    edibility: 'conditional',
    summary:
      'European Larch ("Lärche") drops its soft needles each autumn, turning bright gold before winter.',
    recognitionTip:
      'Airy conical crown with soft bright-green or golden needle tufts arranged in rosettes.',
    edibleParts: 'Young spring needle tufts in small culinary garnishes.',
    season: 'April – May',
    foliageHex: '#658f3d',
    barkStyle: 'pine',
    canopyStyle: 'spruce',
  },
  betula: {
    edibility: 'conditional',
    summary:
      'Birch ("Birke") can be tapped in early spring for mineral-rich birch sap ("Birkensaft"), and young leaves make mild tea.',
    recognitionTip:
      'Unmistakable papery white bark marked with dark horizontal bands and graceful drooping twigs.',
    edibleParts: 'Early spring sap & young leaves (tea).',
    season: 'March – April',
    foliageHex: '#639046',
    barkStyle: 'birch',
    canopyStyle: 'weeping',
  },
  gleditsia: {
    edibility: 'conditional',
    summary:
      'Honey Locust ("Gleditschie") has sweet pulp inside long twisted pods (unlike toxic Black Locust).',
    recognitionTip:
      'Feathery dappled light-green foliage casting lacy shade and long twisted mahogany seed pods.',
    edibleParts: 'Sweet inner pod pulp when fresh; avoid hard seeds.',
    season: 'Autumn',
    foliageHex: '#669148',
  },

  // === POISONOUS / TOXIC ===
  taxus: {
    edibility: 'poisonous',
    summary:
      'European Yew ("Eibe") is one of Europe’s most toxic trees. Almost the entire plant contains lethal taxine alkaloids.',
    recognitionTip:
      'Ultra-dark evergreen flat needles arranged in two rows, reddish flaky bark, and unmistakable bright red cup-shaped berries.',
    toxicWarning:
      'DEADLY POISONOUS: Needles, bark, wood, and the seed inside the red berry are lethal. NEVER forage.',
    foliageHex: '#1b3d24',
    barkStyle: 'pine',
    canopyStyle: 'spruce',
    accentKind: 'red-berries',
  },
  laburnum: {
    edibility: 'poisonous',
    summary:
      'Golden Chain ("Goldregen") displays cascading yellow blossoms in May, yet every part is rich in cytisine alkaloid.',
    recognitionTip:
      'Smooth olive-green bark, clover-like 3-part leaves, and long hanging chains of bright yellow flowers or pea pods.',
    toxicWarning:
      'HIGHLY POISONOUS: Seeds, pods, flowers, bark, and roots contain cytisine neurotoxin.',
    foliageHex: '#57803f',
    accentKind: 'golden-pods',
  },
  aesculus: {
    edibility: 'poisonous',
    summary:
      'Horse Chestnut ("Rosskastanie") lines Vienna’s avenues. Unlike sweet Maroni (Castanea), its shiny nuts are toxic.',
    recognitionTip:
      'Huge 5–7 leaflet palm-shaped leaves, upright white/pink "candle" flower spikes, and spiky green balls holding glossy brown chestnuts.',
    toxicWarning:
      'POISONOUS: Raw nuts ("Kastanien"), leaves, and bark contain aesculin saponins causing severe GI distress.',
    foliageHex: '#436e36',
    accentKind: 'horse-chestnuts',
  },
  sophora: {
    edibility: 'poisonous',
    summary:
      'Japanese Pagoda Tree ("Schnurbaum") blooms in late summer with cream flowers and beaded pods that contain toxic alkaloids.',
    recognitionTip:
      'Greenish young twigs, airy compound leaves, and characteristic constricted "pearl-necklace" seed pods.',
    toxicWarning:
      'POISONOUS: Seeds, pods, bark, and sap contain cytisine and sophorine alkaloids.',
    foliageHex: '#5b8544',
    accentKind: 'golden-pods',
  },
  styphnolobium: {
    edibility: 'poisonous',
    summary:
      'Japanese Pagoda Tree ("Schnurbaum") — modern botanical classification of Sophora japonica; pods and seeds are toxic.',
    recognitionTip:
      'Airy compound leaves and translucent beaded green pods hanging in clusters.',
    toxicWarning: 'POISONOUS: Beaded pods, seeds, and bark contain toxic quinolizidine alkaloids.',
    foliageHex: '#5b8544',
    accentKind: 'golden-pods',
  },
  thuja: {
    edibility: 'poisonous',
    summary:
      'Arborvitae ("Lebensbaum") is a fragrant evergreen park conifer containing thujone essential oils.',
    recognitionTip:
      'Flat overlapping scale-like green sprays (not needles) with aromatic pineapple-cedar scent when crushed.',
    toxicWarning: 'POISONOUS: Foliage and cones contain neurotoxic thujone.',
    foliageHex: '#2f5b38',
    barkStyle: 'pine',
    canopyStyle: 'spruce',
  },
  ailanthus: {
    edibility: 'poisonous',
    summary:
      'Tree of Heaven ("Götterbaum") grows vigorously in urban Vienna; crushed foliage has a pungent odor and irritating sap.',
    recognitionTip:
      'Huge 60cm+ compound leaves with little glandular bumps at leaflet bases and clusters of reddish-tan winged seeds.',
    toxicWarning: 'TOXIC / IRRITANT: Sap and bark can cause dermatitis and cardiac irritation; not edible.',
    foliageHex: '#557d3d',
    accentKind: 'golden-pods',
  },
  koelreuteria: {
    edibility: 'poisonous',
    summary:
      'Golden Rain Tree ("Blasenbaum") shows yellow panicles and papery lantern seed pods in late summer.',
    recognitionTip:
      'Look for bright yellow flower sprays followed by pinkish-tan papery Chinese-lantern seed pods.',
    toxicWarning: 'POISONOUS: Seeds contain toxic saponins and cyanolipids.',
    foliageHex: '#588240',
    accentKind: 'golden-pods',
  },
  buxus: {
    edibility: 'poisonous',
    summary: 'Boxwood ("Buchsbaum") is an evergreen hedge shrub containing steroidal alkaloids.',
    recognitionTip: 'Small glossy oval opposite leaves and dense evergreen rounded form.',
    toxicWarning: 'POISONOUS: Leaves and bark contain buxine alkaloids.',
    foliageHex: '#2f5e34',
  },
  ilex: {
    edibility: 'poisonous',
    summary: 'Holly ("Stechpalme") has glossy spiny leaves and bright winter berries that are toxic to humans.',
    recognitionTip: 'Wavy dark-green glossy leaves with sharp spines and bright red winter berries.',
    toxicWarning: 'POISONOUS: Berries and leaves contain saponins and ilicin.',
    foliageHex: '#295331',
    accentKind: 'red-berries',
  },
  euonymus: {
    edibility: 'poisonous',
    summary: 'Spindle Tree ("Pfaffenhütchen") bears distinctive pink-orange autumn capsules that are strongly toxic.',
    recognitionTip: 'Bright four-lobed pink-orange "bishop’s hat" fruits revealing bright orange seeds.',
    toxicWarning: 'POISONOUS: Fruits, seeds, and bark contain cardiac glycosides.',
    foliageHex: '#4f763d',
    accentKind: 'red-berries',
  },

  // === NON-EDIBLE ===
  platanus: {
    edibility: 'non-edible',
    summary:
      'London Plane ("Ahornblättrige Platane") is Vienna’s signature grand boulevard & park tree with mottled camouflage bark.',
    recognitionTip:
      'Unmistakable flaking "camouflage" bark in cream, olive, and gray patches, plus hanging round spiky seed balls.',
    toxicWarning: 'Microscopic hairs on young leaves/seed balls can irritate airways in sensitive people.',
    foliageHex: '#4f8041',
    barkStyle: 'platanus',
  },
  paulownia: {
    edibility: 'non-edible',
    summary:
      'Empress Tree ("Blauglockenbaum") produces dramatic violet spring flowers before its huge heart-shaped leaves emerge.',
    recognitionTip:
      'Giant fuzzy elephant-ear leaves and upright panicles of fragrant lavender-violet trumpet flowers in spring.',
    foliageHex: '#5a8546',
    accentKind: 'violet-blossoms',
  },
  fraxinus: {
    edibility: 'non-edible',
    summary:
      'Ash ("Esche") and Flowering Ash ("Blumenesche") provide tall open-canopy shade across Vienna’s parks.',
    recognitionTip:
      'Jet-black velvet winter buds, opposite pinnate leaves, and drooping clusters of single-winged "oar" seeds.',
    foliageHex: '#528041',
  },
  ulmus: {
    edibility: 'non-edible',
    summary:
      'Elm ("Ulme") features asymmetrical serrated leaves and winged disc seeds ("samara") in spring.',
    recognitionTip:
      'Vase-shaped arching canopy and rough serrated leaves that are uneven ("lopsided") at the leaf base.',
    foliageHex: '#477538',
  },
  carpinus: {
    edibility: 'non-edible',
    summary:
      'Hornbeam ("Hainbuche") forms dense clipped avenues and pale-gray fluted trunks in Viennese parks.',
    recognitionTip:
      'Muscular, fluted silver-gray "sinewy" trunk and doubly serrated pleated leaves.',
    foliageHex: '#4c7c3d',
    barkStyle: 'beech',
  },
  populus: {
    edibility: 'non-edible',
    summary:
      'Poplar ("Pappel") grows rapidly to monumental heights (>35 m) across Vienna’s parks and wetlands.',
    recognitionTip:
      'Tall towering columnar or sweeping silhouette with triangular shimmering leaves on flat stems.',
    foliageHex: '#588943',
    canopyStyle: 'columnar',
  },
  salix: {
    edibility: 'non-edible',
    summary:
      'Willow ("Weide") gracefully frames Vienna’s park meadows; bark contains salicin (aspirin precursor, medicinal only).',
    recognitionTip:
      'Long cascading golden-green curtains of slender drooping branches and narrow lance leaves.',
    foliageHex: '#66944e',
    canopyStyle: 'weeping',
  },
  catalpa: {
    edibility: 'non-edible',
    summary:
      'Indian Bean Tree ("Trompetenbaum") displays huge heart-shaped leaves, orchid-like blooms, and long hanging pods.',
    recognitionTip:
      'Large tropical-looking heart leaves and unmistakable 30cm long hanging "cigar/bean" pods.',
    toxicWarning: 'Pods and roots contain catalpin — ornamental only.',
    foliageHex: '#5c8c44',
    accentKind: 'cream-blossoms',
  },
  liquidambar: {
    edibility: 'non-edible',
    summary:
      'Sweetgum ("Amberbaum") turns fiery crimson and amber each autumn with star-shaped leaves and spiky seed balls.',
    recognitionTip: 'Corky ridged twigs, 5-pointed star leaves, and hanging woody spiked spheres.',
    foliageHex: '#b94a33',
  },
  liriodendron: {
    edibility: 'non-edible',
    summary:
      'Tulip Tree ("Tulpenbaum") grows tall and straight with distinctive four-lobed leaves and tulip-shaped summer flowers.',
    recognitionTip: 'Unique squared-off 4-lobed "cat-face" leaves and tall straight trunk.',
    foliageHex: '#568541',
  },
  alnus: {
    edibility: 'non-edible',
    summary:
      'Alder ("Erle") thrives in moist soils, fixing nitrogen and bearing tiny woody cones.',
    recognitionTip: 'Notched rounded leaves and tiny persistent dark woody cones alongside catkins.',
    foliageHex: '#426e37',
  },
  magnolia: {
    edibility: 'non-edible',
    summary: 'Magnolia brings early spring pink and ivory goblet blossoms to Vienna’s historic gardens.',
    recognitionTip: 'Smooth gray bark and large cup-shaped pink or creamy-white goblet flowers.',
    foliageHex: '#47743c',
    accentKind: 'pink-blossoms',
  },
};

const OAK_LEAF_GENERA = new Set(['quercus']);
const MAPLE_LEAF_GENERA = new Set(['acer', 'platanus', 'liquidambar']);
const HEART_LEAF_GENERA = new Set(['tilia', 'corylus', 'betula', 'catalpa', 'paulownia', 'cercis', 'populus']);
const COMPOUND_LEAF_GENERA = new Set([
  'juglans',
  'carya',
  'pterocarya',
  'fraxinus',
  'robinia',
  'aesculus',
  'sambucus',
  'sorbus',
  'ailanthus',
  'sophora',
  'gleditsia',
  'koelreuteria',
  'rhus',
  'rosa',
]);
const WILLOW_LEAF_GENERA = new Set(['salix', 'hippophae', 'elaeagnus']);

function deriveVisualMetadata(
  genus: string,
  latinName: string,
  edibility: EdibilityCategory,
  isConifer: boolean,
  canopyStyle: CanopyStyle,
  accentKind: BotanicalAccentKind
): {
  leafShape: LeafShape;
  fruitVisual: FruitVisualKind;
  fruitLabel: string;
  flavorNote: string;
} {
  let leafShape: LeafShape = 'orchard';
  if (isConifer) leafShape = 'needle';
  else if (genus === 'ginkgo' || canopyStyle === 'ginkgo') leafShape = 'ginkgo';
  else if (OAK_LEAF_GENERA.has(genus)) leafShape = 'oak';
  else if (MAPLE_LEAF_GENERA.has(genus)) leafShape = 'maple';
  else if (HEART_LEAF_GENERA.has(genus)) leafShape = 'heart';
  else if (COMPOUND_LEAF_GENERA.has(genus)) leafShape = 'compound';
  else if (WILLOW_LEAF_GENERA.has(genus) || canopyStyle === 'weeping') leafShape = 'willow';

  let fruitVisual: FruitVisualKind = 'none';
  if (edibility === 'poisonous') {
    fruitVisual = 'toxic';
  } else if (accentKind === 'apples') {
    fruitVisual = 'apple';
  } else if (accentKind === 'pears') {
    fruitVisual = 'pear';
  } else if (accentKind === 'cherries') {
    fruitVisual = 'cherry';
  } else if (accentKind === 'plums') {
    fruitVisual = 'plum';
  } else if (accentKind === 'apricots') {
    fruitVisual = 'apricot';
  } else if (accentKind === 'walnuts') {
    fruitVisual = 'walnut';
  } else if (accentKind === 'hazelnuts') {
    fruitVisual = 'hazelnut';
  } else if (accentKind === 'chestnut-burrs') {
    fruitVisual = 'chestnut';
  } else if (accentKind === 'red-berries' || accentKind === 'purple-berries') {
    fruitVisual = 'berry';
  } else if (
    accentKind === 'pink-blossoms' ||
    accentKind === 'cream-blossoms' ||
    accentKind === 'white-candles' ||
    accentKind === 'violet-blossoms'
  ) {
    fruitVisual = 'blossom';
  } else if (isConifer) {
    fruitVisual = 'cone';
  }

  const labelMap: Record<FruitVisualKind, string> = {
    apple: 'Crisp Red & Gold Apples',
    pear: 'Sweet Teardrop Pears / Figs',
    cherry: 'Ruby Twin Cherries',
    plum: 'Juicy Violet Plums / Zwetschke',
    apricot: 'Golden Apricots / Kaki',
    walnut: 'Green-Husked Walnuts',
    hazelnut: 'Fringed Hazelnut Clusters',
    chestnut: 'Spiny Maroni Chestnuts',
    berry: 'Ripe Park Berries',
    blossom: 'Fragrant Edible Blossoms',
    cone: 'Aromatic Cones',
    toxic: 'Toxic Berries / Seeds — Do Not Eat',
    none: edibility === 'edible' ? 'Young Leaves / Nuts' : 'Ornamental Foliage',
  };

  const flavorMap: Record<FruitVisualKind, string> = {
    apple: 'Bright crisp snap, sweet-tart orchard aroma — spot red/gold orbs on outer sunny twigs.',
    pear: 'Honeyed floral juiciness — look for teardrop fruits hanging below glossy oval leaves.',
    cherry: 'Juicy ruby bursts on long twin stems — spit out the hard pit.',
    plum: 'Rich purple skin with velvety bloom & jammy sweet flesh inside.',
    apricot: 'Velvety sun-warmed golden-orange flesh with classic stone-fruit sweetness.',
    walnut: 'Nutty, earthy & rich — look for round green husks under feathery 7-leaflet leaves.',
    hazelnut: 'Buttery sweet crunch tucked inside ruffled green leafy cups.',
    chestnut: 'Warm starchy sweetness once roasted — look for spiky sea-urchin green burrs.',
    berry: 'Tart-sweet vitamin boost in bright clustered berries (cook elder/rowan before eating).',
    blossom: 'Delicate floral honey notes — Linden & Black Locust petals brew classic Vienna tea & fritters.',
    cone: 'Resinous alpine forest aroma (Zirbe nuts edible in autumn).',
    toxic: 'Warning: Bright ornamental fruits/seeds contain alkaloids or cyanogenic compounds.',
    none: `Recognize ${latinName} by its ${leafShape} leaf silhouette and park bark.`,
  };

  return {
    leafShape,
    fruitVisual,
    fruitLabel: labelMap[fruitVisual],
    flavorNote: flavorMap[fruitVisual],
  };
}

function finalizeProfile(
  genus: string,
  latinName: string,
  base: Omit<BotanicalProfile, 'leafShape' | 'fruitVisual' | 'fruitLabel' | 'flavorNote'> & {
    fruitLabel?: string;
    flavorNote?: string;
  }
): BotanicalProfile {
  const derived = deriveVisualMetadata(
    genus,
    latinName,
    base.edibility,
    base.isConifer,
    base.canopyStyle,
    base.accentKind
  );
  return {
    ...derived,
    ...base,
    fruitLabel: base.fruitLabel ?? derived.fruitLabel,
    flavorNote: base.flavorNote ?? derived.flavorNote,
  };
}

export function classifyBotanicalProfile(
  rawSpecies: string,
  latinName: string,
  genus: string
): BotanicalProfile {
  const lowerFull = `${rawSpecies} ${latinName}`.toLowerCase();
  const isConifer = CONIFER_GENERA.has(genus);

  if (lowerFull.includes('prunus laurocerasus') || lowerFull.includes('kirschlorbeer')) {
    return finalizeProfile(genus, latinName, {
      edibility: 'poisonous',
      edibilityLabel: 'Poisonous / Toxic',
      summary:
        'Cherry Laurel ("Kirschlorbeer") is an evergreen ornamental shrub/tree whose leaves and seeds contain cyanogenic glycosides.',
      recognitionTip: 'Glossy leathery evergreen leaves and dark cherry-like toxic berries.',
      toxicWarning: 'POISONOUS: Leaves, berries, and pits release hydrogen cyanide if chewed.',
      isConifer: false,
      foliageHex: '#2f5d34',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: 'purple-berries',
    });
  }
  if (genus === 'morus' && (lowerFull.includes('fruitless') || lowerFull.includes('fruchtlos'))) {
    return finalizeProfile(genus, latinName, {
      edibility: 'non-edible',
      edibilityLabel: 'Non-Edible',
      summary:
        'Fruitless Mulberry cultivar ("Fruchtloser Maulbeerbaum") bred not to drop berries over park benches.',
      recognitionTip: 'Glossy lobed mulberry leaves without hanging fruit clusters.',
      isConifer: false,
      foliageHex: '#598740',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: 'none',
    });
  }
  if (lowerFull.includes('prunus padus') || lowerFull.includes('prunus virginiana') || lowerFull.includes('traubenkirsche')) {
    return finalizeProfile(genus, latinName, {
      edibility: 'conditional',
      edibilityLabel: 'Conditionally Edible',
      summary: 'Bird Cherry ("Traubenkirsche") yields astringent dark berries used cooked in liqueurs/jams.',
      recognitionTip: 'Drooping racemes of fragrant white spring blossoms followed by shiny black berries.',
      edibleParts: 'Cooked ripe fruit pulp only.',
      toxicWarning: 'Pits, bark, and leaves contain cyanogenic glycosides.',
      season: 'August – September',
      isConifer: false,
      foliageHex: '#4e773e',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: 'purple-berries',
    });
  }
  // Apricots ("Marille") & Peaches ("Pfirsich") & Almonds ("Mandel")
  if (
    lowerFull.includes('armeniaca') ||
    lowerFull.includes('marille') ||
    lowerFull.includes('aprikose') ||
    lowerFull.includes('persica') ||
    lowerFull.includes('pfirsich') ||
    lowerFull.includes('dulcis') ||
    lowerFull.includes('amygdalus') ||
    lowerFull.includes('mandelbaum') ||
    lowerFull.includes('süßmandel')
  ) {
    const isAlmond =
      lowerFull.includes('dulcis') ||
      lowerFull.includes('amygdalus') ||
      lowerFull.includes('mandel');
    const isPeach = lowerFull.includes('persica') || lowerFull.includes('pfirsich');
    return finalizeProfile('prunus', latinName, {
      edibility: 'edible',
      edibilityLabel: 'Edible',
      summary: isAlmond
        ? 'Sweet Almond ("Mandelbaum") blooms early in rose-pink clouds and forms velvety green hulls holding sweet almonds.'
        : isPeach
        ? 'Park Peach ("Pfirsichbaum") produces fuzzy rosy-gold summer peaches packed with sweet nectar.'
        : 'Viennese Apricot ("Marillenbaum") yields fragrant sun-gold Marillen prized for Marillenknödel and jam.',
      recognitionTip: isAlmond
        ? 'Narrow lance-shaped serrated leaves and velvety oblong green almond hulls.'
        : 'Pointed serrated oval leaves with reddish twigs and bright velvety orange-gold fruits.',
      edibleParts: isAlmond
        ? 'Sweet kernels inside split autumn shells (avoid bitter ornamental almonds).'
        : 'Ripe juicy orange fruit flesh (discard hard inner stone).',
      season: isAlmond ? 'September – October' : 'July – August',
      fruitLabel: isAlmond ? 'Sweet Almonds' : isPeach ? 'Fuzzy Summer Peaches' : 'Golden Viennese Marillen',
      isConifer: false,
      foliageHex: '#5c8a47',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: isAlmond ? 'hazelnuts' : 'apricots',
    });
  }
  // Plums, Mirabelles, Zwetschke, Greengages ("Ringlotte"), Cherries
  if (
    (genus === 'prunus' ||
      lowerFull.includes('kirsch') ||
      lowerFull.includes('zwetsch') ||
      lowerFull.includes('pflaume') ||
      lowerFull.includes('mirabell') ||
      lowerFull.includes('ringlott') ||
      lowerFull.includes('reineclaud') ||
      lowerFull.includes('kriecherl')) &&
    !lowerFull.includes('serrulata') &&
    !lowerFull.includes('sargentii') &&
    !lowerFull.includes('yedoensis') &&
    !lowerFull.includes('subhirtella') &&
    !lowerFull.includes('blütenkirsche') &&
    !lowerFull.includes('zierkirsche') &&
    !lowerFull.includes('säulenkirsche') &&
    !lowerFull.includes('tokyokirsche') &&
    !lowerFull.includes('scharlachkirsche')
  ) {
    const isBlutpflaume = lowerFull.includes('nigra') || lowerFull.includes('blutpflaume');
    const isMirabelle =
      lowerFull.includes('syriaca') ||
      lowerFull.includes('mirabell') ||
      lowerFull.includes('ringlott') ||
      lowerFull.includes('reineclaud');
    const isPlum =
      !lowerFull.includes('avium') &&
      !lowerFull.includes('cerasus') &&
      !lowerFull.includes('gondouinii') &&
      (lowerFull.includes('domestica') ||
        lowerFull.includes('insititia') ||
        lowerFull.includes('spinosa') ||
        lowerFull.includes('zwetsch') ||
        lowerFull.includes('pflaume') ||
        lowerFull.includes('kriecherl') ||
        isMirabelle ||
        isBlutpflaume);
    return finalizeProfile('prunus', latinName, {
      edibility: 'edible',
      edibilityLabel: 'Edible',
      summary: isMirabelle
        ? 'Mirabelle / Greengage ("Mirabelle / Ringlotte") yields honey-sweet golden or emerald park plums.'
        : isPlum
        ? 'Plum / Zwetschke / Cherry-Plum ("Zwetschke / Pflaume / Kriecherl") yielding sweet-tart juicy plums in summer.'
        : 'Sweet, Sour, or Duke Cherry ("Kirsche") yielding glossy ruby cherries in summer after spring blooms.',
      recognitionTip:
        'Glossy reddish-brown bark with horizontal breathing bands (lenticels), twin leaf-stem glands, and abundant hanging cherries or plums.',
      edibleParts: 'Ripe sweet fruit flesh (always spit out the hard pit).',
      season: 'June – September',
      fruitLabel: isMirabelle
        ? 'Honey-Gold Mirabelle Plums'
        : isPlum
        ? 'Juicy Zwetschke / Purple Plums'
        : 'Glossy Ruby Park Cherries',
      isConifer: false,
      foliageHex: isBlutpflaume ? '#6d3544' : '#5b8447',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: isMirabelle ? 'apricots' : isPlum ? 'plums' : 'cherries',
    });
  }
  if (
    genus === 'prunus' &&
    (lowerFull.includes('serrulata') ||
      lowerFull.includes('sargentii') ||
      lowerFull.includes('yedoensis') ||
      lowerFull.includes('subhirtella') ||
      lowerFull.includes('blütenkirsche') ||
      lowerFull.includes('zierkirsche') ||
      lowerFull.includes('säulenkirsche') ||
      lowerFull.includes('tokyokirsche') ||
      lowerFull.includes('scharlachkirsche'))
  ) {
    return finalizeProfile(genus, latinName, {
      edibility: 'conditional',
      edibilityLabel: 'Conditionally Edible',
      summary:
        'Ornamental Flowering Cherry ("Zierkirsche / Blütenkirsche") famed for spring blossom clouds and small tart summer cherries.',
      recognitionTip:
        'Horizontal lenticel stripes on coppery bark, serrated leaves, pink spring blossoms, and small dark cherries.',
      edibleParts: 'Flowers can garnish desserts; small sour cherries cooked only (pits inedible).',
      toxicWarning: 'Leaves, bark, and pits contain cyanogenic glycosides.',
      season: 'April – July',
      isConifer: false,
      foliageHex: '#5c8449',
      barkStyle: 'standard',
      canopyStyle: 'broad',
      accentKind: 'cherries',
    });
  }
  if (genus === 'pinus' && (lowerFull.includes('cembra') || lowerFull.includes('pinea') || lowerFull.includes('zirbe'))) {
    return finalizeProfile(genus, latinName, {
      edibility: 'edible',
      edibilityLabel: 'Edible',
      summary: 'Swiss Stone Pine ("Zirbe") prized in Austria for edible pine nuts and aromatic cones.',
      recognitionTip: 'Soft bundles of 5 needles and plump violet-brown cones.',
      edibleParts: 'Edible pine nut kernels & resinous green cones for Zirbenschnaps.',
      season: 'June & Autumn',
      isConifer: true,
      foliageHex: '#2f5f3b',
      barkStyle: 'pine',
      canopyStyle: 'pine',
      accentKind: 'none',
    });
  }

  const rule = GENUS_RULES[genus];
  if (rule) {
    return finalizeProfile(genus, latinName, {
      edibility: rule.edibility,
      edibilityLabel: EDIBILITY_META[rule.edibility].label,
      summary: rule.summary,
      recognitionTip: rule.recognitionTip,
      edibleParts: rule.edibleParts,
      toxicWarning: rule.toxicWarning,
      season: rule.season,
      isConifer,
      foliageHex: rule.foliageHex,
      barkStyle: rule.barkStyle ?? (isConifer ? 'pine' : 'standard'),
      canopyStyle: rule.canopyStyle ?? (isConifer ? 'spruce' : 'broad'),
      accentKind: rule.accentKind ?? 'none',
    });
  }

  // German common-name & cultivar fallback so real edible park trees are never overlooked
  const keywordEdibles: Array<{
    match: RegExp;
    genusHint: string;
    label: string;
    accent: BotanicalAccentKind;
    summary: string;
    tip: string;
    parts: string;
    season: string;
    hex: string;
  }> = [
    {
      match: /apfel|malus/i,
      genusHint: 'malus',
      label: 'Park Apple / Apfelbaum',
      accent: 'apples',
      summary: 'Crisp apples & crabapples growing right in the park.',
      tip: 'Rounded crown, oval toothed leaves, and unmistakable red-gold hanging apples.',
      parts: 'Ripe crisp fruit flesh (discard seeds).',
      season: 'August – October',
      hex: '#5b8a47',
    },
    {
      match: /birn|pyrus/i,
      genusHint: 'pyrus',
      label: 'Park Pear / Birnbaum',
      accent: 'pears',
      summary: 'Sweet-aromatic wild or orchard pear specimen.',
      tip: 'Pyramidal crown, blocky dark bark, glossy oval leaves, and hanging teardrop pears.',
      parts: 'Ripe sweet pears (eat fresh or baked).',
      season: 'August – October',
      hex: '#548244',
    },
    {
      match: /walnuss|walnuß|juglans/i,
      genusHint: 'juglans',
      label: 'Walnut / Walnuss',
      accent: 'walnuts',
      summary: 'Aromatic walnut tree yielding green nuts in summer and rich kernels in autumn.',
      tip: 'Spicy-scented compound leaves and round green-husked walnuts.',
      parts: 'Ripe autumn kernels.',
      season: 'September – October',
      hex: '#55823d',
    },
    {
      match: /hasel|corylus/i,
      genusHint: 'corylus',
      label: 'Hazel / Hasel',
      accent: 'hazelnuts',
      summary: 'Hazelnut tree with fringed leafy cups enclosing sweet nuts.',
      tip: 'Corky pale bark, double-toothed heart leaves, and clustered hazelnuts.',
      parts: 'Hazelnut kernels.',
      season: 'August – October',
      hex: '#51803e',
    },
    {
      match: /edelkastanie|maroni|esskastanie|castanea/i,
      genusHint: 'castanea',
      label: 'Sweet Chestnut / Maroni',
      accent: 'chestnut-burrs',
      summary: 'Edible Sweet Chestnut yielding classic roastable Viennese Maroni.',
      tip: 'Long saw-toothed lance leaves and ultra-spiny green sea-urchin burrs.',
      parts: 'Roasted or boiled inner chestnut kernels.',
      season: 'October – November',
      hex: '#497537',
    },
    {
      match: /maulbeer|morus/i,
      genusHint: 'morus',
      label: 'Mulberry / Maulbeerbaum',
      accent: 'purple-berries',
      summary: 'Historic park mulberry bearing sweet dark-purple or creamy berries.',
      tip: 'Glossy asymmetrical/lobed leaves and blackberry-like fruit clusters.',
      parts: 'Fully ripe berries.',
      season: 'June – August',
      hex: '#598740',
    },
    {
      match: /quitte|cydonia/i,
      genusHint: 'cydonia',
      label: 'Quince / Quitte',
      accent: 'pears',
      summary: 'Fragrant golden pear-shaped quince fruit prized for jams & Quittenkäse.',
      tip: 'Gnarled branches, woolly leaf undersides, and fuzzy golden fruits.',
      parts: 'Cooked golden fruits.',
      season: 'September – November',
      hex: '#5a8646',
    },
    {
      match: /feige|ficus/i,
      genusHint: 'ficus',
      label: 'Fig / Feige',
      accent: 'pears',
      summary: 'Sheltered park fig tree producing honey-sweet figs.',
      tip: 'Large 3–5 lobed palm-like leaves and pear-shaped figs on twigs.',
      parts: 'Soft ripe figs.',
      season: 'August – October',
      hex: '#4f7f3e',
    },
    {
      match: /dirndl|kornelkirsche|cornus mas/i,
      genusHint: 'cornus',
      label: 'Cornelian Cherry / Dirndl',
      accent: 'red-berries',
      summary: 'Beloved Austrian Dirndlstrauch with tart ruby vitamin-C berries.',
      tip: 'Curved-vein oval leaves and glossy scarlet oval berries.',
      parts: 'Soft ripe ruby berries.',
      season: 'August – October',
      hex: '#4f823f',
    },
    {
      match: /holunder|holler|sambucus/i,
      genusHint: 'sambucus',
      label: 'Elder / Holunder',
      accent: 'purple-berries',
      summary: 'Classic Austrian Holler with cream blossoms and dark cooked berries.',
      tip: 'Pinnate leaves, flat cream flower umbels, and drooping dark-purple berry clusters.',
      parts: 'Blossoms (tea/syrup); cooked ripe berries.',
      season: 'May – September',
      hex: '#4c7b3d',
    },
    {
      match: /felsenbirne|amelanchier|elsbeere|speierling|mehlbeere/i,
      genusHint: 'sorbus',
      label: 'Wild Fruit / Speierling / Elsbeere',
      accent: 'red-berries',
      summary: 'Traditional Viennese wild fruit tree yielding sweet-tart pomes.',
      tip: 'Crisp toothed/lobed leaves and bright red-amber autumn fruit clusters.',
      parts: 'Ripe/bletted or cooked wild fruits.',
      season: 'July – October',
      hex: '#57823e',
    },
    {
      match: /sanddorn|weißdorn|hagebutte|johannisbeere|ribisel|brombeere|himbeere|kaki|mispel/i,
      genusHint: 'malus',
      label: 'Edible Fruit / Berry Tree',
      accent: 'red-berries',
      summary: 'Recognized Vienna park fruit/berry specimen.',
      tip: 'Look for bright seasonal berries or orchard fruits along sunny outer branches.',
      parts: 'Ripe berries/fruits.',
      season: 'Summer – Autumn',
      hex: '#548241',
    },
  ];

  for (const kw of keywordEdibles) {
    if (kw.match.test(lowerFull) && !/rosskastanie|kirschlorbeer|eibe|goldregen/i.test(lowerFull)) {
      return finalizeProfile(kw.genusHint, latinName, {
        edibility: 'edible',
        edibilityLabel: 'Edible',
        summary: kw.summary,
        recognitionTip: kw.tip,
        edibleParts: kw.parts,
        season: kw.season,
        fruitLabel: kw.label,
        isConifer: false,
        foliageHex: kw.hex,
        barkStyle: 'standard',
        canopyStyle: 'broad',
        accentKind: kw.accent,
      });
    }
  }

  return finalizeProfile(genus, latinName, {
    edibility: 'non-edible',
    edibilityLabel: 'Non-Edible',
    summary: `${latinName} is an urban park specimen cataloged in Vienna’s official Baumkataster (MA 42). Treat unknown wild trees as non-edible unless positively identified.`,
    recognitionTip: `Examine leaf arrangement, bark texture, and ${isConifer ? 'needle bundles/cones' : 'crown branching'} to verify species.`,
    isConifer,
    foliageHex: isConifer ? '#2d5a37' : '#4f7d41',
    barkStyle: isConifer ? 'pine' : 'standard',
    canopyStyle: isConifer ? 'spruce' : 'broad',
    accentKind: 'none',
  });
}
