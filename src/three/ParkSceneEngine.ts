import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { parkAudio } from '../audio/parkAudio';
import {
  ActiveBoardGame,
  ActiveVehicleMode,
  AroundYouSummary,
  BikeStation,
  CameraControlMode,
  CommentatorCallout,
  DogZone,
  FestivalEggItem,
  FestivalStageItem,
  FestivalStandItem,
  FestivalThemeId,
  GameStats,
  GratzelNewspaperIssue,
  MiniGameHudState,
  NearbyFeature,
  NpcDialogueState,
  ParkActivityStation,
  ParkKioskItemId,
  ParkLandmark,
  ParkMusician,
  ParkSurfacePolygon,
  ParkWorldData,
  PicnicRecipeId,
  PublicToilet,
  SeasonMode,
  SideQuestId,
  SportSpot,
  StageTrackId,
  StreetVehicleItem,
  ThrowableKind,
  TimeOfDayMode,
  TreeColorMode,
  VehicleHudState,
  ViennaTree,
  WaterFountain,
  WeatherMode,
} from '../types/vienna';
import {
  buildGratzelNewspaperIssue,
  createInitialSideQuestState,
  PARK_KIOSK_MENU,
  SIDE_QUEST_CATALOG,
} from '../data/parkElevationsData';
import { getLeagueSummary, recordSportLeagueWin } from '../services/gameChallengers';
import {
  buildFiakerCarriageModel,
  buildHidingHedgeModel,
  buildLostBrassCogPickup,
  buildLoyalDackelModel,
  buildOpenAirKinoAndHeurigerModel,
  buildParkKioskStandModel,
  buildPoliceHelicopterModel,
  buildPoliceK9DogModel,
  buildWinterIceRinkAndFortModel,
  CompanionDogRig,
  drawOpenAirKinoFrame,
  FiakerRig,
  OpenAirKinoRig,
  ParkKioskStandRig,
  PoliceHelicopterRig,
  WinterIceRinkRig,
} from './worldElevationsModels';
import { ParkWildlifeSystem } from './parkWildlife';
import {
  buildBuildingFacadeSign,
  buildFestivalEasterEggModel,
  buildFestivalFoodStandModel,
  buildFestivalOverheadBunting,
  buildFestivalStageModel,
  buildPolicePatrolCarModel,
  buildPoliceStationModel,
  FestivalEggRig,
  FestivalStageRig,
  PolicePatrolCarRig,
  PoliceStationRig,
  updateStageBannerTheme,
} from './festivalAndBuildingModels';
import {
  buildArcadePavilionModel,
  buildBicycleModel,
  buildBikeStationModel,
  buildCollectibleTokenMesh,
  buildGoldenAcornMesh,
  buildHiddenGemShrineModel,
  buildLawnBoardTableModel,
  buildMeadowArcadeCabinetModel,
  buildParkChessStationModel,
  buildRiverBoatModel,
  buildScooterModel,
  buildSecretChestnutStandModel,
  buildSecretHollowStumpModel,
  buildStreetMusicianOnBenchModel,
  buildTramStopSignModel,
  buildUbahnEntranceModel,
  buildWienerStrassenbahnModel,
  buildWoodenPierModel,
  RiverBoatRig,
  StreetMusicianRig,
  TwoWheelRig,
  WienerTramRig,
} from './vehicleAndGameModels';
import { buildLandmarkMarker, LandmarkMarkerHandle } from './landmarkMarkers';
import {
  animateCharacterLimbs,
  buildInteractivePropModel,
  buildParkCharacter,
  buildParkRangerActor,
  buildPoliceOfficerActor,
  CharacterRig,
  DogActor,
  isPointInDogZone,
  populateParkActors,
  SportNpcCluster,
  StrollingNpc,
  tickNpcKnockdown,
  triggerNpcKnockdown,
} from './proceduralActors';
import {
  buildHuntingGateAndBbqModel,
  buildParkGlassKioskModel,
  buildSpringTrapModel,
  buildWildAnimalModel,
  HuntingAndBbqRig,
  SpringTrapActor,
  WildAnimalActor,
} from './huntingAndBbqModels';
import {
  AnimatedFountainRef,
  buildDogZoneFence,
  buildParkBenchModel,
  buildParkLamppostModel,
  buildParkWelcomeTotem,
  buildPublicToiletModel,
  buildSportActivityModel,
  buildViennaStreetSignpost,
  buildWaterFountainModel,
} from './proceduralModels';
import { createProceduralTextures, ProceduralTextureSet } from './proceduralTextures';
import { doesTreeMatchFilter, RealisticTreeSystem, TrunkPlaquePool } from './realisticTrees';

export type ParkLayerFilter =
  | 'all'
  | 'edible'
  | 'conditional'
  | 'poisonous'
  | 'non-edible'
  | 'berries'
  | 'broadleaf'
  | 'conifer'
  | 'fountains'
  | 'wc'
  | 'sports'
  | 'dogzones'
  | 'landmarks';

export interface SceneCallbacks {
  onSelectTree: (tree: ViennaTree) => void;
  onSelectAmenity: (feature: NearbyFeature) => void;
  onProximityChange: (
    nearestTree: { tree: ViennaTree; distance: number } | null,
    nearestAmenity: NearbyFeature | null
  ) => void;
  onAroundYouChange?: (summary: AroundYouSummary) => void;
  onAerialDistanceChange?: (distanceMeters: number) => void;
  onVisitToilet?: (toilet: PublicToilet) => void;
  onGyroStateChange?: (active: boolean) => void;
  onWorkoutProgress?: (distanceDeltaMeters: number, activeDeltaSeconds: number) => void;
  onRouteEvent?: (event: 'arrived' | 'manual_pause') => void;
  onPlayerMove: (x: number, z: number, yawRad: number) => void;
  onPointerLockChange: (locked: boolean) => void;
  onContextLost: () => void;
  onStatsChange: (stats: GameStats) => void;
  onMiniGameChange: (state: MiniGameHudState | null) => void;
  onGameToast: (msg: string, tone?: 'info' | 'good' | 'warn') => void;
  onVehicleStateChange?: (state: VehicleHudState) => void;
  onOpenBoardGame?: (game: ActiveBoardGame) => void;
  onOpenTransitHub?: () => void;
  onThrowableChange?: (kind: ThrowableKind) => void;
  onNpcDialogueChange?: (dialogue: NpcDialogueState | null) => void;
  onCommentatorChange?: (callout: CommentatorCallout | null) => void;
  onNewspaperIssue?: (issue: GratzelNewspaperIssue) => void;
}

interface ActiveFireEffect {
  tree: ViennaTree;
  group: THREE.Group;
  flames: THREE.Mesh[];
  startedAt: number;
  duration: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _rayMouse = new THREE.Vector2();
const _splinePos = new THREE.Vector3();
const _splineTan = new THREE.Vector3();
const _rainDummy = new THREE.Object3D();

interface CollectibleToken {
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  kind: 'tram' | 'boat';
}

interface BuildingWallSeg {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  nx: number;
  nz: number;
  minY: number;
  maxY: number;
}

interface GlassShard {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  life: number;
  maxLife: number;
}

interface StreetVehicleRig {
  item: StreetVehicleItem;
  rig: TwoWheelRig;
  speed: number;
  wheelSpin: number;
}

interface IllegalParkRider {
  rider: CharacterRig;
  vehicleRig: TwoWheelRig;
  kind: 'bike' | 'scooter';
  x: number;
  z: number;
  yaw: number;
  speed: number;
  waypoints: Array<{ x: number; z: number }>;
  waypointIdx: number;
  stoppedTimer: number;
  phase: number;
  label: string;
}

interface PolicePatrolOfficer {
  rig: CharacterRig;
  x: number;
  z: number;
  yaw: number;
  patrolPts: Array<{ x: number; z: number }>;
  patrolIdx: number;
  targetRiderIdx: number | null;
  targetRogueIdx: number | null;
  whistleCooldown: number;
  phase: number;
}

interface MeadowGameKid {
  rig: CharacterRig;
  station: ParkActivityStation;
  x: number;
  z: number;
  yaw: number;
  phase: number;
}

interface RogueStoneProjectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

function buildPolygonShape(
  ring: Array<{ x: number; z: number }>,
  holes?: Array<Array<{ x: number; z: number }>>
): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(ring[0].x, -ring[0].z);
  for (let i = 1; i < ring.length; i++) {
    shape.lineTo(ring[i].x, -ring[i].z);
  }
  shape.closePath();

  if (holes) {
    for (const h of holes) {
      if (h.length < 3) continue;
      const holePath = new THREE.Path();
      holePath.moveTo(h[0].x, -h[0].z);
      for (let i = 1; i < h.length; i++) {
        holePath.lineTo(h[i].x, -h[i].z);
      }
      holePath.closePath();
      shape.holes.push(holePath);
    }
  }
  return shape;
}

function polygonAreaSqm(ring: Array<{ x: number; z: number }>): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    area += (ring[j].x + ring[i].x) * (ring[j].z - ring[i].z);
  }
  return Math.abs(area) * 0.5;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ParkSceneEngine {
  private container: HTMLElement;
  private callbacks: SceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private envRT: THREE.WebGLRenderTarget;
  private worldGroup: THREE.Group;
  private fxGroup: THREE.Group;
  private selectionRing: THREE.Mesh;
  private proximityRing: THREE.Mesh;

  private playerRig: CharacterRig;
  private wildlife: ParkWildlifeSystem;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private skyMat!: THREE.ShaderMaterial;
  private lampMaterials: THREE.MeshStandardMaterial[] = [];
  private activeThrowable: ThrowableKind = 'rock';
  private timeOfDay: TimeOfDayMode = 'day';
  private season: SeasonMode = 'summer';
  private weather: WeatherMode = 'clear';
  private outerGroundMat: THREE.MeshStandardMaterial | null = null;
  private lawnMats: THREE.MeshStandardMaterial[] = [];
  private parkWalkwayPolys: ParkSurfacePolygon[] = [];
  private rainInstMesh: THREE.InstancedMesh | null = null;
  private rainDrops: Float32Array | null = null;
  private rainbowArcGroup: THREE.Group | null = null;
  private strollers: StrollingNpc[] = [];
  private sportClusters: SportNpcCluster[] = [];
  private dogs: DogActor[] = [];

  private raycaster = new THREE.Raycaster();
  private clock = new THREE.Clock();
  private frameId = 0;
  private destroyed = false;

  // Player / Camera state
  private controlMode: CameraControlMode = 'chase';
  private playerPos = new THREE.Vector3(0, 0, 14);
  private velocity = new THREE.Vector3();
  private yaw = 0;
  private pitch = -0.14;
  private targetYaw = 0;
  private targetPitch = -0.14;
  private playerFacingYaw = 0;
  private walkPhase = 0;
  private swingTimer = 0;
  private kickTimer = 0;
  private swingTool: 'none' | 'axe' | 'torch' = 'none';

  private aerialFocus = new THREE.Vector3(0, 0, 0);
  private aerialDistance = 95;
  private aerialTargetDistance = 95;
  private aerialPitch = 0.72;
  private aerialYaw = 0.45;
  private aerialPlayerRing!: THREE.Mesh;
  private lastAerialBroadcastDist = -1;
  private verticalVel = 0;
  private isGrounded = true;

  // Input state
  private keys: Record<string, boolean> = {};
  private isDragging = false;
  private dragMoved = false;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private activePointers = new Map<number, { x: number; y: number }>();
  private prevPinchDist: number | null = null;
  private touchMoveVec = { x: 0, z: 0 };
  private inputPaused = false;

  // Mobile phone turn-around gyroscope (DeviceOrientation) state
  private gyroEnabled = false;
  private gyroBaselineAlpha: number | null = null;
  private gyroLatestHeadingRad: number | null = null;
  private gyroBaseYaw = 0;
  private lastAroundYouBroadcast = 0;

  // World data & instanced lookup maps
  private currentData: ParkWorldData | null = null;
  private treeColorMode: TreeColorMode = 'natural';
  private filterMode: ParkLayerFilter = 'all';

  private removedTreeIds = new Set<string>();
  private treeChopHits = new Map<string, number>();
  private foragedTreeIds = new Set<string>();

  private treeSystem: RealisticTreeSystem | null = null;
  private trunkPlaques: TrunkPlaquePool;

  private fountainsGroup: THREE.Group | null = null;
  private toiletsGroup: THREE.Group | null = null;
  private sportsGroup: THREE.Group | null = null;
  private dogZonesGroup: THREE.Group | null = null;
  private landmarksGroup: THREE.Group | null = null;
  private landmarkHandles: LandmarkMarkerHandle[] = [];
  private actorsGroup: THREE.Group | null = null;
  private animatedFountains: AnimatedFountainRef[] = [];
  private clickableAmenities: THREE.Object3D[] = [];

  // Game & FX state
  private stats: GameStats = {
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    score: 0,
    treats: 3,
    moneyEur: 25,
    tipsGiven: 0,
    windowsBroken: 0,
    foragedCount: 0,
    clearedPoisonCount: 0,
    sportWins: 0,
    acornsCollected: 0,
    totalAcorns: 10,
    secretsFound: 0,
    totalSecrets: 2,
    wildlifeBoops: 0,
    trapsAvailable: 4,
    trapsActive: 0,
    wildCaughtCount: 0,
    wildBagNames: [],
    bbqCookedCount: 0,
    npcsKnockedOut: 0,
    insideDogZoneName: null,
    dogsChasing: 0,
    karma: 0,
    karmaTitle: 'Park Stroller',
    rangerHeat: 0,
    foragedBasket: [],
    activeBuff: null,
    boardGameWins: 0,
    crownUnlocked: false,
    musicianDuetsUnlocked: false,
    festivalUnlocked: false,
    festivalTheme: 'reindorfgassenfest',
    stageTrack: 'mozart_nachtmusik',
    policeStopsCount: 0,
    consequence: {
      mode: 'none',
      controlsDisabled: false,
      reason: '',
      remainingSec: 0,
      distanceToStationMeters: 0,
      stationName: 'Polizeiinspektion Wien',
      npcHeatCount: 0,
    },
    wantedStars: 0,
    wantedReason: '',
    isHiddenInCover: false,
    hideoutSpotName: null,
    companionAdopted: false,
    companionName: 'Sisi (Park Dackel)',
    companionHintText: 'Adopt Sisi with 1 Dog Treat to sniff out hidden gems!',
    kioskActive: false,
    kioskEarnedEur: 0,
    kioskSalesCount: 0,
    snowballDuelActive: false,
    snowballDuelScore: 0,
    snowballDuelTimeLeft: 0,
    activeSideQuest: createInitialSideQuestState('museum-cog'),
    completedSideQuestIds: [],
    surveyedGeneraCount: 0,
    leagueRank: getLeagueSummary().rankTitle,
    leagueTotalWins: getLeagueSummary().totalWins,
    scooterPaintPerkUnlocked: getLeagueSummary().scooterPaintUnlocked,
    parkLegendUnlocked: getLeagueSummary().legendUnlocked,
    latestNewspaperHeadline: null,
    newspaperCount: 0,
    fiakerRidesCount: 0,
  };
  private rangerHeatVal = 0;
  private parkRanger: {
    rig: CharacterRig;
    x: number;
    z: number;
    cooldown: number;
    active: boolean;
    nextWhistleAt: number;
  } | null = null;
  private trashCans: Array<{
    root: THREE.Group;
    lidGroup?: THREE.Group;
    x: number;
    z: number;
    lidY: number;
    lidVy: number;
    lidRotVel: number;
    cooldown: number;
  }> = [];
  private parkBalls: Array<{
    root: THREE.Group;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
  }> = [];
  private tippedMusicianIds = new Set<string>();
  private visitedChimeTreeIds = new Set<string>();
  private nextFootstepDist = 1.1;
  private lastDogBiteTime = 0;
  private activeFires: ActiveFireEffect[] = [];
  private burstParticles: BurstParticle[] = [];
  private buildingWalls: BuildingWallSeg[] = [];
  private glassShards: GlassShard[] = [];
  private brokenWindowDecals: THREE.Mesh[] = [];
  private wildAnimals: WildAnimalActor[] = [];
  private springTraps: SpringTrapActor[] = [];
  private huntingRig: HuntingAndBbqRig | null = null;
  private huntingSpot: { x: number; z: number; bbqX: number; bbqZ: number } | null = null;
  private cameraShakeTimer = 0;
  private cameraShakeMag = 0;
  private bbqDanceTimer = 0;
  private comboCount = 0;
  private comboExpiresAt = 0;
  private rotatingPropMeshes: THREE.Object3D[] = [];
  private sharedGlassMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.28,
    roughness: 0.08,
    metalness: 0.85,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  private sharedBrokenWindowMat = new THREE.MeshStandardMaterial({
    color: 0x090d12,
    roughness: 0.9,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });

  // Interactive Sport Mini-Game state
  private miniGame: MiniGameHudState | null = null;
  private miniGameSpot: SportSpot | null = null;
  private miniGameBall: THREE.Mesh | null = null;
  private miniGameShotAnim = 0;
  private miniGameShotHit = false;
  private miniGameRoundTimer = 0;
  private lastMiniGameBroadcast = 0;

  private nearestTreeCache: { tree: ViennaTree; distance: number } | null = null;
  private nearestAmenityCache: NearbyFeature | null = null;
  private lastProximityScan = 0;
  private lastHudBroadcast = 0;

  // Vehicles, Bikes/Scooters, Street Musicians, Boating Water & Playable Park Stations
  private activityStations: ParkActivityStation[] = [];
  private stationsGroup: THREE.Group | null = null;
  private vehicleMode: ActiveVehicleMode = 'foot';
  private tramCurve: THREE.CatmullRomCurve3 | null = null;
  private tramRig: WienerTramRig | null = null;
  private tramProgress = 0.08;
  private tramSpeed = 0; // m/s
  private tramLineLabel = '52';
  private boatRig: RiverBoatRig | null = null;
  private boatBounds = { cx: 0, cz: 110, halfW: 44, halfD: 8.5 };
  private boatPos = new THREE.Vector3(0, 0.05, 110);
  private boatYaw = Math.PI / 2;
  private boatSpeed = 0;
  private boatOarPhase = 0;
  private lastPaddleSfxTime = 0;
  private waterMesh: THREE.Mesh | null = null;
  private tramTokens: CollectibleToken[] = [];
  private boatTokens: CollectibleToken[] = [];
  private acornPickups: Array<{ mesh: THREE.Group; x: number; z: number; collected: boolean }> = [];
  private discoveredSecretIds = new Set<string>();
  private lastVehicleBroadcast = 0;
  private bikeStations: BikeStation[] = [];
  private streetVehicles: StreetVehicleRig[] = [];
  private activeVehicle: StreetVehicleRig | null = null;
  private musicianRigs: StreetMusicianRig[] = [];
  private lastBuskerSoundCheck = 0;
  private shownDialogueIds = new Map<string, number>();
  private lastNpcTalkCheck = 0;

  // Living city & park actors: rogue troublemakers, child gatherers, meadow kids, illegal riders, police, Straßenfest
  private illegalRiders: IllegalParkRider[] = [];
  private policeOfficers: PolicePatrolOfficer[] = [];
  private meadowGameKids: MeadowGameKid[] = [];
  private rogueProjectiles: RogueStoneProjectile[] = [];
  private festivalEggRig: FestivalEggRig | null = null;
  private festivalZoneGroup: THREE.Group | null = null;
  private festivalStageRig: FestivalStageRig | null = null;
  private festivalStands: FestivalStandItem[] = [];
  private festivalDancers: Array<{ rig: CharacterRig; baseX: number; baseZ: number; phase: number }> = [];
  private festivalStageItem: FestivalStageItem | null = null;
  private festivalCenter: { x: number; z: number; streetYaw: number } | null = null;
  private lastFestivalMusicCheck = 0;
  private playerPoliceCooldown = 0;
  private rogueDogBiteCooldown = 0;
  private npcBustAlertCooldown = 0;
  private policeStations: PoliceStationRig[] = [];
  private policeCarRig: PolicePatrolCarRig | null = null;
  private policeCarState: {
    phase: 'idle' | 'approaching' | 'boarding' | 'driving_to_station';
    x: number;
    z: number;
    yaw: number;
    speed: number;
    reason: string;
    targetStation: PoliceStationRig | null;
    phaseTimer: number;
    nextSirenAt: number;
    illegalParkRideTimer: number;
    cooldown: number;
  } = {
    phase: 'idle',
    x: 0,
    z: 0,
    yaw: 0,
    speed: 0,
    reason: '',
    targetStation: null,
    phaseTimer: 0,
    nextSirenAt: 0,
    illegalParkRideTimer: 0,
    cooldown: 0,
  };
  private npcAttackStrikes = 0;
  private mobHitsReceived = 0;
  private lastMobPunchAt = 0;
  private paralyzedRemainingSec = 0;
  private lastParalyzedSync = 0;

  // AA+ Elevations: Wanted 1-5 & Helicopter/K9, Hideouts, Fiaker, U-Bahn Commuters, Loyal Dackel, Kiosk, Kino, Winter Rink, Side Quests & Newspaper
  private wantedHeatTimer = 0;
  private helicopterRig: PoliceHelicopterRig | null = null;
  private helicopterOrbitAngle = 0;
  private nextHeliPulseAt = 0;
  private k9Dogs: Array<{ rig: CompanionDogRig; x: number; z: number; phase: number; nextBarkAt: number }> = [];
  private hidingSpots: Array<{ name: string; x: number; z: number; radius: number }> = [];
  private fiakerRig: FiakerRig | null = null;
  private fiakerCurve: THREE.CatmullRomCurve3 | null = null;
  private fiakerState = { x: 0, z: 0, yaw: 0, speed: 0, progress: 0.12, phase: 0, nextHoofAt: 0 };
  private ubahnCommuters: Array<{
    rig: CharacterRig;
    hubX: number;
    hubZ: number;
    targetX: number;
    targetZ: number;
    waitTimer: number;
    phase: number;
  }> = [];
  private companionDackel: {
    rig: CompanionDogRig;
    x: number;
    z: number;
    yaw: number;
    phase: number;
    adopted: boolean;
    barkCooldown: number;
    lastHintCheck: number;
  } | null = null;
  private parkKioskRig: ParkKioskStandRig | null = null;
  private parkKioskSpot: { x: number; z: number } | null = null;
  private kioskCustomerCooldown = 5.0;
  private openAirKinoRig: OpenAirKinoRig | null = null;
  private kinoFrameIdx = 0;
  private kinoFrameTimer = 0;
  private winterRinkRig: WinterIceRinkRig | null = null;
  private winterRinkCenter: { x: number; z: number } | null = null;
  private nextSkateSfxAt = 0;
  private lostCogMesh: THREE.Group | null = null;
  private lostCogPos: { x: number; z: number; collected: boolean } | null = null;
  private surveyedGeneraSet = new Set<string>();
  private newspaperCooldownMap = new Map<string, number>();
  private scooterAccentMeshes: THREE.Mesh[] = [];
  private lastLeagueGoldApplied = false;

  // Active 3D Mission Beacon (tall soft light pillar + floating star marker)
  private missionBeaconGroup: THREE.Group;
  private missionBeaconBeamMat: THREE.MeshBasicMaterial;
  private missionBeaconRingMat: THREE.MeshBasicMaterial;
  private missionBeaconStarMat: THREE.MeshStandardMaterial;
  private missionBeaconStar: THREE.Mesh;

  // 3D Route Trajectory Waypoints & Guided Auto-Walk
  private routeGroup: THREE.Group;
  private routeTarget: { x: number; z: number; colorHex: string; label: string } | null = null;
  private routeAutoWalk = false;
  private routeWaypoints: Array<{ x: number; z: number }> = [];
  private routeLastBuildPos = new THREE.Vector2(Infinity, Infinity);
  private routeChevrons: THREE.Mesh[] = [];
  private routeBeamMesh!: THREE.Mesh;
  private routeBeamMat!: THREE.MeshBasicMaterial;
  private routeLabelSprite!: THREE.Sprite;
  private routeLabelCanvas!: HTMLCanvasElement;
  private routeLabelTex!: THREE.CanvasTexture;
  private lastRouteLabelKey = '';
  private routeDestPin!: THREE.Group;
  private pendingWorkoutMeters = 0;
  private pendingWorkoutSeconds = 0;
  private lastWorkoutBroadcast = 0;

  constructor(container: HTMLElement, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || 1, container.clientHeight || 1);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyHorizon = 0xcfe2d9;
    this.scene.background = new THREE.Color(skyHorizon);
    this.scene.fog = new THREE.FogExp2(skyHorizon, 0.003);

    this.camera = new THREE.PerspectiveCamera(
      62,
      (container.clientWidth || 1) / (container.clientHeight || 1),
      0.15,
      1400
    );

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    pmrem.dispose();

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.worldGroup = new THREE.Group();
    this.fxGroup = new THREE.Group();
    this.trunkPlaques = new TrunkPlaquePool(8);
    this.wildlife = new ParkWildlifeSystem({
      onScoreOrBonus: (points, reason, bonusTreat) =>
        this.awardExternalPoints(points, reason, bonusTreat),
      onToast: (msg, tone) => this.callbacks.onGameToast(msg, tone),
      onBurst: (x, y, z, colorHex, count) => this.spawnBurst(x, y, z, colorHex, count),
      onPlayerBoopedBySquirrel: () => {
        parkAudio.playPlonk();
        this.callbacks.onGameToast(
          'Bonk! Cheeky Squirrel pelted your hat with a spiky chestnut!',
          'warn'
        );
      },
      onWildlifeBoop: () => {
        this.stats.wildlifeBoops += 1;
        this.emitStats();
      },
      onStrollerHit: (strollerIdx, vx, vz, throwKind) => {
        const npc = this.strollers[strollerIdx];
        if (!npc) return;
        const wType =
          throwKind === 'duck'
            ? 'duck'
            : throwKind === 'snowball'
            ? 'snowball'
            : 'stone';
        this.handleNpcSlapstickHit(npc.rig, vx, vz, wType);
      },
      onCustomHitCheck: (prevX, prevY, prevZ, nx, ny, nz, vx, vz, throwKind) => {
        // 0. Check Interactive Trash Cans & Park Balls
        for (const tc of this.trashCans) {
          const dSq = (tc.x - nx) ** 2 + (0.6 - ny) ** 2 + (tc.z - nz) ** 2;
          if (dSq < 1.2) {
            this.triggerTrashCanHit(tc);
            return true;
          }
        }
        for (const pb of this.parkBalls) {
          const dSq = (pb.x - nx) ** 2 + (pb.y + 0.25 - ny) ** 2 + (pb.z - nz) ** 2;
          if (dSq < 1.1) {
            this.launchParkBall(pb, vx * 0.45, vz * 0.45);
            return true;
          }
        }
        // 1. Check Wild Game (Wildschwein, Reh, Bambi, Wolf)
        for (const wa of this.wildAnimals) {
          if (wa.state === 'trapped' || wa.state === 'respawning') continue;
          const dx = wa.x - nx;
          const dy = 0.65 - ny;
          const dz = wa.z - nz;
          const midX = (prevX + nx) * 0.5;
          const midZ = (prevZ + nz) * 0.5;
          const dEnd = dx * dx + dy * dy + dz * dz;
          const dMid = (wa.x - midX) ** 2 + (0.65 - (prevY + ny) * 0.5) ** 2 + (wa.z - midZ) ** 2;
          if (dEnd < 1.85 || dMid < 1.85) {
            this.bagWildAnimal(wa, vx, vz, throwKind === 'duck' ? 'rubber duck' : 'stone');
            return true;
          }
        }
        // 1b. Check Winter Ice Rink Snowman Targets (Snowball Duel)
        if (this.winterRinkRig && this.winterRinkRig.root.visible) {
          for (const tgt of this.winterRinkRig.targets) {
            if (tgt.hitTimer > 0) continue;
            const dx = tgt.x - nx;
            const dy = 1.15 - ny;
            const dz = tgt.z - nz;
            if (dx * dx + dy * dy + dz * dz < 1.65) {
              tgt.hitTimer = 2.6;
              parkAudio.playSnowSplat();
              this.spawnBurst(tgt.x, 1.35, tgt.z, 0xe0f2fe, 20);
              if (this.stats.snowballDuelActive) {
                this.stats.snowballDuelScore += 1;
                this.stats.score += 55;
                this.triggerCommentator(
                  'FROSTY BULLSEYE!! ☃️',
                  `Snowman toppled! (${this.stats.snowballDuelScore} hits · +55 pts)`,
                  'hype'
                );
              } else {
                this.stats.score += 30;
                this.callbacks.onGameToast('SMACK! Knocked the Snowman Hat off! (+30 pts)', 'good');
              }
              this.emitStats();
              return true;
            }
          }
        }
        // 2. Check Sport Court NPCs
        for (const c of this.sportClusters) {
          for (const npc of c.npcs) {
            const sx = npc.root.position.x;
            const sz = npc.root.position.z;
            const dSq = (sx - nx) ** 2 + (1.0 - ny) ** 2 + (sz - nz) ** 2;
            if (dSq < 1.45) {
              const wType =
                throwKind === 'duck'
                  ? 'duck'
                  : throwKind === 'snowball'
                  ? 'snowball'
                  : 'stone';
              this.handleNpcSlapstickHit(npc, vx, vz, wType);
              return true;
            }
          }
        }
        return false;
      },
    });
    this.scene.add(this.worldGroup, this.fxGroup, this.trunkPlaques.group, this.wildlife.group);

    this.setupLightingAndEnvironment();

    // Articulated 3rd-person Player Character (Botanical Ranger)
    this.playerRig = buildParkCharacter({
      jacketColor: 0x15803d,
      pantsColor: 0x292524,
      hatColor: 0x78350f,
      isPlayer: true,
      castShadow: !this.isSoftwareGl,
    });
    this.scene.add(this.playerRig.root);

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 1.75, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.06;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);

    this.proximityRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.proximityRing.rotation.x = -Math.PI / 2;
    this.proximityRing.position.y = 0.055;
    this.proximityRing.visible = false;
    this.scene.add(this.proximityRing);

    // 3D Mission Target Beacon (light pillar + ground ring + floating compass crystal)
    this.missionBeaconGroup = new THREE.Group();
    this.missionBeaconBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.95, 36, 16, 1, true),
      this.missionBeaconBeamMat
    );
    beamMesh.position.y = 18;

    this.missionBeaconRingMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const beaconRing = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.25, 32),
      this.missionBeaconRingMat
    );
    beaconRing.rotation.x = -Math.PI / 2;
    beaconRing.position.y = 0.075;

    this.missionBeaconStarMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.2,
    });
    this.missionBeaconStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.85, 0),
      this.missionBeaconStarMat
    );
    this.missionBeaconStar.position.y = 11.5;

    this.missionBeaconGroup.add(beamMesh, beaconRing, this.missionBeaconStar);
    this.missionBeaconGroup.visible = false;
    this.scene.add(this.missionBeaconGroup);

    // Aerial Player Location Halo (helps spot yourself immediately when zoomed out in Aerial view)
    this.aerialPlayerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.45, 2.35, 32),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    this.aerialPlayerRing.rotation.x = -Math.PI / 2;
    this.aerialPlayerRing.position.y = 0.1;
    this.aerialPlayerRing.visible = false;
    this.scene.add(this.aerialPlayerRing);

    // 3D Route Trajectory Group (continuous glowing ground beam + chevron breadcrumbs + destination pin + distance label)
    this.routeGroup = new THREE.Group();
    this.routeBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.routeBeamMesh = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 1), this.routeBeamMat);
    this.routeBeamMesh.visible = false;
    this.routeGroup.add(this.routeBeamMesh);

    const chevGeo = new THREE.ConeGeometry(0.38, 0.84, 4);
    chevGeo.rotateX(Math.PI / 2);
    const chevMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.94,
    });
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(chevGeo, chevMat);
      m.visible = false;
      this.routeGroup.add(m);
      this.routeChevrons.push(m);
    }
    this.routeDestPin = new THREE.Group();
    const destRing = new THREE.Mesh(
      new THREE.RingGeometry(1.3, 1.95, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    destRing.rotation.x = -Math.PI / 2;
    destRing.position.y = 0.09;
    const destBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.65, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    destBeacon.position.y = 11;
    const destDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    destDiamond.position.y = 5.2;
    this.routeDestPin.add(destRing, destBeacon, destDiamond);

    // Floating distance & POI label sprite
    this.routeLabelCanvas = document.createElement('canvas');
    this.routeLabelCanvas.width = 420;
    this.routeLabelCanvas.height = 104;
    this.routeLabelTex = new THREE.CanvasTexture(this.routeLabelCanvas);
    this.routeLabelTex.colorSpace = THREE.SRGBColorSpace;
    this.routeLabelSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: this.routeLabelTex,
        transparent: true,
        depthTest: false,
      })
    );
    this.routeLabelSprite.position.y = 9.5;
    this.routeLabelSprite.scale.set(14, 3.5, 1);
    this.routeDestPin.add(this.routeLabelSprite);

    this.routeGroup.add(this.routeDestPin);
    this.routeGroup.visible = false;
    this.scene.add(this.routeGroup);

    this.bindEvents();
    this.emitStats();
    this.startLoop();
  }

  private setupLightingAndEnvironment() {
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4a5d3b, 0.78);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.75);
    this.sunLight.position.set(110, 145, 85);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 150;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 2.5;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0xbae6fd, 0.42);
    this.rimLight.position.set(-90, 60, -100);
    this.scene.add(this.rimLight);

    const skyGeo = new THREE.SphereGeometry(950, 24, 16);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x5f9bd2) },
        horizonColor: { value: new THREE.Color(0xcfe2d9) },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * viewMatrix * worldPosition;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPosition;
        void main() {
          float h = clamp(normalize(vWorldPosition).y, 0.0, 1.0);
          gl_FragColor = vec4(mix(horizonColor, topColor, pow(h, 0.55)), 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, this.skyMat));

    this.outerGroundMat = new THREE.MeshStandardMaterial({
      map: this.textures.meadowMap,
      bumpMap: this.textures.grassBumpMap,
      bumpScale: 0.06,
      color: 0x8aa978,
      roughness: 0.96,
      metalness: 0.0,
    });
    const outerGround = new THREE.Mesh(
      new THREE.CircleGeometry(1100, 64),
      this.outerGroundMat
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.receiveShadow = true;
    this.scene.add(outerGround);

    // Distant Wienerwald / Kahlenberg horizon ridge so the park sits inside a living landscape
    const hillGeo = new THREE.ConeGeometry(1, 1, 7);
    hillGeo.translate(0, 0.5, 0);
    const hillMat = new THREE.MeshStandardMaterial({
      color: 0x4b6e58,
      roughness: 0.95,
      metalness: 0.0,
    });
    const hillCount = 54;
    const hillInst = new THREE.InstancedMesh(hillGeo, hillMat, hillCount);
    const hDummy = new THREE.Object3D();
    for (let i = 0; i < hillCount; i++) {
      const ang = (i / hillCount) * Math.PI * 2;
      const dist = 690 + Math.sin(i * 2.7) * 55;
      const hHeight = 28 + Math.sin(i * 1.9 + 0.5) * 14 + (i % 3) * 8;
      const hWidth = 95 + (i % 4) * 24;
      hDummy.position.set(Math.cos(ang) * dist, -2, Math.sin(ang) * dist);
      hDummy.rotation.set(0, ang, 0);
      hDummy.scale.set(hWidth, hHeight, hWidth * 0.65);
      hDummy.updateMatrix();
      hillInst.setMatrixAt(i, hDummy.matrix);
    }
    hillInst.instanceMatrix.needsUpdate = true;
    hillInst.computeBoundingSphere();
    this.scene.add(hillInst);

    // Pooled Instanced Rain System (260 angled streaks cycling around camera)
    const rainCount = 260;
    const rainGeo = new THREE.BoxGeometry(0.025, 0.85, 0.025);
    const rainMat = new THREE.MeshBasicMaterial({
      color: 0xcbe7ff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.rainInstMesh = new THREE.InstancedMesh(rainGeo, rainMat, rainCount);
    this.rainDrops = new Float32Array(rainCount * 4);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 44;
      this.rainDrops[i * 4] = rx;
      this.rainDrops[i * 4 + 1] = ry;
      this.rainDrops[i * 4 + 2] = rz;
      this.rainDrops[i * 4 + 3] = 17 + Math.random() * 7;
      _rainDummy.position.set(rx, ry, rz);
      _rainDummy.rotation.set(0.08, 0, 0.06);
      _rainDummy.updateMatrix();
      this.rainInstMesh.setMatrixAt(i, _rainDummy.matrix);
    }
    this.rainInstMesh.instanceMatrix.needsUpdate = true;
    this.rainInstMesh.frustumCulled = false;
    this.rainInstMesh.visible = false;
    this.scene.add(this.rainInstMesh);

    // Procedural 3D Sky Rainbow Arch (shown in Rainbow weather mode)
    this.rainbowArcGroup = new THREE.Group();
    const arcBands = [0xef4444, 0xf97316, 0xfacc15, 0x22c55e, 0x3b82f6, 0x6366f1, 0xa855f7];
    for (let b = 0; b < arcBands.length; b++) {
      const ringGeo = new THREE.TorusGeometry(320 - b * 4.5, 2.3, 6, 48, Math.PI);
      const ringMat = new THREE.MeshBasicMaterial({
        color: arcBands[b],
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        fog: false,
      });
      const bandMesh = new THREE.Mesh(ringGeo, ringMat);
      this.rainbowArcGroup.add(bandMesh);
    }
    this.rainbowArcGroup.position.set(0, -14, -360);
    this.rainbowArcGroup.rotation.y = 0.22;
    this.rainbowArcGroup.visible = false;
    this.scene.add(this.rainbowArcGroup);
  }

  public loadWorld(data: ParkWorldData) {
    this.currentData = data;
    this.clearWorldGroup();
    this.removedTreeIds.clear();
    this.treeChopHits.clear();
    this.foragedTreeIds.clear();
    this.activeFires = [];
    this.endMiniGame();

    // Pick a natural spawn point right on a mapped park gravel footpath near park center
    let spawnX = 0;
    let spawnZ = 14;
    let bestWalkDist = 55;
    for (const w of data.walkways) {
      if (!/gehweg|radweg|fußgänger/i.test(w.layer)) continue;
      const rings = [w.ringLocal, ...(w.holesLocal ?? [])];
      for (const r of rings) {
        for (let k = 0; k < r.length; k += 4) {
          const pt = r[k];
          const d = Math.hypot(pt.x, pt.z);
          if (d < bestWalkDist) {
            bestWalkDist = d;
            spawnX = pt.x;
            spawnZ = pt.z;
          }
        }
      }
    }

    this.playerPos.set(spawnX, 0, spawnZ);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.targetYaw = 0;
    this.pitch = this.controlMode === 'chase' ? -0.14 : -0.04;
    this.targetPitch = this.pitch;
    this.playerFacingYaw = Math.PI;
    this.aerialFocus.set(spawnX, 0, spawnZ);
    this.selectionRing.visible = false;
    this.proximityRing.visible = false;

    this.stats.hp = 100;
    this.stats.stamina = 100;
    this.stats.acornsCollected = 0;
    this.stats.secretsFound = 0;
    this.stats.totalSecrets = 2;
    this.stats.insideDogZoneName = null;
    this.stats.dogsChasing = 0;
    this.stats.trapsAvailable = 4;
    this.stats.trapsActive = 0;
    this.vehicleMode = 'foot';
    this.playerRig.root.visible = this.controlMode !== 'fpv';
    this.emitStats();
    this.emitVehicleState();

    // 1. Official Green Area Park Polygons (OEFFGRUENFLOGD)
    this.lawnMats = [];
    const lawnMat = new THREE.MeshStandardMaterial({
      map: this.textures.parkGrassMap,
      bumpMap: this.textures.grassBumpMap,
      bumpScale: 0.055,
      color: 0x76ab59,
      roughness: 0.94,
      metalness: 0.0,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.lawnMats.push(lawnMat);
    for (const area of data.greenAreas) {
      for (const ring of area.ringsLocal) {
        if (ring.length < 3) continue;
        const geo = new THREE.ShapeGeometry(buildPolygonShape(ring));
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, lawnMat);
        mesh.position.y = 0.015;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);
      }
    }

    // 1b. Detailed FMZK Meadows & Lawns (FMZKGRUEN2OGD Grünfläche / Wiese, preserving holes!)
    if (data.meadows.length > 0) {
      const fmzkMeadowMat = new THREE.MeshStandardMaterial({
        map: this.textures.parkGrassMap,
        bumpMap: this.textures.grassBumpMap,
        bumpScale: 0.055,
        color: 0x72a856,
        roughness: 0.94,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      this.lawnMats.push(fmzkMeadowMat);
      for (const m of data.meadows) {
        if (m.ringLocal.length < 3) continue;
        if (!/^(grünfläche|wiese)$/i.test(m.layer)) continue;
        const geo = new THREE.ShapeGeometry(buildPolygonShape(m.ringLocal, m.holesLocal));
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, fmzkMeadowMat);
        mesh.position.y = 0.025;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);
      }
    }

    // 1c. Real Mapped Park Walkways, Sidewalks & Surrounding Vienna Asphalt Streets (FMZKVERKEHR2OGD)
    const parkWalkways: ParkSurfacePolygon[] = [];
    if (data.walkways.length > 0) {
      const gravelMat = new THREE.MeshStandardMaterial({
        map: this.textures.gravelPathMap,
        bumpMap: this.textures.gravelBumpMap,
        bumpScale: 0.07,
        color: 0xd8cdb8,
        roughness: 0.92,
        metalness: 0.0,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const sidewalkMat = new THREE.MeshStandardMaterial({
        map: this.textures.stoneWalkMap,
        color: 0xc2c5bf,
        roughness: 0.88,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -4,
        polygonOffsetUnits: -4,
      });
      const roadMat = new THREE.MeshStandardMaterial({
        map: this.textures.asphaltRoadMap,
        color: 0x454b52,
        roughness: 0.9,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });

      for (const w of data.walkways) {
        if (w.ringLocal.length < 3) continue;
        const isGravelPath = /gehweg|radweg|fußgänger/i.test(w.layer);
        const isSidewalk = /gehsteig|sonstige verkehrsfläche/i.test(w.layer);
        const isRoad = /fahrbahn|straße|kreuzung|fahrstreifen/i.test(w.layer);
        if (!isGravelPath && !isSidewalk && !isRoad) continue;

        const geo = new THREE.ShapeGeometry(buildPolygonShape(w.ringLocal, w.holesLocal));
        geo.rotateX(-Math.PI / 2);
        const mat = isGravelPath ? gravelMat : isSidewalk ? sidewalkMat : roadMat;
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = isGravelPath ? 0.042 : isSidewalk ? 0.036 : 0.022;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);

        if (isGravelPath) {
          parkWalkways.push(w);
        }
      }
    }
    this.parkWalkwayPolys = parkWalkways;

    // 1d. Official Sport Fields (FMZKGRUEN2OGD Sportfeld, preserving holes)
    if (data.sportFields.length > 0) {
      const fieldMat = new THREE.MeshStandardMaterial({
        map: this.textures.courtAsphaltMap,
        color: 0x3b7a4b,
        roughness: 0.86,
        metalness: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -5,
        polygonOffsetUnits: -5,
      });
      for (const sf of data.sportFields) {
        if (sf.ringLocal.length < 3) continue;
        const geo = new THREE.ShapeGeometry(buildPolygonShape(sf.ringLocal, sf.holesLocal));
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, fieldMat);
        mesh.position.y = 0.05;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);
      }
    }

    // 1e. Surrounding Extruded Viennese Buildings (FMZKGEBOGD, with Gründerzeit Cornices, Pitched/Mansard Rooftops, Museum Domes & Facade Signage)
    this.buildingWalls = [];
    if (data.buildings.length > 0) {
      const facadeTints = [0xf4ead5, 0xead7bd, 0xe3e7ea, 0xf1ddd0];
      const facadeMats = facadeTints.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            map: this.textures.facadeMap,
            color: c,
            roughness: 0.82,
            metalness: 0.02,
          })
      );
      const roofColors = [0x8c5545, 0x68727a, 0x7c4f3d, 0x5d6770];
      const roofMats = roofColors.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c,
            roughness: 0.86,
            metalness: 0.05,
          })
      );
      const crownRoofColors = [0x6e3f32, 0x4b555c, 0x633c2d, 0x424a52];
      const crownRoofMats = crownRoofColors.map(
        (c) =>
          new THREE.MeshStandardMaterial({
            color: c,
            roughness: 0.88,
            metalness: 0.06,
          })
      );
      const corniceMat = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.78 });
      const chimneyMat = new THREE.MeshStandardMaterial({ color: 0x9a4836, roughness: 0.9 });
      const copperMat = new THREE.MeshStandardMaterial({
        color: 0x4d8b75,
        roughness: 0.42,
        metalness: 0.35,
      });
      const goldFinialMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.25,
        metalness: 0.8,
      });

      const buildingInfos = data.buildings.map((b) => {
        const area = b.ringLocal.length >= 3 ? polygonAreaSqm(b.ringLocal) : 0;
        let sx = 0;
        let sz = 0;
        for (const pt of b.ringLocal) {
          sx += pt.x;
          sz += pt.z;
        }
        const n = Math.max(1, b.ringLocal.length);
        return { b, area, cx: sx / n, cz: sz / n };
      });

      // Match named public landmarks (especially Technisches Museum) cleanly to their building footprint
      const matchedLandmarkByBuilding = new Map<number, ParkLandmark>();
      const usedBuildingIndices = new Set<number>();
      for (const lm of data.landmarks) {
        if (!lm.isPublicBuilding && lm.kind !== 'museum' && lm.kind !== 'institution') continue;
        let bestIdx = -1;
        let bestScore = Infinity;
        for (let bi = 0; bi < buildingInfos.length; bi++) {
          const info = buildingInfos[bi];
          if (info.area < 55 || usedBuildingIndices.has(bi)) continue;
          const inside = this.isPointInsideRing(lm.x, lm.z, info.b.ringLocal);
          const dist = Math.hypot(lm.x - info.cx, lm.z - info.cz);
          const score = inside ? -100 - Math.min(info.area * 0.01, 40) : dist;
          if ((inside || dist < 68) && score < bestScore) {
            bestScore = score;
            bestIdx = bi;
          }
        }
        if (bestIdx >= 0) {
          matchedLandmarkByBuilding.set(bestIdx, lm);
          usedBuildingIndices.add(bestIdx);
        }
      }

      // Backup ensure Technisches Museum signs an Auer-Welsbach-Park northern hall if WFS landmark centroid was far
      let techMuseumPlaced = Array.from(matchedLandmarkByBuilding.values()).some((lm) =>
        /technisches museum/i.test(lm.name)
      );

      for (let bi = 0; bi < buildingInfos.length; bi++) {
        const { b, area, cx, cz } = buildingInfos[bi];
        if (b.ringLocal.length < 3 || area < 35) continue;

        let matchedLm = matchedLandmarkByBuilding.get(bi) ?? null;
        if (
          !matchedLm &&
          !techMuseumPlaced &&
          /auer-welsbach/i.test(data.parkName) &&
          area > 220 &&
          cz < -38
        ) {
          techMuseumPlaced = true;
          matchedLm = {
            id: 'facade-tech-museum',
            name: 'Technisches Museum Wien',
            kind: 'museum',
            isPublicBuilding: true,
            categoryLabel: 'Public Museum',
            address: 'Mariahilfer Straße 212 · 1140 Wien',
            builtYear: '1918',
            builtBy: 'Hans Schneider',
            builtWhy: 'National Museum of Technology',
            story: 'Grand 1918 Secession museum along Mariahilfer Straße.',
            interestingFact: 'Steam locomotives, historic planes & walkable coal mine inside.',
            wikiQuery: 'Technisches Museum Wien',
            lon: 16.3177,
            lat: 48.1905,
            x: cx,
            z: cz,
          };
        }

        const isTechMuseum = Boolean(matchedLm && /technisches museum/i.test(matchedLm.name));
        const height = isTechMuseum ? 19.2 : 12.5 + ((bi * 7) % 7) * 1.1;

        const centeredRing = b.ringLocal.map((p) => ({ x: p.x - cx, z: p.z - cz }));
        const centeredHoles = b.holesLocal?.map((h) => h.map((p) => ({ x: p.x - cx, z: p.z - cz })));
        const centeredShape = buildPolygonShape(centeredRing, centeredHoles);

        const extrudeGeo = new THREE.ExtrudeGeometry(centeredShape, {
          depth: height,
          bevelEnabled: false,
        });
        extrudeGeo.rotateX(-Math.PI / 2);
        const roofMat = roofMats[bi % roofMats.length];
        const crownRoofMat = crownRoofMats[bi % crownRoofMats.length];
        const facadeMat = facadeMats[bi % facadeMats.length];
        const mesh = new THREE.Mesh(extrudeGeo, [roofMat, facadeMat]);
        mesh.position.set(cx, 0, cz);
        mesh.castShadow = !this.isSoftwareGl;
        mesh.receiveShadow = true;
        mesh.userData = { kind: 'building-facade' };
        this.worldGroup.add(mesh);
        this.clickableAmenities.push(mesh);

        // Overhanging Stone Cornice + Pitched/Mansard Viennese Rooftop Layers + Chimneys
        if (area >= 48) {
          const corniceGeo = new THREE.ExtrudeGeometry(centeredShape, {
            depth: 0.44,
            bevelEnabled: false,
          });
          corniceGeo.rotateX(-Math.PI / 2);
          const corniceMesh = new THREE.Mesh(corniceGeo, corniceMat);
          corniceMesh.scale.set(1.018, 1, 1.018);
          corniceMesh.position.set(cx, height - 0.14, cz);
          corniceMesh.receiveShadow = true;
          this.worldGroup.add(corniceMesh);

          const lowerMansardGeo = new THREE.ExtrudeGeometry(centeredShape, {
            depth: 1.7,
            bevelEnabled: false,
          });
          lowerMansardGeo.rotateX(-Math.PI / 2);
          const lowerMansard = new THREE.Mesh(lowerMansardGeo, roofMat);
          lowerMansard.scale.set(0.96, 1, 0.96);
          lowerMansard.position.set(cx, height + 0.28, cz);
          lowerMansard.castShadow = !this.isSoftwareGl;
          this.worldGroup.add(lowerMansard);

          const upperCrownGeo = new THREE.ExtrudeGeometry(centeredShape, {
            depth: 1.35,
            bevelEnabled: false,
          });
          upperCrownGeo.rotateX(-Math.PI / 2);
          const upperCrown = new THREE.Mesh(upperCrownGeo, crownRoofMat);
          upperCrown.scale.set(0.78, 1, 0.78);
          upperCrown.position.set(cx, height + 1.94, cz);
          this.worldGroup.add(upperCrown);

          if (area >= 110) {
            for (const cOff of [-2.4, 2.4]) {
              const chimney = new THREE.Mesh(
                new THREE.BoxGeometry(0.85, 1.85, 0.85),
                chimneyMat
              );
              chimney.position.set(cx + cOff, height + 3.45, cz - cOff * 0.5);
              this.worldGroup.add(chimney);
            }
          }
        }

        if (isTechMuseum) {
          const domeGroup = new THREE.Group();
          domeGroup.position.set(cx, height + 3.3, cz);
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.1, 2.2, 16), corniceMat);
          drum.position.y = 1.1;
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(4.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
            copperMat
          );
          dome.position.y = 2.2;
          const spire = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.6, 8), goldFinialMat);
          spire.position.y = 7.4;
          domeGroup.add(drum, dome, spire);
          this.worldGroup.add(domeGroup);
        }

        // Register perimeter facade walls for swept window-shatter physics + locate best exterior wall for facade sign
        const ring = b.ringLocal;
        let bestWall: { midX: number; midZ: number; nx: number; nz: number; len: number; score: number } | null = null;
        for (let vi = 0; vi < ring.length; vi++) {
          const p1 = ring[vi];
          const p2 = ring[(vi + 1) % ring.length];
          const dx = p2.x - p1.x;
          const dz = p2.z - p1.z;
          const len = Math.hypot(dx, dz);
          if (len < 1.2) continue;

          const midX = (p1.x + p2.x) * 0.5;
          const midZ = (p1.z + p2.z) * 0.5;
          let nx = -dz / len;
          let nz = dx / len;
          // Ensure outward normal points OUTSIDE building polygon
          if (this.isPointInsideRing(midX + nx * 0.45, midZ + nz * 0.45, ring)) {
            nx = -nx;
            nz = -nz;
          }

          this.buildingWalls.push({
            x1: p1.x,
            z1: p1.z,
            x2: p2.x,
            z2: p2.z,
            nx,
            nz,
            minY: 1.0,
            maxY: height - 0.6,
          });

          if (len >= 7.5) {
            const toParkDist = Math.hypot(midX, midZ) || 1;
            const facingPark = (nx * -midX + nz * -midZ) / toParkDist;
            const score = len * (facingPark > 0 ? 1.55 : 0.75);
            if (!bestWall || score > bestWall.score) {
              bestWall = { midX, midZ, nx, nz, len, score };
            }
          }
        }

        if (bestWall && (matchedLm || (area > 210 && bi % 3 === 0))) {
          const signTitle = matchedLm
            ? matchedLm.name
            : /auer-welsbach/i.test(data.parkName) && cz < -20
            ? 'MARIAHILFER KARREE'
            : /auer-welsbach/i.test(data.parkName)
            ? 'WINCKELMANNHOF'
            : `${data.parkName.split(' ')[0].toUpperCase()} PALAIS`;
          const signAddr = matchedLm
            ? matchedLm.address ||
              (isTechMuseum ? 'Mariahilfer Straße 212 · 1140 Wien' : `1150 Wien · Nr. ${12 + (bi % 40)}`)
            : /auer-welsbach/i.test(data.parkName) && cz < -20
            ? `Mariahilfer Straße ${202 + (bi % 18)} · Wien`
            : `Grätzelstraße ${14 + (bi % 42)} · Wien`;
          const facadeSign = buildBuildingFacadeSign(
            signTitle,
            signAddr,
            Math.min(13.5, bestWall.len * 0.65),
            Boolean(matchedLm && (matchedLm.kind === 'museum' || matchedLm.isPublicBuilding))
          );
          facadeSign.position.set(
            bestWall.midX + bestWall.nx * 0.24,
            Math.min(7.8, height * 0.48),
            bestWall.midZ + bestWall.nz * 0.24
          );
          facadeSign.rotation.y = Math.atan2(bestWall.nx, bestWall.nz);
          if (matchedLm) {
            facadeSign.userData = { kind: 'landmark', item: matchedLm };
            this.clickableAmenities.push(facadeSign);
          }
          this.worldGroup.add(facadeSign);
        }
      }
    }

    // 1f. Authentic 3D Vienna Street Name Signposts & Park Welcome Totem for IRL Spatial Orientation
    const welcomeTotem = buildParkWelcomeTotem(
      data.parkName,
      data.subtitle,
      spawnX + 3.4,
      spawnZ - 4.8,
      !this.isSoftwareGl
    );
    this.worldGroup.add(welcomeTotem);

    const streetClusters = new Map<string, { sx: number; sz: number; count: number }>();
    for (const t of data.trees) {
      if (!t.street || t.street.length < 3) continue;
      const cur = streetClusters.get(t.street) ?? { sx: 0, sz: 0, count: 0 };
      cur.sx += t.x;
      cur.sz += t.z;
      cur.count += 1;
      streetClusters.set(t.street, cur);
    }
    const placedSignCoords: Array<{ x: number; z: number }> = [];
    for (const [streetName, agg] of streetClusters.entries()) {
      if (placedSignCoords.length >= 14) break;
      const cx = agg.sx / agg.count;
      const cz = agg.sz / agg.count;
      if (Math.hypot(cx - spawnX, cz - spawnZ) < 12) continue;
      if (placedSignCoords.some((p) => Math.hypot(p.x - cx, p.z - cz) < 46)) continue;
      placedSignCoords.push({ x: cx, z: cz });
      const faceCenterYaw = Math.atan2(spawnX - cx, spawnZ - cz);
      const sign = buildViennaStreetSignpost(streetName, cx, cz, faceCenterYaw, !this.isSoftwareGl);
      this.worldGroup.add(sign);
    }

    // 2. Species-Authentic Multi-Part Realistic Trees
    this.buildInstancedTrees(data.trees);

    // 2a. Instanced Grass Blades, Meadow Wildflowers & Fallen Leaf Ground Scatter
    this.buildParkMicroFlora(data);

    // 2b. Viennese Park Benches & Wrought-Iron Lampposts along walkways
    if (parkWalkways.length > 0) {
      this.placeWalkwayFurniture(parkWalkways, data.trees, data.sports);
    }

    // 3. Drinking Fountains
    this.fountainsGroup = new THREE.Group();
    this.animatedFountains = [];
    for (const f of data.fountains) {
      const { group, streamRef } = buildWaterFountainModel(
        f,
        this.textures.contactShadowMap,
        !this.isSoftwareGl
      );
      this.fountainsGroup.add(group);
      this.animatedFountains.push(streamRef);
      this.clickableAmenities.push(group);
    }
    this.worldGroup.add(this.fountainsGroup);

    // 3b. Official MA 48 Public Toilets (WC Anlagen)
    this.toiletsGroup = new THREE.Group();
    for (const wc of data.toilets) {
      const wcModel = buildPublicToiletModel(
        wc,
        this.textures.contactShadowMap,
        !this.isSoftwareGl
      );
      this.toiletsGroup.add(wcModel);
      this.clickableAmenities.push(wcModel);
    }
    this.worldGroup.add(this.toiletsGroup);

    // 4. Sport Activities
    this.sportsGroup = new THREE.Group();
    for (const s of data.sports) {
      const sportModel = buildSportActivityModel(
        s,
        this.textures.courtAsphaltMap,
        !this.isSoftwareGl
      );
      this.sportsGroup.add(sportModel);
      this.clickableAmenities.push(sportModel);
    }
    this.worldGroup.add(this.sportsGroup);

    // 5. Dog Zone Borders
    this.dogZonesGroup = new THREE.Group();
    for (const dz of data.dogZones) {
      const fence = buildDogZoneFence(dz, !this.isSoftwareGl);
      this.dogZonesGroup.add(fence);
      this.clickableAmenities.push(fence);
    }
    this.worldGroup.add(this.dogZonesGroup);

    // 5b. Public Institutions, Museums & Park Landmarks with 3D nameplates
    this.landmarksGroup = new THREE.Group();
    this.landmarkHandles = [];
    for (const lm of data.landmarks) {
      const handle = buildLandmarkMarker(lm, data.buildings, !this.isSoftwareGl);
      this.landmarksGroup.add(handle.group);
      this.landmarkHandles.push(handle);
      this.clickableAmenities.push(handle.group);
    }
    this.worldGroup.add(this.landmarksGroup);

    // 6. Living Park NPCs, Sport Players & Hundezone Dogs
    const actors = populateParkActors(data, !this.isSoftwareGl);
    this.actorsGroup = actors.group;
    this.strollers = actors.strollers;
    this.sportClusters = actors.sportClusters;
    this.dogs = actors.dogs;
    for (const d of this.dogs) {
      d.root.userData = { kind: 'park-dog', dog: d };
      this.clickableAmenities.push(d.root);
    }
    for (const s of this.strollers) {
      this.clickableAmenities.push(s.rig.root);
    }
    for (const c of this.sportClusters) {
      for (const npc of c.npcs) {
        this.clickableAmenities.push(npc.root);
      }
    }
    this.worldGroup.add(this.actorsGroup);

    // 6b. Viennese Glass Kiosks right inside the park (easy & rewarding window shattering!)
    const kioskSpot1 = this.findClearStationSpot(spawnX + 10, spawnZ - 6, data.trees, data.sports, 4.2);
    const kioskSpot2 = this.findClearStationSpot(spawnX - 24, spawnZ + 14, data.trees, data.sports, 4.2);
    for (const kp of [kioskSpot1, kioskSpot2]) {
      const kiosk = buildParkGlassKioskModel(kp.x, kp.z, !this.isSoftwareGl);
      this.worldGroup.add(kiosk.group);
      this.clickableAmenities.push(kiosk.group);
      for (const kw of kiosk.walls) {
        this.buildingWalls.push(kw);
      }
    }

    // 6c. Dense-Forest Hunting Grove (Jagdgebiet) + Wild Animals (Wildschwein, Reh, Bambi, Wolf) + Wald-Grillplatz BBQ
    this.buildHuntingGroveAndBbq(data, spawnX, spawnZ);

    // 7. Interactive Park Stations (Chess, Arcade, Boat Pier/Canal, Tram Loop, U-Bahn & Hidden Secret Games)
    this.buildInteractiveStationsAndVehicles(data, spawnX, spawnZ);
    this.stats.totalAcorns = this.acornPickups.length;
    this.emitStats();

    // 7b. Interactive Park Trash Cans (MA 48 Orange), Kickable Park Balls & Chasing Parkwacht Ranger
    this.trashCans = [];
    this.parkBalls = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.35;
      const dist = 12 + (i % 3) * 14;
      const pt = this.findClearStationSpot(
        spawnX + Math.cos(ang) * dist,
        spawnZ + Math.sin(ang) * dist,
        data.trees,
        data.sports,
        2.2
      );
      const tcBuilt = buildInteractivePropModel('trashcan', !this.isSoftwareGl);
      tcBuilt.root.position.set(pt.x, 0, pt.z);
      this.worldGroup.add(tcBuilt.root);
      this.trashCans.push({
        root: tcBuilt.root,
        lidGroup: tcBuilt.lidGroup,
        x: pt.x,
        z: pt.z,
        lidY: 0.79,
        lidVy: 0,
        lidRotVel: 0,
        cooldown: 0,
      });
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.18;
      const dist = 8 + (i % 3) * 12;
      const pt = this.findClearStationSpot(
        spawnX + Math.cos(ang) * dist,
        spawnZ + Math.sin(ang) * dist,
        data.trees,
        data.sports,
        2.0
      );
      const ballBuilt = buildInteractivePropModel('ball', !this.isSoftwareGl);
      ballBuilt.root.position.set(pt.x, 0.24, pt.z);
      this.worldGroup.add(ballBuilt.root);
      this.parkBalls.push({
        root: ballBuilt.root,
        x: pt.x,
        y: 0.24,
        z: pt.z,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }

    const rangerRig = buildParkRangerActor(!this.isSoftwareGl);
    rangerRig.root.visible = false;
    this.worldGroup.add(rangerRig.root);
    this.parkRanger = {
      rig: rangerRig,
      x: spawnX + 26,
      z: spawnZ - 24,
      cooldown: 0,
      active: false,
      nextWhistleAt: 0,
    };

    // 7c. Meadow Game Kids, Illegal Park Bike/Scooter Riders & Wiener Polizei Patrols
    this.populateLivingCityActors(data, spawnX, spawnZ);

    // 7d. Discoverable Straßenfest Easter Egg & Unlockable Street Parade / Musikbühne
    this.placeFestivalEasterEggAndPrepareStreet(data, spawnX, spawnZ);

    // 7e. Perimeter Wiener Polizeiinspektionen (Police Stations) & Dispatch Patrol Car
    this.placePoliceStationsAndCar(data, spawnX, spawnZ);

    // 7f. AA+ Elevations: Hideouts, Police Helicopter & K9, Fiaker Carriage, U-Bahn Commuters, Loyal Dackel, Pop-up Kiosk, Open-Air Kino & Heuriger, Winter Rink & Museum Cog Quest
    this.buildWorldElevationFeatures(data, spawnX, spawnZ);

    // 8. Living Park Wildlife (Tree-climbing Squirrels, Flocking Pigeons, Songbirds, Crows & Ambient Leaves/Fireflies)
    this.wildlife.populate(data, spawnX, spawnZ, !this.isSoftwareGl);
    this.wildlife.setTimeOfDay(this.timeOfDay);
    this.wildlife.setSeasonAndWeather(this.season, this.weather);
    this.treeSystem?.setSeason(this.season);
    this.applySeasonGroundAndFoliage();
    this.applyWeatherEffects();
    this.applyTimeOfDayLights();

    this.applyTreeColors();
    this.applyFilterVisibility();
    this.refreshLeaguePerkVisuals();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
    this.scanProximity(true);
  }

  private static readonly STAGE_TRACK_LABELS: Record<StageTrackId, string> = {
    mozart_nachtmusik: 'Mozart · Eine kleine Nachtmusik',
    mozart_turca: 'Mozart · Rondo Alla Turca',
    beethoven_elise: 'Beethoven · Für Elise',
    beethoven_joy: 'Beethoven · Ode to Joy',
    bach_minuet: 'Bach · Minuet in G Major',
    bach_prelude: 'Bach · Cello Suite No. 1',
  };

  private notifyChildrenEvent(ex: number, ez: number) {
    const now = performance.now();
    let anyMoved = false;
    for (const s of this.strollers) {
      if (s.role !== 'child' || (s.rig.knockdownTimer ?? 0) > 0) continue;
      const d = Math.hypot(s.rig.root.position.x - ex, s.rig.root.position.z - ez);
      if (d < 46) {
        const ang = Math.atan2(s.rig.root.position.z - ez, s.rig.root.position.x - ex) + (Math.random() - 0.5) * 0.6;
        const r = 2.6 + Math.random() * 2.2;
        s.gatherTarget = {
          x: ex + Math.cos(ang) * r,
          z: ez + Math.sin(ang) * r,
          expiresAt: now + 6800,
        };
        s.pauseTimer = 0;
        anyMoved = true;
      }
    }
    if (anyMoved && this.isWithinAlertRange(ex, ez, 50)) {
      parkAudio.playKidGiggle();
    }
  }

  private populateLivingCityActors(data: ParkWorldData, spawnX: number, spawnZ: number) {
    const castShadow = !this.isSoftwareGl;
    const g = new THREE.Group();

    // 1. Friendly Child NPCs standing & playing at open-meadow game tables/arcades
    const kidJackets = [0xf59e0b, 0x38bdf8, 0xec4899, 0x22c55e, 0xa855f7, 0xf97316];
    const meadowStations = this.activityStations.filter(
      (st) =>
        st.kind === 'backgammon' ||
        st.kind === 'dominoes' ||
        st.kind === 'tictactoe' ||
        st.kind === 'snake' ||
        st.kind === 'whack' ||
        st.kind === 'breakout'
    );
    for (let i = 0; i < meadowStations.length; i++) {
      const st = meadowStations[i];
      const ang = i * 1.4 + 0.6;
      const kx = st.x + Math.cos(ang) * 1.85;
      const kz = st.z + Math.sin(ang) * 1.85;
      const kYaw = Math.atan2(st.x - kx, st.z - kz);
      const kidRig = buildParkCharacter({
        jacketColor: kidJackets[i % kidJackets.length],
        pantsColor: 0x1e3a8a,
        hatColor: i % 2 === 0 ? 0xfacc15 : 0xef4444,
        isChild: true,
        castShadow,
      });
      kidRig.root.position.set(kx, 0, kz);
      kidRig.root.rotation.y = kYaw;
      kidRig.root.userData = { kind: 'meadow-kid', item: st };
      g.add(kidRig.root);
      this.clickableAmenities.push(kidRig.root);
      this.meadowGameKids.push({
        rig: kidRig,
        station: st,
        x: kx,
        z: kz,
        yaw: kYaw,
        phase: i * 1.3,
      });
    }

    // 2. Illegal Bicycle & E-Scooter Riders cutting across park paths
    const loopRadii = [24, 34, 42, 30];
    for (let i = 0; i < 4; i++) {
      const kind: 'bike' | 'scooter' = i % 2 === 0 ? 'bike' : 'scooter';
      const vehicleRig =
        kind === 'bike'
          ? buildBicycleModel(castShadow, i === 0 ? 0xe11d48 : 0x2563eb)
          : buildScooterModel(castShadow);
      const rider = buildParkCharacter({
        jacketColor: kind === 'bike' ? 0xf97316 : 0x06b6d4,
        pantsColor: 0x0f172a,
        hatColor: 0xef4444,
        isRogue: true,
        castShadow,
      });
      rider.root.position.set(0, kind === 'bike' ? 0.28 : 0.22, 0);
      vehicleRig.root.add(rider.root);

      const pts: Array<{ x: number; z: number }> = [];
      const rad = loopRadii[i];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + i * 0.75;
        pts.push(
          this.findClearStationSpot(
            spawnX + Math.cos(a) * rad,
            spawnZ + Math.sin(a) * rad * 0.82,
            data.trees,
            data.sports,
            2.2
          )
        );
      }
      const start = pts[0];
      vehicleRig.root.position.set(start.x, 0, start.z);
      vehicleRig.root.userData = { kind: 'illegal-rider', index: i };
      g.add(vehicleRig.root);
      this.clickableAmenities.push(vehicleRig.root);
      this.illegalRiders.push({
        rider,
        vehicleRig,
        kind,
        x: start.x,
        z: start.z,
        yaw: 0,
        speed: kind === 'scooter' ? 6.6 : 5.8,
        waypoints: pts,
        waypointIdx: 1,
        stoppedTimer: 0,
        phase: i * 1.1,
        label: kind === 'scooter' ? 'Illegal E-Scooter' : 'Illegal Park Cyclist',
      });
    }

    // 3. Wiener Polizei Patrolling Officers (spot illegal park bikes/scooters & rogue stone-throwers)
    for (let i = 0; i < 3; i++) {
      const rig = buildPoliceOfficerActor(castShadow);
      const pts: Array<{ x: number; z: number }> = [];
      const pRad = 20 + i * 11;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + i * 1.25;
        pts.push(
          this.findClearStationSpot(
            spawnX + Math.cos(a) * pRad,
            spawnZ + Math.sin(a) * pRad * 0.85,
            data.trees,
            data.sports,
            2.2
          )
        );
      }
      const start = pts[0];
      rig.root.position.set(start.x, 0, start.z);
      g.add(rig.root);
      this.policeOfficers.push({
        rig,
        x: start.x,
        z: start.z,
        yaw: 0,
        patrolPts: pts,
        patrolIdx: 1,
        targetRiderIdx: null,
        targetRogueIdx: null,
        whistleCooldown: 0,
        phase: i * 1.7,
      });
    }

    this.worldGroup.add(g);
  }

  private placeFestivalEasterEggAndPrepareStreet(
    data: ParkWorldData,
    spawnX: number,
    spawnZ: number
  ) {
    // Pick a nearby perimeter road/street segment cleanly clear of hunting grove & boating canal
    let bestPt: { x: number; z: number; yaw: number } | null = null;
    let bestScore = Infinity;
    for (const w of data.walkways) {
      const isRoad = /fahrbahn|straße|strasse|kreuzung|fahrstreifen/i.test(w.layer);
      const isSidewalk = /gehsteig|sonstige verkehrsfläche/i.test(w.layer);
      if (!isRoad && !isSidewalk) continue;
      if (w.ringLocal.length < 3) continue;
      let sx = 0;
      let sz = 0;
      for (const p of w.ringLocal) {
        sx += p.x;
        sz += p.z;
      }
      const cx = sx / w.ringLocal.length;
      const cz = sz / w.ringLocal.length;
      const dist = Math.hypot(cx - spawnX, cz - spawnZ);
      if (dist < 28 || dist > 86) continue;
      if (this.huntingSpot && Math.hypot(cx - this.huntingSpot.x, cz - this.huntingSpot.z) < 26) {
        continue;
      }
      if (Math.hypot(cx - this.boatBounds.cx, cz - this.boatBounds.cz) < 28) continue;
      const score = Math.abs(dist - 46) + (isRoad ? -8 : 0);
      if (score < bestScore) {
        bestScore = score;
        const p0 = w.ringLocal[0];
        const p1 = w.ringLocal[1];
        const streetYaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
        bestPt = { x: cx, z: cz, yaw: streetYaw };
      }
    }

    if (!bestPt) {
      bestPt = { x: spawnX + 44, z: spawnZ - 38, yaw: Math.PI * 0.25 };
    }
    this.festivalCenter = { x: bestPt.x, z: bestPt.z, streetYaw: bestPt.yaw };

    // Place golden discoverable Straßenfest Easter Egg right near the street entrance edge
    const eggPt = this.findClearStationSpot(
      bestPt.x - Math.sin(bestPt.yaw) * 7.5,
      bestPt.z - Math.cos(bestPt.yaw) * 7.5,
      data.trees,
      data.sports,
      2.6
    );
    const eggItem: FestivalEggItem = {
      id: 'strassenfest-egg',
      name: 'Straßenfest Easter Egg',
      x: eggPt.x,
      z: eggPt.z,
    };
    const eggRig = buildFestivalEasterEggModel(eggItem, !this.isSoftwareGl);
    this.festivalEggRig = eggRig;
    this.worldGroup.add(eggRig.root);
    this.clickableAmenities.push(eggRig.root);
  }

  public unlockStreetFestival() {
    if (this.stats.festivalUnlocked) return;
    if (!this.festivalCenter) return;

    this.stats.festivalUnlocked = true;
    this.stats.score += 350;
    this.stats.moneyEur += 8;
    if (this.festivalEggRig) {
      this.festivalEggRig.root.visible = false;
    }

    const castShadow = !this.isSoftwareGl;
    const { x: cx, z: cz, streetYaw } = this.festivalCenter;
    const grp = new THREE.Group();
    const fwdX = Math.sin(streetYaw);
    const fwdZ = Math.cos(streetYaw);
    const sideX = Math.cos(streetYaw);
    const sideZ = -Math.sin(streetYaw);

    // Overhead twinkling festive street bunting spans along the street corridor
    for (const along of [-11, -2, 7]) {
      const bunting = buildFestivalOverheadBunting(13.5);
      bunting.position.set(cx + fwdX * along, 0, cz + fwdZ * along);
      bunting.rotation.y = streetYaw;
      grp.add(bunting);
    }

    // 4 Interactive Viennese Food & Drink Stands flanking the street promenade
    const standSpecs: Array<{
      name: string;
      treatLabel: string;
      hpBonus: number;
      staminaBonus: number;
      accent: number;
      along: number;
      side: number;
    }> = [
      {
        name: 'Grätzel Langos',
        treatLabel: 'Garlic Langos & Pretzels',
        hpBonus: 18,
        staminaBonus: 28,
        accent: 0xe11d48,
        along: -9,
        side: -6.2,
      },
      {
        name: 'Wiener Punsch',
        treatLabel: 'Berry Punch & Soda',
        hpBonus: 14,
        staminaBonus: 36,
        accent: 0x0284c7,
        along: -9,
        side: 6.2,
      },
      {
        name: 'Würstelstand',
        treatLabel: 'Käsekrainer & Semmel',
        hpBonus: 22,
        staminaBonus: 30,
        accent: 0xd97706,
        along: 3,
        side: -6.2,
      },
      {
        name: 'Süße Krapfen',
        treatLabel: 'Kaiserschmarrn & Spritz',
        hpBonus: 16,
        staminaBonus: 34,
        accent: 0x16a34a,
        along: 3,
        side: 6.2,
      },
    ];

    this.festivalStands = [];
    for (let i = 0; i < standSpecs.length; i++) {
      const sp = standSpecs[i];
      const sx = cx + fwdX * sp.along + sideX * sp.side;
      const sz = cz + fwdZ * sp.along + sideZ * sp.side;
      const standItem: FestivalStandItem = {
        id: `fest-stand-${i}`,
        name: sp.name,
        treatLabel: sp.treatLabel,
        hpBonus: sp.hpBonus,
        staminaBonus: sp.staminaBonus,
        x: sx,
        z: sz,
      };
      this.festivalStands.push(standItem);
      const yawToCenter = Math.atan2(cx - sx, cz - sz);
      const standModel = buildFestivalFoodStandModel(standItem, sp.accent, yawToCenter, castShadow);
      grp.add(standModel);
      this.clickableAmenities.push(standModel);
    }

    // Grand Concert Musikbühne at the end of the street festival plaza
    const stX = cx + fwdX * 14;
    const stZ = cz + fwdZ * 14;
    const stageItem: FestivalStageItem = {
      id: 'fest-stage-main',
      name: 'Straßenfest Musikbühne',
      x: stX,
      z: stZ,
    };
    this.festivalStageItem = stageItem;
    const stageYaw = Math.atan2(cx - stX, cz - stZ);
    const stageRig = buildFestivalStageModel(
      stageItem,
      this.stats.festivalTheme,
      stageYaw,
      castShadow
    );
    updateStageBannerTheme(
      stageRig,
      this.stats.festivalTheme,
      ParkSceneEngine.STAGE_TRACK_LABELS[this.stats.stageTrack]
    );
    this.festivalStageRig = stageRig;
    grp.add(stageRig.root);
    this.clickableAmenities.push(stageRig.root);

    // Spawn 12 festive dancing adults & cheering children in the street plaza
    this.festivalDancers = [];
    const dancerJackets = [0xf59e0b, 0xec4899, 0x38bdf8, 0x10b981, 0xa855f7, 0xef4444];
    for (let i = 0; i < 12; i++) {
      const along = -5 + (i % 4) * 3.8 + (Math.random() - 0.5) * 1.4;
      const side = (Math.floor(i / 4) - 1) * 2.8 + (Math.random() - 0.5) * 1.4;
      const dx = cx + fwdX * along + sideX * side;
      const dz = cz + fwdZ * along + sideZ * side;
      const rig = buildParkCharacter({
        jacketColor: dancerJackets[i % dancerJackets.length],
        pantsColor: i % 2 === 0 ? 0x1e293b : 0x312e81,
        hatColor: i % 3 === 0 ? 0xfacc15 : undefined,
        isChild: i % 3 === 2,
        castShadow,
      });
      rig.root.position.set(dx, 0, dz);
      rig.root.rotation.y = Math.atan2(stX - dx, stZ - dz);
      grp.add(rig.root);
      this.festivalDancers.push({ rig, baseX: dx, baseZ: dz, phase: i * 0.85 });
    }

    // Nearby strolling NPCs & kids turn toward the street festival & dance!
    for (const s of this.strollers) {
      const dist = Math.hypot(s.rig.root.position.x - cx, s.rig.root.position.z - cz);
      if (dist < 48) {
        s.dancing = true;
        s.gatherTarget = {
          x: cx + (Math.random() - 0.5) * 10,
          z: cz + (Math.random() - 0.5) * 10,
          expiresAt: performance.now() + 45000,
        };
      }
    }

    this.festivalZoneGroup = grp;
    this.worldGroup.add(grp);

    parkAudio.playFestivalUnlockFanfare();
    parkAudio.resetStageTrack(this.stats.stageTrack);
    this.spawnBurst(cx, 2.2, cz, 0xfacc15, 28);
    this.notifyChildrenEvent(cx, cz);
    this.triggerCommentator(
      'STRASSENFEST UNLOCKED!! 🎉',
      'Stands, Musikbühne & Dancers popped up! Pick Mozart, Beethoven, or Bach on the stage!',
      'gem'
    );
    this.callbacks.onGameToast(
      'Straßenfest Unlocked! Food & drink stands, street dancers & live Classical Musikbühne! (+350 pts)',
      'good'
    );
    this.emitStats();
  }

  public setFestivalTheme(theme: FestivalThemeId) {
    this.stats.festivalTheme = theme;
    if (this.festivalStageRig) {
      updateStageBannerTheme(
        this.festivalStageRig,
        theme,
        ParkSceneEngine.STAGE_TRACK_LABELS[this.stats.stageTrack]
      );
    }
    this.emitStats();
  }

  public setStageTrack(track: StageTrackId) {
    this.stats.stageTrack = track;
    parkAudio.resetStageTrack(track);
    if (this.festivalStageRig) {
      updateStageBannerTheme(
        this.festivalStageRig,
        this.stats.festivalTheme,
        ParkSceneEngine.STAGE_TRACK_LABELS[track]
      );
    }
    this.callbacks.onGameToast(
      `Musikbühne playing: ${ParkSceneEngine.STAGE_TRACK_LABELS[track]}`,
      'good'
    );
    this.emitStats();
  }

  public interactFestivalStand(stand?: FestivalStandItem) {
    const label = stand?.treatLabel ?? 'Warm Viennese Pretzel & Punsch';
    const hpGain = stand?.hpBonus ?? 15;
    const staminaGain = stand?.staminaBonus ?? 30;
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + hpGain);
    this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + staminaGain);
    this.stats.score += 60;
    parkAudio.playForage();
    if (stand) {
      this.spawnBurst(stand.x, 1.4, stand.z, 0xfacc15, 16);
    }
    this.callbacks.onGameToast(
      `Enjoyed ${label} at the Straßenfest! (+${hpGain} HP, +60 pts)`,
      'good'
    );
    this.emitStats();
  }

  public isControlsLockedByConsequence(): boolean {
    return (
      this.policeCarState.phase === 'boarding' ||
      this.policeCarState.phase === 'driving_to_station' ||
      this.paralyzedRemainingSec > 0
    );
  }

  private isWithinAlertRange(x: number, z: number, maxDist = 50): boolean {
    return Math.hypot(x - this.playerPos.x, z - this.playerPos.z) <= maxDist;
  }

  private isInsideParkPathsOrLawns(x: number, z: number): boolean {
    for (let i = 0; i < this.parkWalkwayPolys.length; i++) {
      const w = this.parkWalkwayPolys[i];
      if (this.isPointInsideRing(x, z, w.ringLocal)) {
        return !/fahrbahn|straße|strasse|kreuzung|fahrstreifen/i.test(w.layer);
      }
    }
    if (this.currentData) {
      for (const t of this.currentData.trees) {
        if (Math.hypot(t.x - x, t.z - z) < 7.5) return true;
      }
    }
    return false;
  }

  private placePoliceStationsAndCar(
    data: ParkWorldData,
    spawnX: number,
    spawnZ: number
  ) {
    const castShadow = !this.isSoftwareGl;
    const specs = [
      {
        name: 'Polizeiinspektion Park-Nord',
        address: 'Ringstraße 12 · 1010 Wien',
        dx: 62,
        dz: -52,
      },
      {
        name: 'Polizeiinspektion Park-Süd',
        address: 'Grätzlplatz 4 · 1150 Wien',
        dx: -58,
        dz: 54,
      },
    ];

    this.policeStations = [];
    for (const sp of specs) {
      const cand = this.findClearStationSpot(
        spawnX + sp.dx,
        spawnZ + sp.dz,
        data.trees,
        data.sports,
        6.5
      );
      const yaw = Math.atan2(spawnX - cand.x, spawnZ - cand.z);
      const st = buildPoliceStationModel(
        cand.x,
        cand.z,
        yaw,
        sp.name,
        sp.address,
        castShadow
      );
      this.worldGroup.add(st.root);
      this.policeStations.push(st);
    }

    const carRig = buildPolicePatrolCarModel(castShadow);
    carRig.root.visible = false;
    this.worldGroup.add(carRig.root);
    this.policeCarRig = carRig;
  }

  private syncConsequenceStats() {
    if (this.paralyzedRemainingSec > 0) {
      this.stats.consequence = {
        mode: 'paralyzed',
        controlsDisabled: true,
        reason: 'Knocked out by angry park crowd',
        remainingSec: Math.max(1, Math.ceil(this.paralyzedRemainingSec)),
        distanceToStationMeters: 0,
        stationName: '',
        npcHeatCount: this.npcAttackStrikes,
      };
      return;
    }

    const phase = this.policeCarState.phase;
    const st = this.policeCarState.targetStation;
    if (phase === 'boarding' || phase === 'driving_to_station') {
      const dist = st
        ? Math.hypot(st.curbX - this.policeCarState.x, st.curbZ - this.policeCarState.z)
        : 0;
      this.stats.consequence = {
        mode: 'arrest_drive',
        controlsDisabled: true,
        reason: this.policeCarState.reason,
        remainingSec: Math.max(1, Math.ceil(dist / 16.0)),
        distanceToStationMeters: Math.round(dist),
        stationName: st?.name ?? 'Polizeiinspektion',
        npcHeatCount: this.npcAttackStrikes,
      };
      return;
    }

    if (phase === 'approaching') {
      this.stats.consequence = {
        mode: 'pursuit',
        controlsDisabled: false,
        reason: this.policeCarState.reason,
        remainingSec: 0,
        distanceToStationMeters: Math.round(
          Math.hypot(this.policeCarState.x - this.playerPos.x, this.policeCarState.z - this.playerPos.z)
        ),
        stationName: st?.name ?? 'Polizeiinspektion',
        npcHeatCount: this.npcAttackStrikes,
      };
      return;
    }

    this.stats.consequence = {
      mode: 'none',
      controlsDisabled: false,
      reason: '',
      remainingSec: 0,
      distanceToStationMeters: 0,
      stationName: '',
      npcHeatCount: this.npcAttackStrikes,
    };
  }

  private triggerPoliceCarPursuit(reason: string, escalateStars = true) {
    if (escalateStars) {
      this.escalateWantedLevel(reason, 1);
    }
    if (!this.policeCarRig) return;
    if (this.stats.isHiddenInCover) {
      return;
    }
    if (this.policeCarState.phase === 'approaching') {
      this.policeCarState.reason = reason;
      this.policeCarState.speed = Math.max(this.policeCarState.speed, 14.5);
      return;
    }
    if (this.policeCarState.phase !== 'idle' || this.policeCarState.cooldown > 0) {
      return;
    }

    let nearestStation: PoliceStationRig | null = null;
    let bestD = Infinity;
    for (const st of this.policeStations) {
      const d = Math.hypot(st.curbX - this.playerPos.x, st.curbZ - this.playerPos.z);
      if (d < bestD) {
        bestD = d;
        nearestStation = st;
      }
    }

    let spawnCarX = this.playerPos.x + 34;
    let spawnCarZ = this.playerPos.z - 22;
    if (nearestStation) {
      const dx = nearestStation.curbX - this.playerPos.x;
      const dz = nearestStation.curbZ - this.playerPos.z;
      const d = Math.max(1, Math.hypot(dx, dz));
      const spawnDist = Math.min(38, Math.max(24, d * 0.72));
      spawnCarX = this.playerPos.x + (dx / d) * spawnDist;
      spawnCarZ = this.playerPos.z + (dz / d) * spawnDist;
    }

    const carYaw = Math.atan2(this.playerPos.x - spawnCarX, this.playerPos.z - spawnCarZ);
    this.policeCarState = {
      phase: 'approaching',
      x: spawnCarX,
      z: spawnCarZ,
      yaw: carYaw,
      speed: 13.8,
      reason,
      targetStation: nearestStation,
      phaseTimer: 0,
      nextSirenAt: performance.now() + 2600,
      illegalParkRideTimer: 0,
      cooldown: 0,
    };
    this.policeCarRig.root.position.set(spawnCarX, 0, spawnCarZ);
    this.policeCarRig.root.rotation.y = carYaw;
    this.policeCarRig.root.visible = true;

    parkAudio.playPoliceSiren();
    this.triggerCommentator(
      'WIENER POLIZEI DISPATCHED!! 🚓',
      `Patrol car inbound for: ${reason}!`,
      'chaos'
    );
    this.callbacks.onGameToast(`Polizeiauto 133 dispatched for ${reason}!`, 'warn');
    this.syncConsequenceStats();
    this.emitStats();
  }

  private triggerCrowdCounterAttack() {
    if (this.isControlsLockedByConsequence()) return;
    this.mobHitsReceived = 0;
    this.lastMobPunchAt = 0;

    const candidates = this.strollers
      .filter((s) => s.role !== 'child' && (s.rig.knockdownTimer ?? 0) <= 0)
      .sort(
        (a, b) =>
          Math.hypot(a.rig.root.position.x - this.playerPos.x, a.rig.root.position.z - this.playerPos.z) -
          Math.hypot(b.rig.root.position.x - this.playerPos.x, b.rig.root.position.z - this.playerPos.z)
      )
      .slice(0, 5);

    for (let i = 0; i < candidates.length; i++) {
      const s = candidates[i];
      const d = Math.hypot(
        s.rig.root.position.x - this.playerPos.x,
        s.rig.root.position.z - this.playerPos.z
      );
      if (d > 26 || i < 3 && d > 22) {
        const ang = (i / Math.max(1, candidates.length)) * Math.PI * 2 + 0.4;
        const rad = 16.5 + (i % 3) * 2.2;
        s.rig.root.position.set(
          this.playerPos.x + Math.cos(ang) * rad,
          0,
          this.playerPos.z + Math.sin(ang) * rad
        );
      }
      s.mobAttackTimer = 24;
      s.pauseTimer = 0;
      s.gatherTarget = null;
      s.rig.spectatorTimer = 0;
    }

    parkAudio.playMobShout();
    this.triggerCommentator(
      'ANGRY CROWD COUNTERATTACK!! 😡',
      'Visitors organized after your attacks! Run before they pin you down for 30s!',
      'chaos'
    );
    this.callbacks.onGameToast(
      'Angry park crowd is rushing you! Avoid their punches or get paralyzed for 30s!',
      'warn'
    );
    this.syncConsequenceStats();
    this.emitStats();
  }

  private updatePoliceCarAndParalysis(delta: number, elapsed: number) {
    const now = performance.now();
    if (this.policeCarState.cooldown > 0) {
      this.policeCarState.cooldown = Math.max(0, this.policeCarState.cooldown - delta);
    }

    // A. 30-Second Crowd Paralysis State
    if (this.paralyzedRemainingSec > 0) {
      this.paralyzedRemainingSec = Math.max(0, this.paralyzedRemainingSec - delta);
      this.keys = {};
      this.touchMoveVec = { x: 0, z: 0 };
      this.playerRig.root.visible = true;
      this.playerRig.root.position.set(this.playerPos.x, 0.24, this.playerPos.z);
      this.playerRig.root.rotation.x = -Math.PI * 0.48;
      this.playerRig.root.rotation.y = this.playerFacingYaw;
      this.playerRig.root.rotation.z = Math.sin(elapsed * 5.2) * 0.08;
      this.playerRig.leftArm.rotation.x = -1.2 + Math.sin(elapsed * 7) * 0.25;
      this.playerRig.rightArm.rotation.x = -1.2 - Math.sin(elapsed * 7) * 0.25;
      if (this.playerRig.dizzyStars) {
        this.playerRig.dizzyStars.visible = true;
        this.playerRig.dizzyStars.rotation.y = elapsed * 7.2;
        this.playerRig.dizzyStars.rotation.x = -this.playerRig.root.rotation.x;
      }

      if (this.paralyzedRemainingSec <= 0) {
        this.playerRig.root.rotation.set(0, this.playerFacingYaw, 0);
        this.playerRig.root.position.set(this.playerPos.x, 0, this.playerPos.z);
        if (this.playerRig.dizzyStars) {
          this.playerRig.dizzyStars.visible = false;
        }
        this.playerRig.root.visible = this.controlMode !== 'fpv';
        this.stats.hp = Math.max(this.stats.hp, 45);
        this.npcAttackStrikes = 0;
        this.mobHitsReceived = 0;
        for (const s of this.strollers) {
          s.mobAttackTimer = 0;
        }
        this.syncConsequenceStats();
        this.emitStats();
        this.callbacks.onGameToast(
          'Recovered after 30s paralysis! Controls re-enabled — keep it friendly!',
          'good'
        );
      } else if (now - this.lastParalyzedSync > 250) {
        this.lastParalyzedSync = now;
        this.syncConsequenceStats();
        this.emitStats();
      }
    }

    // B. Wiener Polizei Patrol Car Pursuit & Arrest Drive
    if (this.policeCarRig && this.policeCarState.phase !== 'idle') {
      const blink = Math.floor(elapsed * 12) % 2 === 0;
      this.policeCarRig.blueLightMat.color.setHex(blink ? 0x38bdf8 : 0x1e3a8a);
      this.policeCarRig.redLightMat.color.setHex(blink ? 0x7f1d1d : 0xef4444);

      const cs = this.policeCarState;
      const wheelSpin = (cs.speed * delta) / 0.34;
      for (const w of this.policeCarRig.wheels) {
        w.rotation.x += wheelSpin;
      }

      if (cs.phase === 'approaching') {
        const dx = this.playerPos.x - cs.x;
        const dz = this.playerPos.z - cs.z;
        const dist = Math.hypot(dx, dz);
        cs.speed = 13.8;
        if (now > cs.nextSirenAt) {
          cs.nextSirenAt = now + 2600;
          parkAudio.playPoliceSiren();
        }
        if (dist < 4.2) {
          if (this.vehicleMode !== 'foot') {
            this.exitVehicleMode();
          }
          this.endMiniGame();
          this.routeAutoWalk = false;
          this.paralyzedRemainingSec = 0;
          if (this.playerRig.dizzyStars) this.playerRig.dizzyStars.visible = false;
          this.playerRig.root.rotation.set(0, this.playerFacingYaw, 0);
          this.playerRig.root.visible = false;
          if (this.controlMode !== 'chase') {
            this.setControlMode('chase');
          }
          this.keys = {};
          this.touchMoveVec = { x: 0, z: 0 };

          cs.phase = 'boarding';
          cs.phaseTimer = 0.65;
          cs.speed = 0;
          parkAudio.playPoliceHalt();
          const stName = cs.targetStation?.name ?? 'Polizeiinspektion';
          this.triggerCommentator(
            'ARRESTED BY WIENER POLIZEI!! 🚓',
            `Taken to ${stName} for "${cs.reason}" — Controls disabled until arrival!`,
            'chaos'
          );
          this.syncConsequenceStats();
          this.emitStats();
        } else {
          cs.x += (dx / dist) * cs.speed * delta;
          cs.z += (dz / dist) * cs.speed * delta;
          cs.yaw = Math.atan2(dx, dz);
          this.policeCarRig.root.position.set(cs.x, 0, cs.z);
          this.policeCarRig.root.rotation.y = cs.yaw;
        }
      } else if (cs.phase === 'boarding') {
        cs.phaseTimer -= delta;
        this.playerPos.set(cs.x, 0.4, cs.z);
        if (cs.phaseTimer <= 0) {
          cs.phase = 'driving_to_station';
          cs.speed = 16.0;
          cs.nextSirenAt = now + 2200;
          parkAudio.playPoliceSiren();
          this.syncConsequenceStats();
          this.emitStats();
        }
      } else if (cs.phase === 'driving_to_station') {
        const st = cs.targetStation;
        const tx = st ? st.curbX : 62;
        const tz = st ? st.curbZ : -52;
        const dx = tx - cs.x;
        const dz = tz - cs.z;
        const dist = Math.hypot(dx, dz);
        if (now > cs.nextSirenAt) {
          cs.nextSirenAt = now + 2400;
          parkAudio.playPoliceSiren();
        }
        if (dist < 2.2) {
          const fine = Math.min(12, this.stats.moneyEur);
          this.stats.moneyEur -= fine;
          this.stats.policeStopsCount += 1;
          this.npcAttackStrikes = 0;
          this.mobHitsReceived = 0;
          for (const s of this.strollers) {
            s.mobAttackTimer = 0;
          }

          this.playerPos.set(tx, 0, tz);
          this.playerFacingYaw = Math.atan2(-tx, -tz);
          this.targetYaw = Math.atan2(tx, tz);
          this.yaw = this.targetYaw;
          this.velocity.set(0, 0, 0);
          this.playerRig.root.position.set(tx, 0, tz);
          this.playerRig.root.rotation.set(0, this.playerFacingYaw, 0);
          this.playerRig.root.visible = this.controlMode !== 'fpv';

          this.policeCarRig.root.visible = false;
          cs.phase = 'idle';
          cs.speed = 0;
          cs.illegalParkRideTimer = 0;
          cs.cooldown = 8.0;
          this.clearWantedLevel();

          this.syncConsequenceStats();
          this.emitStats();
          this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
          this.callbacks.onGameToast(
            `Released at ${st?.name ?? 'Polizeiinspektion'}! (${fine > 0 ? `-€${fine} fine · ` : ''}Controls re-enabled)`,
            'info'
          );
        } else {
          cs.x += (dx / dist) * cs.speed * delta;
          cs.z += (dz / dist) * cs.speed * delta;
          cs.yaw = Math.atan2(dx, dz);
          this.policeCarRig.root.position.set(cs.x, 0, cs.z);
          this.policeCarRig.root.rotation.y = cs.yaw;
          this.playerPos.set(cs.x, 0.4, cs.z);
          if (now - this.lastParalyzedSync > 250) {
            this.lastParalyzedSync = now;
            this.syncConsequenceStats();
            this.emitStats();
          }
        }
      }
    }
  }

  private isPointInsideRing(px: number, pz: number, ring: Array<{ x: number; z: number }>): boolean {
    if (ring.length < 3) return false;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i].x;
      const zi = ring[i].z;
      const xj = ring[j].x;
      const zj = ring[j].z;
      const intersect =
        zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private findClearStationSpot(
    prefX: number,
    prefZ: number,
    trees: ViennaTree[],
    sports: SportSpot[],
    minDist = 3.2
  ): { x: number; z: number } {
    for (let ring = 0; ring <= 28; ring += 3.5) {
      const steps = ring === 0 ? 1 : 10;
      for (let s = 0; s < steps; s++) {
        const ang = (s / steps) * Math.PI * 2;
        const cx = prefX + Math.cos(ang) * ring;
        const cz = prefZ + Math.sin(ang) * ring;
        let ok = true;
        for (const t of trees) {
          if (Math.hypot(t.x - cx, t.z - cz) < minDist) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;
        for (const sp of sports) {
          if (Math.hypot(sp.x - cx, sp.z - cz) < 8) {
            ok = false;
            break;
          }
        }
        if (ok) return { x: cx, z: cz };
      }
    }
    return { x: prefX, z: prefZ };
  }

  /**
   * Finds open, treeless meadow clearings across the park so games & hidden gems appear where trees are absent.
   */
  private findOpenMeadowSpots(
    data: ParkWorldData,
    count: number,
    avoid: Array<{ x: number; z: number }>,
    minTreeDist = 11.5
  ): Array<{ x: number; z: number }> {
    const chosen: Array<{ x: number; z: number }> = [];
    const maxR = Math.min(data.radiusMeters * 0.62, 165);

    // 1. Prefer real mapped FMZKMWFS / meadow polygons with generous clearance from trees
    for (const m of data.meadows) {
      if (chosen.length >= count) break;
      const cx = m.centroid.x;
      const cz = m.centroid.z;
      if (Math.hypot(cx, cz) > maxR) continue;
      if (avoid.some((a) => Math.hypot(a.x - cx, a.z - cz) < 16)) continue;
      if (chosen.some((c) => Math.hypot(c.x - cx, c.z - cz) < 22)) continue;
      if (data.trees.some((t) => Math.hypot(t.x - cx, t.z - cz) < minTreeDist)) continue;
      chosen.push({ x: cx, z: cz });
    }

    // 2. Spiral-grid search across park clearings for remaining spots
    for (let ring = 22; ring <= maxR && chosen.length < count; ring += 16) {
      const steps = 14;
      for (let s = 0; s < steps && chosen.length < count; s++) {
        const ang = (s / steps) * Math.PI * 2 + ring * 0.13;
        const cx = Math.cos(ang) * ring;
        const cz = Math.sin(ang) * ring;
        if (avoid.some((a) => Math.hypot(a.x - cx, a.z - cz) < 15)) continue;
        if (chosen.some((c) => Math.hypot(c.x - cx, c.z - cz) < 22)) continue;
        if (data.trees.some((t) => Math.hypot(t.x - cx, t.z - cz) < minTreeDist)) continue;
        if (data.sports.some((sp) => Math.hypot(sp.x - cx, sp.z - cz) < 12)) continue;
        chosen.push({ x: cx, z: cz });
      }
    }

    // 3. Guaranteed fallback using findClearStationSpot if the entire park is ultra-dense forest
    let fallbackIdx = 0;
    while (chosen.length < count) {
      const ang = (fallbackIdx / Math.max(1, count)) * Math.PI * 2 + 0.45;
      const dist = 28 + (fallbackIdx % 3) * 18;
      const pt = this.findClearStationSpot(
        Math.cos(ang) * dist,
        Math.sin(ang) * dist,
        data.trees,
        data.sports,
        4.2
      );
      chosen.push(pt);
      fallbackIdx += 1;
    }

    return chosen;
  }

  public getHuntingSpot(): { x: number; z: number; bbqX: number; bbqZ: number } | null {
    return this.huntingSpot;
  }

  private buildHuntingGroveAndBbq(data: ParkWorldData, spawnX: number, spawnZ: number) {
    this.wildAnimals = [];
    this.springTraps = [];
    this.huntingRig = null;
    this.huntingSpot = null;

    // Pick the densest tree cluster at least 32m away from spawn for the forest Jagdgebiet
    let bestCx = spawnX - 38;
    let bestCz = spawnZ - 36;
    let bestScore = -1;
    const sampleStep = Math.max(1, Math.floor(data.trees.length / 45));
    for (let i = 0; i < data.trees.length; i += sampleStep) {
      const candidate = data.trees[i];
      const dSpawn = Math.hypot(candidate.x - spawnX, candidate.z - spawnZ);
      if (dSpawn < 30 || dSpawn > data.radiusMeters * 0.65) continue;
      let count = 0;
      for (let j = 0; j < data.trees.length; j += 2) {
        const other = data.trees[j];
        if (Math.hypot(other.x - candidate.x, other.z - candidate.z) < 28) count++;
      }
      if (count > bestScore) {
        bestScore = count;
        bestCx = candidate.x;
        bestCz = candidate.z;
      }
    }

    const bbqPt = this.findClearStationSpot(bestCx + 10, bestCz + 10, data.trees, data.sports, 3.8);
    const gatePt = this.findClearStationSpot(bestCx + 4, bestCz + 13, data.trees, data.sports, 3.6);
    const castShadow = !this.isSoftwareGl;

    const rig = buildHuntingGateAndBbqModel(gatePt.x, gatePt.z, bbqPt.x, bbqPt.z, castShadow);
    this.worldGroup.add(rig.root);
    this.clickableAmenities.push(rig.root);
    this.huntingRig = rig;
    this.huntingSpot = { x: bestCx, z: bestCz, bbqX: bbqPt.x, bbqZ: bbqPt.z };

    // Spawn 12 articulated wild animals in the dense trees (Wildschwein, Reh, Bambi, Wolf)
    const roster: Array<'boar' | 'deer' | 'bambi' | 'wolf'> = [
      'boar',
      'deer',
      'bambi',
      'wolf',
      'boar',
      'bambi',
      'deer',
      'wolf',
      'boar',
      'deer',
      'bambi',
      'wolf',
    ];
    for (let i = 0; i < roster.length; i++) {
      const kind = roster[i];
      const built = buildWildAnimalModel(kind, castShadow);
      const ang = (i / roster.length) * Math.PI * 2;
      const rad = 7 + (i % 3) * 6.5;
      const ax = bestCx + Math.cos(ang) * rad;
      const az = bestCz + Math.sin(ang) * rad;
      built.root.position.set(ax, 0, az);
      built.root.userData = { kind: 'wild-animal', animalId: `wild-${i}` };
      this.worldGroup.add(built.root);
      this.clickableAmenities.push(built.root);

      const speed =
        kind === 'wolf' ? 3.5 : kind === 'deer' ? 3.2 : kind === 'bambi' ? 2.6 : 2.9;
      this.wildAnimals.push({
        id: `wild-${i}`,
        ...built,
        x: ax,
        z: az,
        homeX: bestCx,
        homeZ: bestCz,
        targetX: bestCx + Math.cos(ang + 1.1) * 14,
        targetZ: bestCz + Math.sin(ang + 1.1) * 14,
        yaw: ang,
        phase: Math.random() * Math.PI * 2,
        speed,
        state: 'roam',
        stateTimer: 2 + Math.random() * 4,
        vx: 0,
        vz: 0,
      });
    }
  }

  private triggerCommentator(
    headline: string,
    subline: string,
    tone: CommentatorCallout['tone'] = 'chaos'
  ) {
    const now = performance.now();
    if (tone === 'chaos') {
      if (now < this.comboExpiresAt) {
        this.comboCount += 1;
      } else {
        this.comboCount = 1;
      }
      this.comboExpiresAt = now + 6200;
    }
    this.callbacks.onCommentatorChange?.({
      id: `comm-${Date.now()}-${Math.random()}`,
      headline,
      subline,
      comboCount: tone === 'chaos' ? this.comboCount : 0,
      tone,
    });
  }

  private getKarmaTitle(karma: number): string {
    if (karma >= 55) return 'Botanical Guardian';
    if (karma >= 20) return 'Park Patron';
    if (karma <= -55) return 'Prater Rascal';
    if (karma <= -20) return 'Cheeky Troublemaker';
    return 'Park Stroller';
  }

  private adjustKarma(delta: number) {
    this.stats.karma = Math.max(-100, Math.min(100, this.stats.karma + delta));
    this.stats.karmaTitle = this.getKarmaTitle(this.stats.karma);
  }

  private addRangerHeat(delta: number, reasonText: string) {
    this.rangerHeatVal = Math.min(3, Math.max(0, this.rangerHeatVal + delta));
    this.stats.rangerHeat = Math.round(this.rangerHeatVal);
    if (this.rangerHeatVal >= 1 && this.parkRanger && !this.parkRanger.active && this.parkRanger.cooldown <= 0) {
      const ang = this.yaw + Math.PI * 0.75;
      this.parkRanger.x = this.playerPos.x + Math.sin(ang) * 26;
      this.parkRanger.z = this.playerPos.z + Math.cos(ang) * 26;
      this.parkRanger.active = true;
      this.parkRanger.rig.root.visible = true;
      this.parkRanger.nextWhistleAt = performance.now() + 2600;
      parkAudio.playRangerWhistle();
      this.triggerCommentator(
        'PARKWACHT ON THE CHASE!!',
        `"HALT!! ${reasonText}" — Sprint, climb a bike/tram, or hide in the Hundezone!`,
        'chaos'
      );
    }
    this.emitStats();
  }

  private triggerTrashCanHit(tc: {
    root: THREE.Group;
    lidGroup?: THREE.Group;
    x: number;
    z: number;
    lidY: number;
    lidVy: number;
    lidRotVel: number;
    cooldown: number;
  }) {
    if (tc.cooldown > 0) return;
    tc.cooldown = 1.6;
    tc.lidVy = 9.2;
    tc.lidRotVel = 18;
    parkAudio.playTrashClatter();
    this.spawnBurst(tc.x, 0.85, tc.z, 0xf97316, 14);
    this.stats.score += 30;
    this.adjustKarma(-4);
    this.addRangerHeat(0.65, 'Quit tipping the MA 48 bins!');
    this.emitStats();
    this.callbacks.onGameToast('KLANG!! Sent the MA 48 trash lid spinning! (+30 pts)', 'good');
  }

  private launchParkBall(
    pb: { root: THREE.Group; x: number; y: number; z: number; vx: number; vy: number; vz: number },
    vx: number,
    vz: number
  ) {
    pb.vx = vx;
    pb.vz = vz;
    pb.vy = Math.max(pb.vy, 5.2);
    parkAudio.playKickWhack();
    this.spawnBurst(pb.x, pb.y + 0.15, pb.z, 0xf8fafc, 8);
    this.stats.score += 15;
    this.emitStats();
  }

  private handleNpcSlapstickHit(
    rig: CharacterRig,
    dirX: number,
    dirZ: number,
    weapon: 'punch' | 'kick' | 'stone' | 'duck' | 'snowball',
    power = 1.0,
    byPlayer = true
  ) {
    const buffMult = this.stats.activeBuff?.id === 'schmarrn' ? 1.65 : 1.0;
    const duration = weapon === 'kick' ? 4.8 : 4.2;
    triggerNpcKnockdown(rig, dirX, dirZ, duration, power * buffMult);
    if (weapon === 'kick') {
      parkAudio.playKickWhack();
      parkAudio.playComedyHorn();
    } else if (weapon === 'snowball') {
      parkAudio.playSnowSplat();
      parkAudio.playNpcBonk();
    } else {
      parkAudio.playNpcBonk();
      if (weapon === 'duck') parkAudio.playDuckSqueak();
    }
    this.cameraShakeTimer = weapon === 'kick' ? 0.34 : 0.25;
    this.cameraShakeMag = weapon === 'kick' ? 0.24 : 0.16;
    this.stats.npcsKnockedOut += 1;
    const pts = Math.round((weapon === 'kick' ? 55 : 45) * buffMult);
    this.stats.score += pts;
    this.adjustKarma(-7);
    this.addRangerHeat(1, 'Assaulting park visitors!');
    if (byPlayer) {
      this.escalateWantedLevel('Park Brawl', 1);
    }

    // Track player assaults on NPCs -> after 3 strikes, nearby passengers organize & counterattack!
    if (byPlayer && !this.isControlsLockedByConsequence()) {
      this.npcAttackStrikes += 1;
      this.stats.consequence.npcHeatCount = this.npcAttackStrikes;
      if (this.npcAttackStrikes === 2) {
        this.callbacks.onGameToast(
          'Watch out! Park visitors are organizing against your attacks! (2/3)',
          'warn'
        );
      } else if (this.npcAttackStrikes >= 3) {
        this.triggerCrowdCounterAttack();
      }
    }
    this.emitStats();

    // Alert nearby strolling NPCs into phone-filming & cheering spectator mode!
    const hitX = rig.root.position.x;
    const hitZ = rig.root.position.z;
    for (const s of this.strollers) {
      if (s.rig === rig) continue;
      if ((s.rig.knockdownTimer ?? 0) > 0 || (s.mobAttackTimer ?? 0) > 0) continue;
      const d = Math.hypot(s.rig.root.position.x - hitX, s.rig.root.position.z - hitZ);
      if (d > 2.0 && d < 16.5) {
        s.rig.spectatorTimer = 3.2;
        s.rig.root.rotation.y = Math.atan2(hitX - s.rig.root.position.x, hitZ - s.rig.root.position.z);
      }
    }

    this.spawnBurst(
      rig.root.position.x,
      1.35,
      rig.root.position.z,
      weapon === 'snowball' ? 0xe0f2fe : weapon === 'kick' ? 0xf97316 : 0xfacc15,
      weapon === 'kick' ? 24 : 18
    );

    const lines =
      weapon === 'duck'
        ? [
            '"QUACK?! Hey, what\'s wrong with you?! A rubber duck knocked my hat off!!"',
            '"Oida! Who weaponized a Badeente?!"',
          ]
        : weapon === 'snowball'
        ? [
            '"BRRR!! Ice cold Vienna snowball straight down my collar!!"',
            '"Hey! Watch where you pack those Alpine snowballs!!"',
          ]
        : weapon === 'kick'
        ? [
            '"HEY, WHAT\'S WRONG WITH YOU?! My Sachertorte went into orbit!!"',
            '"OIDA! Was soll das?! Spinning Wiener Schnitzel stars!!"',
            '"UNBELIEVABLE! Sent flying across the meadow!"',
          ]
        : [
            '"HEY, WHAT\'S WRONG WITH YOU?! Watch those punches!"',
            '"BUMM! Oida!! Seeing spinning Wiener Schnitzel stars!!"',
            '"Hoppla!! My umbrella just left Vienna!!"',
          ];
    this.callbacks.onNpcDialogueChange?.({
      id: `npc-ko-${Date.now()}`,
      speaker: 'Dizzy Park Visitor',
      role: weapon === 'kick' ? 'Launched Into Orbit!' : 'Seeing Stars!',
      text: lines[this.stats.npcsKnockedOut % lines.length],
      tone: 'spicy',
    });

    const commentatorHeadlines =
      weapon === 'kick'
        ? [
            'OOOH! FLYING VIENNA BOOT!!',
            'AIRBORNE!! TO THE MOON!!',
            'WHAT A THUNDEROUS PARK KICK!!',
          ]
        : weapon === 'snowball'
        ? ['FROSTY BULLSEYE!! SNOWBALL KO!!', 'WINTER AMBUSH IN THE PARK!!']
        : weapon === 'duck'
        ? ['QUACK ATTACK!! DIRECT HIT!!', 'RUBBER DUCK KNOCKOUT!!']
        : ['BOOM! RIGHT IN THE SCHNITZEL!!', 'WHAT A WALLOP!!', 'UNBELIEVABLE PARK CHAOS!!'];
    const sublines = [
      'Commentator: "Hey, what\'s wrong with you?!" — Crowd pulls out phones!',
      'Commentator: "Clean launch! Somebody check their Wiener Melange!"',
      'Commentator: "10/10 comedy tumble across the gravel!"',
    ];
    this.triggerCommentator(
      commentatorHeadlines[this.stats.npcsKnockedOut % commentatorHeadlines.length],
      sublines[this.stats.npcsKnockedOut % sublines.length],
      'chaos'
    );
    this.notifyChildrenEvent(hitX, hitZ);

    this.callbacks.onGameToast(
      `${weapon === 'kick' ? 'WHAM!' : weapon === 'snowball' ? 'SPLAT!' : 'BONK!'} Knocked visitor flat! (+${pts} pts · ${this.stats.npcsKnockedOut} KOs)`,
      'good'
    );
  }

  private bagWildAnimal(
    wa: WildAnimalActor,
    dirX: number,
    dirZ: number,
    method: 'stone' | 'rubber duck' | 'punch' | 'trap'
  ) {
    if (wa.state === 'trapped' || wa.state === 'respawning') return;
    wa.state = 'dizzy';
    wa.stateTimer = 1.65;
    const len = Math.hypot(dirX, dirZ) || 1;
    wa.vx = (dirX / len) * 4.5;
    wa.vz = (dirZ / len) * 4.5;
    wa.dizzyStars.visible = true;

    if (wa.kind === 'boar') parkAudio.playBoarSnort();
    else if (wa.kind === 'wolf') parkAudio.playWolfHowl();
    else parkAudio.playDeerBoing();

    this.cameraShakeTimer = 0.2;
    this.cameraShakeMag = 0.11;
    this.spawnBurst(wa.x, 0.8, wa.z, 0xf59e0b, 18);

    this.stats.wildCaughtCount += 1;
    this.stats.wildlifeBoops += 1;
    this.stats.wildBagNames = [...this.stats.wildBagNames.slice(-7), wa.label];
    const pts = wa.kind === 'wolf' ? 90 : wa.kind === 'boar' ? 75 : 60;
    this.stats.score += pts;
    this.emitStats();

    const msg =
      method === 'trap'
        ? `SNAP-BOING! Your trap caught ${wa.label}! Take it to Wald-BBQ! (+${pts} pts)`
        : `GOTCHA! Caught ${wa.label} with your ${method}! Bring to Wald-BBQ! (+${pts} pts)`;
    this.callbacks.onGameToast(msg, 'good');
  }

  public placeTrapAction() {
    if (this.isControlsLockedByConsequence()) return;
    if (this.vehicleMode !== 'foot') {
      this.callbacks.onGameToast('Hop off your vehicle to set a forest trap!', 'warn');
      return;
    }
    if (this.stats.trapsAvailable <= 0) {
      this.callbacks.onGameToast(
        'All 4 traps are currently placed! Wait for one to snap or lure game onto it.',
        'warn'
      );
      return;
    }

    const fwdX =
      this.controlMode === 'aerial' ? Math.sin(this.playerFacingYaw) : -Math.sin(this.yaw);
    const fwdZ =
      this.controlMode === 'aerial' ? Math.cos(this.playerFacingYaw) : -Math.cos(this.yaw);
    const tx = this.playerPos.x + fwdX * 1.9;
    const tz = this.playerPos.z + fwdZ * 1.9;

    const built = buildSpringTrapModel(!this.isSoftwareGl);
    built.root.position.set(tx, 0, tz);
    this.worldGroup.add(built.root);

    const trap: SpringTrapActor = {
      id: `trap-${Date.now()}-${Math.random()}`,
      ...built,
      x: tx,
      z: tz,
      armed: true,
      sprungTimer: 0,
    };
    this.springTraps.push(trap);
    this.stats.trapsAvailable -= 1;
    this.stats.trapsActive = this.springTraps.length;
    this.emitStats();

    parkAudio.playChessMove();
    this.spawnBurst(tx, 0.25, tz, 0xf59e0b, 8);
    this.callbacks.onGameToast(
      `Trap armed with crisp red apple! Lure Wildschwein, Reh, Bambi or Wolf! (${this.stats.trapsAvailable} left)`,
      'good'
    );
  }

  public cookBbqAction() {
    if (this.isControlsLockedByConsequence()) return;
    if (!this.huntingRig || !this.huntingSpot) {
      this.callbacks.onGameToast('Head into the Jagdgebiet woods to find the BBQ Grill!', 'info');
      return;
    }
    const dist = Math.hypot(
      this.huntingSpot.bbqX - this.playerPos.x,
      this.huntingSpot.bbqZ - this.playerPos.z
    );
    if (dist > 14 && this.stats.wildBagNames.length === 0) {
      this.callbacks.onGameToast(
        'Catch Wildschwein, Reh, Bambi or Wolf first (Stone G / Trap R), then grill at Wald-BBQ!',
        'info'
      );
      return;
    }
    if (this.stats.wildBagNames.length === 0) {
      this.huntingRig.sizzleTimer = 2.6;
      parkAudio.playBbqSizzle();
      this.stats.hp = this.stats.maxHp;
      this.stats.stamina = this.stats.maxStamina;
      this.emitStats();
      this.callbacks.onGameToast(
        'Grabbed a hot park Bratwurst snack from Wald-BBQ! HP & Stamina restored!',
        'good'
      );
      return;
    }

    const batch = this.stats.wildBagNames.length;
    const firstLabel = this.stats.wildBagNames[0];
    this.stats.wildBagNames = [];
    this.stats.bbqCookedCount += batch;
    const pts = batch * 140;
    const eur = batch * 4;
    this.stats.score += pts;
    this.stats.moneyEur += eur;
    this.stats.hp = this.stats.maxHp;
    this.stats.stamina = this.stats.maxStamina;
    this.emitStats();

    this.huntingRig.sizzleTimer = 4.2;
    this.bbqDanceTimer = 2.4;
    parkAudio.playBbqSizzle();
    this.spawnBurst(this.huntingSpot.bbqX, 1.5, this.huntingSpot.bbqZ, 0xfbbf24, 24);
    this.callbacks.onGameToast(
      `SIZZLE FEAST! Grilled ${batch} catch (${firstLabel}…) into giant Bratwürste! +${pts} pts & +€${eur}!`,
      'good'
    );
  }

  private buildInteractiveStationsAndVehicles(
    data: ParkWorldData,
    spawnX: number,
    spawnZ: number
  ) {
    this.stationsGroup = new THREE.Group();
    this.activityStations = [];
    this.tramTokens = [];
    this.boatTokens = [];
    this.acornPickups = [];

    const castShadow = !this.isSoftwareGl;

    // A. Render any real FMZKGEWOGD water bodies with animated normal ripples
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      normalMap: this.textures.waterNormalMap,
      normalScale: new THREE.Vector2(0.35, 0.35),
      roughness: 0.14,
      metalness: 0.42,
      transparent: true,
      opacity: 0.88,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    });
    for (const wb of data.waterBodies) {
      if (wb.ringLocal.length < 3) continue;
      const geo = new THREE.ShapeGeometry(buildPolygonShape(wb.ringLocal, wb.holesLocal));
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, waterMat);
      mesh.position.y = 0.048;
      mesh.receiveShadow = true;
      this.stationsGroup.add(mesh);
    }

    // B. Scenic Boating River Channel + Wooden Pier + Rowboat (south edge of park)
    const canalCx = spawnX;
    const canalCz = Math.min(data.radiusMeters * 0.38, spawnZ + 82);
    const canalHalfW = 42;
    const canalHalfD = 8.5;
    this.boatBounds = { cx: canalCx, cz: canalCz, halfW: canalHalfW, halfD: canalHalfD };

    const bankGeo = new THREE.BoxGeometry(canalHalfW * 2 + 4, 0.14, canalHalfD * 2 + 4);
    const bankMesh = new THREE.Mesh(
      bankGeo,
      new THREE.MeshStandardMaterial({ color: 0xa8967a, roughness: 0.92 })
    );
    bankMesh.position.set(canalCx, 0.02, canalCz);
    bankMesh.receiveShadow = true;
    this.stationsGroup.add(bankMesh);

    const riverGeo = new THREE.PlaneGeometry(canalHalfW * 2, canalHalfD * 2, 16, 4);
    riverGeo.rotateX(-Math.PI / 2);
    const riverMesh = new THREE.Mesh(riverGeo, waterMat);
    riverMesh.position.set(canalCx, 0.095, canalCz);
    riverMesh.receiveShadow = true;
    this.waterMesh = riverMesh;
    this.stationsGroup.add(riverMesh);

    const pierSpot = { x: canalCx, z: canalCz - canalHalfD - 1.2 };
    const boatStation: ParkActivityStation = {
      id: 'station-boat',
      kind: 'boat',
      title: 'Bootsverleih · River Boat',
      subtitle: 'Park Boating Channel',
      description:
        'Hop aboard the wooden rowboat and paddle along the river! Use W/S to row, A/D to steer, and collect all floating water stars.',
      x: pierSpot.x,
      z: pierSpot.z,
      meta: '8 River Stars',
    };
    this.activityStations.push(boatStation);
    const pierModel = buildWoodenPierModel(boatStation, castShadow);
    this.stationsGroup.add(pierModel);
    this.clickableAmenities.push(pierModel);

    this.boatRig = buildRiverBoatModel(castShadow);
    this.boatPos.set(canalCx + 4.2, 0.1, canalCz - 2.2);
    this.boatYaw = Math.PI / 2;
    this.boatSpeed = 0;
    this.boatRig.root.position.copy(this.boatPos);
    this.boatRig.root.rotation.y = this.boatYaw;
    this.boatRig.root.userData = { kind: 'station', item: boatStation };
    this.stationsGroup.add(this.boatRig.root);
    this.clickableAmenities.push(this.boatRig.root);

    // Spawn 8 floating golden river tokens
    for (let i = 0; i < 8; i++) {
      const tx = canalCx - canalHalfW + 8 + (i / 7) * (canalHalfW * 2 - 16);
      const tz = canalCz + (i % 2 === 0 ? -2.8 : 2.8);
      const mesh = buildCollectibleTokenMesh(0x38bdf8);
      mesh.position.set(tx, 1.05, tz);
      this.stationsGroup.add(mesh);
      this.boatTokens.push({ mesh, x: tx, z: tz, collected: false, kind: 'boat' });
    }

    // C. Outdoor Chess Table & Arcade Pavilion right along central walk
    const chessPt = this.findClearStationSpot(spawnX + 15, spawnZ - 11, data.trees, data.sports);
    const chessStation: ParkActivityStation = {
      id: 'station-chess',
      kind: 'chess',
      title: 'Schach im Park',
      subtitle: 'Outdoor Chess vs NPC',
      description:
        'Challenge the resident Viennese Chess Master to a full game of chess at the park stone table!',
      x: chessPt.x,
      z: chessPt.z,
      meta: 'Park Stroller & Master AI',
    };
    this.activityStations.push(chessStation);
    const chessModel = buildParkChessStationModel(chessStation, castShadow);
    this.stationsGroup.add(chessModel);
    this.clickableAmenities.push(chessModel);

    const arcadePt = this.findClearStationSpot(spawnX - 15, spawnZ - 11, data.trees, data.sports);
    const arcadeStation: ParkActivityStation = {
      id: 'station-arcade',
      kind: 'arcade',
      title: 'Spiele-Pavillon Arcade',
      subtitle: 'Tetris & Sudoku Mini-Games',
      description:
        'Play Botanic Tetris or Park Sudoku at the wooden games pavilion to earn bonus Park Score & Dog Treats!',
      x: arcadePt.x,
      z: arcadePt.z,
      meta: 'Tetris · Sudoku 4×4 & 9×9',
    };
    this.activityStations.push(arcadeStation);
    const arcadeModel = buildArcadePavilionModel(arcadeStation, castShadow);
    this.stationsGroup.add(arcadeModel);
    this.clickableAmenities.push(arcadeModel);

    // D. Perimeter Steel Tram Track + Driveable Wiener Straßenbahn ("Bim")
    const rX = Math.min(data.radiusMeters * 0.56, 175);
    const rZ = Math.min(data.radiusMeters * 0.5, 155);
    const loopPts: THREE.Vector3[] = [];
    const loopSegments = 16;
    for (let i = 0; i < loopSegments; i++) {
      const ang = (i / loopSegments) * Math.PI * 2;
      loopPts.push(new THREE.Vector3(Math.cos(ang) * rX, 0, Math.sin(ang) * rZ));
    }
    this.tramCurve = new THREE.CatmullRomCurve3(loopPts, true, 'catmullrom', 0.4);

    // Render steel rails + timber sleepers along track
    const sleeperGeo = new THREE.BoxGeometry(2.2, 0.08, 0.34);
    const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.9 });
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.32,
      metalness: 0.85,
    });
    const trackSamples = 140;
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, trackSamples);
    const dummy = new THREE.Object3D();
    const railLeftPts: THREE.Vector3[] = [];
    const railRightPts: THREE.Vector3[] = [];

    for (let i = 0; i < trackSamples; i++) {
      const u = i / trackSamples;
      const pos = this.tramCurve.getPointAt(u);
      const tan = this.tramCurve.getTangentAt(u);
      const yaw = Math.atan2(tan.x, tan.z);
      dummy.position.set(pos.x, 0.045, pos.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(i, dummy.matrix);

      const nx = Math.cos(yaw) * 0.72;
      const nz = -Math.sin(yaw) * 0.72;
      railLeftPts.push(new THREE.Vector3(pos.x + nx, 0.1, pos.z + nz));
      railRightPts.push(new THREE.Vector3(pos.x - nx, 0.1, pos.z - nz));
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    this.stationsGroup.add(sleeperInst);

    const railLeftCurve = new THREE.CatmullRomCurve3(railLeftPts, true);
    const railRightCurve = new THREE.CatmullRomCurve3(railRightPts, true);
    this.stationsGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(railLeftCurve, 120, 0.055, 6, true), railMat),
      new THREE.Mesh(new THREE.TubeGeometry(railRightCurve, 120, 0.055, 6, true), railMat)
    );

    const tramLineMatch = data.transitLines.find((l) => l.kind === 'tram');
    this.tramLineLabel = tramLineMatch ? tramLineMatch.lines.split(',')[0].trim() : '52';
    this.tramRig = buildWienerStrassenbahnModel(this.tramLineLabel, data.parkName, castShadow);
    this.tramProgress = 0.25;
    this.tramSpeed = 0;

    // Tram Stop Totem near the south-east arc closest to park center
    const stopPos = this.tramCurve.getPointAt(0.25);
    const tramStation: ParkActivityStation = {
      id: 'station-tram',
      kind: 'tram',
      title: `Bim ${this.tramLineLabel} · Haltestelle`,
      subtitle: 'Driveable Wiener Straßenbahn',
      description:
        'Step into the cab of a classic red & white Wiener Straßenbahn! Drive around the park with W/S, ring the bell with Space, and hop off anywhere with E.',
      x: stopPos.x - 3.2,
      z: stopPos.z - 3.2,
      meta: `Line ${this.tramLineLabel}`,
    };
    this.activityStations.push(tramStation);
    const tramStopSign = buildTramStopSignModel(tramStation, castShadow);
    this.stationsGroup.add(tramStopSign);
    this.clickableAmenities.push(tramStopSign);

    this.tramRig.root.userData = { kind: 'station', item: tramStation };
    this.stationsGroup.add(this.tramRig.root);
    this.clickableAmenities.push(this.tramRig.root);

    // 10 Golden Tram Tokens around the loop
    for (let i = 0; i < 10; i++) {
      const u = ((i + 0.5) / 10) % 1;
      const p = this.tramCurve.getPointAt(u);
      const mesh = buildCollectibleTokenMesh(0xfbbf24);
      mesh.position.set(p.x, 1.75, p.z);
      this.stationsGroup.add(mesh);
      this.tramTokens.push({ mesh, x: p.x, z: p.z, collected: false, kind: 'tram' });
    }

    // E. U-Bahn Station Entrance (real UBAHNHALTOGD station clamped inside reachable park edge)
    const realU = data.ubahnStations[0];
    let ux = spawnX - 36;
    let uz = spawnZ - 38;
    if (realU) {
      const dist = Math.hypot(realU.x, realU.z);
      const maxD = Math.min(data.radiusMeters * 0.58, 175);
      const scale = dist > maxD ? maxD / dist : 1;
      ux = realU.x * scale;
      uz = realU.z * scale;
    }
    const uSpot = this.findClearStationSpot(ux, uz, data.trees, data.sports, 4.0);
    const ubahnStation: ParkActivityStation = {
      id: 'station-ubahn',
      kind: 'ubahn',
      title: realU ? `${realU.lines} ${realU.name}` : 'U4 · City Express',
      subtitle: 'Wiener Linien U-Bahn Hub',
      description:
        'Ride the Vienna U-Bahn network directly to Stadtpark, Augarten, Prater, Türkenschanzpark, Donaupark, or Schweizer Garten!',
      x: uSpot.x,
      z: uSpot.z,
      meta: realU ? `${realU.lines} · ${realU.name}` : 'U4 · U1 · U2 · U6',
    };
    this.activityStations.push(ubahnStation);
    const uModel = buildUbahnEntranceModel(ubahnStation, castShadow);
    this.stationsGroup.add(uModel);
    this.clickableAmenities.push(uModel);

    // F. Hidden Gems & Treeless Clearing Games Across the Park (6 Hidden Discoveries + 3 Open-Lawn Board Tables)
    const stumpPt = this.findClearStationSpot(spawnX + 46, spawnZ - 36, data.trees, data.sports, 3.0);
    const memoryStation: ParkActivityStation = {
      id: 'station-secret-memory',
      kind: 'memory',
      title: 'Secret Stump · Squirrel Memory',
      subtitle: 'Hidden Park Mini-Game (1/6)',
      description:
        'You uncovered a mossy hollow tree stump! Match pairs of Viennese leaves, blossoms, and park critters before the squirrel steals the acorns.',
      x: stumpPt.x,
      z: stumpPt.z,
      meta: 'Hidden Discovery · Up to +320 pts',
      isHidden: true,
    };
    this.activityStations.push(memoryStation);
    const stumpModel = buildSecretHollowStumpModel(memoryStation, castShadow);
    this.stationsGroup.add(stumpModel);
    this.clickableAmenities.push(stumpModel);

    const maroniPt = this.findClearStationSpot(spawnX - 48, spawnZ + 38, data.trees, data.sports, 3.0);
    const catcherStation: ParkActivityStation = {
      id: 'station-secret-catcher',
      kind: 'catcher',
      title: 'Maroni Stand · Chestnut Catcher',
      subtitle: 'Hidden Park Mini-Game (2/6)',
      description:
        'You stumbled upon an old-school Viennese Maroni cart! Catch falling chestnuts, apples, and golden acorns while dodging toxic yew berries.',
      x: maroniPt.x,
      z: maroniPt.z,
      meta: 'Hidden Discovery · 35s Blitz',
      isHidden: true,
    };
    this.activityStations.push(catcherStation);
    const maroniModel = buildSecretChestnutStandModel(catcherStation, castShadow);
    this.stationsGroup.add(maroniModel);
    this.clickableAmenities.push(maroniModel);

    // Find 7 treeless meadow clearings so games & gems pop up right where trees are absent!
    const avoidPts: Array<{ x: number; z: number }> = [
      { x: spawnX, z: spawnZ },
      chessPt,
      arcadePt,
      uSpot,
      stumpPt,
      maroniPt,
      pierSpot,
    ];
    const clearingSpots = this.findOpenMeadowSpots(data, 7, avoidPts, 11.0);

    // 4 Open-Clearing Hidden Gems & Secret Arcade Cabinets
    const snakePt = clearingSpots[0];
    const snakeStation: ParkActivityStation = {
      id: 'station-secret-snake',
      kind: 'snake',
      title: 'Wiese Arcade · Fruit Snake',
      subtitle: 'Open Clearing Arcade (3/6)',
      description:
        'Out in the open meadow where no trees grow, an outdoor arcade cabinet awaits! Guide the orchard snake to gobble apples, cherries, and golden acorns.',
      x: snakePt.x,
      z: snakePt.z,
      meta: 'Open Clearing Arcade · Snake',
      isHidden: true,
    };
    this.activityStations.push(snakeStation);
    const snakeCab = buildMeadowArcadeCabinetModel(snakeStation, castShadow);
    this.stationsGroup.add(snakeCab);
    this.clickableAmenities.push(snakeCab);

    const whackPt = clearingSpots[1];
    const whackStation: ParkActivityStation = {
      id: 'station-secret-whack',
      kind: 'whack',
      title: 'Wiese Arcade · Whac-a-Squirrel',
      subtitle: 'Open Clearing Arcade (4/6)',
      description:
        'A bustling meadow arcade stand! Tap popping squirrels and golden acorns while dodging toxic red toads in a 30-second blitz.',
      x: whackPt.x,
      z: whackPt.z,
      meta: 'Open Clearing Arcade · 3×3 Blitz',
      isHidden: true,
    };
    this.activityStations.push(whackStation);
    const whackCab = buildMeadowArcadeCabinetModel(whackStation, castShadow);
    this.stationsGroup.add(whackCab);
    this.clickableAmenities.push(whackCab);

    const breakoutPt = clearingSpots[2];
    const breakoutStation: ParkActivityStation = {
      id: 'station-secret-breakout',
      kind: 'breakout',
      title: 'Wiese Arcade · Brick Breaker',
      subtitle: 'Open Clearing Arcade (5/6)',
      description:
        'Smash rows of fruity park bricks with a bouncing chestnut ball at this sunlit meadow arcade!',
      x: breakoutPt.x,
      z: breakoutPt.z,
      meta: 'Open Clearing Arcade · Breakout',
      isHidden: true,
    };
    this.activityStations.push(breakoutStation);
    const breakoutCab = buildMeadowArcadeCabinetModel(breakoutStation, castShadow);
    this.stationsGroup.add(breakoutCab);
    this.clickableAmenities.push(breakoutCab);

    const gemPt = clearingSpots[3];
    const gemStation: ParkActivityStation = {
      id: 'station-secret-gem',
      kind: 'gem',
      title: 'Emerald Park Relic · Hidden Gem',
      subtitle: 'Botanical Clearing Treasure (6/6)',
      description:
        'You uncovered the shimmering Emerald Botanical Gem hidden inside a quiet park clearing! Claim +250 pts, +€5 & launch a bonus Fruit Snake match!',
      x: gemPt.x,
      z: gemPt.z,
      meta: 'Hidden Gem · +250 pts & €5',
      isHidden: true,
    };
    this.activityStations.push(gemStation);
    const gemBuilt = buildHiddenGemShrineModel(gemStation, castShadow);
    this.stationsGroup.add(gemBuilt.group);
    this.clickableAmenities.push(gemBuilt.group);
    this.rotatingPropMeshes.push(gemBuilt.crystal);

    // 3 Open-Clearing Lawn Game Tables (Backgammon, Dominoes, 3x3 & Line) scattered across clearings
    const lawnTables: Array<{
      id: string;
      kind: 'backgammon' | 'dominoes' | 'tictactoe';
      title: string;
      subtitle: string;
      description: string;
      pt: { x: number; z: number };
    }> = [
      {
        id: 'station-lawn-backgammon',
        kind: 'backgammon',
        title: 'Meadow Tavla · Backgammon',
        subtitle: 'Open Lawn Board Table',
        description:
          'Roll the dice in the sunny clearing! Play full Backgammon against progressively smarter Viennese park challengers.',
        pt: clearingSpots[4],
      },
      {
        id: 'station-lawn-dominoes',
        kind: 'dominoes',
        title: 'Wiese Dominoes Table',
        subtitle: 'Open Lawn Board Table',
        description:
          'Play classic Double-Six Dominoes right on the park lawn against 4 tiers of local champions!',
        pt: clearingSpots[5],
      },
      {
        id: 'station-lawn-tictactoe',
        kind: 'tictactoe',
        title: '3×3 & Line Lawn Table',
        subtitle: 'Open Lawn Strategy Table',
        description:
          'Quick 3×3 Tic-Tac-Toe, 4×4, and Drop-4 Line battles against clever park kids and logic masters!',
        pt: clearingSpots[6],
      },
    ];
    for (const lt of lawnTables) {
      const st: ParkActivityStation = {
        id: lt.id,
        kind: lt.kind,
        title: lt.title,
        subtitle: lt.subtitle,
        description: lt.description,
        x: lt.pt.x,
        z: lt.pt.z,
      };
      this.activityStations.push(st);
      const tbl = buildLawnBoardTableModel(st, castShadow);
      this.stationsGroup.add(tbl);
      this.clickableAmenities.push(tbl);
    }

    this.stats.totalSecrets = this.activityStations.filter((s) => s.isHidden).length;
    this.emitStats();

    // G. Scavenger Hunt: 10 Golden Botanical Acorns tucked beneath park trees
    const maxAcornR = Math.min(data.radiusMeters * 0.56, 165);
    const spreadTrees = data.trees.filter((t) => {
      const d = Math.hypot(t.x - spawnX, t.z - spawnZ);
      return d >= 22 && d <= maxAcornR;
    });
    const usedPoints: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < 10; i++) {
      let ax = 0;
      let az = 0;
      const targetAngle = (i / 10) * Math.PI * 2;
      const candidate = spreadTrees.find((t) => {
        const ang = Math.atan2(t.z - spawnZ, t.x - spawnX);
        const angDiff = Math.abs(Math.atan2(Math.sin(ang - targetAngle), Math.cos(ang - targetAngle)));
        if (angDiff > 0.55) return false;
        return usedPoints.every((p) => Math.hypot(p.x - t.x, p.z - t.z) > 22);
      });
      if (candidate) {
        ax = candidate.x + Math.cos(i) * 2.1;
        az = candidate.z + Math.sin(i) * 2.1;
      } else {
        const r = 34 + ((i * 19) % Math.max(40, Math.floor(maxAcornR - 36)));
        ax = spawnX + Math.cos(targetAngle) * r;
        az = spawnZ + Math.sin(targetAngle) * r;
      }
      usedPoints.push({ x: ax, z: az });
      const acornMesh = buildGoldenAcornMesh();
      acornMesh.position.set(ax, 0.72, az);
      this.stationsGroup.add(acornMesh);
      this.acornPickups.push({ mesh: acornMesh, x: ax, z: az, collected: false });
    }

    // H. Street Bicycles, E-Scooters & WienMobil Bike Stations (Bike Stationen)
    const bikeStationAnchors = [
      { x: spawnX + 21, z: spawnZ + 17, name: `${data.parkName} Ost · WienMobil` },
      { x: spawnX - 28, z: spawnZ + 21, name: `${data.parkName} West · WienMobil` },
      { x: uSpot.x + 5.2, z: uSpot.z + 3.2, name: 'U-Bahn WienMobil Station' },
    ];
    for (let i = 0; i < bikeStationAnchors.length; i++) {
      const anch = bikeStationAnchors[i];
      const bsPt = this.findClearStationSpot(anch.x, anch.z, data.trees, data.sports, 3.6);
      const bs: BikeStation = {
        id: `bike-station-${i}`,
        name: anch.name,
        x: bsPt.x,
        z: bsPt.z,
        availableBikes: 3,
      };
      this.bikeStations.push(bs);
      const bsModel = buildBikeStationModel(bs, castShadow);
      this.stationsGroup.add(bsModel);

      // Spawn a rideable City Bike & E-Scooter beside each station + walkway
      const bikeItem: StreetVehicleItem = {
        id: `bike-${i}`,
        kind: 'bike',
        label: `WienMobil City Bike #${i + 1}`,
        x: bsPt.x + 3.2,
        z: bsPt.z + 1.2,
        yaw: (i * 1.1) % (Math.PI * 2),
      };
      const bikeRig = buildBicycleModel(castShadow, i % 2 === 0 ? 0xdc2626 : 0x0284c7);
      bikeRig.root.position.set(bikeItem.x, 0, bikeItem.z);
      bikeRig.root.rotation.y = bikeItem.yaw;
      bikeRig.root.userData = { kind: 'vehicle', item: bikeItem };
      this.stationsGroup.add(bikeRig.root);
      this.clickableAmenities.push(bikeRig.root);
      this.streetVehicles.push({ item: bikeItem, rig: bikeRig, speed: 0, wheelSpin: 0 });

      const scootItem: StreetVehicleItem = {
        id: `scooter-${i}`,
        kind: 'scooter',
        label: `E-Scooter Lime #${i + 1}`,
        x: bsPt.x - 3.0,
        z: bsPt.z + 1.8,
        yaw: (i * 1.7 + 0.8) % (Math.PI * 2),
      };
      const scootRig = buildScooterModel(castShadow);
      scootRig.root.position.set(scootItem.x, 0, scootItem.z);
      scootRig.root.rotation.y = scootItem.yaw;
      scootRig.root.userData = { kind: 'vehicle', item: scootItem };
      scootRig.root.traverse((o: any) => {
        if (o.isMesh && o.material && o.material.color?.getHex?.() === 0x84cc16) {
          this.scooterAccentMeshes.push(o);
        }
      });
      this.stationsGroup.add(scootRig.root);
      this.clickableAmenities.push(scootRig.root);
      this.streetVehicles.push({ item: scootItem, rig: scootRig, speed: 0, wheelSpin: 0 });
    }

    // I. Street Musicians Seated on Park Benches Playing Public-Domain Melodies
    const buskerSpecs: Array<{
      id: string;
      name: string;
      instrument: ParkMusician['instrument'];
      pieceTitle: string;
      composer: string;
      dx: number;
      dz: number;
    }> = [
      {
        id: 'busker-violin',
        name: 'Anton (Violin)',
        instrument: 'violin',
        pieceTitle: 'Blue Danube Waltz',
        composer: 'J. Strauss II (1867)',
        dx: 9.5,
        dz: -6.5,
      },
      {
        id: 'busker-guitar',
        name: 'Klara (Guitar)',
        instrument: 'guitar',
        pieceTitle: 'Für Elise',
        composer: 'L. v. Beethoven (1810)',
        dx: -19,
        dz: 14,
      },
      {
        id: 'busker-accordion',
        name: 'Franz (Accordion)',
        instrument: 'accordion',
        pieceTitle: 'Ode to Joy',
        composer: 'L. v. Beethoven (1824)',
        dx: 29,
        dz: -22,
      },
    ];
    for (const spec of buskerSpecs) {
      const mPt = this.findClearStationSpot(spawnX + spec.dx, spawnZ + spec.dz, data.trees, data.sports, 2.8);
      const musician: ParkMusician = {
        id: spec.id,
        name: spec.name,
        instrument: spec.instrument,
        pieceTitle: spec.pieceTitle,
        composer: spec.composer,
        x: mPt.x,
        z: mPt.z,
        tipsReceivedEur: 0,
      };
      const rig = buildStreetMusicianOnBenchModel(musician, castShadow);
      rig.root.rotation.y = Math.atan2(spawnX - mPt.x, spawnZ - mPt.z);
      this.stationsGroup.add(rig.root);
      this.clickableAmenities.push(rig.root);
      this.musicianRigs.push(rig);
    }

    this.worldGroup.add(this.stationsGroup);
  }

  private placeWalkwayFurniture(
    walkways: ParkSurfacePolygon[],
    trees: ViennaTree[],
    sports: SportSpot[]
  ) {
    const furnitureGroup = new THREE.Group();
    const placed: Array<{ x: number; z: number }> = [];

    const isClearSpot = (px: number, pz: number) => {
      if (Math.hypot(px, pz) > 290) return false;
      for (const p of placed) {
        if (Math.hypot(p.x - px, p.z - pz) < 16) return false;
      }
      for (const s of sports) {
        if (Math.hypot(s.x - px, s.z - pz) < 7.5) return false;
      }
      for (const t of trees) {
        if (Math.hypot(t.x - px, t.z - pz) < 2.4) return false;
      }
      return true;
    };

    let benchCount = 0;
    let lampCount = 0;
    const edgeSamples: Array<{ x: number; z: number; yaw: number }> = [];
    for (const w of walkways) {
      const rings = [w.ringLocal, ...(w.holesLocal ?? [])];
      for (const ring of rings) {
        if (ring.length < 6) continue;
        const step = Math.max(4, Math.floor(ring.length / 8));
        for (let idx = 0; idx < ring.length; idx += step) {
          const a = ring[idx];
          const b = ring[(idx + 1) % ring.length];
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          if (Math.hypot(dx, dz) < 1.2) continue;
          const nx = -dz;
          const nz = dx;
          const yaw = Math.atan2(nx, nz);
          edgeSamples.push({ x: a.x, z: a.z, yaw });
        }
      }
    }

    for (let i = 0; i < edgeSamples.length && (benchCount < 22 || lampCount < 18); i++) {
      const s = edgeSamples[i];
      if (!isClearSpot(s.x, s.z)) continue;

      if (i % 2 === 0 && benchCount < 22) {
        const bench = buildParkBenchModel(!this.isSoftwareGl);
        bench.position.set(s.x, 0.02, s.z);
        bench.rotation.y = s.yaw;
        furnitureGroup.add(bench);
        placed.push({ x: s.x, z: s.z });
        benchCount++;
      } else if (lampCount < 18) {
        const lamp = buildParkLamppostModel(!this.isSoftwareGl);
        lamp.position.set(s.x, 0.02, s.z);
        lamp.traverse((obj: any) => {
          if (obj.userData?.isLampGlow && obj.material) {
            this.lampMaterials.push(obj.material as THREE.MeshStandardMaterial);
          }
        });
        furnitureGroup.add(lamp);
        placed.push({ x: s.x, z: s.z });
        lampCount++;
      }
    }

    this.worldGroup.add(furnitureGroup);
  }

  private buildInstancedTrees(trees: ViennaTree[]) {
    this.treeSystem = new RealisticTreeSystem(trees, this.textures, !this.isSoftwareGl);
    this.worldGroup.add(this.treeSystem.group);
  }

  private buildParkMicroFlora(data: ParkWorldData) {
    // Scatter lush instanced grass tufts, vibrant clearing wildflowers (poppies/buttercups/clover), and fallen leaves
    const maxR = Math.min(data.radiusMeters * 0.72, 230);
    const tuftCount = this.isSoftwareGl ? 460 : 1120;
    const tuftGeo = new THREE.ConeGeometry(0.11, 0.36, 4);
    tuftGeo.translate(0, 0.18, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.0,
    });
    const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const flowerPalette = [
      0x65a30d,
      0x4d7c0f,
      0x84cc16,
      0xfef08a,
      0xf8fafc,
      0xc084fc,
      0xef4444,
      0xfbbf24,
      0xf472b6,
    ];

    for (let i = 0; i < tuftCount; i++) {
      // Anchor some tufts near trees & richer flower patches across open treeless meadows
      let x = 0;
      let z = 0;
      if (data.meadows.length > 0 && i % 4 === 1) {
        const m = data.meadows[i % data.meadows.length];
        const ang = i * 2.39996;
        const rad = 1.5 + (i % 9) * 1.4;
        x = m.centroid.x + Math.cos(ang) * rad;
        z = m.centroid.z + Math.sin(ang) * rad;
      } else if (data.trees.length > 0 && i % 3 === 0) {
        const refT = data.trees[(i * 7) % data.trees.length];
        const ang = i * 2.39996;
        const rad = 1.6 + (i % 7) * 0.95;
        x = refT.x + Math.cos(ang) * rad;
        z = refT.z + Math.sin(ang) * rad;
      } else {
        const ang = i * 2.39996;
        const rad = Math.sqrt((i + 0.5) / tuftCount) * maxR;
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      }
      const isFlower = i % 4 === 0;
      dummy.position.set(x, 0.03, z);
      dummy.rotation.set(((i % 3) - 1) * 0.08, (i * 1.3) % (Math.PI * 2), 0);
      const s = isFlower ? 0.95 : 0.8 + (i % 5) * 0.18;
      dummy.scale.set(s, isFlower ? 1.05 : s * 1.15, s);
      dummy.updateMatrix();
      tuftInst.setMatrixAt(i, dummy.matrix);

      const hex = isFlower
        ? flowerPalette[3 + (i % 6)]
        : flowerPalette[i % 3];
      color.setHex(hex);
      tuftInst.setColorAt(i, color);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    if (tuftInst.instanceColor) tuftInst.instanceColor.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    this.worldGroup.add(tuftInst);

    // Fallen leaves & park twigs tucked around mature tree bases
    if (data.trees.length > 0) {
      const leafScatterCount = Math.min(480, data.trees.length * 2);
      const leafGeo = new THREE.CircleGeometry(0.14, 5);
      leafGeo.rotateX(-Math.PI / 2);
      const leafMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.9,
        side: THREE.DoubleSide,
      });
      const leafInst = new THREE.InstancedMesh(leafGeo, leafMat, leafScatterCount);
      const autumnTones = [0xb45309, 0xd97706, 0x854d0e, 0x65a30d, 0x92400e];
      for (let i = 0; i < leafScatterCount; i++) {
        const t = data.trees[i % data.trees.length];
        const ang = (i * 1.93) % (Math.PI * 2);
        const rad = Math.max(0.7, t.trunkRadiusMeters * 1.4) + (i % 4) * 0.65;
        dummy.position.set(t.x + Math.cos(ang) * rad, 0.048, t.z + Math.sin(ang) * rad);
        dummy.rotation.set(0, ang, 0);
        const ls = 0.7 + (i % 3) * 0.35;
        dummy.scale.set(ls, 1, ls * 0.75);
        dummy.updateMatrix();
        leafInst.setMatrixAt(i, dummy.matrix);
        color.setHex(autumnTones[i % autumnTones.length]);
        leafInst.setColorAt(i, color);
      }
      leafInst.instanceMatrix.needsUpdate = true;
      if (leafInst.instanceColor) leafInst.instanceColor.needsUpdate = true;
      leafInst.computeBoundingSphere();
      this.worldGroup.add(leafInst);
    }
  }

  private removeTreeFromScene(tree: ViennaTree) {
    if (this.removedTreeIds.has(tree.id)) return;
    this.removedTreeIds.add(tree.id);
    this.treeSystem?.removeTree(tree);
    this.scanProximity(true);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count = 14) {
    const geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      this.fxGroup.add(mesh);
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 4.5;
      this.burstParticles.push({
        mesh,
        vx: Math.cos(ang) * spd,
        vy: 2.5 + Math.random() * 4.5,
        vz: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
      });
    }
  }

  public chopTree(tree: ViennaTree) {
    if (this.isControlsLockedByConsequence()) return;
    if (this.removedTreeIds.has(tree.id)) return;
    if (tree.botanical.edibility !== 'poisonous' && tree.botanical.edibility !== 'conditional') {
      this.callbacks.onGameToast(
        `${tree.germanName} is protected! Only chop or burn poisonous trees.`,
        'warn'
      );
      return;
    }

    this.swingTool = 'axe';
    this.swingTimer = 0.45;
    if (this.playerRig.axeGroup) this.playerRig.axeGroup.visible = true;
    if (this.playerRig.torchGroup) this.playerRig.torchGroup.visible = false;
    parkAudio.playChop();

    const hits = (this.treeChopHits.get(tree.id) ?? 0) + 1;
    this.treeChopHits.set(tree.id, hits);
    this.spawnBurst(tree.x, 1.4, tree.z, 0xd6b07c, 10);

    if (hits >= 2) {
      this.removeTreeFromScene(tree);
      this.spawnBurst(tree.x, 2.2, tree.z, 0x4d7c3f, 18);
      this.stats.clearedPoisonCount += 1;
      this.stats.score += 120;
      this.adjustKarma(8);
      this.emitStats();
      this.callbacks.onGameToast(`Chopped toxic ${tree.germanName}! (+120 pts, +8 Karma)`, 'good');
    } else {
      this.callbacks.onGameToast(`Chopped ${tree.germanName} (1/2) — strike once more!`, 'info');
    }
  }

  public burnTree(tree: ViennaTree) {
    if (this.isControlsLockedByConsequence()) return;
    if (this.removedTreeIds.has(tree.id)) return;
    if (tree.botanical.edibility !== 'poisonous' && tree.botanical.edibility !== 'conditional') {
      this.callbacks.onGameToast(
        `${tree.germanName} is protected! Only burn poisonous hazards.`,
        'warn'
      );
      return;
    }
    if (this.activeFires.some((f) => f.tree.id === tree.id)) return;

    this.swingTool = 'torch';
    this.swingTimer = 0.55;
    if (this.playerRig.torchGroup) this.playerRig.torchGroup.visible = true;
    if (this.playerRig.axeGroup) this.playerRig.axeGroup.visible = false;
    parkAudio.playFire();

    const fireGroup = new THREE.Group();
    fireGroup.position.set(tree.x, 0, tree.z);
    const flames: THREE.Mesh[] = [];
    const flameColors = [0xf97316, 0xfacc15, 0xef4444];
    for (let i = 0; i < 8; i++) {
      const fMesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.45 + (i % 3) * 0.25, 1.8 + (i % 4) * 0.8, 7),
        new THREE.MeshBasicMaterial({
          color: flameColors[i % flameColors.length],
          transparent: true,
          opacity: 0.86,
        })
      );
      const ang = (i / 8) * Math.PI * 2;
      fMesh.position.set(Math.cos(ang) * 0.75, 1.1 + (i % 3) * 0.9, Math.sin(ang) * 0.75);
      fireGroup.add(fMesh);
      flames.push(fMesh);
    }
    this.fxGroup.add(fireGroup);

    this.activeFires.push({
      tree,
      group: fireGroup,
      flames,
      startedAt: performance.now(),
      duration: 2100,
    });
    this.callbacks.onGameToast(`Ignited toxic ${tree.germanName}!`, 'info');
  }

  public forageTree(tree: ViennaTree) {
    if (this.isControlsLockedByConsequence()) return;
    if (this.removedTreeIds.has(tree.id)) return;
    if (tree.botanical.edibility === 'poisonous') {
      this.stats.hp = Math.max(5, this.stats.hp - 10);
      parkAudio.playHurt();
      this.emitStats();
      this.callbacks.onGameToast(
        `Ouch! ${tree.germanName} is poisonous (-10 HP). Chop or burn it instead!`,
        'warn'
      );
      return;
    }
    if (tree.botanical.edibility === 'non-edible') {
      this.callbacks.onGameToast(`${tree.germanName} has no edible harvest.`, 'info');
      return;
    }
    if (this.foragedTreeIds.has(tree.id)) {
      this.callbacks.onGameToast(`Already harvested ${tree.germanName} — explore more trees!`, 'info');
      return;
    }

    this.foragedTreeIds.add(tree.id);
    this.swingTool = 'none';
    this.swingTimer = 0.35;
    parkAudio.playForage();
    this.spawnBurst(tree.x, 1.8, tree.z, 0x34d399, 16);

    const basketItem = tree.botanical.fruitLabel || tree.germanName.split(' ')[0];
    this.stats.foragedBasket = [...this.stats.foragedBasket, basketItem].slice(-24);
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 15);
    this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + 20);
    this.stats.foragedCount += 1;
    this.stats.treats += 1;
    this.stats.score += 85;
    this.adjustKarma(8);
    this.emitStats();
    this.callbacks.onGameToast(
      `Picked ${basketItem} (${tree.germanName})! Added to Picnic Basket (+85 pts, +8 Karma)`,
      'good'
    );
  }

  public craftPicnicRecipe(id: PicnicRecipeId) {
    const basket = this.stats.foragedBasket;
    if (id === 'holunder') {
      if (basket.length < 1) {
        this.callbacks.onGameToast('Forage at least 1 edible tree first to brew Holunder Tonic!', 'warn');
        return;
      }
      this.stats.foragedBasket = basket.slice(1);
      this.stats.hp = this.stats.maxHp;
      this.stats.stamina = this.stats.maxStamina;
      this.stats.treats += 2;
      this.stats.score += 75;
      this.adjustKarma(6);
      parkAudio.playPicnicCraft();
      this.spawnBurst(this.playerPos.x, 1.4, this.playerPos.z, 0x34d399, 20);
      this.emitStats();
      this.callbacks.onGameToast('Brewed Holunder Tonic! Full HP & Stamina + 2 Dog Treats!', 'good');
      return;
    }

    if (id === 'strudel') {
      if (basket.length < 2) {
        this.callbacks.onGameToast('Need 2 foraged fruits/nuts in basket to bake Apfelstrudel!', 'warn');
        return;
      }
      this.stats.foragedBasket = basket.slice(2);
      this.stats.activeBuff = { id: 'strudel', label: 'Apfelstrudel Speed (+35%)', remainingSec: 40 };
      this.stats.score += 90;
      this.adjustKarma(6);
      parkAudio.playPicnicCraft();
      this.spawnBurst(this.playerPos.x, 1.4, this.playerPos.z, 0xfbbf24, 20);
      this.emitStats();
      this.callbacks.onGameToast('Baked warm Viennese Apfelstrudel! +35% Walk/Sprint speed for 40s!', 'good');
      return;
    }

    if (basket.length < 3) {
      this.callbacks.onGameToast('Need 3 foraged harvest items to whip up Kaiserschmarrn!', 'warn');
      return;
    }
    this.stats.foragedBasket = basket.slice(3);
    this.stats.activeBuff = { id: 'schmarrn', label: 'Kaiserschmarrn Mega-Hit (1.6x)', remainingSec: 35 };
    this.stats.score += 120;
    this.adjustKarma(6);
    parkAudio.playPicnicCraft();
    this.spawnBurst(this.playerPos.x, 1.4, this.playerPos.z, 0xf97316, 22);
    this.emitStats();
    this.callbacks.onGameToast('Fluffy Kaiserschmarrn Power! 1.65x Punch/Kick launch & Score for 35s!', 'good');
  }

  public drinkAtFountain(fountain: WaterFountain) {
    parkAudio.playDrink();
    this.spawnBurst(fountain.x, 1.1, fountain.z, 0x38bdf8, 12);
    this.stats.stamina = this.stats.maxStamina;
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 12);
    this.stats.score += 25;
    this.adjustKarma(3);
    this.emitStats();
    this.callbacks.onGameToast('Refreshed at Vienna Wasserbrunnen! Stamina full (+25 pts)', 'good');
  }

  public visitToilet(toilet: PublicToilet) {
    parkAudio.playForage();
    this.spawnBurst(toilet.x, 1.3, toilet.z, 0x14b8a6, 14);
    this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + 30);
    this.stats.hp = Math.min(this.stats.maxHp, this.stats.hp + 8);
    this.stats.score += 25;
    this.emitStats();
    this.callbacks.onVisitToilet?.(toilet);
    this.callbacks.onGameToast(`Checked in at ${toilet.name}! +30 Stamina (+25 pts)`, 'good');
  }

  public tossDogTreat() {
    if (this.isControlsLockedByConsequence()) return;
    if (this.stats.treats <= 0) {
      this.callbacks.onGameToast('No treats left! Forage an edible tree to earn more.', 'warn');
      return;
    }
    this.stats.treats -= 1;
    const until = performance.now() + 7000;
    for (const d of this.dogs) {
      if (Math.hypot(d.x - this.playerPos.x, d.z - this.playerPos.z) < 28) {
        d.calmedUntil = until;
        d.chasing = false;
      }
    }
    this.adjustKarma(5);
    this.spawnBurst(this.playerPos.x, 0.8, this.playerPos.z, 0xfbbf24, 14);
    parkAudio.playForage();
    this.emitStats();
    this.callbacks.onGameToast('Tossed dog treats! Dogs calmed for 7 seconds (+5 Karma).', 'good');
  }

  private positionPlayerAtShootoutArc(spot: SportSpot, round: number) {
    const hoopX = spot.x;
    const hoopZ = spot.z - 2.9;
    const rack = Math.min(5, Math.floor((round - 1) / 3) + 1); // 1..5
    const rackAngles = [-1.1, -0.58, 0, 0.58, 1.1];
    const ang = rackAngles[rack - 1];
    const arcRadius = 4.95;
    const px = hoopX + Math.sin(ang) * arcRadius;
    const pz = hoopZ + Math.cos(ang) * arcRadius;
    this.playerPos.set(px, 0, pz);
    const dx = hoopX - px;
    const dz = hoopZ - pz;
    this.playerFacingYaw = Math.atan2(dx, dz);
    this.targetYaw = Math.atan2(-dx, -dz);
  }

  public startNearbySportMiniGame(spot?: SportSpot) {
    if (this.isControlsLockedByConsequence()) return;
    const targetSpot =
      spot ??
      (this.nearestAmenityCache?.kind === 'sport' ? this.nearestAmenityCache.item : null);
    if (!targetSpot) {
      this.callbacks.onGameToast('Walk near a sport court first to join in!', 'info');
      return;
    }

    window.clearTimeout(this.miniGameRoundTimer);

    const kind: MiniGameHudState['kind'] =
      targetSpot.primaryActivity === 'tabletennis'
        ? 'tabletennis'
        : targetSpot.primaryActivity === 'basketball'
        ? 'basketball'
        : targetSpot.primaryActivity === 'football'
        ? 'football'
        : 'fitness';

    this.miniGameSpot = targetSpot;
    // Position player right on the court facing the NPC or hoop!
    if (kind === 'tabletennis') {
      this.playerPos.set(targetSpot.x - 1.85, 0, targetSpot.z);
      this.playerFacingYaw = Math.PI / 2;
      this.targetYaw = -Math.PI / 2;
    } else if (kind === 'basketball') {
      this.positionPlayerAtShootoutArc(targetSpot, 1);
    } else if (kind === 'football') {
      this.playerPos.set(targetSpot.x, 0, targetSpot.z + 2.2);
      this.playerFacingYaw = Math.PI;
      this.targetYaw = 0;
    } else {
      this.playerPos.set(targetSpot.x, 0, targetSpot.z + 2.0);
      this.playerFacingYaw = Math.PI;
      this.targetYaw = 0;
    }

    const ballGeo = new THREE.SphereGeometry(kind === 'tabletennis' ? 0.05 : 0.15, 12, 10);
    const ballMat = new THREE.MeshStandardMaterial({
      color: kind === 'basketball' ? 0xea580c : kind === 'tabletennis' ? 0xfef08a : 0xffffff,
      roughness: 0.4,
    });
    this.miniGameBall = new THREE.Mesh(ballGeo, ballMat);
    this.miniGameBall.position.set(this.playerPos.x, 1.0, this.playerPos.z);
    this.fxGroup.add(this.miniGameBall);

    const isBball = kind === 'basketball';
    this.miniGame = {
      active: true,
      kind,
      spotName: isBball ? `${targetSpot.name} · 3-Point Contest` : targetSpot.name,
      score: 0,
      round: 1,
      maxRounds: isBball ? 15 : 5,
      meterValue: 0.5,
      sweetSpotStart: isBball ? 0.36 : 0.38,
      sweetSpotEnd: isBball ? 0.64 : 0.62,
      feedbackText: isBball
        ? '3-Point Shootout! 5 Racks · 15 Shots · Rack 5 & Rack Enders are 2-pt Moneyballs!'
        : kind === 'tabletennis'
        ? 'Press Space or Hit when the slider enters the green sweet spot!'
        : kind === 'football'
        ? 'Strike the penalty kick in the sweet spot!'
        : 'Hit the green rhythm zone to rep with NPCs!',
      waitingInput: true,
      shootoutPts: isBball ? 0 : undefined,
      shootoutRack: isBball ? 1 : undefined,
      shootoutStreak: isBball ? 0 : undefined,
      shootoutTimeLeft: isBball ? 45 : undefined,
      isMoneyball: false,
    };
    this.callbacks.onMiniGameChange({ ...this.miniGame });
  }

  private finishBasketballShootout(reasonPrefix: string) {
    if (!this.miniGame) return;
    const totalPts = this.miniGame.shootoutPts ?? 0;
    const won = totalPts >= 10;
    if (won) {
      this.stats.sportWins += 1;
      this.stats.score += 180;
      this.stats.moneyEur += 2;
      this.stats.stamina = this.stats.maxStamina;
      if (totalPts >= 14) {
        this.stats.treats += 1;
      }
      recordSportLeagueWin('basketball');
      this.refreshLeaguePerkVisuals();
      parkAudio.playArcadeWin();
    }
    this.callbacks.onGameToast(
      `${reasonPrefix} ${totalPts} Shootout Pts (${this.miniGame.score}/15)! ${
        totalPts >= 14
          ? 'Champion! +180 pts & +1 Dog Treat!'
          : won
          ? 'Shootout Winner! +180 pts!'
          : 'Hit 10+ pts next time to claim the trophy!'
      }`,
      won ? 'good' : 'info'
    );
    this.emitStats();
    this.endMiniGame();
  }

  public triggerMiniGameAction() {
    if (!this.miniGame || !this.miniGame.active || !this.miniGame.waitingInput) return;

    const hit =
      this.miniGame.meterValue >= this.miniGame.sweetSpotStart &&
      this.miniGame.meterValue <= this.miniGame.sweetSpotEnd;

    this.swingTool = 'none';
    this.swingTimer = 0.4;
    this.miniGameShotAnim = 0.55;
    this.miniGameShotHit = hit;
    this.miniGame.waitingInput = false;

    if (this.miniGame.kind === 'tabletennis') parkAudio.playPingPong(hit ? 1.2 : 0.8);
    else if (this.miniGame.kind === 'basketball') parkAudio.playBasketballSwish();
    else parkAudio.playChop();

    if (this.miniGame.kind === 'basketball') {
      if (hit) {
        const nextStreak = (this.miniGame.shootoutStreak ?? 0) + 1;
        const ptsValue = this.miniGame.isMoneyball ? 2 : 1;
        const streakBonus = nextStreak >= 3 ? 25 : 0;
        const parkPts = 45 * ptsValue + streakBonus;
        this.miniGame.score += 1;
        this.miniGame.shootoutStreak = nextStreak;
        this.miniGame.shootoutPts = (this.miniGame.shootoutPts ?? 0) + ptsValue;
        this.stats.score += parkPts;
        this.miniGame.feedbackText = `${
          this.miniGame.isMoneyball ? 'MONEYBALL +2!' : 'SPLASH FROM DEEP +1!'
        }${streakBonus ? ` ${nextStreak}x ON FIRE!` : ''} (+${parkPts} pts)`;
        if (this.miniGameSpot) {
          this.spawnBurst(
            this.miniGameSpot.x,
            3.0,
            this.miniGameSpot.z - 2.9,
            this.miniGame.isMoneyball ? 0xfacc15 : 0x34d399,
            16
          );
        }
      } else {
        this.miniGame.shootoutStreak = 0;
        this.miniGame.feedbackText = 'Clanked off the rim — shake it off!';
      }

      this.emitStats();
      this.callbacks.onMiniGameChange({ ...this.miniGame });

      window.clearTimeout(this.miniGameRoundTimer);
      this.miniGameRoundTimer = window.setTimeout(() => {
        if (!this.miniGame || this.destroyed) return;
        if (this.miniGame.round >= this.miniGame.maxRounds) {
          this.finishBasketballShootout('3-Point Shootout complete!');
        } else {
          const nextRound = this.miniGame.round + 1;
          const nextRack = Math.min(5, Math.floor((nextRound - 1) / 3) + 1);
          const nextMoneyball = nextRound % 3 === 0 || nextRound > 12;
          this.miniGame.round = nextRound;
          this.miniGame.shootoutRack = nextRack;
          this.miniGame.isMoneyball = nextMoneyball;
          this.miniGame.waitingInput = true;
          this.miniGame.feedbackText = nextMoneyball
            ? `Rack ${nextRack}/5 · GOLDEN MONEYBALL (+2 shootout pts)!`
            : `Rack ${nextRack}/5 · Ball ${((nextRound - 1) % 3) + 1}/3 — Shoot!`;
          if (this.miniGameSpot) {
            this.positionPlayerAtShootoutArc(this.miniGameSpot, nextRound);
          }
          if (this.miniGameBall) {
            (this.miniGameBall.material as THREE.MeshStandardMaterial).color.setHex(
              nextMoneyball ? 0xfacc15 : 0xea580c
            );
          }
          this.callbacks.onMiniGameChange({ ...this.miniGame });
        }
      }, 560);
      return;
    }

    if (hit) {
      this.miniGame.score += 1;
      this.stats.score += 50;
      this.miniGame.feedbackText =
        this.miniGame.kind === 'tabletennis'
          ? 'Clean return! Rally point!'
          : this.miniGame.kind === 'football'
          ? 'GOAL! Past the keeper!'
          : 'Great rep! Stamina boosted!';
      if (this.miniGameSpot) {
        this.spawnBurst(this.miniGameSpot.x, 2.0, this.miniGameSpot.z, 0x34d399, 12);
      }
    } else {
      this.miniGame.feedbackText = 'Missed the sweet spot — try the next shot!';
    }

    this.emitStats();
    this.callbacks.onMiniGameChange({ ...this.miniGame });

    window.clearTimeout(this.miniGameRoundTimer);
    this.miniGameRoundTimer = window.setTimeout(() => {
      if (!this.miniGame || this.destroyed) return;
      if (this.miniGame.round >= this.miniGame.maxRounds) {
        const won = this.miniGame.score >= 3;
        if (won) {
          this.stats.sportWins += 1;
          this.stats.score += 120;
          this.stats.moneyEur += 2;
          this.stats.stamina = this.stats.maxStamina;
          if (this.miniGame.kind === 'tabletennis' || this.miniGame.kind === 'football') {
            recordSportLeagueWin(this.miniGame.kind);
            this.refreshLeaguePerkVisuals();
          }
          parkAudio.playForage();
        }
        this.callbacks.onGameToast(
          `Match complete (${this.miniGame.score}/${this.miniGame.maxRounds})! ${
            won ? 'Victory bonus +120 pts & +€2!' : 'Good effort!'
          }`,
          won ? 'good' : 'info'
        );
        this.emitStats();
        this.endMiniGame();
      } else {
        this.miniGame.round += 1;
        this.miniGame.waitingInput = true;
        this.miniGame.feedbackText = `Round ${this.miniGame.round}/${this.miniGame.maxRounds} — ready!`;
        this.callbacks.onMiniGameChange({ ...this.miniGame });
      }
    }, 750);
  }

  public endMiniGame() {
    window.clearTimeout(this.miniGameRoundTimer);
    this.miniGame = null;
    this.miniGameSpot = null;
    if (this.miniGameBall) {
      this.fxGroup.remove(this.miniGameBall);
      this.miniGameBall.geometry.dispose();
      (this.miniGameBall.material as THREE.Material).dispose();
      this.miniGameBall = null;
    }
    this.callbacks.onMiniGameChange(null);
  }

  public enterTramMode() {
    if (this.isControlsLockedByConsequence()) return;
    if (!this.tramCurve || !this.tramRig) return;
    this.endMiniGame();
    this.vehicleMode = 'tram';
    this.tramSpeed = 6.5;
    this.playerRig.root.visible = false;
    parkAudio.playTramBell();
    this.emitVehicleState();
    this.callbacks.onGameToast(
      `Driving Tram ${this.tramLineLabel}! W/S Throttle · Space Bell · E Hop Off anywhere`,
      'good'
    );
  }

  public enterBoatMode() {
    if (this.isControlsLockedByConsequence()) return;
    if (!this.boatRig) return;
    this.endMiniGame();
    this.vehicleMode = 'boat';
    this.boatSpeed = 2.0;
    this.playerRig.root.visible = this.controlMode !== 'fpv';
    parkAudio.playPaddle();
    this.emitVehicleState();
    this.callbacks.onGameToast(
      'Boarding River Boat! W/S Row · A/D Steer · E Dock & Disembark',
      'good'
    );
  }

  public exitVehicleMode() {
    if (this.vehicleMode === 'foot') return;
    const prev = this.vehicleMode;
    this.vehicleMode = 'foot';
    this.tramSpeed = 0;
    this.boatSpeed = 0;
    if (prev === 'boat') {
      // Step safely onto the north riverbank beside the pier
      this.playerPos.set(this.boatBounds.cx, 0, this.boatBounds.cz - this.boatBounds.halfD - 2.6);
    } else if (prev === 'tram' && this.tramRig) {
      // Hop off right beside the tram toward the park interior
      const tx = this.tramRig.root.position.x;
      const tz = this.tramRig.root.position.z;
      const len = Math.hypot(tx, tz) || 1;
      this.playerPos.set(tx - (tx / len) * 3.8, 0, tz - (tz / len) * 3.8);
    } else if (prev === 'fiaker') {
      if (this.fiakerRig) {
        this.playerPos.set(
          this.fiakerState.x + Math.cos(this.fiakerState.yaw) * 1.9,
          0,
          this.fiakerState.z - Math.sin(this.fiakerState.yaw) * 1.9
        );
      }
      this.fiakerState.speed = 0;
    } else if ((prev === 'bike' || prev === 'scooter') && this.activeVehicle) {
      this.activeVehicle.speed = 0;
      this.activeVehicle.rig.handleGroup.rotation.y = 0;
      const vx = this.activeVehicle.item.x;
      const vz = this.activeVehicle.item.z;
      const yaw = this.activeVehicle.item.yaw;
      this.playerPos.set(vx + Math.cos(yaw) * 1.15, 0, vz - Math.sin(yaw) * 1.15);
      this.activeVehicle = null;
      this.playerRig.leftLeg.rotation.x = 0;
      this.playerRig.rightLeg.rotation.x = 0;
      this.playerRig.leftArm.rotation.x = 0;
      this.playerRig.rightArm.rotation.x = 0;
    }
    this.playerPos.y = 0;
    this.playerRig.root.visible = this.controlMode !== 'fpv';
    this.emitVehicleState();
    this.callbacks.onGameToast(
      prev === 'tram'
        ? 'Hopped off the Straßenbahn into the park!'
        : prev === 'boat'
        ? 'Docked the river boat!'
        : prev === 'fiaker'
        ? 'Stepped down from the Wiener Fiaker!'
        : prev === 'bike'
        ? 'Parked the WienMobil City Bike!'
        : 'Parked the E-Scooter!',
      'info'
    );
    this.scanProximity(true);
  }

  public ringTramBell() {
    if (this.vehicleMode === 'fiaker') {
      parkAudio.playCarriageBell();
    } else if (this.vehicleMode === 'bike' || this.vehicleMode === 'scooter') {
      parkAudio.playBikeBell();
    } else {
      parkAudio.playTramBell();
    }
  }

  public awardExternalPoints(points: number, reason: string, bonusTreat = false) {
    this.stats.score += points;
    if (bonusTreat) {
      this.stats.treats += 1;
    }
    const isGameWin =
      !/arrived at|quiz|achievement/i.test(reason) &&
      /won|beat|victory|checkmate|chess|backgammon|domino|line|tetris|sudoku|memory|harvest|snake|whac|breakout|brick/i.test(
        reason
      );
    if (isGameWin && points >= 60) {
      this.stats.boardGameWins += 1;
      this.adjustKarma(6);
      this.refreshLeaguePerkVisuals();
      if ((this.stats.boardGameWins >= 3 || this.stats.leagueTotalWins >= 3) && !this.stats.crownUnlocked) {
        this.stats.crownUnlocked = true;
        if (this.playerRig.crownGroup) {
          this.playerRig.crownGroup.visible = true;
        }
        parkAudio.playArcadeWin();
        this.triggerCommentator(
          'CROWNED PARK CHAMPION!!',
          'League Victories unlocked your 3D Golden Crown!',
          'gem'
        );
        this.publishNewspaper(
          'sport',
          'NEW PARK CHAMPION CROWNED!',
          'Local board & sport challengers stunned as newcomer claims Golden Crown',
          `Crowds cheered around the meadow tables today after an unstoppable winning streak earned the golden Viennese park crown.`
        );
      }
    }
    this.emitStats();
    this.callbacks.onGameToast(
      `${reason} (+${points} pts${bonusTreat ? ', +1 Dog Treat!' : ''})`,
      'good'
    );
  }

  private markSecretDiscovered(station: ParkActivityStation) {
    if (!station.isHidden || this.discoveredSecretIds.has(station.id)) return;
    this.discoveredSecretIds.add(station.id);
    this.stats.secretsFound = this.discoveredSecretIds.size;
    const isGem = station.kind === 'gem';
    const bonusPts = isGem ? 250 : 120;
    this.stats.score += bonusPts;
    if (isGem) this.stats.moneyEur += 5;
    this.spawnBurst(station.x, 1.9, station.z, isGem ? 0xfacc15 : 0x34d399, isGem ? 28 : 18);
    if (isGem) parkAudio.playGemChime();
    else parkAudio.playArcadeWin();
    this.emitStats();
    this.triggerCommentator(
      isGem ? 'HIDDEN GEM UNEARTHED!!' : 'SECRET PARK DISCOVERY!!',
      `${station.title} found! (+${bonusPts} pts${isGem ? ' & +€5' : ''})`,
      'gem'
    );
    this.callbacks.onGameToast(
      `Discovered ${station.title}! (+${bonusPts} pts${isGem ? ', +€5' : ''})`,
      'good'
    );
  }

  public giveSecretClue() {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const targets: Array<{ x: number; z: number; label: string; d: number }> = [];

    for (const st of this.activityStations) {
      if (st.isHidden && !this.discoveredSecretIds.has(st.id)) {
        targets.push({
          x: st.x,
          z: st.z,
          label: st.kind === 'gem' ? 'Hidden Emerald Gem' : 'Hidden Park Game',
          d: Math.hypot(st.x - px, st.z - pz),
        });
      }
    }
    for (const ac of this.acornPickups) {
      if (!ac.collected) {
        targets.push({
          x: ac.x,
          z: ac.z,
          label: 'Golden Acorn',
          d: Math.hypot(ac.x - px, ac.z - pz),
        });
      }
    }
    if (this.festivalEggRig && !this.stats.festivalUnlocked) {
      targets.push({
        x: this.festivalEggRig.item.x,
        z: this.festivalEggRig.item.z,
        label: 'Straßenfest Easter Egg (Street Parade!)',
        d: Math.hypot(this.festivalEggRig.item.x - px, this.festivalEggRig.item.z - pz),
      });
    }

    if (targets.length === 0) {
      this.callbacks.onGameToast(
        'Master Explorer! You discovered every Hidden Gem, Game, and Golden Acorn in this park!',
        'good'
      );
      return;
    }

    targets.sort((a, b) => a.d - b.d);
    const nearest = targets[0];
    const dx = nearest.x - px;
    const dz = nearest.z - pz;
    // In Three.js park space: +X = East, -Z = North
    const deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const dirIdx = Math.round(((deg + 360) % 360) / 45) % 8;
    const heat = nearest.d < 20 ? 'Burning Hot!' : nearest.d < 52 ? 'Warm' : 'Cool';
    this.callbacks.onGameToast(
      `Clue: Nearest ${nearest.label} is ~${Math.round(nearest.d)} m ${dirs[dirIdx]} (${heat})`,
      nearest.d < 25 ? 'good' : 'info'
    );
  }

  public activateStation(station: ParkActivityStation) {
    if (station.kind === 'chess') {
      this.callbacks.onOpenBoardGame?.('chess');
    } else if (station.kind === 'backgammon') {
      this.callbacks.onOpenBoardGame?.('backgammon');
    } else if (station.kind === 'dominoes') {
      this.callbacks.onOpenBoardGame?.('dominoes');
    } else if (station.kind === 'tictactoe') {
      this.callbacks.onOpenBoardGame?.('tictactoe');
    } else if (station.kind === 'arcade') {
      this.callbacks.onOpenBoardGame?.('tetris');
    } else if (station.kind === 'memory') {
      this.markSecretDiscovered(station);
      this.callbacks.onOpenBoardGame?.('memory');
    } else if (station.kind === 'catcher') {
      this.markSecretDiscovered(station);
      this.callbacks.onOpenBoardGame?.('catcher');
    } else if (station.kind === 'snake' || station.kind === 'gem') {
      this.markSecretDiscovered(station);
      this.callbacks.onOpenBoardGame?.('snake');
    } else if (station.kind === 'whack') {
      this.markSecretDiscovered(station);
      this.callbacks.onOpenBoardGame?.('whack');
    } else if (station.kind === 'breakout') {
      this.markSecretDiscovered(station);
      this.callbacks.onOpenBoardGame?.('breakout');
    } else if (station.kind === 'boat') {
      this.enterBoatMode();
    } else if (station.kind === 'tram') {
      this.enterTramMode();
    } else if (station.kind === 'ubahn') {
      this.callbacks.onOpenTransitHub?.();
    }
  }

  private emitVehicleState() {
    const tokens =
      this.vehicleMode === 'boat'
        ? this.boatTokens
        : this.vehicleMode === 'tram'
        ? this.tramTokens
        : [];
    const collected = tokens.filter((t) => t.collected).length;
    const curSpd =
      this.vehicleMode === 'tram'
        ? this.tramSpeed
        : this.vehicleMode === 'boat'
        ? this.boatSpeed
        : this.vehicleMode === 'fiaker'
        ? this.fiakerState.speed
        : this.activeVehicle?.speed ?? 0;
    const label =
      this.vehicleMode === 'tram'
        ? `Wiener Straßenbahn · Line ${this.tramLineLabel}`
        : this.vehicleMode === 'boat'
        ? 'Park River Rowboat'
        : this.vehicleMode === 'fiaker'
        ? 'Wiener Fiaker · Horse Landau'
        : this.vehicleMode === 'bike'
        ? this.activeVehicle?.item.label ?? 'WienMobil City Bike'
        : this.vehicleMode === 'scooter'
        ? this.activeVehicle?.item.label ?? 'E-Scooter'
        : 'On Foot';

    this.callbacks.onVehicleStateChange?.({
      mode: this.vehicleMode,
      label,
      speedKmh: Math.round(Math.abs(curSpd) * 3.6),
      tokensCollected: collected,
      totalTokens: tokens.length,
    });
  }

  public enterTwoWheelMode(vehicleId?: string, preferredKind?: 'bike' | 'scooter') {
    if (this.isControlsLockedByConsequence()) return;
    if (this.streetVehicles.length === 0) {
      this.callbacks.onGameToast('No street bikes or scooters spawned in this park.', 'info');
      return;
    }
    let chosen: StreetVehicleRig | null = null;
    if (vehicleId) {
      chosen = this.streetVehicles.find((v) => v.item.id === vehicleId) ?? null;
    }
    if (!chosen) {
      let bestD = Infinity;
      for (const v of this.streetVehicles) {
        if (preferredKind && v.item.kind !== preferredKind) continue;
        const d = Math.hypot(v.item.x - this.playerPos.x, v.item.z - this.playerPos.z);
        if (d < bestD) {
          bestD = d;
          chosen = v;
        }
      }
      if (!chosen) chosen = this.streetVehicles[0];
    }
    if (!chosen) return;

    this.endMiniGame();
    if (this.vehicleMode !== 'foot') {
      this.exitVehicleMode();
    }
    this.activeVehicle = chosen;
    this.activeVehicle.speed = 0;
    this.vehicleMode = chosen.item.kind;
    this.playerPos.set(chosen.item.x, 0.22, chosen.item.z);
    this.playerFacingYaw = chosen.item.yaw;
    this.targetYaw = chosen.item.yaw + Math.PI;
    this.yaw = this.targetYaw;
    this.playerRig.root.visible = this.controlMode !== 'fpv';
    parkAudio.playBikeBell();
    this.emitVehicleState();
    this.callbacks.onNpcDialogueChange?.(null);
    this.callbacks.onGameToast(
      `Riding ${chosen.item.label}! W/S Ride · A/D Steer · Space Bell · E Hop Off`,
      'good'
    );
  }

  public tipMusician(musicianId?: string, amount = 2) {
    if (this.isControlsLockedByConsequence()) return;
    let targetRig: StreetMusicianRig | null = null;
    if (musicianId) {
      targetRig = this.musicianRigs.find((m) => m.musician.id === musicianId) ?? null;
    } else {
      let bestD = 12;
      for (const m of this.musicianRigs) {
        const d = Math.hypot(m.musician.x - this.playerPos.x, m.musician.z - this.playerPos.z);
        if (d < bestD) {
          bestD = d;
          targetRig = m;
        }
      }
    }
    if (!targetRig) {
      this.callbacks.onGameToast('Walk near a bench street musician to leave a tip!', 'info');
      return;
    }
    if (this.stats.moneyEur < amount) {
      this.callbacks.onGameToast(
        `Out of Euros! Find Golden Acorns or win Park Sports to earn € coins.`,
        'warn'
      );
      return;
    }
    this.stats.moneyEur -= amount;
    this.stats.tipsGiven += 1;
    this.stats.score += 65;
    this.adjustKarma(10);
    targetRig.musician.tipsReceivedEur += amount;
    this.tippedMusicianIds.add(targetRig.musician.id);
    if (this.tippedMusicianIds.size >= 2 && !this.stats.musicianDuetsUnlocked) {
      this.stats.musicianDuetsUnlocked = true;
      this.stats.score += 120;
      this.triggerCommentator(
        'VIENNESE DUET UNLOCKED!!',
        'Tipped multiple street musicians — lush harmony voices now fill the park! (+120 pts)',
        'gem'
      );
    }
    // Nearby strollers gather round to clap & cheer the street concert!
    for (const s of this.strollers) {
      if ((s.rig.knockdownTimer ?? 0) > 0) continue;
      const d = Math.hypot(
        s.rig.root.position.x - targetRig.musician.x,
        s.rig.root.position.z - targetRig.musician.z
      );
      if (d < 15) {
        s.rig.spectatorTimer = 4.2;
        s.rig.root.rotation.y = Math.atan2(
          targetRig.musician.x - s.rig.root.position.x,
          targetRig.musician.z - s.rig.root.position.z
        );
      }
    }
    parkAudio.playCoinTip();
    this.spawnBurst(targetRig.musician.x, 1.3, targetRig.musician.z, 0xfacc15, 16);
    this.emitStats();
    this.callbacks.onGameToast(
      `Tipped €${amount} to ${targetRig.musician.name} playing "${targetRig.musician.pieceTitle}"! (+65 pts, +10 Karma)`,
      'good'
    );
    this.callbacks.onNpcDialogueChange?.({
      id: `tip-thanks-${targetRig.musician.id}`,
      speaker: targetRig.musician.name,
      role: `${targetRig.musician.pieceTitle} · ${targetRig.musician.composer}`,
      text: `"Vergelt's Gott! Danke für €${amount}! Enjoy '${targetRig.musician.pieceTitle}' in the park." (€${targetRig.musician.tipsReceivedEur} in case)`,
      tone: 'friendly',
      actionLabel: `Tip Another €2 (€${this.stats.moneyEur})`,
      actionKind: 'tip',
      targetId: targetRig.musician.id,
    });
  }

  public triggerContextInteract() {
    if (this.isControlsLockedByConsequence()) return;
    if (this.vehicleMode !== 'foot') {
      this.exitVehicleMode();
      return;
    }
    if (this.miniGame?.active) {
      this.triggerMiniGameAction();
      return;
    }
    if (this.nearestAmenityCache) {
      if (this.nearestAmenityCache.kind === 'station') {
        this.activateStation(this.nearestAmenityCache.item);
        return;
      }
      if (this.nearestAmenityCache.kind === 'fountain') {
        this.drinkAtFountain(this.nearestAmenityCache.item);
        return;
      }
      if (this.nearestAmenityCache.kind === 'toilet') {
        this.visitToilet(this.nearestAmenityCache.item);
        return;
      }
      if (this.nearestAmenityCache.kind === 'sport') {
        this.startNearbySportMiniGame(this.nearestAmenityCache.item);
        return;
      }
      if (this.nearestAmenityCache.kind === 'musician') {
        this.tipMusician(this.nearestAmenityCache.item.id, 2);
        return;
      }
      if (this.nearestAmenityCache.kind === 'vehicle') {
        this.enterTwoWheelMode(this.nearestAmenityCache.item.id);
        return;
      }
      if (this.nearestAmenityCache.kind === 'bbq') {
        this.cookBbqAction();
        return;
      }
      if (this.nearestAmenityCache.kind === 'festival-egg') {
        this.unlockStreetFestival();
        return;
      }
      if (this.nearestAmenityCache.kind === 'festival-stand') {
        this.interactFestivalStand(this.nearestAmenityCache.item);
        return;
      }
      if (this.nearestAmenityCache.kind === 'festival-stage') {
        const tracks: StageTrackId[] = [
          'mozart_nachtmusik',
          'mozart_turca',
          'beethoven_elise',
          'beethoven_joy',
          'bach_minuet',
          'bach_prelude',
        ];
        const next = tracks[(tracks.indexOf(this.stats.stageTrack) + 1) % tracks.length];
        this.setStageTrack(next);
        return;
      }
      if (this.nearestAmenityCache.kind === 'fiaker') {
        this.enterFiakerMode();
        return;
      }
      if (this.nearestAmenityCache.kind === 'dackel') {
        this.adoptCompanionDog();
        return;
      }
      if (this.nearestAmenityCache.kind === 'kiosk') {
        this.toggleParkKiosk();
        return;
      }
      if (this.nearestAmenityCache.kind === 'quest-cog') {
        this.collectLostBrassCog();
        return;
      }
      if (this.nearestAmenityCache.kind === 'snow-fort') {
        this.startSnowballDuel();
        return;
      }
    }
    if (this.huntingSpot && Math.hypot(this.huntingSpot.bbqX - this.playerPos.x, this.huntingSpot.bbqZ - this.playerPos.z) < 9.5) {
      this.cookBbqAction();
      return;
    }
    if (this.nearestTreeCache) {
      this.forageTree(this.nearestTreeCache.tree);
    }
  }

  public setThrowableKind(kind: ThrowableKind) {
    this.activeThrowable = kind;
    this.callbacks.onThrowableChange?.(kind);
  }

  public cycleThrowable(): ThrowableKind {
    const order: ThrowableKind[] = ['rock', 'pinecone', 'chestnut', 'duck', 'snowball'];
    const next = order[(order.indexOf(this.activeThrowable) + 1) % order.length];
    this.activeThrowable = next;
    this.callbacks.onThrowableChange?.(next);
    const labels: Record<ThrowableKind, string> = {
      rock: 'Park Pebble',
      pinecone: 'Sticky Pinecone',
      chestnut: 'Spiky Chestnut',
      duck: 'Squeaky Rubber Duck',
      snowball: 'Frosty Snowball',
    };
    this.callbacks.onGameToast(`Equipped: ${labels[next]} (Press G or Click Wildlife to Throw)`, 'info');
    return next;
  }

  public throwItem(kind?: ThrowableKind) {
    if (this.isControlsLockedByConsequence()) return;
    const chosen = kind ?? this.activeThrowable;
    this.swingTool = 'none';
    this.swingTimer = 0.28;

    const dirX =
      this.controlMode === 'aerial'
        ? Math.sin(this.playerFacingYaw)
        : -Math.sin(this.yaw);
    const dirZ =
      this.controlMode === 'aerial'
        ? Math.cos(this.playerFacingYaw)
        : -Math.cos(this.yaw);
    const dirY =
      this.controlMode === 'aerial'
        ? 0.08
        : THREE.MathUtils.clamp(Math.sin(this.pitch) + 0.08, -0.4, 0.65);

    this.wildlife.throwProjectile(
      chosen,
      this.playerPos.x,
      this.playerPos.y + 1.38,
      this.playerPos.z,
      dirX,
      dirY,
      dirZ,
      this.dogs
    );
  }

  public punchAction() {
    if (this.isControlsLockedByConsequence()) return;
    if (this.vehicleMode !== 'foot') {
      this.ringTramBell();
      return;
    }
    this.swingTool = 'none';
    this.swingTimer = 0.34;
    parkAudio.playPunch();

    const dirX =
      this.controlMode === 'aerial'
        ? Math.sin(this.playerFacingYaw)
        : -Math.sin(this.yaw);
    const dirZ =
      this.controlMode === 'aerial'
        ? Math.cos(this.playerFacingYaw)
        : -Math.cos(this.yaw);
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    let hitSomething = false;

    // 1. Punch ground critters (squirrels / birds)
    if (this.wildlife.punchNearbyCritters(px, pz, dirX, dirZ, 1.35)) {
      hitSomething = true;
    }

    // 2. Punch chasing Hundezone dogs in front cone
    const now = performance.now();
    for (const d of this.dogs) {
      const dx = d.x - px;
      const dz = d.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 2.95) {
        const dot = dist < 0.3 ? 1 : (dx * dirX + dz * dirZ) / dist;
        if (dot > 0.12) {
          d.calmedUntil = now + 7500;
          d.chasing = false;
          const kDist = Math.max(0.4, dist);
          d.x += (dx / kDist) * 2.5;
          d.z += (dz / kDist) * 2.5;
          parkAudio.playDogYelp();
          this.spawnBurst(d.x, 0.55, d.z, 0xfbbf24, 14);
          this.stats.score += 30;
          this.emitStats();
          this.callbacks.onGameToast('Fended off the Hundezone dog! (+30 pts)', 'good');
          hitSomething = true;
        }
      }
    }

    // 3. Punch strolling park visitors -> Hilarious slapstick knockdown!
    for (let i = 0; i < this.strollers.length; i++) {
      const s = this.strollers[i];
      const dx = s.rig.root.position.x - px;
      const dz = s.rig.root.position.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6) {
        const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
        if (dot > -0.15) {
          this.handleNpcSlapstickHit(s.rig, dirX, dirZ, 'punch', 1.45);
          hitSomething = true;
          break;
        }
      }
    }

    // 3b. Punch Sport Court NPCs -> Slapstick knockdown!
    if (!hitSomething) {
      for (const c of this.sportClusters) {
        for (const npc of c.npcs) {
          const dx = npc.root.position.x - px;
          const dz = npc.root.position.z - pz;
          const dist = Math.hypot(dx, dz);
          if (dist < 3.6) {
            const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
            if (dot > -0.15) {
              this.handleNpcSlapstickHit(npc, dirX, dirZ, 'punch', 1.45);
              hitSomething = true;
              break;
            }
          }
        }
        if (hitSomething) break;
      }
    }

    // 3c. Punch nearby wild game (Wildschwein, Reh, Bambi, Wolf)
    if (!hitSomething) {
      for (const wa of this.wildAnimals) {
        if (wa.state === 'trapped' || wa.state === 'respawning') continue;
        const dx = wa.x - px;
        const dz = wa.z - pz;
        const dist = Math.hypot(dx, dz);
        if (dist < 3.8) {
          const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
          if (dot > -0.15) {
            this.bagWildAnimal(wa, dirX, dirZ, 'punch');
            hitSomething = true;
            break;
          }
        }
      }
    }

    // 4. Punch nearby Trash Cans & Park Balls + Glass Kiosk window facade
    for (const tc of this.trashCans) {
      if (Math.hypot(tc.x - px, tc.z - pz) < 3.4) {
        this.triggerTrashCanHit(tc);
        hitSomething = true;
      }
    }
    for (const pb of this.parkBalls) {
      if (Math.hypot(pb.x - px, pb.z - pz) < 3.0) {
        this.launchParkBall(pb, dirX * 14, dirZ * 14);
        hitSomething = true;
      }
    }
    const punchHit = this.checkProjectileWallHit(
      px,
      1.55,
      pz,
      px + dirX * 3.8,
      1.55,
      pz + dirZ * 3.8
    );
    if (punchHit) {
      hitSomething = true;
    }

    if (!hitSomething) {
      this.spawnBurst(px + dirX * 1.1, 1.32, pz + dirZ * 1.1, 0xe2e8f0, 4);
    }
  }

  public kickAction() {
    if (this.isControlsLockedByConsequence()) return;
    if (this.vehicleMode !== 'foot') {
      this.ringTramBell();
      return;
    }
    this.swingTool = 'none';
    this.kickTimer = 0.38;
    parkAudio.playKickWhack();

    const dirX =
      this.controlMode === 'aerial'
        ? Math.sin(this.playerFacingYaw)
        : -Math.sin(this.yaw);
    const dirZ =
      this.controlMode === 'aerial'
        ? Math.cos(this.playerFacingYaw)
        : -Math.cos(this.yaw);
    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    let hitSomething = false;

    // 1. Kick squirrels & birds with mega comedy spin!
    if (this.wildlife.punchNearbyCritters(px, pz, dirX, dirZ, 2.0)) {
      hitSomething = true;
      this.triggerCommentator(
        'SQUIRREL LAUNCH!!',
        'Commentator: "Hey, what\'s wrong with you?! That squirrel is airborne!"',
        'chaos'
      );
    }

    // 2. Kick nearby Hundezone dogs safely away
    const now = performance.now();
    for (const d of this.dogs) {
      const dx = d.x - px;
      const dz = d.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 3.6) {
        const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
        if (dot > -0.1) {
          d.calmedUntil = now + 9000;
          d.chasing = false;
          const kDist = Math.max(0.4, dist);
          d.x += (dx / kDist) * 3.8;
          d.z += (dz / kDist) * 3.8;
          parkAudio.playDogYelp();
          this.spawnBurst(d.x, 0.7, d.z, 0xf97316, 18);
          this.stats.score += 45;
          this.emitStats();
          this.triggerCommentator(
            'DOG SENT PACKING!!',
            'Commentator: "Cleared the Hundezone! (+45 pts)"',
            'chaos'
          );
          hitSomething = true;
        }
      }
    }

    // 3. Kick strolling visitors -> Mega-launch into orbit!
    for (let i = 0; i < this.strollers.length; i++) {
      const s = this.strollers[i];
      const dx = s.rig.root.position.x - px;
      const dz = s.rig.root.position.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist < 4.2) {
        const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
        if (dot > -0.2) {
          this.handleNpcSlapstickHit(s.rig, dirX, dirZ, 'kick', 2.2);
          hitSomething = true;
          break;
        }
      }
    }

    // 3b. Kick Sport Court NPCs -> Mega-launch!
    if (!hitSomething) {
      for (const c of this.sportClusters) {
        for (const npc of c.npcs) {
          const dx = npc.root.position.x - px;
          const dz = npc.root.position.z - pz;
          const dist = Math.hypot(dx, dz);
          if (dist < 4.2) {
            const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
            if (dot > -0.2) {
              this.handleNpcSlapstickHit(npc, dirX, dirZ, 'kick', 2.2);
              hitSomething = true;
              break;
            }
          }
        }
        if (hitSomething) break;
      }
    }

    // 3c. Kick wild game
    if (!hitSomething) {
      for (const wa of this.wildAnimals) {
        if (wa.state === 'trapped' || wa.state === 'respawning') continue;
        const dx = wa.x - px;
        const dz = wa.z - pz;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.3) {
          const dot = dist < 0.35 ? 1 : (dx * dirX + dz * dirZ) / dist;
          if (dot > -0.2) {
            this.bagWildAnimal(wa, dirX, dirZ, 'punch');
            hitSomething = true;
            break;
          }
        }
      }
    }

    // 4. Kick nearby Trash Cans, Park Balls & glass windows
    for (const tc of this.trashCans) {
      if (Math.hypot(tc.x - px, tc.z - pz) < 3.8) {
        this.triggerTrashCanHit(tc);
        hitSomething = true;
      }
    }
    for (const pb of this.parkBalls) {
      if (Math.hypot(pb.x - px, pb.z - pz) < 3.5) {
        this.launchParkBall(pb, dirX * 21, dirZ * 21);
        hitSomething = true;
      }
    }
    const kickWall = this.checkProjectileWallHit(
      px,
      1.35,
      pz,
      px + dirX * 4.4,
      1.35,
      pz + dirZ * 4.4
    );
    if (kickWall) hitSomething = true;

    if (!hitSomething) {
      this.spawnBurst(px + dirX * 1.35, 0.9, pz + dirZ * 1.35, 0xf97316, 8);
    }
  }

  private shatterWindowAt(
    x: number,
    y: number,
    z: number,
    nx: number,
    nz: number,
    byPlayer = true
  ) {
    if (this.isWithinAlertRange(x, z, 50) || byPlayer) {
      parkAudio.playGlassShatter();
    }
    if (byPlayer) {
      this.cameraShakeTimer = 0.25;
      this.cameraShakeMag = 0.16;
      this.stats.windowsBroken += 1;
      this.stats.score += 20;
      this.adjustKarma(-6);
      this.addRangerHeat(1, 'Smashing park windows!');
      this.emitStats();
      this.notifyChildrenEvent(x, z);
      this.triggerCommentator(
        'CRASH!! WINDOW SHATTERED!!',
        `Commentator: "Hey, what's wrong with you?! (${this.stats.windowsBroken} panes broken!)"`,
        'chaos'
      );
      this.triggerPoliceCarPursuit('Smashing Park Windows');
    }

    // Permanent dark shattered window frame decal flush on building wall
    const decalGeo = new THREE.PlaneGeometry(1.35, 1.65);
    const decal = new THREE.Mesh(decalGeo, this.sharedBrokenWindowMat);
    decal.position.set(x + nx * 0.09, Math.max(1.4, y), z + nz * 0.09);
    decal.rotation.y = Math.atan2(nx, nz);
    this.fxGroup.add(decal);
    this.brokenWindowDecals.push(decal);
    if (this.brokenWindowDecals.length > 42) {
      const oldest = this.brokenWindowDecals.shift();
      if (oldest) {
        this.fxGroup.remove(oldest);
        oldest.geometry.dispose();
      }
    }

    // Extra impact puff + 24 spinning translucent glass shards flying outward
    this.spawnBurst(x + nx * 0.25, Math.max(1.3, y), z + nz * 0.25, 0xe0f2fe, 10);
    for (let i = 0; i < 24; i++) {
      const shardGeo = new THREE.BufferGeometry();
      const s = 0.11 + Math.random() * 0.18;
      const verts = new Float32Array([
        0, s, 0,
        -s * 0.85, -s * 0.65, 0,
        s * 0.85, -s * 0.45, 0,
      ]);
      shardGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
      shardGeo.computeVertexNormals();
      const mesh = new THREE.Mesh(shardGeo, this.sharedGlassMat);
      mesh.position.set(
        x + nx * 0.22 + (Math.random() - 0.5) * 0.8,
        Math.max(1.2, y + (Math.random() - 0.5) * 0.85),
        z + nz * 0.22 + (Math.random() - 0.5) * 0.8
      );
      this.fxGroup.add(mesh);
      const outSpd = 2.8 + Math.random() * 5.6;
      this.glassShards.push({
        mesh,
        vx: nx * outSpd + (Math.random() - 0.5) * 4.2,
        vy: 1.8 + Math.random() * 4.2,
        vz: nz * outSpd + (Math.random() - 0.5) * 4.2,
        rx: (Math.random() - 0.5) * 20,
        ry: (Math.random() - 0.5) * 20,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.7,
      });
    }

    if (byPlayer) {
      this.callbacks.onGameToast(
        `SMASH!! Window shattered! Wiener Polizei car alerted! (${this.stats.windowsBroken} broken)`,
        'warn'
      );
    }
  }

  private checkProjectileWallHit = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    kindOrByPlayer: ThrowableKind | boolean = true
  ): { x: number; y: number; z: number; nx: number; nz: number } | null => {
    const rdx = bx - ax;
    const rdz = bz - az;
    if (rdx * rdx + rdz * rdz < 1e-6) return null;

    let bestT = Infinity;
    let bestHit: { x: number; y: number; z: number; nx: number; nz: number } | null = null;

    for (let i = 0; i < this.buildingWalls.length; i++) {
      const w = this.buildingWalls[i];
      const sx = w.x2 - w.x1;
      const sz = w.z2 - w.z1;
      const denom = rdx * sz - rdz * sx;
      if (Math.abs(denom) < 1e-6) continue;

      const qpx = w.x1 - ax;
      const qpz = w.z1 - az;
      const t = (qpx * sz - qpz * sx) / denom;
      const u = (qpx * rdz - qpz * rdx) / denom;

      if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && t < bestT) {
        const hitY = ay + (by - ay) * t;
        if (hitY < w.minY || hitY > w.maxY) continue;
        const hitX = ax + rdx * t;
        const hitZ = az + rdz * t;
        let nx = w.nx;
        let nz = w.nz;
        // Orient normal back toward the incoming projectile regardless of polygon winding
        if ((ax - hitX) * nx + (az - hitZ) * nz < 0) {
          nx = -nx;
          nz = -nz;
        }
        bestT = t;
        bestHit = { x: hitX, y: hitY, z: hitZ, nx, nz };
      }
    }

    if (bestHit) {
      const isPlayer = typeof kindOrByPlayer === 'boolean' ? kindOrByPlayer : true;
      this.shatterWindowAt(bestHit.x, bestHit.y, bestHit.z, bestHit.nx, bestHit.nz, isPlayer);
    }
    return bestHit;
  };

  public feedParkWildlife() {
    this.swingTool = 'none';
    this.swingTimer = 0.28;
    this.wildlife.feedWildlife(this.playerPos.x, this.playerPos.z);
  }

  private applyTimeOfDayLights() {
    const mode = this.timeOfDay;
    if (mode === 'day') {
      this.scene.background = new THREE.Color(0xcfe2d9);
      (this.scene.fog as THREE.FogExp2).color.setHex(0xcfe2d9);
      (this.scene.fog as THREE.FogExp2).density = 0.003;
      this.skyMat.uniforms.topColor.value.setHex(0x5f9bd2);
      this.skyMat.uniforms.horizonColor.value.setHex(0xcfe2d9);
      this.sunLight.color.setHex(0xfff1d6);
      this.sunLight.intensity = 1.75;
      this.sunLight.position.set(110, 145, 85);
      this.hemiLight.color.setHex(0xdbeafe);
      this.hemiLight.groundColor.setHex(0x4a5d3b);
      this.hemiLight.intensity = 0.78;
      this.rimLight.color.setHex(0xbae6fd);
      this.rimLight.intensity = 0.4;
      for (const m of this.lampMaterials) m.emissiveIntensity = 0.28;
    } else if (mode === 'sunset') {
      this.scene.background = new THREE.Color(0xf6b98d);
      (this.scene.fog as THREE.FogExp2).color.setHex(0xf6b98d);
      (this.scene.fog as THREE.FogExp2).density = 0.0034;
      this.skyMat.uniforms.topColor.value.setHex(0x43386b);
      this.skyMat.uniforms.horizonColor.value.setHex(0xf9a870);
      this.sunLight.color.setHex(0xff9e5e);
      this.sunLight.intensity = 1.65;
      this.sunLight.position.set(-140, 42, 95);
      this.hemiLight.color.setHex(0xfde68a);
      this.hemiLight.groundColor.setHex(0x3f3224);
      this.hemiLight.intensity = 0.65;
      this.rimLight.color.setHex(0xfb7185);
      this.rimLight.intensity = 0.55;
      for (const m of this.lampMaterials) m.emissiveIntensity = 1.45;
    } else {
      this.scene.background = new THREE.Color(0x162238);
      (this.scene.fog as THREE.FogExp2).color.setHex(0x162238);
      (this.scene.fog as THREE.FogExp2).density = 0.0038;
      this.skyMat.uniforms.topColor.value.setHex(0x090f1d);
      this.skyMat.uniforms.horizonColor.value.setHex(0x1e3252);
      this.sunLight.color.setHex(0x93c5fd);
      this.sunLight.intensity = 0.72;
      this.sunLight.position.set(-90, 120, -80);
      this.hemiLight.color.setHex(0x3b82f6);
      this.hemiLight.groundColor.setHex(0x16241b);
      this.hemiLight.intensity = 0.55;
      this.rimLight.color.setHex(0xfbbf24);
      this.rimLight.intensity = 0.45;
      for (const m of this.lampMaterials) m.emissiveIntensity = 2.6;
    }
    this.syncSeasonalAndTimeSetpieces();
  }

  public setTimeOfDay(mode: TimeOfDayMode) {
    this.timeOfDay = mode;
    this.applyTimeOfDayLights();
    this.wildlife.setTimeOfDay(mode);
  }

  private applySeasonGroundAndFoliage() {
    const outerHex =
      this.season === 'spring'
        ? 0x8dbd6d
        : this.season === 'autumn'
        ? 0xa18f54
        : this.season === 'winter'
        ? 0xdce6f0
        : 0x8aa978;
    const lawnHex =
      this.season === 'spring'
        ? 0x7ec25d
        : this.season === 'autumn'
        ? 0x9b8944
        : this.season === 'winter'
        ? 0xe2eaf2
        : 0x76ab59;
    this.outerGroundMat?.color.setHex(outerHex);
    for (const m of this.lawnMats) {
      m.color.setHex(lawnHex);
      m.roughness = this.season === 'winter' ? 0.72 : this.weather === 'rain' ? 0.68 : 0.94;
    }
    this.syncSeasonalAndTimeSetpieces();
  }

  private applyWeatherEffects() {
    const isRain = this.weather === 'rain';
    const isRainbow = this.weather === 'rainbow';
    if (this.rainInstMesh) this.rainInstMesh.visible = isRain;
    if (this.rainbowArcGroup) this.rainbowArcGroup.visible = isRainbow;
    parkAudio.setRainAmbience(isRain);
    for (const s of this.strollers) {
      if (s.rig.umbrellaGroup) s.rig.umbrellaGroup.visible = isRain;
    }
    for (const m of this.musicianRigs) {
      if (m.character.umbrellaGroup) m.character.umbrellaGroup.visible = isRain;
    }
    for (const lm of this.lawnMats) {
      lm.roughness = isRain ? 0.62 : this.season === 'winter' ? 0.72 : 0.94;
    }
    this.applyTimeOfDayLights();
    if (isRain && this.timeOfDay === 'day') {
      const overcast = new THREE.Color(0x94a3b8);
      this.scene.background = overcast;
      (this.scene.fog as THREE.FogExp2).color.copy(overcast);
      (this.scene.fog as THREE.FogExp2).density = 0.0046;
      this.skyMat.uniforms.topColor.value.setHex(0x475569);
      this.skyMat.uniforms.horizonColor.value.setHex(0x94a3b8);
      this.sunLight.intensity = 1.05;
    }
  }

  public setSeason(season: SeasonMode) {
    this.season = season;
    this.treeSystem?.setSeason(season);
    this.wildlife.setSeasonAndWeather(season, this.weather);
    this.applySeasonGroundAndFoliage();
    if (season === 'winter') {
      this.setThrowableKind('snowball');
      this.callbacks.onGameToast('Winter wonderland! Trees frosted & Snowballs equipped!', 'good');
    } else if (season === 'spring') {
      this.callbacks.onGameToast('Vienna Spring! Fruit trees blooming & cherry petals drifting!', 'good');
    } else if (season === 'autumn') {
      this.callbacks.onGameToast('Golden Vienna Autumn! Deciduous canopies turned amber & crimson!', 'good');
    } else {
      this.callbacks.onGameToast('Sun-drenched Vienna Summer!', 'info');
    }
  }

  public setWeather(weather: WeatherMode) {
    this.weather = weather;
    this.wildlife.setSeasonAndWeather(this.season, weather);
    this.applyWeatherEffects();
    if (weather === 'rain') {
      this.callbacks.onGameToast('Vienna Shower! Park visitors popped open umbrellas!', 'info');
    } else if (weather === 'rainbow') {
      this.callbacks.onGameToast('Post-rain clearing! Look up for the 3D Rainbow arch!', 'good');
    }
  }

  public syncRealViennaSun(): TimeOfDayMode {
    let hour = new Date().getHours();
    try {
      const viennaHour = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Vienna',
        hour: 'numeric',
        hour12: false,
      }).format(new Date());
      const parsed = parseInt(viennaHour, 10);
      if (!Number.isNaN(parsed)) hour = parsed;
    } catch {
      // Fallback to local hour
    }
    const mode: TimeOfDayMode =
      hour >= 6 && hour < 17 ? 'day' : hour >= 17 && hour < 21 ? 'sunset' : 'twilight';
    this.setTimeOfDay(mode);
    this.callbacks.onGameToast(
      `Synced Vienna Live Sun (${hour}:00 CET -> ${mode.toUpperCase()})!`,
      'good'
    );
    return mode;
  }

  public setTreeColorMode(mode: TreeColorMode) {
    this.treeColorMode = mode;
    this.applyTreeColors();
  }

  private applyTreeColors() {
    this.treeSystem?.applyColors(this.treeColorMode, this.filterMode);
  }

  public setFilterMode(filter: ParkLayerFilter) {
    this.filterMode = filter;
    this.applyTreeColors();
    this.applyFilterVisibility();
  }

  private applyFilterVisibility() {
    if (this.fountainsGroup) {
      this.fountainsGroup.visible = this.filterMode === 'all' || this.filterMode === 'fountains';
    }
    if (this.toiletsGroup) {
      this.toiletsGroup.visible = this.filterMode === 'all' || this.filterMode === 'wc';
    }
    if (this.sportsGroup) {
      this.sportsGroup.visible = this.filterMode === 'all' || this.filterMode === 'sports';
    }
    if (this.dogZonesGroup) {
      this.dogZonesGroup.visible = this.filterMode === 'all' || this.filterMode === 'dogzones';
    }
    if (this.landmarksGroup) {
      this.landmarksGroup.visible =
        this.filterMode === 'all' || this.filterMode === 'landmarks';
    }
  }

  public setControlMode(mode: CameraControlMode) {
    if (this.isControlsLockedByConsequence()) return;
    this.controlMode = mode;
    this.playerRig.root.visible = mode !== 'fpv';
    this.aerialPlayerRing.visible = mode === 'aerial';
    if (mode === 'chase') {
      this.targetPitch = -0.14;
      this.pitch = -0.14;
    } else if (mode === 'fpv') {
      this.targetPitch = -0.03;
      this.pitch = -0.03;
    } else {
      this.aerialFocus.set(this.playerPos.x, 0, this.playerPos.z);
      this.callbacks.onAerialDistanceChange?.(Math.round(this.aerialTargetDistance));
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
  }

  public zoomAerial(factor: number) {
    if (this.controlMode !== 'aerial') return;
    this.aerialTargetDistance = THREE.MathUtils.clamp(
      this.aerialTargetDistance * factor,
      3.2,
      380
    );
    this.callbacks.onAerialDistanceChange?.(Math.round(this.aerialTargetDistance));
  }

  public recenterAerial() {
    this.aerialFocus.set(this.playerPos.x, 0, this.playerPos.z);
    if (this.aerialTargetDistance > 65) {
      this.aerialTargetDistance = 38;
    }
    this.callbacks.onAerialDistanceChange?.(Math.round(this.aerialTargetDistance));
  }

  public requestPointerLock() {
    if (this.controlMode === 'aerial') return;
    try {
      this.renderer.domElement.requestPointerLock();
    } catch {
      // Ignore if browser blocks pointer lock
    }
  }

  public getStationByKind(kind: ParkActivityStation['kind']): ParkActivityStation | null {
    return this.activityStations.find((s) => s.kind === kind) ?? null;
  }

  public teleportTo(x: number, z: number, lookAtX?: number, lookAtZ?: number) {
    if (this.isControlsLockedByConsequence()) return;
    this.endMiniGame();
    if (this.vehicleMode !== 'foot') {
      this.exitVehicleMode();
    }
    this.playerPos.set(x, 0, z);
    this.velocity.set(0, 0, 0);
    if (lookAtX !== undefined && lookAtZ !== undefined) {
      const dx = lookAtX - x;
      const dz = lookAtZ - z;
      if (Math.hypot(dx, dz) > 0.2) {
        this.targetYaw = Math.atan2(-dx, -dz);
        this.yaw = this.targetYaw;
        this.playerFacingYaw = Math.atan2(dx, dz);
      }
    }
    if (this.controlMode === 'aerial') {
      this.aerialFocus.set(x, 0, z);
    }
    this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
    this.scanProximity(true);
  }

  public highlightPosition(x: number, z: number, radius = 1.6) {
    this.selectionRing.position.set(x, 0.06, z);
    const scale = Math.max(0.8, radius / 1.5);
    this.selectionRing.scale.set(scale, scale, 1);
    this.selectionRing.visible = true;
  }

  public setMissionBeaconTarget(x: number, z: number, colorHex = '#fbbf24') {
    this.missionBeaconGroup.position.set(x, 0, z);
    this.missionBeaconBeamMat.color.set(colorHex);
    this.missionBeaconRingMat.color.set(colorHex);
    this.missionBeaconStarMat.color.set(colorHex);
    this.missionBeaconStarMat.emissive.set(colorHex);
    this.missionBeaconGroup.visible = true;
  }

  public clearMissionBeaconTarget() {
    this.missionBeaconGroup.visible = false;
  }

  private refreshRouteLabelCanvas(label: string, distMeters: number, colorHex: string) {
    const rounded = Math.round(distMeters);
    const key = `${label}|${rounded}|${colorHex}`;
    if (key === this.lastRouteLabelKey) return;
    this.lastRouteLabelKey = key;

    const ctx = this.routeLabelCanvas.getContext('2d');
    if (!ctx) return;
    const w = this.routeLabelCanvas.width;
    const h = this.routeLabelCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(10, 18, 14, 0.94)';
    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, 18);
    ctx.fill();
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const shortName = label.length > 20 ? `${label.slice(0, 19)}…` : label;
    ctx.fillText(shortName, w / 2, 36);

    ctx.fillStyle = colorHex;
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(`${rounded} m · ~${Math.max(1, Math.round(rounded / 0.74))} steps`, w / 2, 74);

    this.routeLabelTex.needsUpdate = true;
  }

  public setNavigationRoute(
    x: number,
    z: number,
    colorHex = '#38bdf8',
    autoWalk = false,
    label = 'Destination'
  ) {
    if (this.isControlsLockedByConsequence()) return;
    this.routeTarget = { x, z, colorHex, label };
    this.routeAutoWalk = autoWalk;
    this.routeLastBuildPos.set(Infinity, Infinity);
    this.lastRouteLabelKey = '';
    this.routeGroup.visible = true;
    this.routeDestPin.position.set(x, 0, z);
    const tint = new THREE.Color(colorHex);
    this.routeBeamMat.color.copy(tint);
    for (const c of this.routeChevrons) {
      const mat = c.material as THREE.MeshStandardMaterial;
      mat.color.copy(tint);
      mat.emissive.copy(tint);
      break; // shared material
    }
    this.routeDestPin.traverse((obj: any) => {
      if (obj.material && obj !== this.routeLabelSprite) {
        obj.material.color?.copy(tint);
        if (obj.material.emissive) obj.material.emissive.copy(tint);
      }
    });
    this.rebuildTrajectoryWaypoints();
  }

  public setRouteAutoWalk(enabled: boolean) {
    if (this.isControlsLockedByConsequence()) {
      this.routeAutoWalk = false;
      return;
    }
    if (!this.routeTarget) {
      this.routeAutoWalk = false;
      return;
    }
    this.routeAutoWalk = enabled;
  }

  public clearNavigationRoute() {
    this.routeTarget = null;
    this.routeAutoWalk = false;
    this.routeWaypoints = [];
    this.lastRouteLabelKey = '';
    this.routeGroup.visible = false;
    this.routeBeamMesh.visible = false;
    for (const c of this.routeChevrons) c.visible = false;
  }

  private rebuildTrajectoryWaypoints() {
    if (!this.routeTarget) return;
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const tx = this.routeTarget.x;
    const tz = this.routeTarget.z;
    this.routeLastBuildPos.set(px, pz);

    const dx = tx - px;
    const dz = tz - pz;
    const dist = Math.hypot(dx, dz);
    this.refreshRouteLabelCanvas(this.routeTarget.label, dist, this.routeTarget.colorHex);

    if (dist < 1.5) {
      for (const c of this.routeChevrons) c.visible = false;
      this.routeBeamMesh.visible = false;
      this.routeWaypoints = [{ x: tx, z: tz }];
      return;
    }

    // Continuous glowing trajectory beam connecting player -> target
    this.routeBeamMesh.visible = true;
    this.routeBeamMesh.position.set((px + tx) * 0.5, 0.22, (pz + tz) * 0.5);
    this.routeBeamMesh.rotation.y = Math.atan2(dx, dz);
    this.routeBeamMesh.scale.set(
      this.controlMode === 'aerial' ? THREE.MathUtils.clamp(this.aerialDistance * 0.028, 1.0, 4.0) : 1.0,
      1,
      dist
    );

    // Build smooth trajectory waypoints along segment
    const stepLen = Math.max(4.6, dist / 38);
    const count = Math.min(this.routeChevrons.length, Math.max(2, Math.floor(dist / stepLen)));
    const waypoints: Array<{ x: number; z: number }> = [];
    for (let i = 1; i <= count; i++) {
      const t = i / (count + 1);
      const wx = px + dx * t;
      const wz = pz + dz * t;
      waypoints.push({ x: wx, z: wz });
    }
    waypoints.push({ x: tx, z: tz });
    this.routeWaypoints = waypoints;

    for (let i = 0; i < this.routeChevrons.length; i++) {
      const m = this.routeChevrons[i];
      if (i < count) {
        const pt = waypoints[i];
        const nextPt = waypoints[i + 1] ?? { x: tx, z: tz };
        m.position.set(pt.x, 0.42, pt.z);
        m.rotation.y = Math.atan2(nextPt.x - pt.x, nextPt.z - pt.z);
        m.visible = true;
      } else {
        m.visible = false;
      }
    }
  }

  public syncRealGpsWalkStep(dx: number, dz: number) {
    const moved = Math.hypot(dx, dz);
    if (moved < 0.3 || moved > 80) return;
    this.playerPos.x += dx;
    this.playerPos.z += dz;
    this.pendingWorkoutMeters += moved;
    this.pendingWorkoutSeconds += moved / 1.35;
    this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
    this.scanProximity(true);
  }

  public setInputPaused(paused: boolean) {
    this.inputPaused = paused;
    if (paused) {
      this.keys = {};
      this.touchMoveVec = { x: 0, z: 0 };
    }
  }

  public setVirtualMove(x: number, z: number) {
    if (this.isControlsLockedByConsequence()) {
      this.touchMoveVec.x = 0;
      this.touchMoveVec.z = 0;
      return;
    }
    this.touchMoveVec.x = x;
    this.touchMoveVec.z = z;
  }

  private emitStats() {
    this.callbacks.onStatsChange({ ...this.stats });
  }

  private clearWorldGroup() {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
      child.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose());
          else obj.material.dispose();
        }
      });
    }
    for (const s of this.glassShards) {
      s.mesh.geometry.dispose();
    }
    for (const d of this.brokenWindowDecals) {
      d.geometry.dispose();
    }
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.glassShards = [];
    this.brokenWindowDecals = [];
    this.buildingWalls = [];
    this.wildAnimals = [];
    this.springTraps = [];
    this.huntingRig = null;
    this.huntingSpot = null;
    this.stats.trapsAvailable = 4;
    this.stats.trapsActive = 0;
    this.treeSystem?.dispose();
    this.treeSystem = null;
    this.trunkPlaques.clear();
    this.missionBeaconGroup.visible = false;
    this.clearNavigationRoute();
    this.fountainsGroup = null;
    this.toiletsGroup = null;
    this.sportsGroup = null;
    this.dogZonesGroup = null;
    this.landmarksGroup = null;
    this.landmarkHandles = [];
    this.actorsGroup = null;
    this.strollers = [];
    this.sportClusters = [];
    this.dogs = [];
    this.animatedFountains = [];
    this.clickableAmenities = [];
    this.stationsGroup = null;
    this.activityStations = [];
    this.tramCurve = null;
    this.tramRig = null;
    this.boatRig = null;
    this.waterMesh = null;
    this.tramTokens = [];
    this.boatTokens = [];
    this.acornPickups = [];
    this.bikeStations = [];
    this.streetVehicles = [];
    this.activeVehicle = null;
    this.musicianRigs = [];
    this.shownDialogueIds.clear();
    this.discoveredSecretIds.clear();
    this.rotatingPropMeshes = [];
    this.trashCans = [];
    this.parkBalls = [];
    this.lawnMats = [];
    this.parkWalkwayPolys = [];
    this.parkRanger = null;
    this.rangerHeatVal = 0;
    this.stats.rangerHeat = 0;
    this.tippedMusicianIds.clear();
    this.visitedChimeTreeIds.clear();
    this.illegalRiders = [];
    this.policeOfficers = [];
    this.meadowGameKids = [];
    for (const rp of this.rogueProjectiles) {
      this.fxGroup.remove(rp.mesh);
      rp.mesh.geometry.dispose();
    }
    this.rogueProjectiles = [];
    this.festivalEggRig = null;
    this.festivalZoneGroup = null;
    this.festivalStageRig = null;
    this.festivalStands = [];
    this.festivalDancers = [];
    this.festivalStageItem = null;
    this.festivalCenter = null;
    this.stats.festivalUnlocked = false;
    this.stats.policeStopsCount = 0;
    this.playerPoliceCooldown = 0;
    this.rogueDogBiteCooldown = 0;
    this.npcBustAlertCooldown = 0;
    this.policeStations = [];
    this.policeCarRig = null;
    this.policeCarState = {
      phase: 'idle',
      x: 0,
      z: 0,
      yaw: 0,
      speed: 0,
      reason: '',
      targetStation: null,
      phaseTimer: 0,
      nextSirenAt: 0,
      illegalParkRideTimer: 0,
      cooldown: 0,
    };
    this.wantedHeatTimer = 0;
    this.helicopterRig = null;
    this.k9Dogs = [];
    this.hidingSpots = [];
    this.fiakerRig = null;
    this.fiakerCurve = null;
    this.ubahnCommuters = [];
    this.companionDackel = null;
    this.parkKioskRig = null;
    this.parkKioskSpot = null;
    this.openAirKinoRig = null;
    this.winterRinkRig = null;
    this.winterRinkCenter = null;
    this.lostCogMesh = null;
    this.lostCogPos = null;
    this.scooterAccentMeshes = [];
    this.lastLeagueGoldApplied = false;
    this.stats.wantedStars = 0;
    this.stats.wantedReason = '';
    this.stats.isHiddenInCover = false;
    this.stats.hideoutSpotName = null;
    this.stats.companionAdopted = false;
    this.stats.kioskActive = false;
    this.stats.snowballDuelActive = false;
    this.stats.snowballDuelScore = 0;
    this.stats.snowballDuelTimeLeft = 0;
    this.npcAttackStrikes = 0;
    this.mobHitsReceived = 0;
    this.lastMobPunchAt = 0;
    this.paralyzedRemainingSec = 0;
    this.lastParalyzedSync = 0;
    this.playerRig.root.rotation.set(0, this.playerFacingYaw, 0);
    if (this.playerRig.dizzyStars) this.playerRig.dizzyStars.visible = false;
    this.syncConsequenceStats();
    this.kickTimer = 0;
    this.comboCount = 0;
    this.comboExpiresAt = 0;
    this.lampMaterials = [];
    this.wildlife.clear();
  }

  private bindEvents() {
    const canvas = this.renderer.domElement;
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private handleResize = () => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.inputPaused || this.isControlsLockedByConsequence()) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    parkAudio.unlock();
    this.keys[e.code] = true;

    if (e.code === 'Space') {
      if (
        this.vehicleMode === 'tram' ||
        this.vehicleMode === 'bike' ||
        this.vehicleMode === 'scooter' ||
        this.vehicleMode === 'fiaker'
      ) {
        e.preventDefault();
        this.ringTramBell();
      } else if (this.miniGame?.active) {
        e.preventDefault();
        this.triggerMiniGameAction();
      } else if (this.vehicleMode === 'foot' && this.controlMode !== 'aerial' && this.isGrounded) {
        this.verticalVel = 5.2;
        this.isGrounded = false;
      }
    } else if (e.code === 'KeyE') {
      this.triggerContextInteract();
    } else if (e.code === 'KeyG') {
      this.throwItem();
    } else if (e.code === 'KeyV') {
      this.punchAction();
    } else if (e.code === 'KeyK') {
      this.kickAction();
    } else if (e.code === 'KeyR') {
      this.placeTrapAction();
    } else if (e.code === 'KeyQ') {
      this.cycleThrowable();
    } else if (e.code === 'KeyC') {
      this.feedParkWildlife();
    } else if (e.code === 'KeyX' && this.nearestTreeCache) {
      this.chopTree(this.nearestTreeCache.tree);
    } else if (e.code === 'KeyB' && this.nearestTreeCache) {
      this.burnTree(this.nearestTreeCache.tree);
    } else if (e.code === 'KeyT') {
      this.tossDogTreat();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange(locked);
  };

  private handlePointerDown = (e: PointerEvent) => {
    parkAudio.unlock();
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.activePointers.size >= 2) {
      const pts = Array.from(this.activePointers.values());
      this.prevPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      this.dragMoved = true;
      return;
    }
    this.isDragging = true;
    this.dragMoved = false;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activePointers.has(e.pointerId)) {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (this.activePointers.size >= 2 && this.controlMode === 'aerial') {
      const pts = Array.from(this.activePointers.values());
      const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.prevPinchDist && this.prevPinchDist > 8 && curDist > 8) {
        const ratio = this.prevPinchDist / curDist;
        this.aerialTargetDistance = THREE.MathUtils.clamp(
          this.aerialTargetDistance * ratio,
          3.2,
          380
        );
      }
      this.prevPinchDist = curDist;
      this.dragMoved = true;
      return;
    }

    const locked = document.pointerLockElement === this.renderer.domElement;
    if (!locked && !this.isDragging) return;

    const dx = locked ? e.movementX : e.clientX - this.lastPointerX;
    const dy = locked ? e.movementY : e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    if (
      locked ||
      Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 10
    ) {
      this.dragMoved = true;
    }

    if (this.controlMode === 'aerial') {
      this.aerialYaw -= dx * 0.0045;
      this.aerialPitch = THREE.MathUtils.clamp(this.aerialPitch + dy * 0.0045, 0.16, 1.48);
    } else {
      const sens = locked ? 0.0022 : 0.0036;
      this.targetYaw -= dx * sens;
      if (this.gyroEnabled) {
        this.gyroBaseYaw -= dx * sens;
      }
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - dy * sens, -1.0, 0.85);
    }
  };

  private handlePointerUp = (e: PointerEvent) => {
    this.activePointers.delete(e.pointerId);
    if (this.activePointers.size < 2) {
      this.prevPinchDist = null;
    }
    const wasClick =
      e.type === 'pointerup' &&
      this.isDragging &&
      !this.dragMoved &&
      this.activePointers.size === 0 &&
      e.target === this.renderer.domElement;
    if (this.activePointers.size === 0) {
      this.isDragging = false;
    }
    if (wasClick) {
      this.pickAtPointer(e.clientX, e.clientY);
    }
  };

  public isGyroActive(): boolean {
    return this.gyroEnabled;
  }

  public async enableGyroLook(): Promise<{ ok: boolean; message: string }> {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      return {
        ok: false,
        message: 'Orientation sensor unavailable on this device — drag screen to look around.',
      };
    }

    const DevOrient = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof DevOrient?.requestPermission === 'function') {
      try {
        const perm = await DevOrient.requestPermission();
        if (perm !== 'granted') {
          return {
            ok: false,
            message: 'Motion & Orientation permission denied in browser settings.',
          };
        }
      } catch {
        return {
          ok: false,
          message: 'Could not request phone orientation access.',
        };
      }
    }

    if (!this.gyroEnabled) {
      this.gyroEnabled = true;
      this.gyroBaselineAlpha = null;
      this.gyroLatestHeadingRad = null;
      this.gyroBaseYaw = this.targetYaw;
      window.addEventListener('deviceorientationabsolute', this.handleDeviceOrientation as EventListener);
      window.addEventListener('deviceorientation', this.handleDeviceOrientation as EventListener);
      this.callbacks.onGyroStateChange?.(true);
    }
    return {
      ok: true,
      message: '360° Phone Look active — turn around physically to inspect trees & buildings!',
    };
  }

  public disableGyroLook() {
    if (!this.gyroEnabled) return;
    this.gyroEnabled = false;
    this.gyroBaselineAlpha = null;
    this.gyroLatestHeadingRad = null;
    window.removeEventListener('deviceorientationabsolute', this.handleDeviceOrientation as EventListener);
    window.removeEventListener('deviceorientation', this.handleDeviceOrientation as EventListener);
    this.callbacks.onGyroStateChange?.(false);
  }

  public recenterGyroLook() {
    if (!this.gyroEnabled) return;
    this.gyroBaselineAlpha = this.gyroLatestHeadingRad;
    this.gyroBaseYaw = this.targetYaw;
  }

  private handleDeviceOrientation = (e: DeviceOrientationEvent) => {
    if (!this.gyroEnabled || this.controlMode === 'aerial' || this.inputPaused) return;

    const webkitHeading = (e as unknown as { webkitCompassHeading?: number }).webkitCompassHeading;
    let headingDeg: number | null = null;
    if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
      // webkitCompassHeading increases clockwise; convert to CCW yaw delta
      headingDeg = -webkitHeading;
    } else if (typeof e.alpha === 'number' && !Number.isNaN(e.alpha)) {
      headingDeg = e.alpha;
    }

    if (headingDeg !== null) {
      const rad = THREE.MathUtils.degToRad(headingDeg);
      this.gyroLatestHeadingRad = rad;
      if (this.gyroBaselineAlpha === null) {
        this.gyroBaselineAlpha = rad;
        this.gyroBaseYaw = this.targetYaw;
      }
      let deltaYaw = rad - this.gyroBaselineAlpha;
      while (deltaYaw > Math.PI) deltaYaw -= Math.PI * 2;
      while (deltaYaw < -Math.PI) deltaYaw += Math.PI * 2;
      this.targetYaw = this.gyroBaseYaw + deltaYaw;
    }

    if (typeof e.beta === 'number' && !Number.isNaN(e.beta)) {
      // Phone held comfortably upright at ~65 deg tilt -> neutral pitch
      const tiltPitch = THREE.MathUtils.degToRad(e.beta - 65) * 0.65;
      this.targetPitch = THREE.MathUtils.clamp(tiltPitch, -0.75, 0.72);
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.controlMode === 'aerial') {
      e.preventDefault();
      const step = Math.max(0.6, this.aerialTargetDistance * 0.0022 * Math.abs(e.deltaY));
      const signedStep = e.deltaY >= 0 ? step : -step;
      this.aerialTargetDistance = THREE.MathUtils.clamp(
        this.aerialTargetDistance + signedStep,
        3.2,
        380
      );
    }
  };

  private pickAtPointer(clientX: number, clientY: number) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayMouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayMouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayMouse, this.camera);

    const treeTargets: THREE.Object3D[] = this.treeSystem ? this.treeSystem.pickMeshes : [];
    const hits = this.raycaster.intersectObjects(
      [...this.wildlife.pickTargets, ...treeTargets, ...this.clickableAmenities],
      true
    );
    if (hits.length === 0) return;

    const hit = hits[0];
    let wCur: THREE.Object3D | null = hit.object;
    while (wCur) {
      if (
        wCur.userData?.kind === 'wildlife-squirrel' ||
        wCur.userData?.kind === 'wildlife-bird' ||
        wCur.userData?.kind === 'park-dog' ||
        wCur.userData?.kind === 'wild-animal' ||
        wCur.userData?.kind === 'park-npc' ||
        wCur.userData?.kind === 'sport-npc'
      ) {
        this.swingTool = 'none';
        this.swingTimer = 0.28;
        this.wildlife.throwProjectileAtWorldPoint(
          this.activeThrowable,
          this.playerPos.x,
          this.playerPos.y + 1.38,
          this.playerPos.z,
          hit.point.x,
          Math.max(0.45, hit.point.y),
          hit.point.z
        );
        return;
      }
      if (wCur.userData?.kind === 'bbq') {
        this.cookBbqAction();
        return;
      }
      wCur = wCur.parent;
    }

    if (this.treeSystem) {
      const hitTree = this.treeSystem.getTreeFromHit(hit);
      if (hitTree) {
        if (!this.removedTreeIds.has(hitTree.id)) {
          this.highlightPosition(hitTree.x, hitTree.z, hitTree.crownDiameterMeters * 0.35);
          this.trackTreeSurveyForQuest(hitTree);
          this.callbacks.onSelectTree(hitTree);
        }
        return;
      }
    }

    let cur: THREE.Object3D | null = hit.object;
    while (cur) {
      if (cur.userData?.kind === 'fiaker') {
        this.enterFiakerMode();
        return;
      }
      if (cur.userData?.kind === 'dackel') {
        this.adoptCompanionDog();
        return;
      }
      if (cur.userData?.kind === 'kiosk') {
        this.toggleParkKiosk();
        return;
      }
      if (cur.userData?.kind === 'quest-cog') {
        this.collectLostBrassCog();
        return;
      }
      if (cur.userData?.kind === 'snow-fort') {
        this.startSnowballDuel();
        return;
      }
      if (cur.userData?.kind === 'building-facade') {
        this.swingTool = 'none';
        this.swingTimer = 0.28;
        this.wildlife.throwProjectileAtWorldPoint(
          this.activeThrowable,
          this.playerPos.x,
          this.playerPos.y + 1.38,
          this.playerPos.z,
          hit.point.x,
          Math.max(1.4, hit.point.y),
          hit.point.z
        );
        return;
      }
      if (cur.userData?.kind === 'musician') {
        const m = cur.userData.item as ParkMusician;
        this.highlightPosition(m.x, m.z, 1.8);
        this.callbacks.onNpcDialogueChange?.({
          id: `musician-pick-${m.id}`,
          speaker: m.name,
          role: `Playing ${m.pieceTitle} (${m.composer})`,
          text: `"Servus! Sit on the bench and enjoy '${m.pieceTitle}'. Any coin in the velvet case keeps the melody alive!"`,
          tone: 'friendly',
          actionLabel: `Tip €2 (€${this.stats.moneyEur})`,
          actionKind: 'tip',
          targetId: m.id,
        });
        return;
      }
      if (cur.userData?.kind === 'vehicle') {
        const v = cur.userData.item as StreetVehicleItem;
        this.enterTwoWheelMode(v.id);
        return;
      }
      if (cur.userData?.kind === 'fountain') {
        const f = cur.userData.item as WaterFountain;
        this.highlightPosition(f.x, f.z, 1.5);
        this.callbacks.onSelectAmenity({
          kind: 'fountain',
          distance: Math.hypot(f.x - this.playerPos.x, f.z - this.playerPos.z),
          item: f,
        });
        return;
      }
      if (cur.userData?.kind === 'toilet') {
        const wc = cur.userData.item as PublicToilet;
        this.highlightPosition(wc.x, wc.z, 2.2);
        this.callbacks.onSelectAmenity({
          kind: 'toilet',
          distance: Math.hypot(wc.x - this.playerPos.x, wc.z - this.playerPos.z),
          item: wc,
        });
        return;
      }
      if (cur.userData?.kind === 'sport') {
        const s = cur.userData.item as SportSpot;
        this.highlightPosition(s.x, s.z, 4.5);
        this.callbacks.onSelectAmenity({
          kind: 'sport',
          distance: Math.hypot(s.x - this.playerPos.x, s.z - this.playerPos.z),
          item: s,
        });
        return;
      }
      if (cur.userData?.kind === 'dogzone') {
        const dz = cur.userData.item as DogZone;
        this.highlightPosition(dz.centroid.x, dz.centroid.z, 5);
        this.callbacks.onSelectAmenity({
          kind: 'dogzone',
          distance: Math.hypot(dz.centroid.x - this.playerPos.x, dz.centroid.z - this.playerPos.z),
          item: dz,
        });
        return;
      }
      if (cur.userData?.kind === 'landmark') {
        const lm = cur.userData.item as ParkLandmark;
        this.highlightPosition(lm.x, lm.z, 2.2);
        this.callbacks.onSelectAmenity({
          kind: 'landmark',
          distance: Math.hypot(lm.x - this.playerPos.x, lm.z - this.playerPos.z),
          item: lm,
        });
        return;
      }
      if (cur.userData?.kind === 'station') {
        const st = cur.userData.item as ParkActivityStation;
        this.highlightPosition(st.x, st.z, 2.5);
        this.callbacks.onSelectAmenity({
          kind: 'station',
          distance: Math.hypot(st.x - this.playerPos.x, st.z - this.playerPos.z),
          item: st,
        });
        return;
      }
      if (cur.userData?.kind === 'meadow-kid') {
        const st = cur.userData.item as ParkActivityStation;
        this.highlightPosition(st.x, st.z, 2.0);
        this.callbacks.onNpcDialogueChange?.({
          id: `meadow-kid-${st.id}`,
          speaker: 'Meadow Game Crew',
          role: st.title,
          text: `"Hey! We are playing ${st.title} right here in the grass — jump in and play against us!"`,
          tone: 'challenge',
          actionLabel: `Play ${st.title.split('·').pop()?.trim() || 'Game'}`,
          actionKind:
            st.kind === 'backgammon' ||
            st.kind === 'dominoes' ||
            st.kind === 'tictactoe' ||
            st.kind === 'snake' ||
            st.kind === 'whack' ||
            st.kind === 'breakout'
              ? st.kind
              : 'tictactoe',
        });
        return;
      }
      if (cur.userData?.kind === 'festival-egg') {
        this.unlockStreetFestival();
        return;
      }
      if (cur.userData?.kind === 'festival-stand') {
        this.interactFestivalStand(cur.userData.item as FestivalStandItem);
        return;
      }
      if (cur.userData?.kind === 'festival-stage') {
        const st = cur.userData.item as FestivalStageItem;
        this.callbacks.onNpcDialogueChange?.({
          id: `fest-stage-pick-${Date.now()}`,
          speaker: 'Musikbühne Maestro',
          role: ParkSceneEngine.STAGE_TRACK_LABELS[this.stats.stageTrack],
          text: '"Servus! Pick your favorite Austrian classic from Mozart, Beethoven, or Bach in the Straßenfest bar!"',
          tone: 'friendly',
          actionLabel: 'Next Classical Track',
          actionKind: 'festival-stage',
          targetId: st.id,
        });
        return;
      }
      cur = cur.parent;
    }
  }

  private scanProximity(force = false) {
    if (!this.currentData) return;
    const now = performance.now();
    if (!force && now - this.lastProximityScan < 140) return;
    this.lastProximityScan = now;

    const px = this.playerPos.x;
    const pz = this.playerPos.z;

    const isTreeFilter =
      this.filterMode === 'edible' ||
      this.filterMode === 'conditional' ||
      this.filterMode === 'poisonous' ||
      this.filterMode === 'non-edible' ||
      this.filterMode === 'berries' ||
      this.filterMode === 'broadleaf' ||
      this.filterMode === 'conifer';

    let closestTree: ViennaTree | null = null;
    let bestTreeDist = 9.0;
    for (const t of this.currentData.trees) {
      if (this.removedTreeIds.has(t.id)) continue;
      if (isTreeFilter && !doesTreeMatchFilter(t, this.filterMode)) continue;
      const dist = Math.hypot(t.x - px, t.z - pz);
      if (dist < bestTreeDist) {
        bestTreeDist = dist;
        closestTree = t;
      }
    }

    if (closestTree) {
      this.proximityRing.position.set(closestTree.x, 0.055, closestTree.z);
      const s = Math.max(0.8, closestTree.trunkRadiusMeters * 3.0);
      this.proximityRing.scale.set(s, s, 1);
      this.proximityRing.visible = true;
      if (bestTreeDist < 3.9 && !this.visitedChimeTreeIds.has(closestTree.id)) {
        this.visitedChimeTreeIds.add(closestTree.id);
        parkAudio.playTreeChime(closestTree.botanical.edibility === 'edible');
      }
    } else {
      this.proximityRing.visible = false;
    }

    let closestAmenity: NearbyFeature | null = null;
    let bestAmenityDist = 11.0;

    for (const f of this.currentData.fountains) {
      const d = Math.hypot(f.x - px, f.z - pz);
      if (d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'fountain', distance: d, item: f };
      }
    }
    for (const wc of this.currentData.toilets) {
      const d = Math.hypot(wc.x - px, wc.z - pz);
      if (d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'toilet', distance: d, item: wc };
      }
    }
    for (const s of this.currentData.sports) {
      const d = Math.hypot(s.x - px, s.z - pz);
      if (d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'sport', distance: d, item: s };
      }
    }
    for (const m of this.musicianRigs) {
      const d = Math.hypot(m.musician.x - px, m.musician.z - pz);
      if (d < 8.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'musician', distance: d, item: m.musician };
      }
    }
    for (const v of this.streetVehicles) {
      if (v === this.activeVehicle) continue;
      const d = Math.hypot(v.item.x - px, v.item.z - pz);
      if (d < 6.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'vehicle', distance: d, item: v.item };
      }
    }
    for (const dz of this.currentData.dogZones) {
      const d = Math.hypot(dz.centroid.x - px, dz.centroid.z - pz);
      if (d < 16 && d < bestAmenityDist + 5) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'dogzone', distance: d, item: dz };
      }
    }
    for (const lm of this.currentData.landmarks) {
      const d = Math.hypot(lm.x - px, lm.z - pz);
      if (d < 16 && d < bestAmenityDist + 4) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'landmark', distance: d, item: lm };
      }
    }
    for (const st of this.activityStations) {
      const d = Math.hypot(st.x - px, st.z - pz);
      if (d < 10.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'station', distance: d, item: st };
      }
    }
    if (this.huntingSpot) {
      const d = Math.hypot(this.huntingSpot.bbqX - px, this.huntingSpot.bbqZ - pz);
      if (d < 10.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'bbq',
          distance: d,
          item: {
            id: 'wald-bbq',
            name: 'Wald-Grillplatz BBQ',
            x: this.huntingSpot.bbqX,
            z: this.huntingSpot.bbqZ,
          },
        };
      }
    }
    if (this.festivalEggRig && !this.stats.festivalUnlocked) {
      const egg = this.festivalEggRig.item;
      const d = Math.hypot(egg.x - px, egg.z - pz);
      if (d < 3.0) {
        this.unlockStreetFestival();
      } else if (d < 12.0 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = { kind: 'festival-egg', distance: d, item: egg };
      }
    }
    if (this.stats.festivalUnlocked) {
      for (const fs of this.festivalStands) {
        const d = Math.hypot(fs.x - px, fs.z - pz);
        if (d < 6.5 && d < bestAmenityDist) {
          bestAmenityDist = d;
          closestAmenity = { kind: 'festival-stand', distance: d, item: fs };
        }
      }
      if (this.festivalStageItem) {
        const d = Math.hypot(this.festivalStageItem.x - px, this.festivalStageItem.z - pz);
        if (d < 9.5 && d < bestAmenityDist) {
          bestAmenityDist = d;
          closestAmenity = { kind: 'festival-stage', distance: d, item: this.festivalStageItem };
        }
      }
    }
    if (this.fiakerRig && this.vehicleMode !== 'fiaker') {
      const d = Math.hypot(this.fiakerState.x - px, this.fiakerState.z - pz);
      if (d < 7.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'fiaker',
          distance: d,
          item: { id: 'fiaker-main', name: 'Wiener Fiaker Carriage', x: this.fiakerState.x, z: this.fiakerState.z },
        };
      }
    }
    if (this.companionDackel && !this.companionDackel.adopted) {
      const d = Math.hypot(this.companionDackel.x - px, this.companionDackel.z - pz);
      if (d < 6.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'dackel',
          distance: d,
          item: { id: 'stray-dackel', name: 'Adopt Sisi the Dackel', x: this.companionDackel.x, z: this.companionDackel.z },
        };
      }
    }
    if (this.parkKioskSpot) {
      const d = Math.hypot(this.parkKioskSpot.x - px, this.parkKioskSpot.z - pz);
      if (d < 6.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'kiosk',
          distance: d,
          item: { id: 'player-kiosk', name: 'Park Maroni & Lemonade Stand', x: this.parkKioskSpot.x, z: this.parkKioskSpot.z },
        };
      }
    }
    if (this.lostCogPos && !this.lostCogPos.collected) {
      const d = Math.hypot(this.lostCogPos.x - px, this.lostCogPos.z - pz);
      if (d < 3.0) {
        this.collectLostBrassCog();
      } else if (d < 10.5 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'quest-cog',
          distance: d,
          item: { id: 'quest-brass-cog', name: 'Museum Brass Cog', x: this.lostCogPos.x, z: this.lostCogPos.z },
        };
      }
    }
    if (this.winterRinkRig && this.winterRinkRig.root.visible && this.winterRinkCenter) {
      const d = Math.hypot(this.winterRinkCenter.x - px, this.winterRinkCenter.z - pz);
      if (d < 14 && d < bestAmenityDist) {
        bestAmenityDist = d;
        closestAmenity = {
          kind: 'snow-fort',
          distance: d,
          item: { id: 'winter-snow-fort', name: 'Ice Rink & Snowball Duel', x: this.winterRinkCenter.x, z: this.winterRinkCenter.z },
        };
      }
    }

    this.nearestTreeCache = closestTree ? { tree: closestTree, distance: bestTreeDist } : null;
    this.nearestAmenityCache = closestAmenity;
    this.callbacks.onProximityChange(this.nearestTreeCache, closestAmenity);

    // Compute live "Around You / Facing" context for phone turning & mobile walkers
    if (this.callbacks.onAroundYouChange && (force || now - this.lastAroundYouBroadcast >= 220)) {
      this.lastAroundYouBroadcast = now;
      const activeYaw = this.controlMode === 'aerial' ? this.aerialYaw : this.yaw;
      const fx = -Math.sin(activeYaw);
      const fz = -Math.cos(activeYaw);
      const compassDeg = ((Math.atan2(fx, -fz) * 180) / Math.PI + 360) % 360;
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const compassLabel = dirs[Math.round(compassDeg / 45) % 8];

      let facingTree: { tree: ViennaTree; distance: number } | null = null;
      let bestTreeScore = Infinity;
      for (const t of this.currentData.trees) {
        if (this.removedTreeIds.has(t.id)) continue;
        const dx = t.x - px;
        const dz = t.z - pz;
        const dist = Math.hypot(dx, dz);
        if (dist > 34) continue;
        const dot = dist > 0.2 ? (dx * fx + dz * fz) / dist : 1;
        if (dot >= 0.62 || dist < 10) {
          const penalty = dot >= 0.62 ? (1 - dot) * 14 : 10;
          const score = dist + penalty;
          if (score < bestTreeScore) {
            bestTreeScore = score;
            facingTree = { tree: t, distance: dist };
          }
        }
      }

      let facingBuilding: { landmark: ParkLandmark; distance: number } | null = null;
      let bestBuildingScore = Infinity;
      for (const lm of this.currentData.landmarks) {
        const dx = lm.x - px;
        const dz = lm.z - pz;
        const dist = Math.hypot(dx, dz);
        if (dist > 165) continue;
        const dot = dist > 0.5 ? (dx * fx + dz * fz) / dist : 1;
        if (dot >= 0.5 || dist < 24) {
          const buildingBonus = lm.isPublicBuilding ? -12 : 0;
          const score = dist + (1 - Math.max(0, dot)) * 38 + buildingBonus;
          if (score < bestBuildingScore) {
            bestBuildingScore = score;
            facingBuilding = { landmark: lm, distance: dist };
          }
        }
      }
      if (!facingBuilding && this.currentData.landmarks.length > 0) {
        let nearLm = this.currentData.landmarks[0];
        let nearD = Math.hypot(nearLm.x - px, nearLm.z - pz);
        for (const lm of this.currentData.landmarks) {
          const d = Math.hypot(lm.x - px, lm.z - pz);
          if (d < nearD) {
            nearD = d;
            nearLm = lm;
          }
        }
        if (nearD <= 180) {
          facingBuilding = { landmark: nearLm, distance: nearD };
        }
      }

      let nearestToilet: { toilet: PublicToilet; distance: number } | null = null;
      let bestWcDist = Infinity;
      for (const wc of this.currentData.toilets) {
        const d = Math.hypot(wc.x - px, wc.z - pz);
        if (d < bestWcDist) {
          bestWcDist = d;
          nearestToilet = { toilet: wc, distance: d };
        }
      }

      let nearestActivity: { label: string; feature: NearbyFeature } | null = null;
      let bestActDist = 110;
      for (const s of this.currentData.sports) {
        const d = Math.hypot(s.x - px, s.z - pz);
        if (d < bestActDist) {
          bestActDist = d;
          nearestActivity = { label: s.name, feature: { kind: 'sport', distance: d, item: s } };
        }
      }
      for (const f of this.currentData.fountains) {
        const d = Math.hypot(f.x - px, f.z - pz);
        if (d < bestActDist) {
          bestActDist = d;
          nearestActivity = {
            label: f.typeText || 'Wasserbrunnen',
            feature: { kind: 'fountain', distance: d, item: f },
          };
        }
      }
      for (const st of this.activityStations) {
        const d = Math.hypot(st.x - px, st.z - pz);
        if (d < bestActDist) {
          bestActDist = d;
          nearestActivity = {
            label: st.title,
            feature: { kind: 'station', distance: d, item: st },
          };
        }
      }

      let nearestStreet: string | null = null;
      let bestStreetDist = 85;
      for (const t of this.currentData.trees) {
        if (!t.street) continue;
        const d = Math.hypot(t.x - px, t.z - pz);
        if (d < bestStreetDist) {
          bestStreetDist = d;
          nearestStreet = t.street;
        }
      }
      if (!nearestStreet) {
        for (const lm of this.currentData.landmarks) {
          if (!lm.address) continue;
          const d = Math.hypot(lm.x - px, lm.z - pz);
          if (d < 120) {
            nearestStreet = lm.address;
            break;
          }
        }
      }

      const walkByHighlight: NearbyFeature | null =
        closestAmenity ?? (closestTree ? { kind: 'tree', distance: bestTreeDist, item: closestTree } : null);

      this.callbacks.onAroundYouChange({
        compassLabel,
        compassDeg,
        nearestStreet,
        facingTree,
        facingBuilding,
        nearestToilet,
        nearestActivity,
        walkByHighlight,
      });
    }

    // Update 3D walk-by trunk plaques showing tree name + Edible/Poisonous right on nearby trunks
    this.trunkPlaques.update(
      px,
      pz,
      this.camera.position.x,
      this.camera.position.z,
      this.currentData.trees,
      this.removedTreeIds,
      this.filterMode
    );

    // Orient floating museum / institution / monument signs smoothly toward the viewer
    for (let i = 0; i < this.landmarkHandles.length; i++) {
      const h = this.landmarkHandles[i];
      h.signMesh.rotation.y = Math.atan2(
        this.camera.position.x - h.landmark.x,
        this.camera.position.z - h.landmark.z
      );
    }
  }

  private startLoop() {
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.destroyed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.destroyed) return;
      const delta = Math.min(0.08, this.clock.getDelta());
      const elapsed = this.clock.elapsedTime;

      this.updateVehiclesAndTokens(delta, elapsed);
      this.updatePoliceCarAndParalysis(delta, elapsed);
      this.updateWorldElevations(delta, elapsed);
      this.updateCameraAndMovement(delta);
      this.updateNpcsAndDogs(delta, elapsed);
      this.wildlife.update(
        delta,
        elapsed,
        this.playerPos,
        this.dogs,
        this.strollers,
        this.timeOfDay,
        this.checkProjectileWallHit
      );
      this.updateEffectsAndMiniGame(delta, elapsed);

      for (let i = 0; i < this.animatedFountains.length; i++) {
        const ref = this.animatedFountains[i];
        ref.streamMesh.scale.y = 0.85 + Math.sin(elapsed * 12 + i) * 0.15;
      }

      // Gently animate water ripple normal UV & active 3D mission beacon
      this.textures.waterNormalMap.offset.x = (elapsed * 0.045) % 1;
      this.textures.waterNormalMap.offset.y = (elapsed * 0.025) % 1;
      if (this.missionBeaconGroup.visible) {
        this.missionBeaconStar.rotation.y = elapsed * 1.8;
        this.missionBeaconStar.position.y = 11.2 + Math.sin(elapsed * 2.4) * 0.8;
        this.missionBeaconBeamMat.opacity = 0.16 + Math.sin(elapsed * 3.0) * 0.06;
      }
      if (this.aerialPlayerRing.visible) {
        this.aerialPlayerRing.position.set(this.playerPos.x, 0.1, this.playerPos.z);
        const haloScale = THREE.MathUtils.clamp(this.aerialDistance * 0.025, 0.85, 3.4);
        this.aerialPlayerRing.scale.setScalar(haloScale * (1 + Math.sin(elapsed * 3.5) * 0.12));
      }
      if (this.routeGroup.visible && this.routeTarget) {
        if (Math.hypot(this.playerPos.x - this.routeLastBuildPos.x, this.playerPos.z - this.routeLastBuildPos.y) > 2.4) {
          this.rebuildTrajectoryWaypoints();
        }
        const aerialScale =
          this.controlMode === 'aerial'
            ? THREE.MathUtils.clamp(this.aerialDistance * 0.03, 1.0, 3.6)
            : 1.0;
        const beamWidthScale =
          this.controlMode === 'aerial'
            ? THREE.MathUtils.clamp(this.aerialDistance * 0.028, 1.0, 4.0)
            : 1.0;
        this.routeBeamMesh.scale.x = beamWidthScale;
        const waveCount = this.routeWaypoints.length;
        for (let i = 0; i < this.routeChevrons.length; i++) {
          const ch = this.routeChevrons[i];
          if (!ch.visible) continue;
          const phase = elapsed * 4.5 - i * 0.55;
          ch.position.y = 0.42 + Math.max(0, Math.sin(phase)) * 0.26;
          const pulse = 0.9 + Math.max(0, Math.sin(phase)) * 0.28;
          ch.scale.setScalar(pulse * aerialScale);
          if (i >= waveCount - 1) ch.visible = false;
        }
        const pinScale =
          this.controlMode === 'aerial'
            ? THREE.MathUtils.clamp(this.aerialDistance * 0.018, 1.0, 2.4)
            : 1.0;
        this.routeDestPin.scale.setScalar(pinScale);
        const pinDiamond = this.routeDestPin.children[2];
        if (pinDiamond) {
          pinDiamond.rotation.y = elapsed * 2.2;
          pinDiamond.position.y = 5.2 + Math.sin(elapsed * 2.6) * 0.55;
        }
      }

      this.renderer.render(this.scene, this.camera);
      this.scanProximity();

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateNpcsAndDogs(delta: number, elapsed: number) {
    const now = performance.now();

    // 1. Strolling park visitors (with hilarious slapstick knockdown, spectator cheering & domino physics!)
    for (let si = 0; si < this.strollers.length; si++) {
      const s = this.strollers[si];
      if (tickNpcKnockdown(s.rig, delta, elapsed, false)) {
        // Domino Chain Reaction: flying/sliding knocked-down NPCs bowl over standing strollers!
        const speedSq = (s.rig.knockbackVx ?? 0) ** 2 + (s.rig.knockbackVz ?? 0) ** 2;
        if (speedSq > 2.2) {
          for (let oi = 0; oi < this.strollers.length; oi++) {
            if (oi === si) continue;
            const other = this.strollers[oi];
            if ((other.rig.knockdownTimer ?? 0) > 0) continue;
            const d = Math.hypot(
              other.rig.root.position.x - s.rig.root.position.x,
              other.rig.root.position.z - s.rig.root.position.z
            );
            if (d < 1.5) {
              triggerNpcKnockdown(
                other.rig,
                s.rig.knockbackVx ?? 1,
                s.rig.knockbackVz ?? 1,
                3.9,
                1.05
              );
              parkAudio.playNpcBonk();
              this.stats.npcsKnockedOut += 1;
              this.stats.score += 65;
              this.spawnBurst(other.rig.root.position.x, 1.1, other.rig.root.position.z, 0xfacc15, 14);
              this.triggerCommentator(
                'DOMINO KNOCKOUT!!',
                'Commentator: "STRIKE!! One visitor bowled straight into another! (+65 pts)"',
                'chaos'
              );
              this.emitStats();
              break;
            }
          }
        }
        continue;
      }
      if (s.bustedTimer && s.bustedTimer > 0) {
        s.bustedTimer = Math.max(0, s.bustedTimer - delta);
      }

      // Rogue troublemakers occasionally hurl stones at bins, windows, or walkers
      if (s.role === 'rogue' && this.rogueProjectiles.length < 6 && !(s.mobAttackTimer && s.mobAttackTimer > 0)) {
        s.actionCooldown = (s.actionCooldown ?? 5) - delta;
        if (s.actionCooldown <= 0) {
          s.actionCooldown = 9.5 + Math.random() * 6.0;
          const sx = s.rig.root.position.x;
          const sz = s.rig.root.position.z;
          let tx = sx + (Math.random() - 0.5) * 14;
          let tz = sz + (Math.random() - 0.5) * 14;
          let ty = 1.3;
          let bestDist = 20;
          for (const tc of this.trashCans) {
            const d = Math.hypot(tc.x - sx, tc.z - sz);
            if (d < bestDist && d > 2.2) {
              bestDist = d;
              tx = tc.x;
              tz = tc.z;
              ty = 0.7;
            }
          }
          const stoneMesh = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.14, 0),
            new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
          );
          stoneMesh.position.set(sx, 1.35, sz);
          this.fxGroup.add(stoneMesh);
          const dxS = tx - sx;
          const dyS = ty - 1.35;
          const dzS = tz - sz;
          const distS = Math.max(2, Math.hypot(dxS, dyS, dzS));
          const flightT = distS / 15.5;
          this.rogueProjectiles.push({
            mesh: stoneMesh,
            x: sx,
            y: 1.35,
            z: sz,
            vx: dxS / flightT,
            vy: dyS / flightT + 0.5 * 14 * flightT,
            vz: dzS / flightT,
            life: 2.2,
          });
          s.bustedTimer = 11.0;
          s.rig.rightArm.rotation.x = -2.2;
          if (this.isWithinAlertRange(sx, sz, 50)) {
            parkAudio.playThrow();
          }
        }
      }

      // Organized angry crowd NPCs chasing & punching player until 30s paralysis
      if (s.mobAttackTimer && s.mobAttackTimer > 0) {
        s.mobAttackTimer = Math.max(0, s.mobAttackTimer - delta);
        if (this.paralyzedRemainingSec > 0 || this.policeCarState.phase === 'boarding' || this.policeCarState.phase === 'driving_to_station') {
          s.mobAttackTimer = 0;
        } else {
          const mdx = this.playerPos.x - s.rig.root.position.x;
          const mdz = this.playerPos.z - s.rig.root.position.z;
          const mDist = Math.hypot(mdx, mdz);
          if (mDist > 1.8) {
            const mobSpd = 7.9;
            s.rig.root.position.x += (mdx / mDist) * mobSpd * delta;
            s.rig.root.position.z += (mdz / mDist) * mobSpd * delta;
            s.rig.root.rotation.y = Math.atan2(mdx, mdz);
            s.phase += delta * mobSpd * 3.2;
            animateCharacterLimbs(s.rig, mobSpd, s.phase);
            s.rig.rightArm.rotation.x = -1.6 + Math.sin(elapsed * 14) * 0.45;
          } else {
            s.rig.root.rotation.y = Math.atan2(mdx, mdz);
            animateCharacterLimbs(s.rig, 0, elapsed * 10, 0.35);
            if (now - this.lastMobPunchAt > 560) {
              this.lastMobPunchAt = now;
              this.mobHitsReceived += 1;
              parkAudio.playPunch();
              this.spawnBurst(this.playerPos.x, 1.35, this.playerPos.z, 0xef4444, 14);
              this.stats.hp = Math.max(8, this.stats.hp - 10);
              this.cameraShakeTimer = 0.2;
              this.cameraShakeMag = 0.14;
              if (this.mobHitsReceived >= 3) {
                if (this.vehicleMode !== 'foot') {
                  this.exitVehicleMode();
                }
                this.endMiniGame();
                this.routeAutoWalk = false;
                if (this.controlMode !== 'chase') {
                  this.setControlMode('chase');
                }
                this.keys = {};
                this.touchMoveVec = { x: 0, z: 0 };
                this.paralyzedRemainingSec = 30;
                this.lastParalyzedSync = now;
                for (const other of this.strollers) {
                  other.mobAttackTimer = 0;
                }
                parkAudio.playMobShout();
                parkAudio.playComedyHorn();
                this.triggerCommentator(
                  'PARALYZED BY THE CROWD!! 💫',
                  'Park visitors tackled you! All controls disabled for 30 seconds!',
                  'chaos'
                );
                this.callbacks.onGameToast(
                  'Crowd knocked you out! Paralyzed for 30 seconds — controls disabled!',
                  'warn'
                );
              } else {
                this.callbacks.onGameToast(
                  `Angry visitor punched you! (${this.mobHitsReceived}/3 hits before paralysis)`,
                  'warn'
                );
              }
              this.syncConsequenceStats();
              this.emitStats();
            }
          }
          continue;
        }
      }

      if ((s.rig.spectatorTimer ?? 0) > 0) {
        s.rig.spectatorTimer = Math.max(0, (s.rig.spectatorTimer ?? 0) - delta);
        animateCharacterLimbs(s.rig, 0, elapsed * 4, { cheerJump: s.role === 'child' });
        continue;
      }

      // Child NPCs sprinting to gather around live park events!
      if (s.gatherTarget) {
        if (now > s.gatherTarget.expiresAt) {
          s.gatherTarget = null;
        } else {
          const gdx = s.gatherTarget.x - s.rig.root.position.x;
          const gdz = s.gatherTarget.z - s.rig.root.position.z;
          const gDist = Math.hypot(gdx, gdz);
          if (gDist > 1.2) {
            const runSpd = s.dancing ? 3.4 : 4.6;
            s.rig.root.position.x += (gdx / gDist) * runSpd * delta;
            s.rig.root.position.z += (gdz / gDist) * runSpd * delta;
            s.rig.root.rotation.y = Math.atan2(gdx, gdz);
            s.phase += delta * runSpd * 3.2;
            animateCharacterLimbs(s.rig, runSpd, s.phase);
          } else {
            s.phase += delta * 6.5;
            animateCharacterLimbs(s.rig, 0, s.phase, {
              dancing: s.dancing,
              cheerJump: s.role === 'child' && !s.dancing,
            });
          }
          continue;
        }
      }

      if (s.dancing) {
        s.phase += delta * 5.8;
        animateCharacterLimbs(s.rig, 0, s.phase, { dancing: true });
        continue;
      }

      if (s.pauseTimer > 0) {
        s.pauseTimer -= delta;
        animateCharacterLimbs(s.rig, 0, s.phase);
        continue;
      }
      const target = s.waypoints[s.currentTargetIdx];
      const dx = target.x - s.rig.root.position.x;
      const dz = target.z - s.rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2) {
        s.currentTargetIdx = (s.currentTargetIdx + 1) % s.waypoints.length;
        s.pauseTimer = 0.6 + (s.currentTargetIdx % 2) * 0.8;
      } else {
        const vx = (dx / dist) * s.speed;
        const vz = (dz / dist) * s.speed;
        s.rig.root.position.x += vx * delta;
        s.rig.root.position.z += vz * delta;
        s.rig.root.rotation.y = Math.atan2(vx, vz);
        s.phase += delta * s.speed * 3.2;
        animateCharacterLimbs(s.rig, s.speed, s.phase);
      }
    }

    // 1.1 Rogue thrown stone simulation (hits trash cans, strollers, or windows)
    for (let rpi = this.rogueProjectiles.length - 1; rpi >= 0; rpi--) {
      const rp = this.rogueProjectiles[rpi];
      rp.life -= delta;
      const prevX = rp.x;
      const prevY = rp.y;
      const prevZ = rp.z;
      rp.vy -= 14 * delta;
      rp.x += rp.vx * delta;
      rp.y += rp.vy * delta;
      rp.z += rp.vz * delta;
      rp.mesh.position.set(rp.x, rp.y, rp.z);
      rp.mesh.rotation.x += delta * 10;

      let removeProj = rp.life <= 0 || rp.y <= 0.1;
      if (!removeProj) {
        for (const tc of this.trashCans) {
          if (tc.cooldown <= 0 && Math.hypot(rp.x - tc.x, rp.z - tc.z) < 1.15 && rp.y < 1.35) {
            tc.cooldown = 1.6;
            tc.lidVy = 8.4;
            tc.lidRotVel = 16;
            if (this.isWithinAlertRange(tc.x, tc.z, 50)) {
              parkAudio.playTrashClatter();
            }
            this.spawnBurst(tc.x, 0.85, tc.z, 0xf97316, 10);
            this.notifyChildrenEvent(tc.x, tc.z);
            removeProj = true;
            break;
          }
        }
      }
      if (!removeProj && this.checkProjectileWallHit(prevX, prevY, prevZ, rp.x, rp.y, rp.z, false)) {
        removeProj = true;
      }
      if (removeProj) {
        this.fxGroup.remove(rp.mesh);
        rp.mesh.geometry.dispose();
        this.rogueProjectiles.splice(rpi, 1);
      }
    }

    // 1.2 Animate Meadow Game Kids playing beside open-lawn games
    for (let ki = 0; ki < this.meadowGameKids.length; ki++) {
      const mk = this.meadowGameKids[ki];
      mk.phase += delta * 4.8;
      animateCharacterLimbs(mk.rig, 0, mk.phase, { dancing: ki % 2 === 0, cheerJump: ki % 2 === 1 });
      const dPlayer = Math.hypot(mk.x - this.playerPos.x, mk.z - this.playerPos.z);
      if (
        dPlayer < 5.2 &&
        !this.inputPaused &&
        !this.miniGame?.active &&
        this.vehicleMode === 'foot' &&
        now - (this.shownDialogueIds.get(`kid-${mk.station.id}`) ?? -999999) > 36000
      ) {
        this.shownDialogueIds.set(`kid-${mk.station.id}`, now);
        this.callbacks.onNpcDialogueChange?.({
          id: `kid-${mk.station.id}`,
          speaker: 'Park Kids Crew',
          role: mk.station.title,
          text: `"Hey! Want to join us for ${mk.station.title} on the grass? Show us your moves!"`,
          tone: 'challenge',
          actionLabel: `Play ${mk.station.title.split('·').pop()?.trim() || 'Game'}`,
          actionKind:
            mk.station.kind === 'backgammon' ||
            mk.station.kind === 'dominoes' ||
            mk.station.kind === 'tictactoe' ||
            mk.station.kind === 'snake' ||
            mk.station.kind === 'whack' ||
            mk.station.kind === 'breakout'
              ? mk.station.kind
              : 'tictactoe',
        });
      }
    }

    // 1.3 Illegal Park Bike & E-Scooter Riders
    for (let ri = 0; ri < this.illegalRiders.length; ri++) {
      const ir = this.illegalRiders[ri];
      if (ir.stoppedTimer > 0) {
        ir.stoppedTimer = Math.max(0, ir.stoppedTimer - delta);
        ir.rider.leftArm.rotation.x = -0.3;
        ir.rider.rightArm.rotation.x = -2.2 + Math.sin(elapsed * 8) * 0.25;
        ir.rider.root.position.y = 0;
        continue;
      }
      const wp = ir.waypoints[ir.waypointIdx];
      const rdx = wp.x - ir.x;
      const rdz = wp.z - ir.z;
      const rDist = Math.hypot(rdx, rdz);
      if (rDist < 1.8) {
        ir.waypointIdx = (ir.waypointIdx + 1) % ir.waypoints.length;
      } else {
        const vx = (rdx / rDist) * ir.speed;
        const vz = (rdz / rDist) * ir.speed;
        ir.x += vx * delta;
        ir.z += vz * delta;
        ir.yaw = Math.atan2(vx, vz);
        ir.vehicleRig.root.position.set(ir.x, 0, ir.z);
        ir.vehicleRig.root.rotation.y = ir.yaw;
        const wRad = ir.kind === 'bike' ? 0.34 : 0.14;
        const wSpin = (ir.speed * delta) / wRad;
        ir.vehicleRig.frontWheel.rotation.x += wSpin;
        ir.vehicleRig.rearWheel.rotation.x += wSpin;
        ir.rider.root.position.y = ir.kind === 'bike' ? 0.28 : 0.22;
        ir.rider.leftArm.rotation.x = -0.85;
        ir.rider.rightArm.rotation.x = -0.85;
        ir.phase += delta * ir.speed * 1.4;
        if (ir.kind === 'bike') {
          ir.rider.leftLeg.rotation.x = -0.55 + Math.sin(ir.phase) * 0.35;
          ir.rider.rightLeg.rotation.x = -0.55 - Math.sin(ir.phase) * 0.35;
        }
      }
    }

    // 1.4 Wiener Polizei Officers & Patrol Dispatch (50m proximity alerts + arrest on illegal park riding)
    if (this.playerPoliceCooldown > 0) {
      this.playerPoliceCooldown = Math.max(0, this.playerPoliceCooldown - delta);
    }
    if (this.npcBustAlertCooldown > 0) {
      this.npcBustAlertCooldown = Math.max(0, this.npcBustAlertCooldown - delta);
    }

    const ridingBikeOrScooter = this.vehicleMode === 'bike' || this.vehicleMode === 'scooter';
    if (
      ridingBikeOrScooter &&
      !this.isControlsLockedByConsequence() &&
      this.policeCarState.phase === 'idle' &&
      this.policeCarState.cooldown <= 0 &&
      this.isInsideParkPathsOrLawns(this.playerPos.x, this.playerPos.z) &&
      Math.abs(this.activeVehicle?.speed ?? 0) > 1.2
    ) {
      this.policeCarState.illegalParkRideTimer += delta;
      if (this.policeCarState.illegalParkRideTimer >= 2.4) {
        this.policeCarState.illegalParkRideTimer = 0;
        this.triggerPoliceCarPursuit('Illegal Driving Inside the Park');
      }
    } else if (!ridingBikeOrScooter) {
      this.policeCarState.illegalParkRideTimer = 0;
    }

    for (let pi = 0; pi < this.policeOfficers.length; pi++) {
      const po = this.policeOfficers[pi];
      if (po.whistleCooldown > 0) po.whistleCooldown = Math.max(0, po.whistleCooldown - delta);

      // Immediate patrol car arrest dispatch if player rides bike/scooter right past a Wiener Polizei officer inside the park
      if (
        ridingBikeOrScooter &&
        this.playerPoliceCooldown <= 0 &&
        Math.hypot(this.playerPos.x - po.x, this.playerPos.z - po.z) < 6.0 &&
        this.isInsideParkPathsOrLawns(this.playerPos.x, this.playerPos.z)
      ) {
        this.playerPoliceCooldown = 14.0;
        parkAudio.playPoliceHalt();
        po.rig.rightArm.rotation.x = -2.2;
        this.triggerPoliceCarPursuit('Illegal Driving Inside the Park');
      }

      // Acquire nearest active illegal rider or busted rogue NPC
      if (po.targetRiderIdx === null && po.targetRogueIdx === null) {
        let bestD = 26;
        for (let ri = 0; ri < this.illegalRiders.length; ri++) {
          const ir = this.illegalRiders[ri];
          if (ir.stoppedTimer > 0) continue;
          const d = Math.hypot(ir.x - po.x, ir.z - po.z);
          if (d < bestD) {
            bestD = d;
            po.targetRiderIdx = ri;
          }
        }
        if (po.targetRiderIdx === null) {
          for (let si = 0; si < this.strollers.length; si++) {
            const st = this.strollers[si];
            if (st.role !== 'rogue' || !(st.bustedTimer && st.bustedTimer > 0) || (st.rig.knockdownTimer ?? 0) > 0) continue;
            const d = Math.hypot(st.rig.root.position.x - po.x, st.rig.root.position.z - po.z);
            if (d < bestD) {
              bestD = d;
              po.targetRogueIdx = si;
            }
          }
        }
      }

      if (po.targetRiderIdx !== null) {
        const ir = this.illegalRiders[po.targetRiderIdx];
        if (!ir || ir.stoppedTimer > 0) {
          po.targetRiderIdx = null;
        } else {
          const dx = ir.x - po.x;
          const dz = ir.z - po.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.25) {
            ir.stoppedTimer = 9.5;
            po.targetRiderIdx = null;
            this.stats.policeStopsCount += 1;
            this.stats.score += 35;
            this.spawnBurst(ir.x, 1.4, ir.z, 0x38bdf8, 16);
            this.notifyChildrenEvent(ir.x, ir.z);
            if (this.isWithinAlertRange(ir.x, ir.z, 50) && this.npcBustAlertCooldown <= 0) {
              this.npcBustAlertCooldown = 8.0;
              parkAudio.playPoliceHalt();
              this.triggerCommentator(
                'WIENER POLIZEI STOP!! 🚨',
                `Officer halted an ${ir.label} nearby! (${this.stats.policeStopsCount} busts)`,
                'gem'
              );
            }
            this.emitStats();
          } else if (d > 38) {
            po.targetRiderIdx = null;
          } else {
            const runSpd = 7.4;
            po.x += (dx / d) * runSpd * delta;
            po.z += (dz / d) * runSpd * delta;
            po.yaw = Math.atan2(dx, dz);
            po.rig.root.position.set(po.x, 0, po.z);
            po.rig.root.rotation.y = po.yaw;
            po.phase += delta * runSpd * 3.2;
            animateCharacterLimbs(po.rig, runSpd, po.phase);
            po.rig.rightArm.rotation.x = -1.9;
            if (po.whistleCooldown <= 0 && this.isWithinAlertRange(po.x, po.z, 50)) {
              po.whistleCooldown = 7.5;
              parkAudio.playPoliceHalt();
            }
          }
        }
        continue;
      }

      if (po.targetRogueIdx !== null) {
        const st = this.strollers[po.targetRogueIdx];
        if (!st || !(st.bustedTimer && st.bustedTimer > 0) || (st.rig.knockdownTimer ?? 0) > 0) {
          po.targetRogueIdx = null;
        } else {
          const dx = st.rig.root.position.x - po.x;
          const dz = st.rig.root.position.z - po.z;
          const d = Math.hypot(dx, dz);
          if (d < 2.0) {
            st.bustedTimer = 0;
            po.targetRogueIdx = null;
            triggerNpcKnockdown(st.rig, dx || 1, dz || 1, 4.2, 1.15);
            this.stats.policeStopsCount += 1;
            this.stats.score += 40;
            this.spawnBurst(st.rig.root.position.x, 1.3, st.rig.root.position.z, 0x38bdf8, 16);
            this.notifyChildrenEvent(st.rig.root.position.x, st.rig.root.position.z);
            if (
              this.isWithinAlertRange(st.rig.root.position.x, st.rig.root.position.z, 50) &&
              this.npcBustAlertCooldown <= 0
            ) {
              this.npcBustAlertCooldown = 8.0;
              parkAudio.playPoliceHalt();
              this.triggerCommentator(
                'TROUBLEMAKER BUSTED!! 👮',
                'Wiener Polizei caught a park stone-thrower nearby!',
                'gem'
              );
            }
            this.emitStats();
          } else {
            const runSpd = 6.2;
            po.x += (dx / d) * runSpd * delta;
            po.z += (dz / d) * runSpd * delta;
            po.yaw = Math.atan2(dx, dz);
            po.rig.root.position.set(po.x, 0, po.z);
            po.rig.root.rotation.y = po.yaw;
            po.phase += delta * runSpd * 3.0;
            animateCharacterLimbs(po.rig, runSpd, po.phase);
            po.rig.rightArm.rotation.x = -1.8;
          }
        }
        continue;
      }

      // Standard police patrol
      const pp = po.patrolPts[po.patrolIdx];
      const pdx = pp.x - po.x;
      const pdz = pp.z - po.z;
      const pDist = Math.hypot(pdx, pdz);
      if (pDist < 1.2) {
        po.patrolIdx = (po.patrolIdx + 1) % po.patrolPts.length;
      } else {
        const pSpd = 2.0;
        po.x += (pdx / pDist) * pSpd * delta;
        po.z += (pdz / pDist) * pSpd * delta;
        po.yaw = Math.atan2(pdx, pdz);
        po.rig.root.position.set(po.x, 0, po.z);
        po.rig.root.rotation.y = po.yaw;
        po.phase += delta * pSpd * 3.0;
        animateCharacterLimbs(po.rig, pSpd, po.phase);
      }
    }

    // 1.5 Animate Unlocked Straßenfest Dancers, Stage Performers, Lights & Spatial Classical Audio
    if (this.stats.festivalUnlocked && this.festivalZoneGroup && this.festivalCenter) {
      for (const fd of this.festivalDancers) {
        fd.phase += delta * 6.2;
        fd.rig.root.position.y = Math.abs(Math.sin(fd.phase * 0.8)) * 0.16;
        animateCharacterLimbs(fd.rig, 0, fd.phase, { dancing: true });
      }
      if (this.festivalStageRig) {
        for (let mi = 0; mi < this.festivalStageRig.musicians.length; mi++) {
          const mr = this.festivalStageRig.musicians[mi];
          animateCharacterLimbs(mr, 0, elapsed * 5 + mi, { dancing: true });
        }
        for (let si = 0; si < this.festivalStageRig.spotlights.length; si++) {
          const sp = this.festivalStageRig.spotlights[si];
          sp.scale.setScalar(0.85 + Math.abs(Math.sin(elapsed * 4.5 + si)) * 0.55);
        }
      }
      if (this.festivalStageItem && !this.inputPaused && now - this.lastFestivalMusicCheck > 110) {
        this.lastFestivalMusicCheck = now;
        const dStage = Math.hypot(
          this.festivalStageItem.x - this.playerPos.x,
          this.festivalStageItem.z - this.playerPos.z
        );
        parkAudio.tickFestivalStageMusic(dStage, this.stats.stageTrack, now);
      }
    } else if (this.festivalEggRig) {
      this.festivalEggRig.orb.rotation.y = elapsed * 1.9;
      this.festivalEggRig.orb.position.y = 1.35 + Math.sin(elapsed * 3.2) * 0.14;
      this.festivalEggRig.halo.scale.setScalar(0.92 + Math.sin(elapsed * 4.0) * 0.14);
    }

    // 1a. Chasing Parkwacht Ranger AI & Heat Cooldown
    if (this.parkRanger) {
      if (this.parkRanger.cooldown > 0) {
        this.parkRanger.cooldown = Math.max(0, this.parkRanger.cooldown - delta);
      }
      if (this.parkRanger.active) {
        const r = this.parkRanger;
        const dx = this.playerPos.x - r.x;
        const dz = this.playerPos.z - r.z;
        const dist = Math.hypot(dx, dz);

        if (this.vehicleMode !== 'foot' || this.stats.insideDogZoneName || dist > 58) {
          this.rangerHeatVal = Math.max(0, this.rangerHeatVal - delta * 0.35);
          if (this.rangerHeatVal <= 0.05) {
            this.rangerHeatVal = 0;
            this.stats.rangerHeat = 0;
            r.active = false;
            r.rig.root.visible = false;
            this.callbacks.onGameToast('Shook off the Vienna Parkwacht! Heat cleared.', 'good');
            this.emitStats();
          }
        } else if (dist < 1.65) {
          // Caught! Funny €3 Vienna park fine (never below €0) & reset heat cleanly
          const fine = Math.min(3, this.stats.moneyEur);
          this.stats.moneyEur -= fine;
          this.rangerHeatVal = 0;
          this.stats.rangerHeat = 0;
          r.active = false;
          r.cooldown = 7.0;
          r.rig.root.visible = false;
          parkAudio.playRangerWhistle();
          parkAudio.playComedyHorn();
          this.emitStats();
          this.callbacks.onNpcDialogueChange?.({
            id: `ranger-catch-${Date.now()}`,
            speaker: 'Parkwacht Oberwachmeister',
            role: 'Vienna Park Patrol',
            text:
              fine > 0
                ? `"Erwischt!! No throwing stones at glass or tipping bins! That's a €${fine} park ticket — now behave yourself!"`
                : `"Erwischt!! Empty pockets? Take this stern warning and keep the park peaceful!"`,
            tone: 'angry',
          });
        } else {
          const chaseSpd = 6.2 + this.rangerHeatVal * 0.7;
          r.x += (dx / dist) * chaseSpd * delta;
          r.z += (dz / dist) * chaseSpd * delta;
          r.rig.root.position.set(r.x, 0, r.z);
          r.rig.root.rotation.y = Math.atan2(dx, dz);
          animateCharacterLimbs(r.rig, chaseSpd, elapsed * 14);
          if (now > r.nextWhistleAt) {
            r.nextWhistleAt = now + 4500;
            parkAudio.playRangerWhistle();
          }
        }
      } else if (this.rangerHeatVal > 0) {
        this.rangerHeatVal = Math.max(0, this.rangerHeatVal - delta * 0.12);
        const rounded = Math.round(this.rangerHeatVal);
        if (rounded !== this.stats.rangerHeat) {
          this.stats.rangerHeat = rounded;
          this.emitStats();
        }
      }
    }

    // 1b-props. Animate Interactive Trash Can Lids & Rolling/Bouncing Park Balls
    for (const tc of this.trashCans) {
      if (tc.cooldown > 0) tc.cooldown = Math.max(0, tc.cooldown - delta);
      if (tc.lidGroup && (tc.lidVy !== 0 || tc.lidY > 0.791)) {
        tc.lidVy -= 18 * delta;
        tc.lidY += tc.lidVy * delta;
        tc.lidGroup.rotation.x += tc.lidRotVel * delta;
        tc.lidGroup.rotation.z += tc.lidRotVel * 0.6 * delta;
        if (tc.lidY <= 0.79) {
          tc.lidY = 0.79;
          if (Math.abs(tc.lidVy) > 2.2) {
            tc.lidVy = Math.abs(tc.lidVy) * 0.35;
            tc.lidRotVel *= 0.45;
          } else {
            tc.lidVy = 0;
            tc.lidRotVel = 0;
            tc.lidGroup.rotation.set(0, 0, 0);
          }
        }
        tc.lidGroup.position.y = tc.lidY;
      }
    }
    for (const pb of this.parkBalls) {
      // Gentle player dribble nudge when jogging right onto a park ball
      const pDist = Math.hypot(pb.x - this.playerPos.x, pb.z - this.playerPos.z);
      if (pDist < 0.95 && pDist > 0.05 && Math.hypot(this.velocity.x, this.velocity.z) > 1.2) {
        pb.vx = ((pb.x - this.playerPos.x) / pDist) * 8.5 + this.velocity.x * 0.7;
        pb.vz = ((pb.z - this.playerPos.z) / pDist) * 8.5 + this.velocity.z * 0.7;
        pb.vy = Math.max(pb.vy, 2.2);
        parkAudio.playPlonk();
      }
      if (Math.abs(pb.vx) > 0.05 || Math.abs(pb.vz) > 0.05 || pb.y > 0.25) {
        pb.vy -= 16 * delta;
        pb.x += pb.vx * delta;
        pb.z += pb.vz * delta;
        pb.y += pb.vy * delta;
        pb.vx *= Math.max(0, 1 - delta * 1.15);
        pb.vz *= Math.max(0, 1 - delta * 1.15);
        pb.root.rotation.x += pb.vz * delta * 3.5;
        pb.root.rotation.z -= pb.vx * delta * 3.5;
        if (pb.y <= 0.24) {
          pb.y = 0.24;
          pb.vy = pb.vy < -1.8 ? -pb.vy * 0.56 : 0;
        }
        pb.root.position.set(pb.x, pb.y, pb.z);
      }
    }

    // 1b. Wild Forest Animals (Wildschwein, Reh, Bambi, Wolf), Traps & Wald-Grillplatz BBQ
    for (let i = 0; i < this.wildAnimals.length; i++) {
      const wa = this.wildAnimals[i];
      if (wa.state === 'respawning') {
        wa.stateTimer -= delta;
        if (wa.stateTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const r = 10 + Math.random() * 12;
          wa.x = wa.homeX + Math.cos(ang) * r;
          wa.z = wa.homeZ + Math.sin(ang) * r;
          wa.state = 'roam';
          wa.stateTimer = 3.0;
          wa.bodyGroup.rotation.set(0, 0, 0);
          wa.dizzyStars.visible = false;
          wa.root.visible = true;
          wa.root.position.set(wa.x, 0, wa.z);
        }
        continue;
      }

      if (wa.state === 'dizzy' || wa.state === 'trapped') {
        wa.stateTimer -= delta;
        wa.x += wa.vx * delta;
        wa.z += wa.vz * delta;
        wa.vx *= Math.max(0, 1 - delta * 4.5);
        wa.vz *= Math.max(0, 1 - delta * 4.5);
        wa.bodyGroup.rotation.z += delta * 14;
        wa.bodyGroup.position.y = Math.abs(Math.sin(elapsed * 14)) * 0.45;
        wa.dizzyStars.visible = true;
        wa.dizzyStars.rotation.y = elapsed * 6.5;
        wa.root.position.set(wa.x, 0, wa.z);
        if (wa.stateTimer <= 0) {
          wa.state = 'respawning';
          wa.stateTimer = 10.0;
          wa.root.visible = false;
          wa.dizzyStars.visible = false;
          wa.bodyGroup.rotation.set(0, 0, 0);
          wa.bodyGroup.position.y = 0;
          this.spawnBurst(wa.x, 0.7, wa.z, 0xfacc15, 10);
        }
        continue;
      }

      // Roaming in forest grove with cute species-specific hop / trot
      wa.stateTimer -= delta;
      const dx = wa.targetX - wa.x;
      const dz = wa.targetZ - wa.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.2 || wa.stateTimer <= 0) {
        const ang = Math.random() * Math.PI * 2;
        const r = 6 + Math.random() * 14;
        wa.targetX = wa.homeX + Math.cos(ang) * r;
        wa.targetZ = wa.homeZ + Math.sin(ang) * r;
        wa.stateTimer = 2.8 + Math.random() * 3.5;
      } else {
        wa.x += (dx / dist) * wa.speed * delta;
        wa.z += (dz / dist) * wa.speed * delta;
        wa.yaw = Math.atan2(dx, dz);
        wa.phase += delta * wa.speed * 3.6;
      }

      const hop =
        wa.kind === 'bambi' || wa.kind === 'deer'
          ? Math.abs(Math.sin(wa.phase * 0.7)) * 0.34
          : Math.abs(Math.sin(wa.phase)) * 0.1;
      wa.root.position.set(wa.x, hop, wa.z);
      wa.root.rotation.y = wa.yaw;
      wa.headGroup.rotation.x = Math.sin(elapsed * 3.5 + i) * 0.12;
      wa.tailGroup.rotation.y = Math.sin(elapsed * 9 + i) * 0.35;
      for (let li = 0; li < wa.legs.length; li++) {
        wa.legs[li].rotation.x = Math.sin(wa.phase + (li % 2) * Math.PI) * 0.55;
      }

      // Check armed spring traps!
      for (const trap of this.springTraps) {
        if (!trap.armed) continue;
        if (Math.hypot(wa.x - trap.x, wa.z - trap.z) < 2.35) {
          trap.armed = false;
          trap.sprungTimer = 3.2;
          trap.jawLeft.rotation.z = Math.PI * 0.45;
          trap.jawRight.rotation.z = -Math.PI * 0.45;
          trap.cageNet.visible = true;
          parkAudio.playTrapSnap();
          wa.x = trap.x;
          wa.z = trap.z;
          this.bagWildAnimal(wa, 0, 0, 'trap');
          wa.state = 'trapped';
          wa.stateTimer = 2.0;
          break;
        }
      }
    }

    // Update sprung spring traps & recycle them back into player's trap pocket
    for (let ti = this.springTraps.length - 1; ti >= 0; ti--) {
      const trap = this.springTraps[ti];
      if (trap.armed) {
        trap.root.rotation.y = Math.sin(elapsed * 2 + ti) * 0.05;
        continue;
      }
      trap.sprungTimer -= delta;
      trap.cageNet.rotation.y += delta * 6;
      trap.root.scale.y = 1 + Math.abs(Math.sin(elapsed * 16)) * 0.16;
      if (trap.sprungTimer <= 0) {
        this.worldGroup.remove(trap.root);
        trap.root.traverse((o: any) => {
          o.geometry?.dispose?.();
          o.material?.dispose?.();
        });
        this.springTraps.splice(ti, 1);
        this.stats.trapsAvailable = Math.min(4, this.stats.trapsAvailable + 1);
        this.stats.trapsActive = this.springTraps.length;
        this.emitStats();
      }
    }

    // Animate Wald-Grillplatz BBQ rotisserie, sizzling flame & floating smoke rings
    if (this.huntingRig) {
      const isSizzling = this.huntingRig.sizzleTimer > 0;
      if (isSizzling) {
        this.huntingRig.sizzleTimer = Math.max(0, this.huntingRig.sizzleTimer - delta);
      }
      this.huntingRig.rotisseriePivot.rotation.x += delta * (isSizzling ? 8.5 : 1.8);
      this.huntingRig.emberMat.emissiveIntensity =
        (isSizzling ? 2.4 : 1.1) + Math.sin(elapsed * 10) * 0.35;
      this.huntingRig.flameCone.scale.set(
        isSizzling ? 1.45 : 0.85,
        (isSizzling ? 1.7 : 0.9) + Math.sin(elapsed * 16) * 0.25,
        isSizzling ? 1.45 : 0.85
      );
      for (let pi = 0; pi < this.huntingRig.smokePuffs.length; pi++) {
        const puff = this.huntingRig.smokePuffs[pi];
        const cycle = (elapsed * (isSizzling ? 0.95 : 0.42) + pi * 0.25) % 1;
        puff.position.y = 1.65 + cycle * 2.1;
        puff.scale.setScalar((0.7 + cycle * 1.1) * (isSizzling ? 1.45 : 0.9));
      }
    }

    // 2. Sport-playing NPCs (also support slapstick knockdowns!)
    for (const c of this.sportClusters) {
      const ko0 = tickNpcKnockdown(c.npcs[0], delta, elapsed, true);
      const ko1 = tickNpcKnockdown(c.npcs[1], delta, elapsed, true);
      if (ko0 && ko1) continue;
      const t = elapsed * 2.5 + c.phase;
      const s = c.spot;
      if (s.primaryActivity === 'tabletennis') {
        const ping = Math.sin(t * 2.4);
        c.ball.position.set(s.x + ping * 1.15, 0.85 + Math.abs(Math.cos(t * 2.4)) * 0.28, s.z);
        if (!ko0) c.npcs[0].rightArm.rotation.x = -0.6 + Math.max(0, -ping) * 0.9;
        if (!ko1) c.npcs[1].rightArm.rotation.x = -0.6 + Math.max(0, ping) * 0.9;
      } else if (s.primaryActivity === 'basketball') {
        const cycle = (t * 0.55) % 1;
        const arcY = 1.2 + Math.sin(cycle * Math.PI) * 2.6;
        c.ball.position.set(
          THREE.MathUtils.lerp(s.x - 1.1, s.x, cycle),
          arcY,
          THREE.MathUtils.lerp(s.z + 0.6, s.z - 2.9, cycle)
        );
        if (!ko0) c.npcs[0].rightArm.rotation.x = cycle < 0.35 ? -2.2 : -0.4;
      } else if (s.primaryActivity === 'football') {
        const cycle = (t * 0.6) % 1;
        c.ball.position.set(
          s.x + Math.sin(t) * 0.8,
          0.16 + Math.sin(cycle * Math.PI) * 1.1,
          THREE.MathUtils.lerp(s.z + 1.2, s.z - 3.3, cycle)
        );
        if (!ko1) c.npcs[1].rightLeg.rotation.x = cycle < 0.2 ? -0.9 : 0;
        if (!ko0) c.npcs[0].root.position.x = s.x + Math.sin(t * 1.3) * 1.1;
      } else {
        c.ball.position.set(
          s.x + Math.sin(t * 1.5) * 1.8,
          1.2 + Math.abs(Math.cos(t * 1.5)) * 1.4,
          s.z
        );
        if (!ko0) c.npcs[0].rightArm.rotation.x = -1.2 + Math.sin(t * 3) * 0.5;
        if (!ko1) c.npcs[1].rightArm.rotation.x = -1.2 - Math.sin(t * 3) * 0.5;
      }
    }

    // 2b. Animate bench street musicians & spatial public-domain melodies
    let closestMusician: StreetMusicianRig | null = null;
    let closestMusicianDist = Infinity;
    for (let i = 0; i < this.musicianRigs.length; i++) {
      const m = this.musicianRigs[i];
      if (m.musician.instrument === 'violin') {
        m.character.rightArm.rotation.x = -1.1 + Math.sin(elapsed * 5.4 + i) * 0.35;
        m.instrumentGroup.rotation.z = Math.sin(elapsed * 5.4 + i) * 0.08;
      } else if (m.musician.instrument === 'guitar') {
        m.character.rightArm.rotation.x = -0.95 + Math.sin(elapsed * 7.2 + i) * 0.25;
      } else {
        m.instrumentGroup.scale.x = 1.0 + Math.sin(elapsed * 4.5 + i) * 0.22;
        m.character.leftArm.rotation.x = -0.9;
        m.character.rightArm.rotation.x = -0.9;
      }
      for (let ni = 0; ni < m.noteMotes.length; ni++) {
        const nm = m.noteMotes[ni];
        nm.position.y = 1.85 + ((elapsed * 0.7 + ni * 0.33) % 1) * 0.85;
        nm.rotation.y = elapsed * 2.2 + ni;
      }
      m.signMesh.lookAt(this.camera.position.x, m.signMesh.position.y, this.camera.position.z);

      const d = Math.hypot(
        m.musician.x - this.playerPos.x,
        m.musician.z - this.playerPos.z
      );
      if (d < closestMusicianDist) {
        closestMusicianDist = d;
        closestMusician = m;
      }
    }
    if (
      closestMusician &&
      closestMusicianDist < 36 &&
      !this.inputPaused &&
      now - this.lastBuskerSoundCheck > 140
    ) {
      this.lastBuskerSoundCheck = now;
      parkAudio.tickBuskerMelody(
        closestMusicianDist,
        closestMusician.musician.instrument,
        now,
        this.stats.musicianDuetsUnlocked
      );
    }

    // 2c. Contextual NPC Questions & Viennese Trash-Talk Prompts
    if (
      !this.inputPaused &&
      !this.miniGame?.active &&
      this.vehicleMode === 'foot' &&
      now - this.lastNpcTalkCheck > 700
    ) {
      this.lastNpcTalkCheck = now;
      const canTrigger = (key: string) =>
        now - (this.shownDialogueIds.get(key) ?? -999999) > 35000;

      let triggered = false;
      for (const st of this.activityStations) {
        if (st.kind !== 'chess') continue;
        const d = Math.hypot(st.x - this.playerPos.x, st.z - this.playerPos.z);
        if (d < 7.2 && canTrigger(`station-${st.id}`)) {
          this.shownDialogueIds.set(`station-${st.id}`, now);
          this.callbacks.onNpcDialogueChange?.({
            id: `station-${st.id}`,
            speaker: 'Grandmaster Leopold',
            role: 'Park Chess Master',
            text: '"Servus! Fancy a sharp game of Schach under the trees? Let us see if your opening holds!"',
            tone: 'challenge',
            actionLabel: 'Play Chess',
            actionKind: 'chess',
          });
          triggered = true;
          break;
        }
      }

      if (!triggered) {
        for (const c of this.sportClusters) {
          const d = Math.hypot(c.spot.x - this.playerPos.x, c.spot.z - this.playerPos.z);
          if (d < 7.5 && canTrigger(`sport-${c.spot.id}`)) {
            this.shownDialogueIds.set(`sport-${c.spot.id}`, now);
            const isBball = c.spot.primaryActivity === 'basketball';
            const isTT = c.spot.primaryActivity === 'tabletennis';
            const isFoot = c.spot.primaryActivity === 'football';
            this.callbacks.onNpcDialogueChange?.({
              id: `sport-${c.spot.id}`,
              speaker: isBball
                ? 'Court Shooter Maxi'
                : isTT
                ? 'Ping-Pong Lukas'
                : isFoot
                ? 'Striker Stefan'
                : 'Street Workout Hana',
              role: c.spot.name,
              text: isBball
                ? '"Think you got range? 5 racks, 15 threes — bet you cannot break 10 points on my rim!"'
                : isTT
                ? '"My topspin loop is unbeaten in this Grätzl! Grab a paddle if you dare!"'
                : isFoot
                ? '"Keeper is locked in — let us see if you can tuck a penalty inside the post!"'
                : '"Warming up or just strolling? Jump in and rep a set with us!"',
              tone: 'challenge',
              actionLabel: isBball
                ? 'Start 3-Pt Contest'
                : isTT
                ? 'Play Table Tennis'
                : isFoot
                ? 'Take Penalty Shot'
                : 'Join Workout',
              actionKind: 'sport',
              targetId: c.spot.id,
            });
            triggered = true;
            break;
          }
        }
      }

      if (!triggered && closestMusician && closestMusicianDist < 6.4) {
        const key = `busker-${closestMusician.musician.id}`;
        if (canTrigger(key)) {
          this.shownDialogueIds.set(key, now);
          const m = closestMusician.musician;
          this.callbacks.onNpcDialogueChange?.({
            id: key,
            speaker: m.name,
            role: `${m.pieceTitle} · ${m.composer}`,
            text: `"Grüß Gott! Playing '${m.pieceTitle}' live on the bench. Toss €2 into the case if you like the tune!"`,
            tone: 'friendly',
            actionLabel: `Tip €2 (€${this.stats.moneyEur})`,
            actionKind: 'tip',
            targetId: m.id,
          });
        }
      }
    }

    // 3. Hundezone Dogs & Polygon Attack Check
    let activeZoneName: string | null = null;
    if (this.currentData) {
      for (const dz of this.currentData.dogZones) {
        if (isPointInDogZone(this.playerPos.x, this.playerPos.z, dz)) {
          activeZoneName = dz.name;
          break;
        }
      }
    }

    const prevZone = this.stats.insideDogZoneName;
    if (activeZoneName && !prevZone) {
      parkAudio.playBark();
      this.callbacks.onGameToast(
        `Inside ${activeZoneName} Hundezone! Dogs are chasing you — Sprint (Shift) or Toss Treat (T)!`,
        'warn'
      );
    }

    // Hundezone guard dogs also chase & bite rogue / trespassing NPCs who enter!
    if (this.rogueDogBiteCooldown > 0) {
      this.rogueDogBiteCooldown = Math.max(0, this.rogueDogBiteCooldown - delta);
    }

    let chasingCount = 0;
    for (const d of this.dogs) {
      const calmed = now < d.calmedUntil;
      const shouldChasePlayer = !calmed && activeZoneName === d.zone.name && !this.miniGame?.active;

      let trespasserNpc: StrollingNpc | null = null;
      if (!calmed && !shouldChasePlayer) {
        for (const s of this.strollers) {
          if ((s.rig.knockdownTimer ?? 0) > 0) continue;
          if (isPointInDogZone(s.rig.root.position.x, s.rig.root.position.z, d.zone)) {
            trespasserNpc = s;
            break;
          }
        }
      }

      if (shouldChasePlayer) {
        chasingCount++;
        if (!d.chasing && now - d.lastBarkTime > 2500) {
          parkAudio.playBark();
          d.lastBarkTime = now;
        }
        d.chasing = true;
        const dx = this.playerPos.x - d.x;
        const dz = this.playerPos.z - d.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          const chaseSpeed = 8.4;
          d.x += (dx / dist) * chaseSpeed * delta;
          d.z += (dz / dist) * chaseSpeed * delta;
          d.root.rotation.y = Math.atan2(dx, dz);
        }
        // Bite damage on contact
        if (dist < 1.65 && now - this.lastDogBiteTime > 1250) {
          this.lastDogBiteTime = now;
          this.stats.hp = Math.max(0, this.stats.hp - 12);
          parkAudio.playHurt();
          this.spawnBurst(this.playerPos.x, 0.8, this.playerPos.z, 0xef4444, 10);

          if (this.stats.hp <= 0) {
            this.stats.hp = 100;
            this.stats.stamina = 100;
            this.playerPos.set(0, 0, 14);
            this.callbacks.onGameToast(
              'Chased out by the Hundezone pack! Respawned safely at the park bench.',
              'warn'
            );
          } else {
            this.callbacks.onGameToast(`Dog bite! -12 HP (${this.stats.hp} HP left)`, 'warn');
          }
          this.emitStats();
        }
        d.phase += delta * 18;
      } else if (trespasserNpc) {
        if (!d.chasing && now - d.lastBarkTime > 3800 && this.isWithinAlertRange(d.x, d.z, 50)) {
          parkAudio.playBark();
          d.lastBarkTime = now;
        }
        d.chasing = true;
        const tx = trespasserNpc.rig.root.position.x;
        const tz = trespasserNpc.rig.root.position.z;
        const dx = tx - d.x;
        const dz = tz - d.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.9) {
          const chaseSpeed = 7.8;
          d.x += (dx / dist) * chaseSpeed * delta;
          d.z += (dz / dist) * chaseSpeed * delta;
          d.root.rotation.y = Math.atan2(dx, dz);
        }
        if (dist < 1.6 && this.rogueDogBiteCooldown <= 0) {
          this.rogueDogBiteCooldown = 8.0;
          triggerNpcKnockdown(trespasserNpc.rig, dx || 1, dz || 1, 4.4, 1.35);
          this.spawnBurst(tx, 1.0, tz, 0xef4444, 16);
          this.notifyChildrenEvent(tx, tz);
          this.stats.score += 30;
          if (this.isWithinAlertRange(tx, tz, 50)) {
            parkAudio.playBark();
            this.triggerCommentator(
              'WUFF!! DOG BIT TRESPASSER!! 🐕',
              'Guard dog bit a rogue visitor inside the Hundezone! Kids sprint over laughing!',
              'chaos'
            );
          }
          this.emitStats();
        }
        d.phase += delta * 17;
      } else {
        d.chasing = false;
        const dx = d.patrolTargetX - d.x;
        const dz = d.patrolTargetZ - d.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          const ang = Math.random() * Math.PI * 2;
          d.patrolTargetX = d.zone.centroid.x + Math.cos(ang) * 6;
          d.patrolTargetZ = d.zone.centroid.z + Math.sin(ang) * 6;
        } else {
          const pSpeed = calmed ? 1.2 : 2.6;
          d.x += (dx / dist) * pSpeed * delta;
          d.z += (dz / dist) * pSpeed * delta;
          d.root.rotation.y = Math.atan2(dx, dz);
        }
        d.phase += delta * 7;
      }

      d.root.position.set(d.x, 0, d.z);
      d.tail.rotation.z = Math.sin(elapsed * (d.chasing ? 18 : 8)) * 0.45;
      for (let li = 0; li < d.legs.length; li++) {
        d.legs[li].rotation.x = Math.sin(d.phase + (li % 2) * Math.PI) * 0.55;
      }
    }

    if (activeZoneName !== this.stats.insideDogZoneName || chasingCount !== this.stats.dogsChasing) {
      this.stats.insideDogZoneName = activeZoneName;
      this.stats.dogsChasing = chasingCount;
      this.emitStats();
    }
  }

  private updateEffectsAndMiniGame(delta: number, elapsed: number) {
    const now = performance.now();

    // Tick active Picnic Buff countdown
    if (this.stats.activeBuff) {
      this.stats.activeBuff.remainingSec = Math.max(0, this.stats.activeBuff.remainingSec - delta);
      if (this.stats.activeBuff.remainingSec <= 0) {
        const finished = this.stats.activeBuff.label;
        this.stats.activeBuff = null;
        this.emitStats();
        this.callbacks.onGameToast(`${finished} wore off!`, 'info');
      }
    }

    // Animate Rain Streaks around camera when weather === 'rain'
    if (this.weather === 'rain' && this.rainInstMesh && this.rainInstMesh.visible && this.rainDrops) {
      const cx = this.camera.position.x;
      const cz = this.camera.position.z;
      const count = this.rainDrops.length / 4;
      for (let i = 0; i < count; i++) {
        const idx = i * 4;
        let rx = this.rainDrops[idx];
        let ry = this.rainDrops[idx + 1] - this.rainDrops[idx + 3] * delta;
        let rz = this.rainDrops[idx + 2];
        if (ry < 0) {
          ry = 18 + Math.random() * 5;
          rx = (Math.random() - 0.5) * 44;
          rz = (Math.random() - 0.5) * 44;
          this.rainDrops[idx] = rx;
          this.rainDrops[idx + 2] = rz;
        }
        this.rainDrops[idx + 1] = ry;
        _rainDummy.position.set(cx + rx, ry, cz + rz);
        _rainDummy.rotation.set(0.08, 0, 0.06);
        _rainDummy.updateMatrix();
        this.rainInstMesh.setMatrixAt(i, _rainDummy.matrix);
      }
      this.rainInstMesh.instanceMatrix.needsUpdate = true;
    }

    // Update burning poisonous trees
    for (let i = this.activeFires.length - 1; i >= 0; i--) {
      const fire = this.activeFires[i];
      const age = now - fire.startedAt;
      fire.flames.forEach((f, idx) => {
        f.scale.y = 0.8 + Math.sin(elapsed * 20 + idx) * 0.35;
        f.rotation.y += delta * 3;
      });
      if (Math.random() < 0.35) {
        this.spawnBurst(fire.tree.x, 2.2, fire.tree.z, 0xf97316, 1);
      }
      if (age >= fire.duration) {
        this.fxGroup.remove(fire.group);
        fire.group.traverse((o: any) => {
          o.geometry?.dispose?.();
          o.material?.dispose?.();
        });
        this.removeTreeFromScene(fire.tree);
        this.spawnBurst(fire.tree.x, 1.5, fire.tree.z, 0x334155, 16);
        this.stats.clearedPoisonCount += 1;
        this.stats.score += 150;
        this.emitStats();
        this.callbacks.onGameToast(
          `Burned toxic ${fire.tree.germanName}! (+150 pts)`,
          'good'
        );
        this.activeFires.splice(i, 1);
      }
    }

    // Update burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.life += delta;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.vy -= 9.8 * delta;
      p.mesh.position.x += p.vx * delta;
      p.mesh.position.y = Math.max(0.05, p.mesh.position.y + p.vy * delta);
      p.mesh.position.z += p.vz * delta;
      const s = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(s);
    }

    // Update flying shattered glass shards
    for (let i = this.glassShards.length - 1; i >= 0; i--) {
      const sh = this.glassShards[i];
      sh.life += delta;
      if (sh.life >= sh.maxLife) {
        this.fxGroup.remove(sh.mesh);
        sh.mesh.geometry.dispose();
        this.glassShards.splice(i, 1);
        continue;
      }
      sh.vy -= 14.5 * delta;
      sh.mesh.position.x += sh.vx * delta;
      sh.mesh.position.y = Math.max(0.03, sh.mesh.position.y + sh.vy * delta);
      sh.mesh.position.z += sh.vz * delta;
      sh.mesh.rotation.x += sh.rx * delta;
      sh.mesh.rotation.y += sh.ry * delta;
      if (sh.mesh.position.y <= 0.04) {
        sh.vx *= 0.6;
        sh.vz *= 0.6;
        sh.vy = Math.abs(sh.vy) * 0.25;
      }
    }

    // Update interactive sport mini-game meter, shot clock & flying ball
    if (this.miniGame && this.miniGame.active) {
      let broadcast = false;
      if (this.miniGame.kind === 'basketball' && this.miniGame.shootoutTimeLeft !== undefined) {
        this.miniGame.shootoutTimeLeft = Math.max(0, this.miniGame.shootoutTimeLeft - delta);
        if (this.miniGame.shootoutTimeLeft <= 0) {
          this.finishBasketballShootout('Buzzer sounded!');
          return;
        }
      }
      if (this.miniGame.waitingInput) {
        const speed =
          this.miniGame.kind === 'basketball' && (this.miniGame.shootoutRack ?? 1) >= 4
            ? 4.15
            : 3.6;
        this.miniGame.meterValue = (Math.sin(elapsed * speed) + 1) * 0.5;
        if (now - this.lastMiniGameBroadcast > 45) {
          broadcast = true;
        }
      }
      if (broadcast) {
        this.lastMiniGameBroadcast = now;
        this.callbacks.onMiniGameChange({ ...this.miniGame });
      }
      if (this.miniGameShotAnim > 0 && this.miniGameBall && this.miniGameSpot) {
        this.miniGameShotAnim = Math.max(0, this.miniGameShotAnim - delta);
        const p = 1 - this.miniGameShotAnim / 0.55;
        const targetX = this.miniGameSpot.x;
        const targetZ =
          this.miniGameSpot.z - (this.miniGame.kind === 'tabletennis' ? 0 : 2.9);
        this.miniGameBall.position.set(
          THREE.MathUtils.lerp(this.playerPos.x, targetX, p),
          0.95 + Math.sin(p * Math.PI) * (this.miniGameShotHit ? 2.65 : 1.55),
          THREE.MathUtils.lerp(this.playerPos.z, targetZ, p)
        );
      }
    }
  }

  private updateVehiclesAndTokens(delta: number, elapsed: number) {
    const now = performance.now();

    // Animate spinning Hidden Gem crystals
    for (let i = 0; i < this.rotatingPropMeshes.length; i++) {
      const m = this.rotatingPropMeshes[i];
      m.rotation.y = elapsed * 2.0 + i;
      m.position.y = 1.92 + Math.sin(elapsed * 2.6 + i) * 0.14;
    }

    // Animate spinning collectible tokens & golden park acorns
    for (let i = 0; i < this.tramTokens.length; i++) {
      const tk = this.tramTokens[i];
      if (!tk.collected) {
        tk.mesh.rotation.y = elapsed * 2.4 + i;
        tk.mesh.position.y = 1.65 + Math.sin(elapsed * 3.0 + i) * 0.18;
      }
    }
    for (let i = 0; i < this.boatTokens.length; i++) {
      const tk = this.boatTokens[i];
      if (!tk.collected) {
        tk.mesh.rotation.y = elapsed * 2.4 + i;
        tk.mesh.position.y = 1.05 + Math.sin(elapsed * 3.2 + i) * 0.16;
      }
    }
    for (let i = 0; i < this.acornPickups.length; i++) {
      const ac = this.acornPickups[i];
      if (ac.collected) continue;
      ac.mesh.rotation.y = elapsed * 2.1 + i;
      ac.mesh.position.y = 0.72 + Math.sin(elapsed * 2.8 + i) * 0.16;
      if (Math.hypot(ac.x - this.playerPos.x, ac.z - this.playerPos.z) < 3.2) {
        ac.collected = true;
        ac.mesh.visible = false;
        this.stats.acornsCollected += 1;
        this.stats.score += 50;
        const bonusCoin = this.stats.acornsCollected % 2 === 0;
        if (bonusCoin) this.stats.moneyEur += 1;
        const bonusTreat = this.stats.acornsCollected % 3 === 0;
        if (bonusTreat) this.stats.treats += 1;
        this.spawnBurst(ac.x, 0.9, ac.z, 0xfacc15, 14);
        if (this.stats.acornsCollected >= this.stats.totalAcorns) {
          this.stats.score += 200;
          this.stats.moneyEur += 3;
          parkAudio.playArcadeWin();
          this.callbacks.onGameToast(
            `All ${this.stats.totalAcorns} Golden Acorns found! (+200 Master Forager Bonus & +€3)`,
            'good'
          );
        } else {
          parkAudio.playTokenPickup();
          this.callbacks.onGameToast(
            `Golden Acorn ${this.stats.acornsCollected}/${this.stats.totalAcorns}! (+50 pts${
              bonusCoin ? ', +€1' : ''
            }${bonusTreat ? ', +1 Dog Treat!' : ''})`,
            'good'
          );
        }
        this.emitStats();
      }
    }

    // Auto-discover hidden secret stations when walking close
    for (let i = 0; i < this.activityStations.length; i++) {
      const st = this.activityStations[i];
      if (
        st.isHidden &&
        !this.discoveredSecretIds.has(st.id) &&
        Math.hypot(st.x - this.playerPos.x, st.z - this.playerPos.z) < 7.5
      ) {
        this.markSecretDiscovered(st);
      }
    }

    // Subtle boat bob on water when docked
    if (this.boatRig && this.vehicleMode !== 'boat') {
      this.boatRig.root.position.y = 0.1 + Math.sin(elapsed * 2.2) * 0.04;
      this.boatRig.root.rotation.z = Math.sin(elapsed * 1.7) * 0.025;
    }

    // Autonomous or player-driven Wiener Straßenbahn
    if (this.tramCurve && this.tramRig) {
      const totalLen = this.tramCurve.getLength();
      if (this.vehicleMode === 'tram') {
        const throttle =
          (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
          this.touchMoveVec.z;
        const targetSpd = throttle * 16.5;
        this.tramSpeed = THREE.MathUtils.damp(this.tramSpeed, targetSpd, 4.5, delta);
      } else {
        // Gentle city streetcar cruising along perimeter
        this.tramSpeed = 4.2;
      }

      this.tramProgress = (this.tramProgress + (this.tramSpeed * delta) / totalLen + 1) % 1;
      this.tramCurve.getPointAt(this.tramProgress, _splinePos);
      this.tramCurve.getTangentAt(this.tramProgress, _splineTan);
      this.tramRig.root.position.copy(_splinePos);
      this.tramRig.root.rotation.y = Math.atan2(_splineTan.x, _splineTan.z);

      const wheelSpin = (this.tramSpeed * delta) / 0.32;
      for (const w of this.tramRig.wheels) {
        w.rotation.x += wheelSpin;
      }

      if (this.vehicleMode === 'tram') {
        this.playerPos.set(_splinePos.x, 1.4, _splinePos.z);
        for (const tk of this.tramTokens) {
          if (!tk.collected && Math.hypot(tk.x - _splinePos.x, tk.z - _splinePos.z) < 4.5) {
            tk.collected = true;
            tk.mesh.visible = false;
            parkAudio.playTokenPickup();
            this.stats.score += 35;
            this.spawnBurst(tk.x, 2.0, tk.z, 0xfbbf24, 12);
            const done = this.tramTokens.every((t) => t.collected);
            if (done) {
              this.stats.score += 150;
              this.stats.treats += 1;
              parkAudio.playArcadeWin();
              this.callbacks.onGameToast('All 10 Tram Tokens collected! (+150 Bonus & +1 Treat)', 'good');
            } else {
              this.callbacks.onGameToast('Tram Token collected! (+35 pts)', 'good');
            }
            this.emitStats();
          }
        }
      }
    }

    // Player-driven River Boat
    if (this.boatRig && this.vehicleMode === 'boat') {
      const throttle =
        (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
        (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
        this.touchMoveVec.z;
      const steer =
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
        (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
        this.touchMoveVec.x;

      this.boatYaw += steer * 1.9 * delta;
      this.boatSpeed = THREE.MathUtils.damp(this.boatSpeed, throttle * 7.8, 3.8, delta);

      this.boatPos.x += Math.sin(this.boatYaw) * this.boatSpeed * delta;
      this.boatPos.z += Math.cos(this.boatYaw) * this.boatSpeed * delta;

      // Clamp cleanly inside water river channel
      this.boatPos.x = THREE.MathUtils.clamp(
        this.boatPos.x,
        this.boatBounds.cx - this.boatBounds.halfW + 2.2,
        this.boatBounds.cx + this.boatBounds.halfW - 2.2
      );
      this.boatPos.z = THREE.MathUtils.clamp(
        this.boatPos.z,
        this.boatBounds.cz - this.boatBounds.halfD + 1.8,
        this.boatBounds.cz + this.boatBounds.halfD - 1.8
      );

      this.boatRig.root.position.set(
        this.boatPos.x,
        0.1 + Math.sin(elapsed * 3.0) * 0.04,
        this.boatPos.z
      );
      this.boatRig.root.rotation.y = this.boatYaw;
      this.boatRig.root.rotation.z = steer * 0.08;

      if (Math.abs(this.boatSpeed) > 0.4) {
        this.boatOarPhase += delta * (3.5 + Math.abs(this.boatSpeed) * 0.8);
        this.boatRig.leftOar.rotation.y = Math.sin(this.boatOarPhase) * 0.55;
        this.boatRig.rightOar.rotation.y = -Math.sin(this.boatOarPhase) * 0.55;
        this.boatRig.leftOar.rotation.x = Math.cos(this.boatOarPhase) * 0.22;
        this.boatRig.rightOar.rotation.x = Math.cos(this.boatOarPhase) * 0.22;
        if (now - this.lastPaddleSfxTime > 950) {
          this.lastPaddleSfxTime = now;
          parkAudio.playPaddle();
        }
      }

      this.playerPos.set(
        this.boatPos.x - Math.sin(this.boatYaw) * 0.85,
        0.38,
        this.boatPos.z - Math.cos(this.boatYaw) * 0.85
      );
      this.playerFacingYaw = this.boatYaw;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.boatYaw;

      for (const tk of this.boatTokens) {
        if (!tk.collected && Math.hypot(tk.x - this.boatPos.x, tk.z - this.boatPos.z) < 2.9) {
          tk.collected = true;
          tk.mesh.visible = false;
          parkAudio.playTokenPickup();
          this.stats.score += 40;
          this.spawnBurst(tk.x, 1.3, tk.z, 0x38bdf8, 12);
          const done = this.boatTokens.every((t) => t.collected);
          if (done) {
            this.stats.score += 140;
            this.stats.treats += 1;
            parkAudio.playArcadeWin();
            this.callbacks.onGameToast('Collected every River Star! (+140 Bonus & +1 Treat)', 'good');
          } else {
            this.callbacks.onGameToast('River Star collected! (+40 pts)', 'good');
          }
          this.emitStats();
        }
      }
    }

    // Player-driven Street City Bike / E-Scooter
    if ((this.vehicleMode === 'bike' || this.vehicleMode === 'scooter') && this.activeVehicle) {
      const throttle =
        (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
        (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
        this.touchMoveVec.z;
      const steer =
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
        (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
        this.touchMoveVec.x;

      const maxSpd = this.vehicleMode === 'bike' ? 7.8 : 6.6;
      this.activeVehicle.speed = THREE.MathUtils.damp(
        this.activeVehicle.speed,
        throttle * maxSpd,
        5.0,
        delta
      );
      const turnDir = this.activeVehicle.speed < -0.5 ? -1 : 1;
      const steerFactor = Math.abs(this.activeVehicle.speed) > 0.25 ? 1.0 : 0.45;
      this.activeVehicle.item.yaw += steer * 2.35 * steerFactor * turnDir * delta;

      const prevX = this.activeVehicle.item.x;
      const prevZ = this.activeVehicle.item.z;
      let nx = prevX + Math.sin(this.activeVehicle.item.yaw) * this.activeVehicle.speed * delta;
      let nz = prevZ + Math.cos(this.activeVehicle.item.yaw) * this.activeVehicle.speed * delta;

      const maxR = (this.currentData?.radiusMeters ?? 420) + 50;
      const rDist = Math.hypot(nx, nz);
      if (rDist > maxR) {
        nx *= maxR / rDist;
        nz *= maxR / rDist;
        this.activeVehicle.speed *= 0.4;
      }

      this.activeVehicle.item.x = nx;
      this.activeVehicle.item.z = nz;
      this.activeVehicle.rig.root.position.set(nx, 0, nz);
      this.activeVehicle.rig.root.rotation.y = this.activeVehicle.item.yaw;
      this.activeVehicle.rig.root.rotation.z = -steer * 0.14;
      this.activeVehicle.rig.handleGroup.rotation.y = steer * 0.38;

      const wheelRadius = this.vehicleMode === 'bike' ? 0.34 : 0.14;
      const dWheel = (this.activeVehicle.speed * delta) / wheelRadius;
      this.activeVehicle.rig.frontWheel.rotation.x += dWheel;
      this.activeVehicle.rig.rearWheel.rotation.x += dWheel;

      const stepDelta = Math.hypot(nx - prevX, nz - prevZ);
      if (stepDelta > 0.005) {
        this.pendingWorkoutMeters += stepDelta * 0.4;
        this.pendingWorkoutSeconds += delta;
      }

      this.playerPos.set(nx, this.vehicleMode === 'bike' ? 0.28 : 0.22, nz);
      this.playerFacingYaw = this.activeVehicle.item.yaw;
      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerFacingYaw;
      this.playerRig.leftArm.rotation.x = -0.85;
      this.playerRig.rightArm.rotation.x = -0.85;
      if (this.vehicleMode === 'bike') {
        const pedal = Math.sin(elapsed * Math.max(1.5, Math.abs(this.activeVehicle.speed) * 1.4));
        this.playerRig.leftLeg.rotation.x = -0.55 + pedal * 0.35;
        this.playerRig.rightLeg.rotation.x = -0.55 - pedal * 0.35;
      } else {
        this.playerRig.leftLeg.rotation.x = 0.1;
        this.playerRig.rightLeg.rotation.x = -0.15;
      }
    }

    if (this.vehicleMode !== 'foot' && now - this.lastVehicleBroadcast > 140) {
      this.lastVehicleBroadcast = now;
      this.emitVehicleState();
    }
  }

  private updateCameraAndMovement(delta: number) {
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 18, delta);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 18, delta);

    // Arrest patrol car ride -> cinematic third-person chase behind police car, all controls locked
    if (
      this.policeCarState.phase === 'boarding' ||
      this.policeCarState.phase === 'driving_to_station'
    ) {
      this.velocity.set(0, 0, 0);
      const carYaw = this.policeCarState.yaw;
      const viewYaw = carYaw + Math.PI;
      const camDist = 9.2;
      this.camera.position.set(
        this.policeCarState.x + Math.sin(viewYaw) * camDist,
        3.9,
        this.policeCarState.z + Math.cos(viewYaw) * camDist
      );
      _lookTarget.set(
        this.policeCarState.x + Math.sin(carYaw) * 4.5,
        1.4,
        this.policeCarState.z + Math.cos(carYaw) * 4.5
      );
      this.camera.lookAt(_lookTarget);
      const nowArrest = performance.now();
      if (nowArrest - this.lastHudBroadcast > 120) {
        this.lastHudBroadcast = nowArrest;
        this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
      }
      return;
    }

    // 30-second crowd paralysis -> player lies flat seeing stars, all controls locked
    if (this.paralyzedRemainingSec > 0) {
      this.velocity.set(0, 0, 0);
      this.routeAutoWalk = false;
      const camDist = 5.6;
      this.camera.position.set(
        this.playerPos.x + Math.sin(this.yaw) * camDist,
        2.85,
        this.playerPos.z + Math.cos(this.yaw) * camDist
      );
      _lookTarget.set(this.playerPos.x, 0.7, this.playerPos.z);
      this.camera.lookAt(_lookTarget);
      const nowPara = performance.now();
      if (nowPara - this.lastHudBroadcast > 120) {
        this.lastHudBroadcast = nowPara;
        this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
      }
      return;
    }

    if (this.vehicleMode !== 'foot' && this.controlMode !== 'aerial') {
      if (this.vehicleMode === 'tram' && this.tramRig) {
        const camDist = this.controlMode === 'fpv' ? -3.2 : 13.5;
        const camY = this.controlMode === 'fpv' ? 2.15 : 5.2 - Math.sin(this.pitch) * 3.0;
        const tramYaw = this.tramRig.root.rotation.y;
        const viewYaw = this.isDragging ? this.yaw : tramYaw + Math.PI;
        if (this.controlMode === 'fpv') {
          this.camera.position.set(
            this.tramRig.root.position.x + Math.sin(tramYaw) * 4.2,
            camY,
            this.tramRig.root.position.z + Math.cos(tramYaw) * 4.2
          );
          _lookTarget.set(
            this.tramRig.root.position.x + Math.sin(tramYaw) * 20,
            1.8,
            this.tramRig.root.position.z + Math.cos(tramYaw) * 20
          );
          this.camera.lookAt(_lookTarget);
        } else {
          this.camera.position.set(
            this.tramRig.root.position.x + Math.sin(viewYaw) * camDist,
            Math.max(1.8, camY),
            this.tramRig.root.position.z + Math.cos(viewYaw) * camDist
          );
          _lookTarget.set(
            this.tramRig.root.position.x,
            1.7,
            this.tramRig.root.position.z
          );
          this.camera.lookAt(_lookTarget);
        }
      } else if (this.vehicleMode === 'boat' && this.boatRig) {
        const camDist = 7.4;
        const viewYaw = this.isDragging ? this.yaw : this.boatYaw + Math.PI;
        this.camera.position.set(
          this.boatPos.x + Math.sin(viewYaw) * camDist,
          Math.max(1.6, 3.1 - Math.sin(this.pitch) * 2.2),
          this.boatPos.z + Math.cos(viewYaw) * camDist
        );
        _lookTarget.set(
          this.boatPos.x + Math.sin(this.boatYaw) * 3.0,
          0.9,
          this.boatPos.z + Math.cos(this.boatYaw) * 3.0
        );
        this.camera.lookAt(_lookTarget);
      } else if (this.vehicleMode === 'fiaker' && this.fiakerRig) {
        const fYaw = this.fiakerState.yaw;
        if (this.controlMode === 'fpv') {
          const eyeY = this.playerPos.y + 1.95;
          this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
          const lookY = this.isDragging ? this.yaw : fYaw + Math.PI;
          _lookTarget.set(
            this.playerPos.x - Math.sin(lookY) * 8,
            eyeY + Math.sin(this.pitch) * 4,
            this.playerPos.z - Math.cos(lookY) * 8
          );
          this.camera.lookAt(_lookTarget);
        } else {
          const viewYaw = this.isDragging ? this.yaw : fYaw + Math.PI;
          const camDist = 8.4;
          this.camera.position.set(
            this.fiakerState.x + Math.sin(viewYaw) * camDist,
            Math.max(1.8, 3.6 - Math.sin(this.pitch) * 2.5),
            this.fiakerState.z + Math.cos(viewYaw) * camDist
          );
          _lookTarget.set(
            this.fiakerState.x + Math.sin(fYaw) * 2.5,
            1.4,
            this.fiakerState.z + Math.cos(fYaw) * 2.5
          );
          this.camera.lookAt(_lookTarget);
        }
      } else if ((this.vehicleMode === 'bike' || this.vehicleMode === 'scooter') && this.activeVehicle) {
        const vYaw = this.activeVehicle.item.yaw;
        if (this.controlMode === 'fpv') {
          const eyeY = this.playerPos.y + 1.68;
          this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
          const lookY = this.isDragging ? this.yaw : vYaw + Math.PI;
          _lookTarget.set(
            this.playerPos.x - Math.sin(lookY) * 6,
            eyeY + Math.sin(this.pitch) * 4,
            this.playerPos.z - Math.cos(lookY) * 6
          );
          this.camera.lookAt(_lookTarget);
        } else {
          const viewYaw = this.isDragging ? this.yaw : vYaw + Math.PI;
          const camDist = 5.4;
          this.camera.position.set(
            this.playerPos.x + Math.sin(viewYaw) * camDist,
            Math.max(1.2, 2.5 - Math.sin(this.pitch) * 2.4),
            this.playerPos.z + Math.cos(viewYaw) * camDist
          );
          _lookTarget.set(
            this.playerPos.x + Math.sin(vYaw) * 2.5,
            1.25,
            this.playerPos.z + Math.cos(vYaw) * 2.5
          );
          this.camera.lookAt(_lookTarget);
        }
      }

      const now = performance.now();
      if (now - this.lastHudBroadcast > 110) {
        this.lastHudBroadcast = now;
        this.callbacks.onPlayerMove(this.playerPos.x, this.playerPos.z, this.yaw);
        this.emitStats();
      }
      return;
    }

    const lockedMiniGame = Boolean(this.miniGame?.active);
    let moveZ = lockedMiniGame
      ? 0
      : (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
        (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
        this.touchMoveVec.z;
    let moveX = lockedMiniGame
      ? 0
      : (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
        (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) +
        this.touchMoveVec.x;

    // Cancel guided auto-walk immediately if user takes manual control
    if (this.routeAutoWalk && (Math.abs(moveX) > 0.12 || Math.abs(moveZ) > 0.12)) {
      this.routeAutoWalk = false;
      this.callbacks.onRouteEvent?.('manual_pause');
    }

    const wantsSprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'];
    const canSprint = wantsSprint && this.stats.stamina > 3;
    const sprint = canSprint ? 1.9 : 1.0;

    if (canSprint && (Math.abs(moveX) > 0.1 || Math.abs(moveZ) > 0.1)) {
      this.stats.stamina = Math.max(0, this.stats.stamina - 14 * delta);
    } else {
      this.stats.stamina = Math.min(this.stats.maxStamina, this.stats.stamina + 6 * delta);
    }

    if (this.controlMode !== 'aerial') {
      let autoSteerActive = false;
      if (this.routeAutoWalk && this.routeTarget && !lockedMiniGame) {
        const dx = this.routeTarget.x - this.playerPos.x;
        const dz = this.routeTarget.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 3.8) {
          this.routeAutoWalk = false;
          this.clearNavigationRoute();
          parkAudio.playTokenPickup();
          this.callbacks.onRouteEvent?.('arrived');
        } else {
          autoSteerActive = true;
          const walkSpd = 6.2;
          const vx = (dx / dist) * walkSpd;
          const vz = (dz / dist) * walkSpd;
          this.velocity.x = THREE.MathUtils.damp(this.velocity.x, vx, 8, delta);
          this.velocity.z = THREE.MathUtils.damp(this.velocity.z, vz, 8, delta);
          if (!this.isDragging && !this.gyroEnabled) {
            const desiredCamYaw = Math.atan2(-dx, -dz);
            let yDiff = desiredCamYaw - this.targetYaw;
            while (yDiff > Math.PI) yDiff -= Math.PI * 2;
            while (yDiff < -Math.PI) yDiff += Math.PI * 2;
            this.targetYaw += yDiff * Math.min(1, 3.2 * delta);
          }
        }
      } else if (this.routeTarget) {
        // Manual arrival check along trajectory
        const dist = Math.hypot(this.routeTarget.x - this.playerPos.x, this.routeTarget.z - this.playerPos.z);
        if (dist <= 3.8) {
          this.clearNavigationRoute();
          parkAudio.playTokenPickup();
          this.callbacks.onRouteEvent?.('arrived');
        }
      }

      if (!autoSteerActive) {
        const buffMult = this.stats.activeBuff?.id === 'strudel' ? 1.35 : 1.0;
        const speed = 10.5 * sprint * buffMult;
        _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

        _moveDir.set(0, 0, 0);
        _moveDir.addScaledVector(_forward, moveZ);
        _moveDir.addScaledVector(_right, moveX);
        if (_moveDir.lengthSq() > 1) _moveDir.normalize();

        this.velocity.x = THREE.MathUtils.damp(this.velocity.x, _moveDir.x * speed, 10, delta);
        this.velocity.z = THREE.MathUtils.damp(this.velocity.z, _moveDir.z * speed, 10, delta);
      }

      const prevX = this.playerPos.x;
      const prevZ = this.playerPos.z;
      this.playerPos.x += this.velocity.x * delta;
      this.playerPos.z += this.velocity.z * delta;

      if (!this.isGrounded) {
        this.verticalVel -= 14.5 * delta;
        this.playerPos.y += this.verticalVel * delta;
        if (this.playerPos.y <= 0) {
          this.playerPos.y = 0;
          this.verticalVel = 0;
          this.isGrounded = true;
        }
      }

      const maxR = (this.currentData?.radiusMeters ?? 420) + 60;
      const distSq = this.playerPos.x * this.playerPos.x + this.playerPos.z * this.playerPos.z;
      if (distSq > maxR * maxR) {
        const scale = maxR / Math.sqrt(distSq);
        this.playerPos.x *= scale;
        this.playerPos.z *= scale;
      }

      // Accumulate real walking distance for workout, step counter & spatial gravel/grass/snow footsteps
      const stepDelta = Math.hypot(this.playerPos.x - prevX, this.playerPos.z - prevZ);
      if (stepDelta > 0.005) {
        this.pendingWorkoutMeters += stepDelta;
        this.pendingWorkoutSeconds += delta;
        if (this.isGrounded) {
          this.nextFootstepDist -= stepDelta;
          if (this.nextFootstepDist <= 0) {
            this.nextFootstepDist = canSprint ? 0.95 : 1.25;
            let surface: 'gravel' | 'grass' | 'snow' = this.season === 'winter' ? 'snow' : 'grass';
            if (surface !== 'snow') {
              for (let wi = 0; wi < this.parkWalkwayPolys.length; wi++) {
                const c = this.parkWalkwayPolys[wi].centroid;
                if (Math.hypot(c.x - this.playerPos.x, c.z - this.playerPos.z) < 9.5) {
                  surface = 'gravel';
                  break;
                }
              }
            }
            parkAudio.playFootstep(surface);
          }
        }
      }

      // Rotate character toward movement direction
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (horizSpeed > 0.45) {
        const desiredFacing = Math.atan2(this.velocity.x, this.velocity.z);
        let diff = desiredFacing - this.playerFacingYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerFacingYaw += diff * Math.min(1, 12 * delta);
      }

      this.playerRig.root.position.copy(this.playerPos);
      this.playerRig.root.rotation.y = this.playerFacingYaw;

      if (this.swingTimer > 0) {
        this.swingTimer = Math.max(0, this.swingTimer - delta);
        if (this.swingTimer === 0) {
          if (this.playerRig.axeGroup) this.playerRig.axeGroup.visible = false;
          if (this.playerRig.torchGroup) this.playerRig.torchGroup.visible = false;
        }
      }
      if (this.kickTimer > 0) {
        this.kickTimer = Math.max(0, this.kickTimer - delta);
      }
      this.walkPhase += delta * horizSpeed * 2.2;
      animateCharacterLimbs(
        this.playerRig,
        horizSpeed,
        this.walkPhase,
        this.swingTimer,
        this.kickTimer
      );

      if (this.controlMode === 'chase') {
        // Smooth 3rd-person chase camera behind & slightly above character
        const camDist = 5.8;
        const camHeight = 2.6 - Math.sin(this.pitch) * 3.0;
        const targetCamX = this.playerPos.x + Math.sin(this.yaw) * camDist;
        const targetCamZ = this.playerPos.z + Math.cos(this.yaw) * camDist;
        this.camera.position.set(targetCamX, Math.max(0.8, this.playerPos.y + camHeight), targetCamZ);
        _lookTarget.set(
          this.playerPos.x - Math.sin(this.yaw) * 4,
          this.playerPos.y + 1.45 + Math.sin(this.pitch) * 1.8,
          this.playerPos.z - Math.cos(this.yaw) * 4
        );
        this.camera.lookAt(_lookTarget);
      } else {
        // 1st-person eye height
        const eyeY = this.playerPos.y + 1.65;
        this.camera.position.set(this.playerPos.x, eyeY, this.playerPos.z);
        _lookTarget.set(
          this.playerPos.x - Math.sin(this.yaw) * Math.cos(this.pitch),
          eyeY + Math.sin(this.pitch),
          this.playerPos.z - Math.cos(this.yaw) * Math.cos(this.pitch)
        );
        this.camera.lookAt(_lookTarget);
      }
    } else {
      const panSpeed = Math.max(8, this.aerialDistance * 0.55) * sprint;
      _forward.set(-Math.sin(this.aerialYaw), 0, -Math.cos(this.aerialYaw));
      _right.set(Math.cos(this.aerialYaw), 0, -Math.sin(this.aerialYaw));
      _moveDir.set(0, 0, 0);
      _moveDir.addScaledVector(_forward, moveZ);
      _moveDir.addScaledVector(_right, moveX);
      if (_moveDir.lengthSq() > 1) _moveDir.normalize();

      this.aerialFocus.x += _moveDir.x * panSpeed * delta;
      this.aerialFocus.z += _moveDir.z * panSpeed * delta;
      this.playerPos.x = this.aerialFocus.x;
      this.playerPos.z = this.aerialFocus.z;
      this.playerRig.root.position.set(this.playerPos.x, 0, this.playerPos.z);

      this.aerialDistance = THREE.MathUtils.damp(
        this.aerialDistance,
        this.aerialTargetDistance,
        10,
        delta
      );

      // Slightly raise focus look target when zoomed down to close-up inspection (<14m)
      const closeY = THREE.MathUtils.clamp((14 - this.aerialDistance) / 14, 0, 1) * 1.1;
      const horiz = Math.cos(this.aerialPitch) * this.aerialDistance;
      const vert = Math.max(0.85, Math.sin(this.aerialPitch) * this.aerialDistance + closeY * 0.5);
      this.camera.position.set(
        this.aerialFocus.x + Math.sin(this.aerialYaw) * horiz,
        vert,
        this.aerialFocus.z + Math.cos(this.aerialYaw) * horiz
      );
      _lookTarget.set(this.aerialFocus.x, closeY, this.aerialFocus.z);
      this.camera.lookAt(_lookTarget);
    }

    // Celebratory BBQ jump & crisp camera micro-shake on glass shatter / NPC KO
    if (this.bbqDanceTimer > 0) {
      this.bbqDanceTimer = Math.max(0, this.bbqDanceTimer - delta);
      this.playerRig.root.position.y += Math.abs(Math.sin(this.bbqDanceTimer * 14)) * 0.55;
      this.playerRig.leftArm.rotation.x = -2.4;
      this.playerRig.rightArm.rotation.x = -2.4;
    }
    if (this.cameraShakeTimer > 0) {
      this.cameraShakeTimer = Math.max(0, this.cameraShakeTimer - delta);
      const decay = this.cameraShakeTimer / 0.25;
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShakeMag * decay;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShakeMag * decay;
    }

    const now = performance.now();
    if (now - this.lastHudBroadcast > 110) {
      this.lastHudBroadcast = now;
      this.callbacks.onPlayerMove(
        this.playerPos.x,
        this.playerPos.z,
        this.controlMode === 'aerial' ? this.aerialYaw : this.yaw
      );
      if (this.controlMode === 'aerial') {
        const roundedDist = Math.round(this.aerialDistance);
        if (roundedDist !== this.lastAerialBroadcastDist) {
          this.lastAerialBroadcastDist = roundedDist;
          this.callbacks.onAerialDistanceChange?.(roundedDist);
        }
      }
      this.emitStats();
    }
    if (
      this.pendingWorkoutMeters > 0.25 &&
      now - this.lastWorkoutBroadcast > 280
    ) {
      this.lastWorkoutBroadcast = now;
      this.callbacks.onWorkoutProgress?.(this.pendingWorkoutMeters, this.pendingWorkoutSeconds);
      this.pendingWorkoutMeters = 0;
      this.pendingWorkoutSeconds = 0;
    }
  }

  private buildWorldElevationFeatures(data: ParkWorldData, spawnX: number, spawnZ: number) {
    const castShadow = !this.isSoftwareGl;

    // 1. 3 Walkable Laurel Hideout Hedges around the park to break police line-of-sight
    const hideoutSpecs = [
      { name: 'North Laurel Alcove', dx: 34, dz: -36 },
      { name: 'West Chestnut Thicket', dx: -42, dz: 14 },
      { name: 'South Meadow Hedge', dx: 18, dz: 44 },
    ];
    this.hidingSpots = [];
    for (const hs of hideoutSpecs) {
      const spot = this.findClearStationSpot(
        spawnX + hs.dx,
        spawnZ + hs.dz,
        data.trees,
        data.sports,
        4.5
      );
      const hedgeGroup = buildHidingHedgeModel(hs.name, spot.x, spot.z, castShadow);
      this.worldGroup.add(hedgeGroup);
      this.hidingSpots.push({ name: hs.name, x: spot.x, z: spot.z, radius: 2.35 });
    }

    // 2. Police Helicopter (appears at Wanted 4-5 stars)
    const heli = buildPoliceHelicopterModel();
    heli.root.visible = false;
    this.worldGroup.add(heli.root);
    this.helicopterRig = heli;

    // 3. Police K9 German Shepherds (chase at Wanted 3+ stars)
    this.k9Dogs = [];
    for (let i = 0; i < 2; i++) {
      const k9 = buildPoliceK9DogModel(castShadow);
      k9.root.visible = false;
      k9.root.position.set(spawnX + (i === 0 ? -44 : 44), 0, spawnZ + 38);
      this.worldGroup.add(k9.root);
      this.k9Dogs.push({
        rig: k9,
        x: spawnX + (i === 0 ? -44 : 44),
        z: spawnZ + 38,
        phase: i * 1.4,
        nextBarkAt: 0,
      });
    }

    // 4. Two-Horse Wiener Fiaker Carriage + Scenic Park Loop
    const fiakerR = Math.min(82, Math.max(46, data.radiusMeters * 0.36));
    const loopPts: THREE.Vector3[] = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      loopPts.push(
        new THREE.Vector3(
          spawnX + Math.cos(a) * fiakerR,
          0,
          spawnZ + Math.sin(a) * (fiakerR * 0.78)
        )
      );
    }
    this.fiakerCurve = new THREE.CatmullRomCurve3(loopPts, true);
    const fiaker = buildFiakerCarriageModel(castShadow);
    const startPt = this.fiakerCurve.getPointAt(0.12);
    const startTan = this.fiakerCurve.getTangentAt(0.12);
    this.fiakerState = {
      x: startPt.x,
      z: startPt.z,
      yaw: Math.atan2(startTan.x, startTan.z),
      speed: 0,
      progress: 0.12,
      phase: 0,
      nextHoofAt: 0,
    };
    fiaker.root.position.set(this.fiakerState.x, 0, this.fiakerState.z);
    fiaker.root.rotation.y = this.fiakerState.yaw;
    this.worldGroup.add(fiaker.root);
    this.clickableAmenities.push(fiaker.root);
    this.fiakerRig = fiaker;

    // 5. U-Bahn Rush-Hour Commuters emerging & walking through the park
    const ubahnHub = data.ubahnStations[0];
    const hubX = ubahnHub ? ubahnHub.x : spawnX - 48;
    const hubZ = ubahnHub ? ubahnHub.z : spawnZ - 42;
    this.ubahnCommuters = [];
    const commuterSpecs = [
      { coat: 0x334155, accent: 0x38bdf8 },
      { coat: 0x7c2d12, accent: 0xfbbf24 },
      { coat: 0x1e293b, accent: 0x34d399 },
      { coat: 0x4c1d95, accent: 0xf472b6 },
    ];
    for (let i = 0; i < commuterSpecs.length; i++) {
      const cSpec = commuterSpecs[i];
      const rig = buildParkCharacter({
        jacketColor: cSpec.coat,
        pantsColor: 0x0f172a,
        hatColor: cSpec.accent,
        castShadow,
      });
      const ang = (i / commuterSpecs.length) * Math.PI * 2;
      const sx = hubX + Math.cos(ang) * 4.5;
      const sz = hubZ + Math.sin(ang) * 4.5;
      rig.root.position.set(sx, 0, sz);
      this.worldGroup.add(rig.root);
      this.ubahnCommuters.push({
        rig,
        hubX,
        hubZ,
        targetX: spawnX + Math.cos(ang + 0.6) * 28,
        targetZ: spawnZ + Math.sin(ang + 0.6) * 28,
        waitTimer: i * 1.1,
        phase: i * 0.9,
      });
    }

    // 6. Adoptable Loyal Wiener Dackel ("Sisi") near spawn
    const dackelSpot = this.findClearStationSpot(spawnX + 6.5, spawnZ + 4.5, data.trees, data.sports, 2.2);
    const dackelRig = buildLoyalDackelModel(castShadow);
    dackelRig.root.position.set(dackelSpot.x, 0, dackelSpot.z);
    dackelRig.root.userData.item.x = dackelSpot.x;
    dackelRig.root.userData.item.z = dackelSpot.z;
    this.worldGroup.add(dackelRig.root);
    this.clickableAmenities.push(dackelRig.root);
    this.companionDackel = {
      rig: dackelRig,
      x: dackelSpot.x,
      z: dackelSpot.z,
      yaw: 0,
      phase: 0,
      adopted: false,
      barkCooldown: 0,
      lastHintCheck: 0,
    };

    // 7. Pop-up Maroni & Holunder Park Kiosk Stand (toggled open by user or clicking counter)
    const kioskSpot = this.findClearStationSpot(spawnX - 11.5, spawnZ + 9.5, data.trees, data.sports, 3.8);
    const kioskRig = buildParkKioskStandModel(castShadow);
    kioskRig.root.position.set(kioskSpot.x, 0, kioskSpot.z);
    kioskRig.root.userData.item.x = kioskSpot.x;
    kioskRig.root.userData.item.z = kioskSpot.z;
    kioskRig.root.visible = this.stats.kioskActive;
    this.worldGroup.add(kioskRig.root);
    this.clickableAmenities.push(kioskRig.root);
    this.parkKioskRig = kioskRig;
    this.parkKioskSpot = { x: kioskSpot.x, z: kioskSpot.z };

    // 8. Sunset / Twilight Open-Air Kino & Heuriger Garden
    const kinoSpot = this.findClearStationSpot(spawnX - 24, spawnZ - 18, data.trees, data.sports, 7.5);
    const kinoRig = buildOpenAirKinoAndHeurigerModel(kinoSpot.x, kinoSpot.z, castShadow);
    this.worldGroup.add(kinoRig.root);
    this.openAirKinoRig = kinoRig;

    // 9. Winter Ice Rink, Gliding Skaters & Snowball Duel Forts
    const rinkSpot = this.findClearStationSpot(spawnX + 24, spawnZ + 22, data.trees, data.sports, 10.0);
    const rinkRig = buildWinterIceRinkAndFortModel(rinkSpot.x, rinkSpot.z, castShadow);
    this.worldGroup.add(rinkRig.root);
    rinkRig.root.traverse((obj) => {
      if (obj.userData?.kind === 'snow-fort') {
        this.clickableAmenities.push(obj);
      }
    });
    this.winterRinkRig = rinkRig;
    this.winterRinkCenter = { x: rinkSpot.x, z: rinkSpot.z };

    // 10. Side Quest Pick-up: Stolen Golden Brass Cog from Technisches Museum
    const cogSpot = this.findClearStationSpot(spawnX + 36, spawnZ - 26, data.trees, data.sports, 3.0);
    const cogMesh = buildLostBrassCogPickup(cogSpot.x, cogSpot.z);
    this.worldGroup.add(cogMesh);
    this.clickableAmenities.push(cogMesh);
    this.lostCogMesh = cogMesh;
    this.lostCogPos = { x: cogSpot.x, z: cogSpot.z, collected: false };

    this.syncSeasonalAndTimeSetpieces();
  }

  private syncSeasonalAndTimeSetpieces() {
    if (this.openAirKinoRig) {
      this.openAirKinoRig.root.visible =
        this.timeOfDay === 'sunset' || this.timeOfDay === 'twilight';
    }
    if (this.winterRinkRig) {
      this.winterRinkRig.root.visible = this.season === 'winter';
    }
  }

  private updateWorldElevations(delta: number, elapsed: number) {
    const px = this.playerPos.x;
    const pz = this.playerPos.z;
    const now = performance.now();
    let statsDirty = false;

    // A. Hiding Cover & Wanted Level Stars
    let coverName: string | null = null;
    for (const hs of this.hidingSpots) {
      if (Math.hypot(hs.x - px, hs.z - pz) <= hs.radius) {
        coverName = hs.name;
        break;
      }
    }
    if (
      !coverName &&
      this.stats.festivalUnlocked &&
      this.festivalCenter &&
      Math.hypot(this.festivalCenter.x - px, this.festivalCenter.z - pz) <= 16.5
    ) {
      coverName = 'Straßenfest Crowd Canopy';
    }
    if (!coverName && this.vehicleMode === 'tram') {
      coverName = 'Inside Moving Straßenbahn';
    }

    const inCover = Boolean(coverName);
    if (this.stats.isHiddenInCover !== inCover || this.stats.hideoutSpotName !== coverName) {
      this.stats.isHiddenInCover = inCover;
      this.stats.hideoutSpotName = coverName;
      statsDirty = true;
      if (inCover && this.stats.wantedStars > 0) {
        this.callbacks.onGameToast(
          `Hidden inside ${coverName}! Police heat cooling down fast…`,
          'good'
        );
      }
    }

    if (this.stats.wantedStars > 0) {
      const coolRate = inCover ? 3.2 : 0.42;
      this.wantedHeatTimer -= delta * coolRate;
      if (this.wantedHeatTimer <= 0) {
        this.stats.wantedStars = Math.max(0, this.stats.wantedStars - 1);
        this.wantedHeatTimer = this.stats.wantedStars > 0 ? 12 : 0;
        statsDirty = true;
        if (this.stats.wantedStars === 0) {
          this.stats.wantedReason = '';
          this.callbacks.onGameToast('Wanted Heat cleared! The park feels calm again.', 'good');
        }
      }
    }

    // B. Police Helicopter (Wanted >= 4)
    if (this.helicopterRig) {
      const showHeli = this.stats.wantedStars >= 4;
      this.helicopterRig.root.visible = showHeli;
      if (showHeli) {
        this.helicopterOrbitAngle += delta * 0.52;
        const orbitR = inCover ? 32 : 18;
        const hx = px + Math.cos(this.helicopterOrbitAngle) * orbitR;
        const hz = pz + Math.sin(this.helicopterOrbitAngle) * orbitR;
        this.helicopterRig.root.position.set(hx, 21 + Math.sin(elapsed * 2.1) * 0.65, hz);
        this.helicopterRig.root.rotation.y = -this.helicopterOrbitAngle;
        this.helicopterRig.mainRotor.rotation.y += delta * 26;
        this.helicopterRig.tailRotor.rotation.x += delta * 32;
        this.helicopterRig.spotlightCone.visible = !inCover;
        const blink = Math.floor(elapsed * 6) % 2 === 0;
        this.helicopterRig.redBeaconMat.color.setHex(blink ? 0xff1e1e : 0x450a0a);
        this.helicopterRig.blueBeaconMat.color.setHex(!blink ? 0x38bdf8 : 0x0c4a6e);
        if (now > this.nextHeliPulseAt) {
          this.nextHeliPulseAt = now + 340;
          parkAudio.playHelicopterPulse();
        }
      }
    }

    // C. Police K9 German Shepherds (Wanted >= 3)
    const k9Active = this.stats.wantedStars >= 3 && !inCover && !this.isControlsLockedByConsequence();
    for (let i = 0; i < this.k9Dogs.length; i++) {
      const kd = this.k9Dogs[i];
      kd.rig.root.visible = this.stats.wantedStars >= 3;
      if (!kd.rig.root.visible) continue;
      if (k9Active) {
        const dx = px - kd.x;
        const dz = pz - kd.z;
        const d = Math.hypot(dx, dz) || 1;
        const spd = 6.7;
        kd.x += (dx / d) * spd * delta;
        kd.z += (dz / d) * spd * delta;
        kd.rig.root.position.set(kd.x, 0, kd.z);
        kd.rig.root.rotation.y = Math.atan2(dx, dz);
        kd.phase += delta * 13;
        kd.rig.legs.forEach((leg, li) => {
          leg.rotation.x = Math.sin(kd.phase + (li % 2) * Math.PI) * 0.55;
        });
        kd.rig.tail.rotation.z = Math.sin(elapsed * 12) * 0.28;
        if (d < 22 && now > kd.nextBarkAt) {
          kd.nextBarkAt = now + 2600;
          parkAudio.playBark();
        }
        if (d < 2.2 && this.policeCarState.phase === 'idle' && this.policeCarState.cooldown <= 0) {
          this.triggerPoliceCarPursuit('Wiener Polizei K9 Unit Intercept!', false);
        }
      } else {
        kd.rig.tail.rotation.z = Math.sin(elapsed * 5) * 0.18;
      }
    }

    // D. Two-Horse Wiener Fiaker Carriage
    if (this.fiakerRig && this.fiakerCurve) {
      if (this.vehicleMode === 'fiaker') {
        const throttle =
          (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) -
          (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0) +
          this.touchMoveVec.z;
        const steer =
          (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) -
          (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0) -
          this.touchMoveVec.x;

        this.fiakerState.speed = THREE.MathUtils.damp(
          this.fiakerState.speed,
          throttle * 9.0,
          4.2,
          delta
        );
        const steerDir = this.fiakerState.speed < -0.5 ? -1 : 1;
        const steerAmt = Math.abs(this.fiakerState.speed) > 0.25 ? 1.55 : 0.55;
        this.fiakerState.yaw += steer * steerAmt * steerDir * delta;
        this.fiakerState.x += Math.sin(this.fiakerState.yaw) * this.fiakerState.speed * delta;
        this.fiakerState.z += Math.cos(this.fiakerState.yaw) * this.fiakerState.speed * delta;

        const maxR = (this.currentData?.radiusMeters ?? 420) + 45;
        const rDist = Math.hypot(this.fiakerState.x, this.fiakerState.z);
        if (rDist > maxR) {
          this.fiakerState.x *= maxR / rDist;
          this.fiakerState.z *= maxR / rDist;
          this.fiakerState.speed *= 0.4;
        }

        this.playerPos.set(
          this.fiakerState.x - Math.sin(this.fiakerState.yaw) * 0.72,
          0.95,
          this.fiakerState.z - Math.cos(this.fiakerState.yaw) * 0.72
        );
        this.playerFacingYaw = this.fiakerState.yaw;
        this.playerRig.root.position.copy(this.playerPos);
        this.playerRig.root.rotation.y = this.playerFacingYaw;
      } else {
        this.fiakerState.progress = (this.fiakerState.progress + delta * 0.011) % 1;
        this.fiakerCurve.getPointAt(this.fiakerState.progress, _splinePos);
        this.fiakerCurve.getTangentAt(this.fiakerState.progress, _splineTan);
        this.fiakerState.x = _splinePos.x;
        this.fiakerState.z = _splinePos.z;
        this.fiakerState.yaw = Math.atan2(_splineTan.x, _splineTan.z);
        this.fiakerState.speed = 3.2;
      }

      this.fiakerRig.root.position.set(this.fiakerState.x, 0, this.fiakerState.z);
      this.fiakerRig.root.rotation.y = this.fiakerState.yaw;
      this.fiakerRig.root.userData.item.x = this.fiakerState.x;
      this.fiakerRig.root.userData.item.z = this.fiakerState.z;

      const moveRate = Math.abs(this.fiakerState.speed);
      if (moveRate > 0.25) {
        this.fiakerState.phase += delta * moveRate * 2.1;
        for (const w of this.fiakerRig.wheels) {
          w.rotation.x += delta * this.fiakerState.speed * 1.9;
        }
        this.fiakerRig.horses.forEach((h, hi) => {
          const offset = hi * 0.7;
          h.neckHead.rotation.x = Math.sin(this.fiakerState.phase + offset) * 0.14;
          h.tail.rotation.z = Math.sin(elapsed * 5 + hi) * 0.14;
          h.legs.forEach((leg, li) => {
            leg.rotation.x = Math.sin(this.fiakerState.phase + offset + li * Math.PI * 0.5) * 0.42;
          });
        });
        if (this.vehicleMode === 'fiaker' && now > this.fiakerState.nextHoofAt) {
          this.fiakerState.nextHoofAt = now + Math.max(290, 560 - moveRate * 28);
          parkAudio.playHorseHooves();
        }
      }
    }

    // E. U-Bahn Commuters strolling from entrance stairs into park paths
    for (let i = 0; i < this.ubahnCommuters.length; i++) {
      const uc = this.ubahnCommuters[i];
      if (uc.waitTimer > 0) {
        uc.waitTimer -= delta;
        animateCharacterLimbs(uc.rig, 0, uc.phase, 0, 0);
        continue;
      }
      const cx = uc.rig.root.position.x;
      const cz = uc.rig.root.position.z;
      const dx = uc.targetX - cx;
      const dz = uc.targetZ - cz;
      const d = Math.hypot(dx, dz);
      if (d < 1.2) {
        const goingBack = Math.hypot(uc.targetX - uc.hubX, uc.targetZ - uc.hubZ) < 6;
        if (goingBack) {
          const ang = ((i + 0.5) / this.ubahnCommuters.length) * Math.PI * 2;
          uc.targetX = uc.hubX + Math.cos(ang) * 34;
          uc.targetZ = uc.hubZ + Math.sin(ang) * 34;
        } else {
          uc.targetX = uc.hubX + (i - 1.5) * 2.2;
          uc.targetZ = uc.hubZ + 2.5;
        }
        uc.waitTimer = 1.6;
      } else {
        const spd = 2.05;
        uc.rig.root.position.x += (dx / d) * spd * delta;
        uc.rig.root.position.z += (dz / d) * spd * delta;
        uc.rig.root.rotation.y = Math.atan2(dx, dz);
        uc.phase += delta * spd * 2.3;
        animateCharacterLimbs(uc.rig, spd, uc.phase, 0, 0);
      }
    }

    // F. Loyal Dackel Companion ("Sisi") — follows, defends against mobs, sniffs treasures!
    if (this.companionDackel) {
      const cd = this.companionDackel;
      cd.barkCooldown = Math.max(0, cd.barkCooldown - delta);
      if (cd.adopted) {
        const mobAttacking = this.strollers.some((s) => (s.mobAttackTimer ?? 0) > 0);
        if (mobAttacking && cd.barkCooldown <= 0) {
          cd.barkCooldown = 4.5;
          parkAudio.playDackelBark();
          for (const s of this.strollers) {
            s.mobAttackTimer = 0;
          }
          this.npcAttackStrikes = 0;
          this.mobHitsReceived = 0;
          this.syncConsequenceStats();
          this.spawnBurst(cd.x, 0.5, cd.z, 0x34d399, 14);
          this.callbacks.onGameToast(
            'Wuff! Loyal Dackel Sisi barked furiously and scared away the angry crowd!',
            'good'
          );
        }

        const followX = px - Math.sin(this.playerFacingYaw + 0.65) * 1.9;
        const followZ = pz - Math.cos(this.playerFacingYaw + 0.65) * 1.9;
        const dx = followX - cd.x;
        const dz = followZ - cd.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.35) {
          const spd = Math.min(9.5, d * 3.8);
          cd.x += (dx / d) * spd * delta;
          cd.z += (dz / d) * spd * delta;
          cd.yaw = Math.atan2(dx, dz);
          cd.phase += delta * spd * 3.1;
          cd.rig.legs.forEach((leg, li) => {
            leg.rotation.x = Math.sin(cd.phase + (li % 2) * Math.PI) * 0.52;
          });
        } else {
          cd.rig.legs.forEach((leg) => {
            leg.rotation.x *= 0.8;
          });
        }
        cd.rig.root.position.set(cd.x, 0, cd.z);
        cd.rig.root.rotation.y = cd.yaw;
        cd.rig.tail.rotation.z = Math.sin(elapsed * 14) * 0.35;

        if (now - cd.lastHintCheck > 1400) {
          cd.lastHintCheck = now;
          const sniffTargets: Array<{ x: number; z: number; label: string; d: number }> = [];
          for (const ac of this.acornPickups) {
            if (!ac.collected) {
              sniffTargets.push({ x: ac.x, z: ac.z, label: 'Golden Acorn', d: Math.hypot(ac.x - px, ac.z - pz) });
            }
          }
          for (const st of this.activityStations) {
            if (st.isHidden && !this.discoveredSecretIds.has(st.id)) {
              sniffTargets.push({
                x: st.x,
                z: st.z,
                label: st.kind === 'gem' ? 'Hidden Emerald' : 'Hidden Game',
                d: Math.hypot(st.x - px, st.z - pz),
              });
            }
          }
          if (this.lostCogPos && !this.lostCogPos.collected) {
            sniffTargets.push({
              x: this.lostCogPos.x,
              z: this.lostCogPos.z,
              label: 'Museum Brass Cog',
              d: Math.hypot(this.lostCogPos.x - px, this.lostCogPos.z - pz),
            });
          }
          if (this.festivalEggRig && !this.stats.festivalUnlocked) {
            sniffTargets.push({
              x: this.festivalEggRig.item.x,
              z: this.festivalEggRig.item.z,
              label: 'Straßenfest Egg',
              d: Math.hypot(this.festivalEggRig.item.x - px, this.festivalEggRig.item.z - pz),
            });
          }
          let nextHint = 'Sisi sniffs happily — every park treasure here is already yours!';
          if (sniffTargets.length > 0) {
            sniffTargets.sort((a, b) => a.d - b.d);
            const t = sniffTargets[0];
            const deg = (Math.atan2(t.x - px, -(t.z - pz)) * 180) / Math.PI;
            const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
            const dir = dirs[Math.round(((deg + 360) % 360) / 45) % 8];
            nextHint = `Sisi smells ${t.label} ${Math.round(t.d)}m ${dir}`;
          }
          if (this.stats.companionHintText !== nextHint) {
            this.stats.companionHintText = nextHint;
            statsDirty = true;
          }
        }
      } else {
        cd.rig.tail.rotation.z = Math.sin(elapsed * 7) * 0.25;
        cd.rig.headGroup.rotation.y = Math.sin(elapsed * 1.4) * 0.24;
      }
    }

    // G. Pop-up Park Kiosk Flames & Passive Customer Sales
    if (this.parkKioskRig && this.stats.kioskActive) {
      this.parkKioskRig.flameCone.scale.setScalar(0.92 + Math.sin(elapsed * 11) * 0.14);
      this.parkKioskRig.emberMat.emissiveIntensity = 1.3 + Math.sin(elapsed * 8) * 0.35;
      this.kioskCustomerCooldown -= delta;
      if (this.kioskCustomerCooldown <= 0) {
        this.kioskCustomerCooldown = 11.5;
        if (this.stats.wildBagNames.length > 0) {
          this.sellKioskItem('wald-teller', true);
        } else if (this.stats.foragedBasket.length > 0) {
          this.sellKioskItem(Math.random() > 0.5 ? 'maroni' : 'holunder-spritz', true);
        }
      }
    }

    // H. Sunset/Twilight Open-Air Kino Animated Reel
    if (this.openAirKinoRig && this.openAirKinoRig.root.visible) {
      this.kinoFrameTimer += delta;
      if (this.kinoFrameTimer >= 4.5) {
        this.kinoFrameTimer = 0;
        this.kinoFrameIdx = (this.kinoFrameIdx + 1) % 3;
        drawOpenAirKinoFrame(this.openAirKinoRig.screenCanvas, this.kinoFrameIdx);
        this.openAirKinoRig.screenTex.needsUpdate = true;
      }
      this.openAirKinoRig.fairyBulbMats.forEach((bm, bi) => {
        bm.emissiveIntensity = 1.4 + Math.sin(elapsed * 3.5 + bi * 0.9) * 0.45;
      });
    }

    // I. Winter Frozen Ice Rink, Skaters & Snowball Duel Countdown
    if (this.winterRinkRig && this.winterRinkRig.root.visible) {
      for (const sk of this.winterRinkRig.skaters) {
        sk.angle += delta * sk.speed;
        const nx = Math.cos(sk.angle) * sk.rx;
        const nz = Math.sin(sk.angle) * sk.rz;
        const tx = -Math.sin(sk.angle) * sk.rx;
        const tz = Math.cos(sk.angle) * sk.rz;
        sk.group.position.set(nx, 0.12, nz);
        sk.group.rotation.y = Math.atan2(tx, tz);
        sk.leftLeg.rotation.x = Math.sin(elapsed * 5) * 0.32;
        sk.rightLeg.rotation.x = -Math.sin(elapsed * 5) * 0.32;
      }
      for (const tgt of this.winterRinkRig.targets) {
        if (tgt.hitTimer > 0) {
          tgt.hitTimer = Math.max(0, tgt.hitTimer - delta);
          tgt.group.rotation.x = -1.25 * Math.min(1, tgt.hitTimer * 1.4);
        } else {
          tgt.group.rotation.x = THREE.MathUtils.damp(tgt.group.rotation.x, 0, 8, delta);
        }
      }
      if (
        this.winterRinkCenter &&
        Math.hypot(this.winterRinkCenter.x - px, this.winterRinkCenter.z - pz) < 16 &&
        now > this.nextSkateSfxAt
      ) {
        this.nextSkateSfxAt = now + 2800;
        parkAudio.playIceSkateScrape();
      }
      if (this.stats.snowballDuelActive) {
        const prevSec = Math.ceil(this.stats.snowballDuelTimeLeft);
        this.stats.snowballDuelTimeLeft = Math.max(0, this.stats.snowballDuelTimeLeft - delta);
        const nextSec = Math.ceil(this.stats.snowballDuelTimeLeft);
        if (nextSec !== prevSec) statsDirty = true;
        if (this.stats.snowballDuelTimeLeft <= 0) {
          this.stats.snowballDuelActive = false;
          const hits = this.stats.snowballDuelScore;
          const bonus = hits * 35 + (hits >= 4 ? 120 : 0);
          this.stats.score += bonus;
          this.stats.moneyEur += hits >= 3 ? 4 : 1;
          if (hits >= 3) {
            this.stats.sportWins += 1;
            recordSportLeagueWin('snowball');
            this.refreshLeaguePerkVisuals();
            parkAudio.playArcadeWin();
          }
          this.publishNewspaper(
            'natur',
            hits >= 3 ? 'SNOWBALL DUEL CHAMPION CROWNED!' : 'WINTER RINK SNOWBALL SKIRMISH!',
            `Skaters cheer as ${hits} frosty snowmen bite the powder`,
            `Crowds around the frozen rink celebrated a spirited snowball shootout finishing with ${hits} target hits and +${bonus} points.`
          );
          this.callbacks.onGameToast(
            `Snowball Duel finished! ${hits} Snowmen hit (+${bonus} pts${hits >= 3 ? ', +€4!' : ''})`,
            hits >= 3 ? 'good' : 'info'
          );
          statsDirty = true;
        }
      }
    }

    // J. Lost Brass Cog Bobbing
    if (this.lostCogMesh && this.lostCogPos && !this.lostCogPos.collected) {
      this.lostCogMesh.rotation.y = elapsed * 2.2;
      this.lostCogMesh.position.y = Math.sin(elapsed * 3.1) * 0.16;
    }

    if (statsDirty) {
      this.emitStats();
    }
  }

  private escalateWantedLevel(reason: string, deltaStars = 1) {
    const prevStars = this.stats.wantedStars;
    this.stats.wantedStars = Math.min(5, this.stats.wantedStars + deltaStars);
    this.stats.wantedReason = reason;
    this.wantedHeatTimer = 18;
    if (this.stats.wantedStars > prevStars) {
      if (this.stats.wantedStars === 3) {
        this.callbacks.onGameToast(
          `Wanted Level ★3: Wiener Polizei K9 German Shepherds deployed! Hide in a Hedge!`,
          'warn'
        );
      } else if (this.stats.wantedStars >= 4) {
        this.callbacks.onGameToast(
          `Wanted Level ★${this.stats.wantedStars}: Police Helicopter spotlight in pursuit!`,
          'warn'
        );
        this.publishNewspaper(
          'polizei',
          'CHOPPER DEPLOYED OVER VIENNA PARK!',
          `Searchlight sweeps treetops amid ${reason}`,
          `Polizeiinspektion Wien escalated patrol response to Level ★${this.stats.wantedStars} after repeated ${reason.toLowerCase()} reports. Visitors spot police K9 units near park lanes.`
        );
      }
    }
    this.emitStats();
  }

  private clearWantedLevel() {
    this.stats.wantedStars = 0;
    this.stats.wantedReason = '';
    this.wantedHeatTimer = 0;
    if (this.helicopterRig) this.helicopterRig.root.visible = false;
    for (const kd of this.k9Dogs) {
      kd.rig.root.visible = false;
    }
  }

  private publishNewspaper(
    tag: GratzelNewspaperIssue['tag'],
    headline: string,
    subhead: string,
    body: string
  ) {
    const now = performance.now();
    const lastAt = this.newspaperCooldownMap.get(tag) ?? 0;
    if (now - lastAt < 18000) return;
    this.newspaperCooldownMap.set(tag, now);

    const issue = buildGratzelNewspaperIssue({
      parkName: this.currentData?.parkName ?? 'Wiener Park',
      tag,
      headline,
      subhead,
      body,
    });
    this.stats.latestNewspaperHeadline = issue.headline;
    this.stats.newspaperCount += 1;
    parkAudio.playNewspaperPress();
    this.emitStats();
    this.callbacks.onNewspaperIssue?.(issue);
  }

  public enterFiakerMode() {
    if (this.isControlsLockedByConsequence() || !this.fiakerRig) return;
    this.endMiniGame();
    if (this.vehicleMode !== 'foot') {
      this.exitVehicleMode();
    }
    this.vehicleMode = 'fiaker';
    this.fiakerState.speed = 3.2;
    this.stats.fiakerRidesCount += 1;
    this.stats.score += 45;
    this.playerPos.set(
      this.fiakerState.x - Math.sin(this.fiakerState.yaw) * 0.72,
      0.95,
      this.fiakerState.z - Math.cos(this.fiakerState.yaw) * 0.72
    );
    this.playerFacingYaw = this.fiakerState.yaw;
    this.targetYaw = this.fiakerState.yaw + Math.PI;
    this.yaw = this.targetYaw;
    this.playerRig.root.visible = this.controlMode !== 'fpv';
    parkAudio.playCarriageBell();
    this.emitVehicleState();
    this.emitStats();
    this.callbacks.onNpcDialogueChange?.(null);
    this.callbacks.onGameToast(
      'All aboard the Wiener Fiaker! W/S Trot · A/D Steer · Space Carriage Bell · E Step Off',
      'good'
    );
  }

  public adoptCompanionDog() {
    if (!this.companionDackel) return;
    if (this.companionDackel.adopted) {
      parkAudio.playDackelBark();
      this.callbacks.onGameToast(`Wuff! ${this.stats.companionHintText}`, 'good');
      return;
    }
    if (this.stats.treats < 1) {
      this.callbacks.onGameToast(
        'Sisi wants 1 Dog Treat to become your loyal companion! Win a game or forage to earn treats.',
        'warn'
      );
      return;
    }
    this.stats.treats -= 1;
    this.companionDackel.adopted = true;
    this.stats.companionAdopted = true;
    this.stats.score += 120;
    this.adjustKarma(10);
    parkAudio.playDackelBark();
    this.spawnBurst(this.companionDackel.x, 0.7, this.companionDackel.z, 0x34d399, 18);
    this.emitStats();
    this.callbacks.onNpcDialogueChange?.(null);
    this.callbacks.onGameToast(
      'Sisi the Dackel adopted! She sniffs out hidden treasures and chases off attacking crowds!',
      'good'
    );
  }

  public toggleParkKiosk() {
    if (!this.parkKioskRig || !this.parkKioskSpot) return;
    this.stats.kioskActive = !this.stats.kioskActive;
    if (this.stats.kioskActive) {
      this.parkKioskSpot = {
        x: this.playerPos.x + Math.sin(this.playerFacingYaw) * 2.8,
        z: this.playerPos.z + Math.cos(this.playerFacingYaw) * 2.8,
      };
      this.parkKioskRig.root.position.set(this.parkKioskSpot.x, 0, this.parkKioskSpot.z);
      this.parkKioskRig.root.rotation.y = this.playerFacingYaw + Math.PI;
      this.parkKioskRig.root.userData.item.x = this.parkKioskSpot.x;
      this.parkKioskRig.root.userData.item.z = this.parkKioskSpot.z;
      this.parkKioskRig.root.visible = true;
      parkAudio.playCashRegister();
      this.spawnBurst(this.parkKioskSpot.x, 1.4, this.parkKioskSpot.z, 0xfbbf24, 16);
      this.callbacks.onGameToast(
        'Pop-up Park Stand OPEN! Serve Heiße Maroni, Holunder Spritz, or Wald-Grill from your inventory!',
        'good'
      );
    } else {
      this.parkKioskRig.root.visible = false;
      this.callbacks.onGameToast('Pop-up Park Stand packed away.', 'info');
    }
    this.emitStats();
  }

  public sellKioskItem(itemId: ParkKioskItemId, autoCustomer = false) {
    const def = PARK_KIOSK_MENU.find((m) => m.id === itemId);
    if (!def) return;
    if (this.stats.foragedBasket.length < def.requiresFruit) {
      if (!autoCustomer) {
        this.callbacks.onGameToast(
          `Need ${def.requiresFruit} foraged fruit/nut in Picnic Basket for ${def.title}!`,
          'warn'
        );
      }
      return;
    }
    if (this.stats.wildBagNames.length < def.requiresWild) {
      if (!autoCustomer) {
        this.callbacks.onGameToast(
          `Need ${def.requiresWild} wild forest catch for ${def.title}!`,
          'warn'
        );
      }
      return;
    }

    for (let i = 0; i < def.requiresFruit; i++) this.stats.foragedBasket.shift();
    for (let i = 0; i < def.requiresWild; i++) this.stats.wildBagNames.shift();

    this.stats.moneyEur += def.priceEur;
    this.stats.score += def.scorePts;
    this.stats.kioskEarnedEur += def.priceEur;
    this.stats.kioskSalesCount += 1;
    this.adjustKarma(def.karmaDelta);
    parkAudio.playCashRegister();

    if (this.stats.activeSideQuest?.id === 'market-delivery') {
      this.stats.activeSideQuest.progress = Math.min(
        this.stats.activeSideQuest.goal,
        this.stats.activeSideQuest.progress + 1
      );
      if (this.stats.activeSideQuest.progress >= this.stats.activeSideQuest.goal) {
        this.completeActiveSideQuest();
      }
    }

    this.emitStats();
    this.callbacks.onGameToast(
      `${autoCustomer ? 'Stroller bought' : 'Sold'} ${def.title} (+€${def.priceEur}, +${def.scorePts} pts)!`,
      'good'
    );
  }

  public startSnowballDuel() {
    if (this.season !== 'winter') {
      this.setSeason('winter');
    }
    if (this.winterRinkCenter) {
      this.playerPos.set(this.winterRinkCenter.x, 0, this.winterRinkCenter.z + 11.5);
      this.playerRig.root.position.copy(this.playerPos);
      this.playerFacingYaw = Math.PI;
      this.targetYaw = 0;
      this.yaw = 0;
    }
    this.setThrowableKind('snowball');
    this.stats.snowballDuelActive = true;
    this.stats.snowballDuelScore = 0;
    this.stats.snowballDuelTimeLeft = 35;
    if (this.winterRinkRig) {
      for (const t of this.winterRinkRig.targets) {
        t.hitTimer = 0;
      }
    }
    parkAudio.playSnowballThrow();
    this.emitStats();
    this.triggerCommentator(
      'WINTER SNOWBALL DUEL!! ❄️',
      '35 seconds — hit as many Snowman Targets around the Ice Rink as you can (G or Click)!',
      'hype'
    );
    this.callbacks.onGameToast(
      'Snowball Duel started! Press G or Click Snowman targets around the frozen rink!',
      'good'
    );
  }

  public selectSideQuest(id: SideQuestId) {
    if (this.stats.completedSideQuestIds.includes(id)) {
      this.callbacks.onGameToast('Quest already completed in this session!', 'info');
      return;
    }
    const q = createInitialSideQuestState(id);
    if (id === 'species-survey') {
      q.progress = Math.min(q.goal, this.surveyedGeneraSet.size);
    }
    this.stats.activeSideQuest = q;
    this.emitStats();
    this.callbacks.onGameToast(`Active Quest: ${q.title}`, 'good');
  }

  public collectLostBrassCog() {
    if (!this.lostCogPos || this.lostCogPos.collected) return;
    this.lostCogPos.collected = true;
    if (this.lostCogMesh) this.lostCogMesh.visible = false;
    parkAudio.playGemChime();
    this.spawnBurst(this.lostCogPos.x, 1.2, this.lostCogPos.z, 0xfacc15, 24);
    this.stats.score += 180;
    if (this.stats.activeSideQuest?.id === 'museum-cog') {
      this.stats.activeSideQuest.progress = 1;
      this.completeActiveSideQuest();
    } else {
      this.stats.completedSideQuestIds.push('museum-cog');
      this.stats.moneyEur += SIDE_QUEST_CATALOG['museum-cog'].rewardEur;
      this.emitStats();
      this.callbacks.onGameToast(
        'Found the Stolen Brass Cog from Technisches Museum! (+€12 & +180 pts)',
        'good'
      );
    }
  }

  private trackTreeSurveyForQuest(tree: ViennaTree) {
    const genusKey = (tree.genus || tree.germanName || 'tree').toLowerCase();
    if (!this.surveyedGeneraSet.has(genusKey)) {
      this.surveyedGeneraSet.add(genusKey);
      this.stats.surveyedGeneraCount = this.surveyedGeneraSet.size;
      if (this.stats.activeSideQuest?.id === 'species-survey') {
        this.stats.activeSideQuest.progress = Math.min(
          this.stats.activeSideQuest.goal,
          this.surveyedGeneraSet.size
        );
        if (this.stats.activeSideQuest.progress >= this.stats.activeSideQuest.goal) {
          this.completeActiveSideQuest();
        }
      }
      this.emitStats();
    }
  }

  private completeActiveSideQuest() {
    const q = this.stats.activeSideQuest;
    if (!q) return;
    if (!this.stats.completedSideQuestIds.includes(q.id)) {
      this.stats.completedSideQuestIds.push(q.id);
    }
    this.stats.moneyEur += q.rewardEur;
    this.stats.score += q.rewardPts;
    this.stats.treats += 1;
    this.adjustKarma(12);
    parkAudio.playArcadeWin();
    this.triggerCommentator(
      'CITY QUEST COMPLETE!!',
      `${q.title} (+€${q.rewardEur}, +${q.rewardPts} pts & +1 Treat)`,
      'gem'
    );
    this.publishNewspaper(
      'kultur',
      `CITIZEN HERO SOLVES: ${q.title.toUpperCase()}`,
      `Rewarded €${q.rewardEur} & civic commendation by ${q.giver}`,
      `${q.description} Local park officials praised the swift completion today.`
    );

    const nextId = (['museum-cog', 'species-survey', 'market-delivery'] as SideQuestId[]).find(
      (id) => !this.stats.completedSideQuestIds.includes(id)
    );
    this.stats.activeSideQuest = nextId ? createInitialSideQuestState(nextId) : null;
    if (this.stats.activeSideQuest?.id === 'species-survey') {
      this.stats.activeSideQuest.progress = Math.min(
        this.stats.activeSideQuest.goal,
        this.surveyedGeneraSet.size
      );
    }
    this.emitStats();
  }

  public refreshLeaguePerkVisuals() {
    const summary = getLeagueSummary();
    this.stats.leagueRank = summary.rankTitle;
    this.stats.leagueTotalWins = summary.totalWins;
    this.stats.scooterPaintPerkUnlocked = summary.scooterPaintUnlocked;
    this.stats.parkLegendUnlocked = summary.legendUnlocked;

    if (summary.crownUnlocked && !this.stats.crownUnlocked) {
      this.stats.crownUnlocked = true;
      if (this.playerRig.crownGroup) this.playerRig.crownGroup.visible = true;
    }

    if (summary.scooterPaintUnlocked && !this.lastLeagueGoldApplied) {
      this.lastLeagueGoldApplied = true;
      for (const m of this.scooterAccentMeshes) {
        const mat = m.material as THREE.MeshStandardMaterial;
        if (mat && mat.color) {
          mat.color.setHex(0xfacc15);
          mat.metalness = 0.82;
          mat.roughness = 0.2;
          mat.emissive?.setHex(0x854d0e);
          mat.emissiveIntensity = 0.28;
        }
      }
      this.callbacks.onGameToast(
        'League Perk Unlocked (5+ Wins): Golden Metallic E-Scooter Paint applied!',
        'good'
      );
    }
    this.emitStats();
  }

  public dispose() {
    this.destroyed = true;
    this.disableGyroLook();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    this.clearWorldGroup();
    parkAudio.setRainAmbience(false);
    if (this.rainInstMesh) {
      this.rainInstMesh.geometry.dispose();
      (this.rainInstMesh.material as THREE.Material).dispose();
      this.scene.remove(this.rainInstMesh);
      this.rainInstMesh = null;
    }
    if (this.rainbowArcGroup) {
      this.rainbowArcGroup.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
      this.scene.remove(this.rainbowArcGroup);
      this.rainbowArcGroup = null;
    }
    this.aerialPlayerRing.geometry.dispose();
    (this.aerialPlayerRing.material as THREE.Material).dispose();
    this.routeLabelTex.dispose();
    this.missionBeaconGroup.traverse((obj: any) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    this.routeGroup.traverse((obj: any) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    });
    this.trunkPlaques.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
