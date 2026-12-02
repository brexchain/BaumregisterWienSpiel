export type EdibilityCategory = 'edible' | 'conditional' | 'non-edible' | 'poisonous';

export type HeightTierKey = 'over35' | '20to35' | '10to20' | '5to10' | '0to5';

export interface HeightTierInfo {
  key: HeightTierKey;
  label: string;
  shortLabel: string;
  rangeText: string;
  mapColor: string;
  threeColor: string;
  iconScale: number;
  order: number;
}

export type BarkStyle = 'standard' | 'platanus' | 'birch' | 'pine' | 'beech';

export type CanopyStyle =
  | 'broad'
  | 'pine'
  | 'spruce'
  | 'columnar'
  | 'weeping'
  | 'ginkgo';

export type LeafShape =
  | 'oak'
  | 'maple'
  | 'heart'
  | 'orchard'
  | 'compound'
  | 'ginkgo'
  | 'willow'
  | 'needle';

export type FruitVisualKind =
  | 'apple'
  | 'pear'
  | 'cherry'
  | 'plum'
  | 'apricot'
  | 'walnut'
  | 'hazelnut'
  | 'chestnut'
  | 'berry'
  | 'blossom'
  | 'cone'
  | 'toxic'
  | 'none';

export type BotanicalAccentKind =
  | 'none'
  | 'red-berries'
  | 'purple-berries'
  | 'white-candles'
  | 'pink-blossoms'
  | 'cream-blossoms'
  | 'violet-blossoms'
  | 'golden-pods'
  | 'hazelnuts'
  | 'cherries'
  | 'apples'
  | 'pears'
  | 'apricots'
  | 'walnuts'
  | 'chestnut-burrs'
  | 'plums'
  | 'horse-chestnuts';

export interface BotanicalProfile {
  edibility: EdibilityCategory;
  edibilityLabel: string;
  summary: string;
  recognitionTip: string;
  edibleParts?: string;
  toxicWarning?: string;
  season?: string;
  fruitLabel?: string;
  flavorNote?: string;
  leafShape: LeafShape;
  fruitVisual: FruitVisualKind;
  isConifer: boolean;
  foliageHex: string;
  barkStyle: BarkStyle;
  canopyStyle: CanopyStyle;
  accentKind: BotanicalAccentKind;
}

export interface ViennaTree {
  id: string;
  baumId: number;
  baumNummer: string;
  rawSpecies: string;
  latinName: string;
  germanName: string;
  genus: string;
  lon: number;
  lat: number;
  x: number; // local meters East (+X)
  z: number; // local meters South (+Z)
  heightCode: number;
  heightText: string;
  heightMeters: number;
  heightTier: HeightTierKey;
  crownDiameterText: string;
  crownDiameterMeters: number;
  trunkCircumferenceCm: number;
  trunkRadiusMeters: number;
  plantingYear: number | null;
  district: number;
  street: string;
  botanical: BotanicalProfile;
}

export interface WaterFountain {
  id: string;
  typeText: string;
  typeCode: number;
  lon: number;
  lat: number;
  x: number;
  z: number;
}

export type SportActivityKind =
  | 'tabletennis'
  | 'basketball'
  | 'football'
  | 'volleyball'
  | 'fitness'
  | 'skate'
  | 'tennis'
  | 'multisport';

export interface SportSpot {
  id: string;
  name: string;
  source: 'sportstaetten' | 'spielplatz';
  categoryText: string;
  rawDetails: string;
  activities: SportActivityKind[];
  primaryActivity: SportActivityKind;
  areaSqm?: number;
  lon: number;
  lat: number;
  x: number;
  z: number;
}

export interface DogZone {
  id: string;
  name: string;
  areaText: string;
  fenced: boolean;
  fenceDetail: string;
  district: number;
  polygonLocal: Array<Array<{ x: number; z: number }>>;
  centroid: { x: number; z: number };
}

export interface GreenAreaPolygon {
  id: string;
  name: string;
  ringsLocal: Array<Array<{ x: number; z: number }>>;
}

export interface ParkSurfacePolygon {
  id: string;
  layer: string;
  ringLocal: Array<{ x: number; z: number }>;
  holesLocal?: Array<Array<{ x: number; z: number }>>;
  centroid: { x: number; z: number };
}

export interface ParkPreset {
  id: string;
  name: string;
  districtLabel: string;
  description: string;
  centerLon: number;
  centerLat: number;
  radiusMeters: number;
}

export type LandmarkKind = 'museum' | 'monument' | 'institution' | 'sight';

export interface PublicToilet {
  id: string;
  wcId: string;
  name: string;
  address: string;
  locationHint: string;
  category: string;
  openingHours: string;
  accessible: boolean;
  staffed: string;
  equipment: string;
  isActive: boolean;
  lon: number;
  lat: number;
  x: number;
  z: number;
}

export interface ParkLandmark {
  id: string;
  name: string;
  kind: LandmarkKind;
  categoryLabel: string;
  address: string;
  yearText?: string;
  builtYear?: string;
  builtBy?: string;
  builtWhy?: string;
  isPublicBuilding?: boolean;
  story: string;
  interestingFact: string;
  wikiQuery: string;
  thumbnailUrl?: string;
  website?: string;
  lon: number;
  lat: number;
  x: number;
  z: number;
}

export interface UbahnStation {
  id: string;
  name: string;
  lines: string;
  lon: number;
  lat: number;
  x: number;
  z: number;
}

export interface TransitLinePath {
  id: string;
  lines: string;
  kind: 'tram' | 'ubahn' | 'bus';
  pointsLocal: Array<{ x: number; z: number }>;
}

export interface ParkWorldData {
  parkName: string;
  subtitle: string;
  originLon: number;
  originLat: number;
  radiusMeters: number;
  trees: ViennaTree[];
  fountains: WaterFountain[];
  toilets: PublicToilet[];
  sports: SportSpot[];
  dogZones: DogZone[];
  landmarks: ParkLandmark[];
  greenAreas: GreenAreaPolygon[];
  meadows: ParkSurfacePolygon[];
  walkways: ParkSurfacePolygon[];
  sportFields: ParkSurfacePolygon[];
  buildings: ParkSurfacePolygon[];
  waterBodies: ParkSurfacePolygon[];
  ubahnStations: UbahnStation[];
  transitLines: TransitLinePath[];
}

export interface WikiMediaResult {
  title: string;
  thumbnailUrl: string | null;
  originalUrl: string | null;
  extract: string | null;
  wikiUrl: string | null;
  lang: 'de' | 'en' | 'fallback';
}

export type TreeColorMode = 'natural' | 'height' | 'edibility';
export type CameraControlMode = 'chase' | 'fpv' | 'aerial';
export type MapColorMode = 'height' | 'edibility';
export type ActiveVehicleMode = 'foot' | 'tram' | 'boat' | 'bike' | 'scooter' | 'fiaker';
export type ActiveBoardGame =
  | null
  | 'chess'
  | 'backgammon'
  | 'dominoes'
  | 'tictactoe'
  | 'tetris'
  | 'sudoku'
  | 'memory'
  | 'catcher'
  | 'snake'
  | 'whack'
  | 'breakout';
export type ParkGameId = 'chess' | 'backgammon' | 'dominoes' | 'tictactoe';
export type WildAnimalKind = 'boar' | 'deer' | 'bambi' | 'wolf';
export type ThrowableKind = 'rock' | 'pinecone' | 'chestnut' | 'duck' | 'snowball';
export type TimeOfDayMode = 'day' | 'sunset' | 'twilight';
export type SeasonMode = 'spring' | 'summer' | 'autumn' | 'winter';
export type WeatherMode = 'clear' | 'rain' | 'rainbow';
export type PicnicRecipeId = 'strudel' | 'schmarrn' | 'holunder';
export type FestivalThemeId = 'reindorfgassenfest' | 'schwendermarkt' | 'mariahilfer';
export type StageTrackId =
  | 'mozart_nachtmusik'
  | 'mozart_turca'
  | 'beethoven_elise'
  | 'beethoven_joy'
  | 'bach_minuet'
  | 'bach_prelude';

export type SideQuestId = 'museum-cog' | 'species-survey' | 'market-delivery';
export type ParkKioskItemId = 'maroni' | 'holunder-spritz' | 'wald-teller';

export interface SideQuestState {
  id: SideQuestId;
  title: string;
  giver: string;
  description: string;
  stepText: string;
  progress: number;
  goal: number;
  rewardEur: number;
  rewardPts: number;
  targetX?: number;
  targetZ?: number;
}

export interface GratzelNewspaperIssue {
  id: string;
  issueNumber: number;
  headline: string;
  subhead: string;
  body: string;
  tag: 'polizei' | 'kultur' | 'sport' | 'natur' | 'hustle';
  timestampLabel: string;
  parkName: string;
}

export interface LeagueDivisionEntry {
  id: string;
  label: string;
  challengerName: string;
  tier: number;
  wins: number;
  streak: number;
}

export interface LeagueSummary {
  rankTitle: string;
  totalWins: number;
  nextRankWins: number;
  crownUnlocked: boolean;
  scooterPaintUnlocked: boolean;
  legendUnlocked: boolean;
  entries: LeagueDivisionEntry[];
}

export interface ActiveBuffState {
  id: PicnicRecipeId;
  label: string;
  remainingSec: number;
}

export interface ParkActivityStation {
  id: string;
  kind:
    | 'chess'
    | 'backgammon'
    | 'dominoes'
    | 'tictactoe'
    | 'arcade'
    | 'boat'
    | 'tram'
    | 'ubahn'
    | 'memory'
    | 'catcher'
    | 'snake'
    | 'whack'
    | 'breakout'
    | 'gem';
  title: string;
  subtitle: string;
  description: string;
  x: number;
  z: number;
  meta?: string;
  isHidden?: boolean;
}

export interface BikeStation {
  id: string;
  name: string;
  x: number;
  z: number;
  availableBikes: number;
}

export interface StreetVehicleItem {
  id: string;
  kind: 'bike' | 'scooter';
  label: string;
  x: number;
  z: number;
  yaw: number;
}

export type MusicianInstrument = 'violin' | 'guitar' | 'accordion';

export interface ParkMusician {
  id: string;
  name: string;
  instrument: MusicianInstrument;
  pieceTitle: string;
  composer: string;
  x: number;
  z: number;
  tipsReceivedEur: number;
}

export interface NpcDialogueState {
  id: string;
  speaker: string;
  role: string;
  text: string;
  tone: 'challenge' | 'friendly' | 'music' | 'angry' | 'spicy';
  actionLabel?: string;
  actionKind?:
    | 'chess'
    | 'backgammon'
    | 'dominoes'
    | 'tictactoe'
    | 'snake'
    | 'whack'
    | 'breakout'
    | 'sport'
    | 'tip'
    | 'vehicle'
    | 'ride-bike'
    | 'ride-scooter'
    | 'bbq'
    | 'festival-egg'
    | 'festival-stand'
    | 'festival-stage'
    | 'fiaker'
    | 'adopt-dackel'
    | 'open-kiosk'
    | 'snowball-duel'
    | 'open-quests'
    | 'collect-cog';
  actionPayload?: string;
  targetId?: string;
}

export interface CommentatorCallout {
  id: string;
  headline: string;
  subline: string;
  comboCount: number;
  tone: 'hype' | 'chaos' | 'gem';
}

export interface VehicleHudState {
  mode: ActiveVehicleMode;
  label: string;
  speedKmh: number;
  tokensCollected: number;
  totalTokens: number;
}

export interface BbqStationItem {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface FestivalStandItem {
  id: string;
  name: string;
  treatLabel: string;
  hpBonus: number;
  staminaBonus: number;
  x: number;
  z: number;
}

export interface FestivalStageItem {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface FestivalEggItem {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface SimpleWorldPointItem {
  id: string;
  name: string;
  x: number;
  z: number;
}

export type NearbyFeature =
  | { kind: 'tree'; distance: number; item: ViennaTree }
  | { kind: 'fountain'; distance: number; item: WaterFountain }
  | { kind: 'toilet'; distance: number; item: PublicToilet }
  | { kind: 'sport'; distance: number; item: SportSpot }
  | { kind: 'dogzone'; distance: number; item: DogZone }
  | { kind: 'landmark'; distance: number; item: ParkLandmark }
  | { kind: 'station'; distance: number; item: ParkActivityStation }
  | { kind: 'musician'; distance: number; item: ParkMusician }
  | { kind: 'vehicle'; distance: number; item: StreetVehicleItem }
  | { kind: 'bbq'; distance: number; item: BbqStationItem }
  | { kind: 'festival-egg'; distance: number; item: FestivalEggItem }
  | { kind: 'festival-stand'; distance: number; item: FestivalStandItem }
  | { kind: 'festival-stage'; distance: number; item: FestivalStageItem }
  | { kind: 'fiaker'; distance: number; item: SimpleWorldPointItem }
  | { kind: 'dackel'; distance: number; item: SimpleWorldPointItem }
  | { kind: 'kiosk'; distance: number; item: SimpleWorldPointItem }
  | { kind: 'quest-cog'; distance: number; item: SimpleWorldPointItem }
  | { kind: 'snow-fort'; distance: number; item: SimpleWorldPointItem };

export interface AroundYouSummary {
  compassLabel: string;
  compassDeg: number;
  nearestStreet: string | null;
  facingTree: { tree: ViennaTree; distance: number } | null;
  facingBuilding: { landmark: ParkLandmark; distance: number } | null;
  nearestToilet: { toilet: PublicToilet; distance: number } | null;
  nearestActivity: { label: string; feature: NearbyFeature } | null;
  walkByHighlight: NearbyFeature | null;
}

export type RouteTargetCategory =
  | 'edible'
  | 'tallest'
  | 'sport'
  | 'building'
  | 'wc'
  | 'fountain'
  | 'dogzone'
  | 'tree'
  | 'hunt';

export interface ActiveRouteTarget {
  id: string;
  label: string;
  sublabel: string;
  category: RouteTargetCategory;
  x: number;
  z: number;
  colorHex: string;
  autoWalk: boolean;
  tree?: ViennaTree;
  landmark?: ParkLandmark;
  sport?: SportSpot;
  fountain?: WaterFountain;
  toilet?: PublicToilet;
  dogZone?: DogZone;
}

export interface WorkoutStats {
  steps: number;
  distanceMeters: number;
  calories: number;
  activeSeconds: number;
  stepGoal: number;
  treesPassedCount: number;
  ediblesSpottedCount: number;
  routesCompleted: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'botany' | 'buildings' | 'parklife' | 'explorer';
  rewardPts: number;
  target: number;
}

export interface AchievementProgressState {
  unlockedIds: string[];
  unlockedAt: Record<string, number>;
  treesDiscoveredTotal: number;
  foragedTotal: number;
  poisonCheckedTotal: number;
  fountainsVisitedTotal: number;
  wcVisitedTotal: number;
  buildingsInspectedIds: string[];
  treatsTossedTotal: number;
  sportWinsTotal: number;
  acornsTotal: number;
  parksVisitedIds: string[];
  stepsTotal: number;
  routesCompletedTotal: number;
  usedGyroLook: boolean;
  usedTram: boolean;
  usedBoat: boolean;
}

export interface PlayerConsequenceState {
  mode: 'none' | 'pursuit' | 'arrest_drive' | 'paralyzed';
  controlsDisabled: boolean;
  reason: string;
  remainingSec: number;
  distanceToStationMeters: number;
  stationName: string;
  npcHeatCount: number;
}

export interface GameStats {
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  score: number;
  treats: number;
  moneyEur: number;
  tipsGiven: number;
  windowsBroken: number;
  foragedCount: number;
  clearedPoisonCount: number;
  sportWins: number;
  acornsCollected: number;
  totalAcorns: number;
  secretsFound: number;
  totalSecrets: number;
  wildlifeBoops: number;
  trapsAvailable: number;
  trapsActive: number;
  wildCaughtCount: number;
  wildBagNames: string[];
  bbqCookedCount: number;
  npcsKnockedOut: number;
  insideDogZoneName: string | null;
  dogsChasing: number;
  karma: number;
  karmaTitle: string;
  rangerHeat: number;
  foragedBasket: string[];
  activeBuff: ActiveBuffState | null;
  boardGameWins: number;
  crownUnlocked: boolean;
  musicianDuetsUnlocked: boolean;
  festivalUnlocked: boolean;
  festivalTheme: FestivalThemeId;
  stageTrack: StageTrackId;
  policeStopsCount: number;
  consequence: PlayerConsequenceState;
  wantedStars: number;
  wantedReason: string;
  isHiddenInCover: boolean;
  hideoutSpotName: string | null;
  companionAdopted: boolean;
  companionName: string;
  companionHintText: string;
  kioskActive: boolean;
  kioskEarnedEur: number;
  kioskSalesCount: number;
  snowballDuelActive: boolean;
  snowballDuelScore: number;
  snowballDuelTimeLeft: number;
  activeSideQuest: SideQuestState | null;
  completedSideQuestIds: SideQuestId[];
  surveyedGeneraCount: number;
  leagueRank: string;
  leagueTotalWins: number;
  scooterPaintPerkUnlocked: boolean;
  parkLegendUnlocked: boolean;
  latestNewspaperHeadline: string | null;
  newspaperCount: number;
  fiakerRidesCount: number;
}

export interface MiniGameHudState {
  active: boolean;
  kind: 'tabletennis' | 'basketball' | 'football' | 'fitness';
  spotName: string;
  score: number;
  round: number;
  maxRounds: number;
  meterValue: number; // 0..1 oscillating meter
  sweetSpotStart: number;
  sweetSpotEnd: number;
  feedbackText: string;
  waitingInput: boolean;
  shootoutPts?: number;
  shootoutRack?: number;
  shootoutStreak?: number;
  shootoutTimeLeft?: number;
  isMoneyball?: boolean;
}

export type ParkMissionKind =
  | 'tallest'
  | 'oldest'
  | 'fruits'
  | 'poison'
  | 'heritage';

export interface MissionTargetItem {
  id: string;
  label: string;
  sublabel: string;
  badge?: string;
  x: number;
  z: number;
  tree?: ViennaTree;
  landmark?: ParkLandmark;
  fountain?: WaterFountain;
  completed: boolean;
}

export interface ParkMission {
  id: string;
  kind: ParkMissionKind;
  title: string;
  subtitle: string;
  learningFact: string;
  rewardPts: number;
  accentHex: string;
  targets: MissionTargetItem[];
  completed: boolean;
}

export interface BotanyQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

