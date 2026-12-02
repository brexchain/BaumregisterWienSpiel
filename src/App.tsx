import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bike,
  Bone,
  BookOpen,
  Box,
  Compass,
  Crosshair,
  Crown,
  Eye,
  Flame,
  Footprints,
  Hand,
  Loader2,
  LocateFixed,
  Lock,
  LogOut,
  Map as MapIcon,
  Megaphone,
  MessageSquare,
  Music,
  Navigation,
  Newspaper,
  Pause,
  Play,
  Shield,
  ShieldAlert,
  Ship,
  Snowflake,
  Sparkles,
  Star,
  Store,
  Target,
  TramFront,
  Trees,
  Trophy,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { parkAudio } from './audio/parkAudio';
import { AchievementsModal } from './components/AchievementsModal';
import { AroundYouBar } from './components/AroundYouBar';
import { ControlDock } from './components/ControlDock';
import { FieldGuideDrawer } from './components/FieldGuideDrawer';
import { GratzelZeitungModal } from './components/GratzelZeitungModal';
import { ParkLifeModal } from './components/ParkLifeModal';
import { BackgammonGameModal } from './components/games/BackgammonGameModal';
import { BreakoutGameModal } from './components/games/BreakoutGameModal';
import { CatcherGameModal } from './components/games/CatcherGameModal';
import { ChessGameModal } from './components/games/ChessGameModal';
import { DominoesGameModal } from './components/games/DominoesGameModal';
import { MemoryGameModal } from './components/games/MemoryGameModal';
import { SnakeGameModal } from './components/games/SnakeGameModal';
import { SudokuGameModal } from './components/games/SudokuGameModal';
import { TetrisGameModal } from './components/games/TetrisGameModal';
import { TicTacToeLineModal } from './components/games/TicTacToeLineModal';
import { WhackSquirrelModal } from './components/games/WhackSquirrelModal';
import { MissionTracker } from './components/MissionTracker';
import { MobileActionPad, MobileThumbPad } from './components/MobileThumbPad';
import { RadarMinimap } from './components/RadarMinimap';
import { RouteFinderModal } from './components/RouteFinderModal';
import { TransitHubModal } from './components/TransitHubModal';
import { TreeInspectorCard } from './components/TreeInspectorCard';
import { TreeOnlyMap } from './components/TreeOnlyMap';
import { WorkoutHudModal } from './components/WorkoutHudModal';
import {
  ACHIEVEMENT_DEFS,
  evaluateNewUnlocks,
  loadAchievementState,
  saveAchievementState,
} from './data/achievements';
import { createInitialSideQuestState } from './data/parkElevationsData';
import { getLeagueSummary } from './services/gameChallengers';
import {
  buildParkMissions,
  generateBotanyQuiz,
  getParkSuperlatives,
} from './services/parkMissions';
import { loadViennaParkData, VIENNA_PARK_PRESETS } from './services/viennaGeoService';
import { ParkLayerFilter, ParkSceneEngine } from './three/ParkSceneEngine';
import {
  AchievementProgressState,
  ActiveBoardGame,
  ActiveRouteTarget,
  AroundYouSummary,
  BotanyQuizQuestion,
  CameraControlMode,
  CommentatorCallout,
  FestivalThemeId,
  GameStats,
  GratzelNewspaperIssue,
  MiniGameHudState,
  MissionTargetItem,
  NearbyFeature,
  NpcDialogueState,
  ParkKioskItemId,
  ParkMission,
  ParkWorldData,
  PicnicRecipeId,
  PublicToilet,
  SeasonMode,
  SideQuestId,
  StageTrackId,
  ThrowableKind,
  TimeOfDayMode,
  TreeColorMode,
  VehicleHudState,
  ViennaTree,
  WeatherMode,
  WorkoutStats,
} from './types/vienna';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'warn';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ParkSceneEngine | null>(null);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(VIENNA_PARK_PRESETS[0].id);
  const [parkData, setParkData] = useState<ParkWorldData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const [controlMode, setControlMode] = useState<CameraControlMode>('chase');
  const lastWalkModeRef = useRef<'chase' | 'fpv'>('chase');
  const [aerialDist, setAerialDist] = useState(95);
  const [treeColorMode, setTreeColorMode] = useState<TreeColorMode>('natural');
  const [filterMode, setFilterMode] = useState<ParkLayerFilter>('all');
  const [throwableKind, setThrowableKind] = useState<ThrowableKind>('rock');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayMode>('day');
  const [season, setSeason] = useState<SeasonMode>('summer');
  const [weather, setWeather] = useState<WeatherMode>('clear');
  // Start with dashboard & filters collapsed for immersive 3D walkthrough
  const [dockCollapsed, setDockCollapsed] = useState(true);
  const [muted, setMuted] = useState(false);
  const [gyroActive, setGyroActive] = useState(false);

  const [showTreeMap, setShowTreeMap] = useState(false);
  const [showFieldGuide, setShowFieldGuide] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);
  const [showRouteFinder, setShowRouteFinder] = useState(false);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showMobileRadar, setShowMobileRadar] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  const [playerPos, setPlayerPos] = useState({ x: 0, z: 14, yaw: 0 });
  const [aroundYou, setAroundYou] = useState<AroundYouSummary | null>(null);
  const [activeRoute, setActiveRoute] = useState<ActiveRouteTarget | null>(null);
  const activeRouteRef = useRef<ActiveRouteTarget | null>(null);
  activeRouteRef.current = activeRoute;

  const [selectedTree, setSelectedTree] = useState<ViennaTree | null>(null);
  const [selectedAmenity, setSelectedAmenity] = useState<NearbyFeature | null>(null);
  const [walkByTree, setWalkByTree] = useState<{ tree: ViennaTree; distance: number } | null>(null);
  const [walkByAmenity, setWalkByAmenity] = useState<NearbyFeature | null>(null);
  const [inspectorDismissedId, setInspectorDismissedId] = useState<string | null>(null);
  const [discoveredTreeIds, setDiscoveredTreeIds] = useState<Set<string>>(() => new Set());
  const [achievementState, setAchievementState] = useState<AchievementProgressState>(() =>
    loadAchievementState()
  );

  const [workout, setWorkout] = useState<WorkoutStats>(() => {
    try {
      const saved = localStorage.getItem('vienna-park-workout-v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          steps: Number(parsed.steps) || 0,
          distanceMeters: Number(parsed.distanceMeters) || 0,
          calories: Number(parsed.calories) || 0,
          activeSeconds: Number(parsed.activeSeconds) || 0,
          stepGoal: Number(parsed.stepGoal) || 2500,
          treesPassedCount: Number(parsed.treesPassedCount) || 0,
          ediblesSpottedCount: Number(parsed.ediblesSpottedCount) || 0,
          routesCompleted: Number(parsed.routesCompleted) || 0,
        };
      }
    } catch {
      // ignore
    }
    return {
      steps: 0,
      distanceMeters: 0,
      calories: 0,
      activeSeconds: 0,
      stepGoal: 2500,
      treesPassedCount: 0,
      ediblesSpottedCount: 0,
      routesCompleted: 0,
    };
  });
  const [gpsWalkActive, setGpsWalkActive] = useState(false);
  const [gpsWalkStatus, setGpsWalkStatus] = useState<string | null>(null);
  const gpsWatchRef = useRef<number | null>(null);
  const lastRealGpsRef = useRef<{ lon: number; lat: number } | null>(null);

  const [stats, setStats] = useState<GameStats>({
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
    totalSecrets: 6,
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
      stationName: '',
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
  });
  const [npcDialogue, setNpcDialogue] = useState<NpcDialogueState | null>(null);
  const npcDialogueTimerRef = useRef<number>(0);
  const [commentator, setCommentator] = useState<CommentatorCallout | null>(null);
  const commentatorTimerRef = useRef<number>(0);
  const [miniGame, setMiniGame] = useState<MiniGameHudState | null>(null);
  const [activeBoardGame, setActiveBoardGame] = useState<ActiveBoardGame>(null);
  const [showTransitHub, setShowTransitHub] = useState(false);
  const [newspaperIssues, setNewspaperIssues] = useState<GratzelNewspaperIssue[]>([]);
  const [showNewspaperModal, setShowNewspaperModal] = useState(false);
  const [parkLifeTab, setParkLifeTab] = useState<'stand' | 'quests' | 'league' | null>(null);
  const [vehicleState, setVehicleState] = useState<VehicleHudState>({
    mode: 'foot',
    label: 'On Foot',
    speedKmh: 0,
    tokensCollected: 0,
    totalTokens: 0,
  });
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number>(0);

  const [missions, setMissions] = useState<ParkMission[]>([]);
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null);
  const [beaconEnabled, setBeaconEnabled] = useState(true);
  const [quizQuestions, setQuizQuestions] = useState<BotanyQuizQuestion[]>([]);
  const [answeredQuizIds, setAnsweredQuizIds] = useState<Set<string>>(() => new Set());

  const showToast = useCallback((text: string, tone: 'info' | 'good' | 'warn' = 'info') => {
    window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('vienna-park-workout-v1', JSON.stringify(workout));
    } catch {
      // ignore
    }
  }, [workout]);

  const updateAchievements = useCallback(
    (updater: (prev: AchievementProgressState) => AchievementProgressState) => {
      setAchievementState((prev) => {
        const draft = updater(prev);
        const { nextState, newlyUnlocked } = evaluateNewUnlocks(draft);
        saveAchievementState(nextState);
        if (newlyUnlocked.length > 0) {
          const first = newlyUnlocked[0];
          parkAudio.playArcadeWin();
          window.setTimeout(() => {
            engineRef.current?.awardExternalPoints(
              first.rewardPts,
              `Achievement Unlocked: ${first.title}!`,
              true
            );
          }, 0);
        }
        return nextState;
      });
    },
    []
  );

  const handleAwardExternalPoints = useCallback(
    (pts: number, reason: string, bonusTreat?: boolean) => {
      engineRef.current?.awardExternalPoints(pts, reason, bonusTreat);
    },
    []
  );

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ParkSceneEngine(mount, {
      onSelectTree: (tree) => {
        setSelectedTree(tree);
        setSelectedAmenity(null);
        setInspectorDismissedId(null);
        setDiscoveredTreeIds((prev) => {
          if (prev.has(tree.id)) return prev;
          const next = new Set(prev);
          next.add(tree.id);
          updateAchievements((a) => ({
            ...a,
            treesDiscoveredTotal: Math.max(a.treesDiscoveredTotal, next.size),
            poisonCheckedTotal:
              tree.botanical.edibility === 'poisonous'
                ? a.poisonCheckedTotal + 1
                : a.poisonCheckedTotal,
          }));
          return next;
        });
      },
      onSelectAmenity: (feature) => {
        setSelectedTree(null);
        setSelectedAmenity(feature);
        setInspectorDismissedId(null);
        if (feature.kind === 'landmark') {
          updateAchievements((a) => {
            if (a.buildingsInspectedIds.includes(feature.item.id)) return a;
            return {
              ...a,
              buildingsInspectedIds: [...a.buildingsInspectedIds, feature.item.id],
            };
          });
        }
      },
      onProximityChange: (nearestTree, nearestAmenity) => {
        setWalkByTree(nearestTree);
        setWalkByAmenity(nearestAmenity);
        if (nearestTree) {
          setDiscoveredTreeIds((prev) => {
            if (prev.has(nearestTree.tree.id)) return prev;
            const next = new Set(prev);
            next.add(nearestTree.tree.id);
            const isEdible = nearestTree.tree.botanical.edibility === 'edible';
            setWorkout((w) => ({
              ...w,
              treesPassedCount: w.treesPassedCount + 1,
              ediblesSpottedCount: w.ediblesSpottedCount + (isEdible ? 1 : 0),
            }));
            updateAchievements((a) => ({
              ...a,
              treesDiscoveredTotal: Math.max(a.treesDiscoveredTotal, next.size),
              poisonCheckedTotal:
                nearestTree.tree.botanical.edibility === 'poisonous'
                  ? a.poisonCheckedTotal + 1
                  : a.poisonCheckedTotal,
            }));
            return next;
          });
        }
        if (nearestAmenity?.kind === 'landmark') {
          const lmId = nearestAmenity.item.id;
          updateAchievements((a) => {
            if (a.buildingsInspectedIds.includes(lmId)) return a;
            return {
              ...a,
              buildingsInspectedIds: [...a.buildingsInspectedIds, lmId],
            };
          });
        }
      },
      onAroundYouChange: (summary) => {
        setAroundYou(summary);
      },
      onAerialDistanceChange: (dist) => {
        setAerialDist(dist);
      },
      onVisitToilet: () => {
        updateAchievements((a) => ({
          ...a,
          wcVisitedTotal: a.wcVisitedTotal + 1,
        }));
      },
      onGyroStateChange: (active) => {
        setGyroActive(active);
      },
      onWorkoutProgress: (distDelta, secDelta) => {
        setWorkout((prev) => {
          const nextDist = prev.distanceMeters + distDelta;
          const nextSteps = Math.round(nextDist / 0.74);
          const nextCalories = Math.round(nextSteps * 0.042);
          if (Math.floor(nextSteps / 25) > Math.floor(prev.steps / 25)) {
            updateAchievements((a) => ({
              ...a,
              stepsTotal: Math.max(a.stepsTotal, nextSteps),
            }));
          }
          return {
            ...prev,
            distanceMeters: nextDist,
            steps: nextSteps,
            calories: nextCalories,
            activeSeconds: prev.activeSeconds + secDelta,
          };
        });
      },
      onRouteEvent: (evt) => {
        const cur = activeRouteRef.current;
        if (evt === 'arrived') {
          if (cur) {
            showToast(`Arrived at ${cur.label}! Tap Near chip below to inspect.`, 'good');
            engineRef.current?.awardExternalPoints(40, `Arrived at ${cur.label}!`);
          }
          setActiveRoute(null);
          setWorkout((w) => ({ ...w, routesCompleted: w.routesCompleted + 1 }));
          updateAchievements((a) => ({
            ...a,
            routesCompletedTotal: a.routesCompletedTotal + 1,
          }));
        } else if (evt === 'manual_pause') {
          setActiveRoute((r) => (r ? { ...r, autoWalk: false } : null));
        }
      },
      onPlayerMove: (x, z, yaw) => {
        setPlayerPos({ x, z, yaw });
      },
      onPointerLockChange: (locked) => {
        setPointerLocked(locked);
      },
      onContextLost: () => {
        setContextLost(true);
      },
      onStatsChange: (nextStats) => {
        setStats(nextStats);
        updateAchievements((a) => {
          if (
            nextStats.foragedCount <= a.foragedTotal &&
            nextStats.clearedPoisonCount <= a.poisonCheckedTotal &&
            nextStats.sportWins <= a.sportWinsTotal &&
            nextStats.acornsCollected <= a.acornsTotal
          ) {
            return a;
          }
          return {
            ...a,
            foragedTotal: Math.max(a.foragedTotal, nextStats.foragedCount),
            poisonCheckedTotal: Math.max(a.poisonCheckedTotal, nextStats.clearedPoisonCount),
            sportWinsTotal: Math.max(a.sportWinsTotal, nextStats.sportWins),
            acornsTotal: Math.max(a.acornsTotal, nextStats.acornsCollected),
          };
        });
      },
      onMiniGameChange: (mg) => {
        setMiniGame(mg);
      },
      onGameToast: (msg, tone) => {
        showToast(msg, tone);
      },
      onVehicleStateChange: (vs) => {
        setVehicleState(vs);
        if (vs.mode === 'tram' || vs.mode === 'boat') {
          updateAchievements((a) => ({
            ...a,
            usedTram: a.usedTram || vs.mode === 'tram',
            usedBoat: a.usedBoat || vs.mode === 'boat',
          }));
        }
      },
      onOpenBoardGame: (game) => {
        setActiveBoardGame(game);
      },
      onOpenTransitHub: () => {
        setShowTransitHub(true);
      },
      onThrowableChange: (k) => {
        setThrowableKind(k);
      },
      onNpcDialogueChange: (dlg) => {
        window.clearTimeout(npcDialogueTimerRef.current);
        setNpcDialogue(dlg);
        if (dlg) {
          npcDialogueTimerRef.current = window.setTimeout(() => {
            setNpcDialogue(null);
          }, 11000);
        }
      },
      onCommentatorChange: (callout) => {
        window.clearTimeout(commentatorTimerRef.current);
        setCommentator(callout);
        if (callout) {
          commentatorTimerRef.current = window.setTimeout(() => {
            setCommentator(null);
          }, 4200);
        }
      },
      onNewspaperIssue: (issue) => {
        setNewspaperIssues((prev) => [issue, ...prev].slice(0, 14));
      },
    });

    engineRef.current = engine;
    return () => {
      window.clearTimeout(toastTimerRef.current);
      window.clearTimeout(npcDialogueTimerRef.current);
      window.clearTimeout(commentatorTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast, updateAchievements]);

  const loadParkPreset = useCallback(async (presetId: string) => {
    const preset =
      VIENNA_PARK_PRESETS.find((p) => p.id === presetId) ?? VIENNA_PARK_PRESETS[0];
    setLoading(true);
    setLoadError(null);
    setGpsStatus(null);
    setSelectedTree(null);
    setSelectedAmenity(null);
    setWalkByTree(null);
    setWalkByAmenity(null);
    setInspectorDismissedId(null);

    try {
      const data = await loadViennaParkData({
        cacheKey: preset.id,
        parkName: preset.name,
        subtitle: preset.districtLabel,
        centerLon: preset.centerLon,
        centerLat: preset.centerLat,
        radiusMeters: preset.radiusMeters,
      });
      setParkData(data);
      engineRef.current?.loadWorld(data);
      updateAchievements((a) =>
        a.parksVisitedIds.includes(preset.id)
          ? a
          : { ...a, parksVisitedIds: [...a.parksVisitedIds, preset.id] }
      );
    } catch (err: any) {
      setLoadError(err?.message || 'Unable to load Vienna Baumkataster WFS data.');
    } finally {
      setLoading(false);
    }
  }, [updateAchievements]);

  useEffect(() => {
    loadParkPreset(selectedPresetId);
  }, [selectedPresetId, loadParkPreset]);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation not supported in this browser.');
      return;
    }
    setLoading(true);
    setLoadError(null);
    setGpsStatus('Locating GPS…');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const inVienna = lat >= 48.1 && lat <= 48.35 && lon >= 16.15 && lon <= 16.6;
        if (!inVienna) {
          setGpsStatus(
            `GPS (${lat.toFixed(3)}, ${lon.toFixed(3)}) is outside Vienna — explore Stadtpark or pick any Vienna park.`
          );
          setLoading(false);
          return;
        }
        try {
          const data = await loadViennaParkData({
            cacheKey: `gps-${lon.toFixed(4)}-${lat.toFixed(4)}`,
            parkName: 'My Current Park (GPS)',
            subtitle: `${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E`,
            centerLon: lon,
            centerLat: lat,
            radiusMeters: 340,
          });
          setParkData(data);
          engineRef.current?.loadWorld(data);
          setGpsStatus(null);
          updateAchievements((a) =>
            a.parksVisitedIds.includes('gps-park')
              ? a
              : { ...a, parksVisitedIds: [...a.parksVisitedIds, 'gps-park'] }
          );
        } catch (err: any) {
          setLoadError(err?.message || 'Failed loading Baumkataster at your GPS location.');
        } finally {
          setLoading(false);
        }
      },
      () => {
        setGpsStatus('Location permission declined — choose a Vienna park from the menu.');
        setLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (e.code === 'KeyM') {
        setShowTreeMap((v) => !v);
      } else if (e.code === 'KeyH') {
        setDockCollapsed((v) => !v);
      } else if (e.code === 'KeyF') {
        engineRef.current?.requestPointerLock();
      } else if (e.code === 'Escape') {
        setShowTreeMap(false);
        setShowAchievements(false);
        setShowRouteFinder(false);
        setShowWorkoutModal(false);
        setActiveBoardGame(null);
        setShowTransitHub(false);
        setShowNewspaperModal(false);
        setParkLifeTab(null);
        engineRef.current?.endMiniGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    engineRef.current?.setInputPaused(
      Boolean(
        activeBoardGame ||
          showTransitHub ||
          showTreeMap ||
          showAchievements ||
          showRouteFinder ||
          showWorkoutModal ||
          showNewspaperModal ||
          parkLifeTab
      )
    );
  }, [
    activeBoardGame,
    showTransitHub,
    showTreeMap,
    showAchievements,
    showRouteFinder,
    showWorkoutModal,
    showNewspaperModal,
    parkLifeTab,
  ]);

  const superlatives = useMemo(
    () => (parkData ? getParkSuperlatives(parkData.trees) : { tallestTree: null, oldestTree: null }),
    [parkData]
  );

  // Build real-data missions & quiz whenever a park loads
  useEffect(() => {
    if (!parkData) {
      setMissions([]);
      setActiveMissionId(null);
      setQuizQuestions([]);
      setAnsweredQuizIds(new Set());
      return;
    }
    const built = buildParkMissions(parkData);
    setMissions(built);
    setActiveMissionId(built[0]?.id ?? null);
    setQuizQuestions(generateBotanyQuiz(parkData));
    setAnsweredQuizIds(new Set());
  }, [parkData]);

  // Sync 3D Mission Beacon over the currently tracked uncompleted target
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!beaconEnabled || missions.length === 0) {
      engine.clearMissionBeaconTarget();
      return;
    }
    const currentMission =
      missions.find((m) => m.id === activeMissionId && !m.completed) ??
      missions.find((m) => !m.completed);
    if (!currentMission) {
      engine.clearMissionBeaconTarget();
      return;
    }
    const nextTarget = currentMission.targets.find((t) => !t.completed);
    if (nextTarget) {
      engine.setMissionBeaconTarget(nextTarget.x, nextTarget.z, currentMission.accentHex);
    } else {
      engine.clearMissionBeaconTarget();
    }
  }, [missions, activeMissionId, beaconEnabled]);

  // Auto-complete mission targets when walking near or clicking/inspecting them
  useEffect(() => {
    if (missions.length === 0) return;

    const selectedLandmarkId =
      selectedAmenity?.kind === 'landmark' ? selectedAmenity.item.id : null;
    const selectedFountainId =
      selectedAmenity?.kind === 'fountain' ? selectedAmenity.item.id : null;

    let anyChanged = false;
    const completedMissionRewards: Array<{ title: string; pts: number; fact: string }> = [];
    const discoveredSubTargets: Array<{ label: string }> = [];

    const nextMissions = missions.map((m) => {
      if (m.completed) return m;
      let missionChanged = false;
      const nextTargets = m.targets.map((t) => {
        if (t.completed) return t;
        const dist = Math.hypot(t.x - playerPos.x, t.z - playerPos.z);
        const reachedByWalk = dist < 9.2;
        const matchedSelection =
          (t.tree && selectedTree?.id === t.tree.id && dist < 24) ||
          (t.landmark && selectedLandmarkId === t.landmark.id && dist < 24) ||
          (t.fountain && selectedFountainId === t.fountain.id && dist < 24);

        if (reachedByWalk || matchedSelection) {
          missionChanged = true;
          anyChanged = true;
          discoveredSubTargets.push({ label: t.label });
          return { ...t, completed: true };
        }
        return t;
      });

      if (!missionChanged) return m;
      const allDone = nextTargets.every((t) => t.completed);
      if (allDone) {
        completedMissionRewards.push({
          title: m.title,
          pts: m.rewardPts,
          fact: m.learningFact,
        });
      }
      return {
        ...m,
        targets: nextTargets,
        completed: allDone,
      };
    });

    if (anyChanged) {
      setMissions(nextMissions);
      if (completedMissionRewards.length > 0) {
        parkAudio.playArcadeWin();
        const r = completedMissionRewards[0];
        engineRef.current?.awardExternalPoints(
          r.pts,
          `Mission Complete: ${r.title}!`,
          true
        );
        const nextOpen = nextMissions.find((m) => !m.completed);
        if (nextOpen) setActiveMissionId(nextOpen.id);
      } else if (discoveredSubTargets.length > 0) {
        parkAudio.playTokenPickup();
        engineRef.current?.awardExternalPoints(
          35,
          `Discovered ${discoveredSubTargets[0].label}!`
        );
      }
    }
  }, [missions, playerPos, selectedTree, selectedAmenity]);

  const mapMissionTargets = useMemo(() => {
    const active =
      missions.find((m) => m.id === activeMissionId && !m.completed) ??
      missions.find((m) => !m.completed);
    if (!active) return [];
    return active.targets.map((t) => ({
      x: t.x,
      z: t.z,
      label: t.badge || t.label,
      completed: t.completed,
      color: active.accentHex,
    }));
  }, [missions, activeMissionId]);

  const handleWalkToMissionTarget = useCallback((t: MissionTargetItem) => {
    if (!engineRef.current) return;
    engineRef.current.teleportTo(t.x, t.z + 5.2, t.x, t.z);
    engineRef.current.highlightPosition(t.x, t.z, 2.2);
    if (t.tree) {
      setSelectedTree(t.tree);
      setSelectedAmenity(null);
      setInspectorDismissedId(null);
    } else if (t.landmark) {
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'landmark', distance: 5.2, item: t.landmark });
      setInspectorDismissedId(null);
    } else if (t.fountain) {
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'fountain', distance: 5.2, item: t.fountain });
      setInspectorDismissedId(null);
    }
  }, []);

  const handleAnswerQuizCorrect = useCallback(
    (questionId: string, points: number, explanation: string) => {
      setAnsweredQuizIds((prev) => {
        if (prev.has(questionId)) return prev;
        const next = new Set(prev);
        next.add(questionId);
        return next;
      });
      parkAudio.playTokenPickup();
      engineRef.current?.awardExternalPoints(points, `Quiz Correct! ${explanation}`);
    },
    []
  );

  const handleStartRoute = useCallback(
    (target: ActiveRouteTarget) => {
      if (!engineRef.current || stats.consequence.controlsDisabled) return;
      setActiveRoute(target);
      engineRef.current.setNavigationRoute(
        target.x,
        target.z,
        target.colorHex,
        target.autoWalk,
        target.label
      );
      showToast(
        target.autoWalk
          ? `Walking you to ${target.label}…`
          : `Trajectory ready to ${target.label}`,
        'good'
      );
    },
    [showToast]
  );

  const handleStartNatureLoop = useCallback(() => {
    if (!parkData) return;
    const px = playerPos.x;
    const pz = playerPos.z;
    const cherries = parkData.trees.filter((t) =>
      /kirsch|prunus|apfel|birne|nuss|hasel/i.test(t.germanName)
    );
    if (cherries.length > 0) {
      const targetTree = [...cherries].sort(
        (a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)
      )[0];
      handleStartRoute({
        id: `route-tree-${targetTree.id}`,
        label: targetTree.germanName,
        sublabel: `Nature Walk · ${targetTree.heightText}`,
        category: 'edible',
        x: targetTree.x,
        z: targetTree.z,
        colorHex: '#22c55e',
        autoWalk: true,
        tree: targetTree,
      });
      return;
    }
    if (superlatives.tallestTree) {
      const tt = superlatives.tallestTree;
      handleStartRoute({
        id: `route-tree-${tt.id}`,
        label: tt.germanName,
        sublabel: `Tallest Tree · ${tt.heightText}`,
        category: 'tallest',
        x: tt.x,
        z: tt.z,
        colorHex: '#34d399',
        autoWalk: true,
        tree: tt,
      });
    }
  }, [parkData, playerPos.x, playerPos.z, superlatives.tallestTree, handleStartRoute]);

  const handleToggleGpsWalk = useCallback(() => {
    if (gpsWalkActive) {
      if (gpsWatchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
      }
      gpsWatchRef.current = null;
      lastRealGpsRef.current = null;
      setGpsWalkActive(false);
      setGpsWalkStatus('Live GPS step sync paused.');
      return;
    }
    if (!navigator.geolocation) {
      setGpsWalkStatus('Geolocation unavailable on this device.');
      return;
    }
    setGpsWalkActive(true);
    setGpsWalkStatus('Tracking live outdoor movement…');
    gpsWatchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lon = pos.coords.longitude;
        const lat = pos.coords.latitude;
        const prev = lastRealGpsRef.current;
        if (prev) {
          const cosLat = Math.cos((lat * Math.PI) / 180);
          const dx = (lon - prev.lon) * 111320 * cosLat;
          const dz = -(lat - prev.lat) * 110540;
          const dist = Math.hypot(dx, dz);
          if (dist >= 1.2 && dist <= 60) {
            engineRef.current?.syncRealGpsWalkStep(dx, dz);
            lastRealGpsRef.current = { lon, lat };
          }
        } else {
          lastRealGpsRef.current = { lon, lat };
        }
      },
      () => {
        setGpsWalkStatus('GPS signal paused or permission denied.');
        setGpsWalkActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );
  }, [gpsWalkActive]);

  useEffect(() => {
    return () => {
      if (gpsWatchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(gpsWatchRef.current);
      }
    };
  }, []);

  const handleToggleGyro = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isGyroActive()) {
      engine.disableGyroLook();
      showToast('360° Phone Look paused', 'info');
    } else {
      const res = await engine.enableGyroLook();
      showToast(res.message, res.ok ? 'good' : 'warn');
      if (res.ok) {
        updateAchievements((a) => ({ ...a, usedGyroLook: true }));
      }
    }
  }, [showToast, updateAchievements]);

  const handleJumpNearest = (
    target: 'fountain' | 'wc' | 'sport' | 'edible' | 'poisonous' | 'dogzone' | 'landmark'
  ) => {
    if (!parkData || !engineRef.current || stats.consequence.controlsDisabled) return;
    const px = playerPos.x;
    const pz = playerPos.z;

    if (target === 'wc') {
      if (parkData.toilets.length === 0) {
        showToast('No public WC Anlagen listed inside this park radius.', 'info');
        return;
      }
      const sorted = [...parkData.toilets].sort(
        (a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)
      );
      const chosen = sorted[0];
      engineRef.current.teleportTo(chosen.x, chosen.z + 3.8, chosen.x, chosen.z);
      engineRef.current.highlightPosition(chosen.x, chosen.z, 2.2);
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'toilet', distance: 3.8, item: chosen });
      setInspectorDismissedId(null);
      return;
    }

    if (target === 'landmark' && parkData.landmarks.length > 0) {
      const sorted = [...parkData.landmarks].sort(
        (a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)
      );
      const chosen =
        sorted.find((lm) => Math.hypot(lm.x - px, lm.z - pz) > 12) ?? sorted[0];
      engineRef.current.teleportTo(chosen.x, chosen.z + 8, chosen.x, chosen.z);
      engineRef.current.highlightPosition(chosen.x, chosen.z, 2.2);
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'landmark', distance: 8, item: chosen });
      setInspectorDismissedId(null);
      updateAchievements((a) =>
        a.buildingsInspectedIds.includes(chosen.id)
          ? a
          : { ...a, buildingsInspectedIds: [...a.buildingsInspectedIds, chosen.id] }
      );
      return;
    }

    if (target === 'fountain' && parkData.fountains.length > 0) {
      let best = parkData.fountains[0];
      let bestD = Infinity;
      for (const f of parkData.fountains) {
        const d = Math.hypot(f.x - px, f.z - pz);
        if (d < bestD) {
          bestD = d;
          best = f;
        }
      }
      engineRef.current.teleportTo(best.x, best.z + 3.2, best.x, best.z);
      engineRef.current.highlightPosition(best.x, best.z, 1.6);
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'fountain', distance: 3.2, item: best });
      setInspectorDismissedId(null);
      return;
    }

    if (target === 'sport' && parkData.sports.length > 0) {
      let best = parkData.sports[0];
      let bestD = Infinity;
      for (const s of parkData.sports) {
        const d = Math.hypot(s.x - px, s.z - pz);
        if (d < bestD) {
          bestD = d;
          best = s;
        }
      }
      engineRef.current.teleportTo(best.x, best.z + 6.5, best.x, best.z);
      engineRef.current.highlightPosition(best.x, best.z, 4.5);
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'sport', distance: 6.5, item: best });
      return;
    }

    if (target === 'dogzone' && parkData.dogZones.length > 0) {
      let best = parkData.dogZones[0];
      let bestD = Infinity;
      for (const dz of parkData.dogZones) {
        const d = Math.hypot(dz.centroid.x - px, dz.centroid.z - pz);
        if (d < bestD) {
          bestD = d;
          best = dz;
        }
      }
      engineRef.current.teleportTo(best.centroid.x, best.centroid.z);
      engineRef.current.highlightPosition(best.centroid.x, best.centroid.z, 5);
      setSelectedTree(null);
      setSelectedAmenity({ kind: 'dogzone', distance: 0, item: best });
      return;
    }

    if (target === 'edible' || target === 'poisonous') {
      const candidates = parkData.trees.filter((t) =>
        target === 'edible'
          ? t.botanical.edibility === 'edible'
          : t.botanical.edibility === 'poisonous'
      );
      if (candidates.length === 0) return;
      const sorted = [...candidates].sort(
        (a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)
      );
      const chosen =
        sorted.find((t) => Math.hypot(t.x - px, t.z - pz) > 6) ?? sorted[0];
      engineRef.current.teleportTo(chosen.x, chosen.z + 4.5, chosen.x, chosen.z);
      engineRef.current.highlightPosition(chosen.x, chosen.z, chosen.crownDiameterMeters * 0.35);
      setSelectedTree(chosen);
      setSelectedAmenity(null);
      setInspectorDismissedId(null);
    }
  };

  const handleJumpHunt = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || stats.consequence.controlsDisabled) return;
    const spot = engine.getHuntingSpot();
    if (!spot) {
      showToast('Jagdgebiet & Wald-BBQ is still loading…', 'info');
      return;
    }
    engine.teleportTo(spot.x, spot.z + 5.5, spot.bbqX, spot.bbqZ);
    engine.highlightPosition(spot.bbqX, spot.bbqZ, 3.2);
    showToast(
      'Jagdgebiet & Wald-BBQ! Set Spring Traps (R) or throw stones at Wildschwein, Reh, Bambi & Wolf!',
      'good'
    );
  }, [showToast]);

  // Only show the detail inspector popup on explicit user selection (never automatic on walk-by)
  const activeTree = selectedTree;
  const activeTreeDist = selectedTree
    ? Math.hypot(selectedTree.x - playerPos.x, selectedTree.z - playerPos.z)
    : undefined;
  const activeAmenity = selectedAmenity;
  const activeCardId =
    activeTree?.id ??
    (activeAmenity && activeAmenity.kind !== 'tree' ? activeAmenity.item.id : null);
  const showInspector = activeCardId !== null && activeCardId !== inspectorDismissedId;

  const routeBearing = useMemo(() => {
    if (!activeRoute) return null;
    const dx = activeRoute.x - playerPos.x;
    const dz = activeRoute.z - playerPos.z;
    const dist = Math.round(Math.hypot(dx, dz));
    const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return {
      dist,
      dir: dirs[Math.round(deg / 45) % 8],
      steps: Math.max(1, Math.round(dist / 0.74)),
    };
  }, [activeRoute, playerPos.x, playerPos.z]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#0d1410]">
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {controlMode === 'fpv' && !showTreeMap && (
        <div className="pointer-events-none fixed left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 opacity-45">
          <Crosshair className="h-5 w-5 text-white drop-shadow" />
        </div>
      )}

      {/* Top Bar — Clean Mobile-First Header with 3D ↔ Street Map Toggle */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 sm:gap-4 border-b border-white/10 bg-[#0d1510]/94 px-2.5 sm:px-5 py-2">
        <div className="flex items-center gap-2 shrink-0">
          <Trees className="h-5 w-5 text-emerald-400" />
          <span className="hidden md:inline font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            Vienna Baumkataster
          </span>
        </div>

        <nav className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 overflow-x-auto">
          <select
            aria-label="Select Vienna Park"
            value={selectedPresetId}
            onChange={(e) => setSelectedPresetId(e.target.value)}
            className="max-w-[126px] sm:max-w-none truncate rounded-lg border border-white/15 bg-[#15221a] px-2 sm:px-3 py-1.5 text-xs font-medium text-white focus:border-emerald-400 focus:outline-none shrink-0"
          >
            {VIENNA_PARK_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.districtLabel})
              </option>
            ))}
          </select>

          <button
            onClick={handleUseCurrentLocation}
            title="Load real park trees around my GPS location"
            className="flex min-h-[34px] items-center gap-1 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
          >
            <LocateFixed className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">My Current Park</span>
          </button>

          <button
            onClick={() => setShowFieldGuide((v) => !v)}
            className="flex min-h-[34px] items-center gap-1 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            <span className="hidden sm:inline">Guide</span>
          </button>

          <button
            onClick={() => setParkLifeTab('stand')}
            title="Park Stand, City Quests & Unified League Ladder"
            className="flex min-h-[34px] items-center gap-1 text-xs font-semibold text-amber-200 hover:text-amber-100 whitespace-nowrap shrink-0"
          >
            <Store className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden md:inline">Park Life</span>
          </button>

          <button
            onClick={() => setShowNewspaperModal(true)}
            title="Die Grätzl-Zeitung · Park Headlines"
            className="flex min-h-[34px] items-center gap-1 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap shrink-0 tabular-nums"
          >
            <Newspaper className="h-3.5 w-3.5 text-amber-300" />
            {newspaperIssues.length > 0 && (
              <span className="font-mono text-[10px] text-amber-300">{newspaperIssues.length}</span>
            )}
          </button>

          <button
            onClick={() => setShowAchievements(true)}
            title="Explorer Achievements & Rank"
            className="flex min-h-[34px] items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap shrink-0 tabular-nums"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
            <span>
              {achievementState.unlockedIds.length}/{ACHIEVEMENT_DEFS.length}
            </span>
          </button>
        </nav>

        {/* Seamless 1-Tap 3D Walk <-> Aerial View <-> Street Map Switcher */}
        <div className="flex items-center gap-0.5 rounded-lg border border-white/15 bg-[#15221a] p-0.5 shrink-0">
          <button
            type="button"
            disabled={stats.consequence.controlsDisabled}
            onClick={() => {
              setShowTreeMap(false);
              const walkMode = lastWalkModeRef.current;
              setControlMode(walkMode);
              engineRef.current?.setControlMode(walkMode);
            }}
            className={`flex min-h-[32px] items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
              !showTreeMap && controlMode !== 'aerial'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            <span>3D</span>
          </button>
          <button
            type="button"
            disabled={stats.consequence.controlsDisabled}
            onClick={() => {
              setShowTreeMap(false);
              if (controlMode !== 'aerial') {
                lastWalkModeRef.current = controlMode;
              }
              setControlMode('aerial');
              engineRef.current?.setControlMode('aerial');
            }}
            className={`flex min-h-[32px] items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
              !showTreeMap && controlMode === 'aerial'
                ? 'bg-sky-600 text-white'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Aerial</span>
          </button>
          <button
            type="button"
            disabled={stats.consequence.controlsDisabled}
            onClick={() => setShowTreeMap(true)}
            className={`flex min-h-[32px] items-center gap-1 rounded-md px-2 sm:px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
              showTreeMap ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Map</span>
          </button>
        </div>
      </header>

      {/* Police Arrest Drive / Crowd 30s Paralysis Consequence Banner */}
      {!showTreeMap && stats.consequence.mode !== 'none' && (
        <div
          className={`pointer-events-none fixed left-1/2 top-15 z-35 w-[min(460px,94vw)] -translate-x-1/2 rounded-xl border px-4 py-2.5 text-xs shadow-2xl ${
            stats.consequence.mode === 'paralyzed'
              ? 'border-orange-400/80 bg-[#2a110c]/96 text-orange-100'
              : stats.consequence.mode === 'arrest_drive'
              ? 'border-sky-400/80 bg-[#0d172a]/96 text-sky-100'
              : 'border-red-400/75 bg-[#261018]/95 text-red-100'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {stats.consequence.controlsDisabled ? (
                <Lock className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-400" />
              )}
              <div className="min-w-0">
                <div className="font-bold tracking-tight text-white truncate">
                  {stats.consequence.mode === 'paralyzed'
                    ? 'PARALYZED BY ANGRY CROWD'
                    : stats.consequence.mode === 'arrest_drive'
                    ? 'ARRESTED BY WIENER POLIZEI'
                    : 'WIENER POLIZEI PATROL CAR INBOUND'}
                </div>
                <div className="text-[11px] text-slate-200 truncate">
                  {stats.consequence.mode === 'paralyzed'
                    ? 'Controls disabled until you recover'
                    : stats.consequence.mode === 'arrest_drive'
                    ? `Driven to ${stats.consequence.stationName} · Controls disabled`
                    : `Pulling over for: ${stats.consequence.reason}`}
                </div>
              </div>
            </div>
            <div className="shrink-0 font-mono text-sm font-bold text-amber-300 tabular-nums">
              {stats.consequence.mode === 'paralyzed'
                ? `${stats.consequence.remainingSec}s`
                : stats.consequence.mode === 'arrest_drive'
                ? `${stats.consequence.distanceToStationMeters} m`
                : `${stats.consequence.distanceToStationMeters} m`}
            </div>
          </div>
          {stats.consequence.mode === 'paralyzed' && (
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full bg-amber-400 transition-all duration-200"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (stats.consequence.remainingSec / 30) * 100)
                  )}%`,
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Aerial Deep Zoom & Recenter Controls */}
      {controlMode === 'aerial' && !showTreeMap && (
        <div className="fixed right-2.5 sm:right-4 top-14 sm:top-16 z-25 flex flex-col items-end gap-1.5">
          <div className="flex flex-col items-center gap-1 rounded-xl border border-sky-400/35 bg-[#0d171c]/94 p-1.5 shadow-2xl">
            <button
              type="button"
              onClick={() => engineRef.current?.zoomAerial(0.65)}
              title="Zoom In Deep (down to 4.5m)"
              aria-label="Aerial zoom in"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#162730] text-sky-200 hover:bg-sky-600 hover:text-white"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <span className="font-mono text-[10px] font-semibold text-sky-300 tabular-nums">
              {aerialDist}m
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.zoomAerial(1.45)}
              title="Zoom Out"
              aria-label="Aerial zoom out"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#162730] text-sky-200 hover:bg-sky-600 hover:text-white"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.recenterAerial()}
              title="Center on my park location"
              aria-label="Center aerial camera on player"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-950/80 text-emerald-300 hover:bg-emerald-700 hover:text-white"
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          </div>
          {!activeRoute && (
            <button
              type="button"
              onClick={() => setShowRouteFinder(true)}
              className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-[#0d171c]/94 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 shadow-lg hover:bg-sky-800 hover:text-white"
            >
              <Navigation className="h-3.5 w-3.5 text-sky-400" />
              <span>Route POI</span>
            </button>
          )}
        </div>
      )}

      {/* Active Route Trajectory Navigation Pill */}
      {activeRoute && routeBearing && !showTreeMap && (
        <div className="fixed left-1/2 top-14 z-25 flex w-[min(460px,96vw)] -translate-x-1/2 items-center justify-between gap-2 rounded-xl border border-sky-400/45 bg-[#0e1a20]/96 px-3 py-1.5 text-xs text-slate-100 shadow-2xl">
          <div className="flex min-w-0 items-center gap-2">
            <Navigation className="h-4 w-4 shrink-0 text-sky-400" />
            <div className="min-w-0">
              <div className="truncate font-semibold text-white">{activeRoute.label}</div>
              <div className="truncate font-mono text-[11px] text-sky-200 tabular-nums">
                {routeBearing.dist} m {routeBearing.dir} · ~{routeBearing.steps} steps
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                const next = !activeRoute.autoWalk;
                setActiveRoute((r) => (r ? { ...r, autoWalk: next } : null));
                engineRef.current?.setRouteAutoWalk(next);
              }}
              className={`flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white ${
                activeRoute.autoWalk
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {activeRoute.autoWalk ? (
                <>
                  <Pause className="h-3 w-3" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3" />
                  <span>Walk Me</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRoute(null);
                engineRef.current?.clearNavigationRoute();
              }}
              aria-label="Clear active route"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hundezone Dog Chase Alert Banner */}
      {stats.insideDogZoneName && !showTreeMap && (
        <div className="fixed left-1/2 top-14 z-25 -translate-x-1/2 flex items-center gap-3 rounded-lg border border-red-500/50 bg-red-950/95 px-4 py-2 text-xs text-red-100 shadow-2xl">
          <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
          <span className="font-medium">
            Inside {stats.insideDogZoneName} Hundezone — {stats.dogsChasing} guard dogs chasing!
          </span>
          <button
            onClick={() => engineRef.current?.tossDogTreat()}
            className="flex items-center gap-1 rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500 whitespace-nowrap"
          >
            <Bone className="h-3 w-3" />
            <span>Toss Treat ({stats.treats})</span>
          </button>
        </div>
      )}

      {/* GPS or Pointer Lock Notice */}
      {!stats.insideDogZoneName && (gpsStatus || pointerLocked) && (
        <div className="pointer-events-none fixed left-1/2 top-14 z-20 -translate-x-1/2 rounded-lg border border-white/15 bg-[#0f1813]/95 px-3.5 py-1.5 text-xs text-slate-200 shadow-lg">
          {pointerLocked
            ? 'Cursor locked — press Esc to release cursor'
            : gpsStatus}
        </div>
      )}

      {/* Snowball Duel Live Score & Countdown */}
      {stats.snowballDuelActive && !showTreeMap && (
        <div className="fixed left-1/2 top-15 z-30 -translate-x-1/2 flex items-center gap-3 rounded-xl border border-sky-400/60 bg-[#0b1b26]/96 px-4 py-2 text-xs text-sky-100 shadow-2xl tabular-nums">
          <Snowflake className="h-4 w-4 text-sky-300 shrink-0" />
          <span className="font-bold">Snowball Duel</span>
          <span className="font-mono font-bold text-amber-300">
            {stats.snowballDuelScore} hits
          </span>
          <span className="font-mono font-bold text-white">
            {Math.ceil(stats.snowballDuelTimeLeft)}s
          </span>
          <span className="hidden sm:inline text-[11px] text-sky-200/80">
            Hit Snowman Targets (G / Click)
          </span>
        </div>
      )}

      {/* Live Wanted Stars, Hiding Cover, Dackel Sisi, Side Quest, Karma & Buff Status Chips */}
      {!showTreeMap &&
        (stats.wantedStars > 0 ||
          stats.isHiddenInCover ||
          stats.companionAdopted ||
          stats.activeSideQuest !== null ||
          stats.rangerHeat > 0 ||
          stats.activeBuff !== null ||
          stats.crownUnlocked ||
          stats.musicianDuetsUnlocked ||
          stats.karma !== 0) && (
          <div
            className={`fixed top-28 sm:top-14 z-20 flex flex-col items-end gap-1.5 ${
              controlMode === 'aerial' ? 'right-15 sm:right-16' : 'right-3 sm:right-4'
            }`}
          >
            {stats.wantedStars > 0 && (
              <div className="flex items-center gap-1.5 rounded-lg border border-red-400/70 bg-[#2a0f14]/96 px-2.5 py-1 text-[11px] font-bold text-red-100 shadow-lg tabular-nums">
                <div className="flex items-center gap-0.5 text-amber-300">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${
                        s <= stats.wantedStars ? 'fill-amber-300 text-amber-300' : 'text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <span>{stats.wantedStars >= 4 ? 'HELI CHASE' : stats.wantedStars === 3 ? 'K9 UNIT' : 'WANTED'}</span>
              </div>
            )}
            {stats.isHiddenInCover && (
              <div className="flex items-center gap-1.5 rounded-lg border border-emerald-400/60 bg-[#0b2419]/96 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 shadow-lg">
                <Shield className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                <span>In Cover: {stats.hideoutSpotName}</span>
              </div>
            )}
            {stats.companionAdopted && (
              <div className="pointer-events-none flex max-w-[235px] items-center gap-1.5 rounded-lg border border-amber-400/45 bg-[#19160d]/94 px-2.5 py-1 text-[11px] text-amber-100 shadow-lg">
                <Bone className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span className="truncate">{stats.companionHintText}</span>
              </div>
            )}
            {stats.activeSideQuest && (
              <button
                type="button"
                onClick={() => setParkLifeTab('quests')}
                className="flex max-w-[235px] items-center gap-1.5 rounded-lg border border-sky-400/45 bg-[#0e1a24]/95 px-2.5 py-1 text-[11px] font-medium text-sky-100 shadow-lg hover:bg-[#142533] tabular-nums"
              >
                <Compass className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                <span className="truncate">{stats.activeSideQuest.title}</span>
                <span className="font-mono text-[10px] text-sky-300 shrink-0">
                  {stats.activeSideQuest.progress}/{stats.activeSideQuest.goal}
                </span>
              </button>
            )}
            {stats.rangerHeat > 0 && (
              <div className="pointer-events-none flex items-center gap-1.5 rounded-lg border border-red-400/65 bg-[#291014]/96 px-2.5 py-1 text-[11px] font-semibold text-red-100 shadow-lg tabular-nums">
                <ShieldAlert className="h-3.5 w-3.5 text-red-400 shrink-0" />
                <span>Parkwacht Alert {stats.rangerHeat}/3</span>
              </div>
            )}
            {stats.activeBuff && (
              <div className="pointer-events-none flex items-center gap-1.5 rounded-lg border border-amber-400/55 bg-[#1e1a0e]/95 px-2.5 py-1 text-[11px] font-semibold text-amber-100 shadow-lg tabular-nums">
                <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
                <span>
                  {stats.activeBuff.label} · {Math.ceil(stats.activeBuff.remainingSec)}s
                </span>
              </div>
            )}
            {(stats.crownUnlocked || stats.musicianDuetsUnlocked || stats.karma !== 0) && (
              <div className="pointer-events-none flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0e1712]/94 px-2.5 py-1 text-[11px] font-medium text-slate-100 shadow-lg tabular-nums">
                {stats.crownUnlocked && <Crown className="h-3.5 w-3.5 text-amber-300 shrink-0" />}
                {stats.musicianDuetsUnlocked && (
                  <Music className="h-3.5 w-3.5 text-sky-300 shrink-0" />
                )}
                <span>{stats.leagueRank}</span>
                <span className="font-mono text-[10px] text-emerald-300">
                  {stats.karma >= 0 ? `+${stats.karma}` : stats.karma}
                </span>
              </div>
            )}
          </div>
        )}

      {/* Active Straßenbahn / River Boat / Fiaker / Bike / E-Scooter HUD Bar */}
      {vehicleState.mode !== 'foot' && !showTreeMap && (
        <div className="fixed left-1/2 top-16 z-25 -translate-x-1/2 flex flex-wrap items-center gap-2.5 sm:gap-3 rounded-xl border border-sky-400/40 bg-[#0e181d]/96 px-3.5 py-2 text-xs text-slate-100 shadow-2xl">
          {vehicleState.mode === 'tram' ? (
            <TramFront className="h-4 w-4 text-red-400 shrink-0" />
          ) : vehicleState.mode === 'boat' ? (
            <Ship className="h-4 w-4 text-sky-400 shrink-0" />
          ) : vehicleState.mode === 'fiaker' ? (
            <Crown className="h-4 w-4 text-amber-400 shrink-0" />
          ) : vehicleState.mode === 'bike' ? (
            <Bike className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <Zap className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span className="font-semibold text-white">{vehicleState.label}</span>
          <span className="font-mono text-amber-300 tabular-nums">{vehicleState.speedKmh} km/h</span>
          {vehicleState.totalTokens > 0 && (
            <span className="text-slate-300 tabular-nums">
              {vehicleState.tokensCollected}/{vehicleState.totalTokens}{' '}
              {vehicleState.mode === 'tram' ? 'Tokens' : 'River Stars'}
            </span>
          )}
          {(vehicleState.mode === 'tram' ||
            vehicleState.mode === 'bike' ||
            vehicleState.mode === 'scooter' ||
            vehicleState.mode === 'fiaker') && (
            <button
              onClick={() => engineRef.current?.ringTramBell()}
              className="flex items-center gap-1 rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-500"
            >
              <Bell className="h-3 w-3" />
              <span>
                {vehicleState.mode === 'tram'
                  ? 'Bim Bell'
                  : vehicleState.mode === 'fiaker'
                  ? 'Carriage Bell'
                  : 'Bell (Space)'}
              </span>
            </button>
          )}
          <button
            onClick={() => engineRef.current?.exitVehicleMode()}
            className="flex items-center gap-1 rounded-md bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-600"
          >
            <LogOut className="h-3 w-3" />
            <span>
              {vehicleState.mode === 'tram' || vehicleState.mode === 'fiaker'
                ? 'Hop Off (E)'
                : vehicleState.mode === 'boat'
                ? 'Dock Boat (E)'
                : 'Park (E)'}
            </span>
          </button>
        </div>
      )}

      {/* Sports-style Park Commentator Callout Banner */}
      {commentator && !showTreeMap && (
        <div
          className={`pointer-events-none fixed left-1/2 z-30 w-[min(440px,92vw)] -translate-x-1/2 rounded-xl border px-3.5 py-2 text-xs text-slate-100 shadow-2xl ${
            vehicleState.mode !== 'foot' || activeRoute ? 'top-30' : 'top-16'
          } ${
            commentator.tone === 'chaos'
              ? 'border-orange-400/75 bg-[#23120c]/96'
              : commentator.tone === 'gem'
              ? 'border-cyan-400/75 bg-[#0c1d24]/96'
              : 'border-amber-400/70 bg-[#1a180d]/96'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <Megaphone
                className={`h-4 w-4 shrink-0 ${
                  commentator.tone === 'chaos'
                    ? 'text-orange-400'
                    : commentator.tone === 'gem'
                    ? 'text-cyan-300'
                    : 'text-amber-300'
                }`}
              />
              <div className="min-w-0">
                <div className="truncate font-bold tracking-tight text-white">
                  {commentator.headline}
                </div>
                <div className="truncate text-[11px] text-slate-300">{commentator.subline}</div>
              </div>
            </div>
            {commentator.comboCount >= 2 && (
              <span className="shrink-0 rounded-md border border-amber-400/60 bg-amber-500/20 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200 tabular-nums">
                {commentator.comboCount}x COMBO
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interactive NPC Speech / Challenge / Busker Tipping Banner */}
      {npcDialogue && !showTreeMap && !miniGame?.active && (
        <div
          className={`fixed left-1/2 z-26 w-[min(460px,94vw)] -translate-x-1/2 rounded-xl border px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl ${
            commentator
              ? vehicleState.mode !== 'foot' || activeRoute
                ? 'top-44'
                : 'top-32'
              : vehicleState.mode !== 'foot' || activeRoute
              ? 'top-29'
              : 'top-16'
          } ${
            npcDialogue.tone === 'challenge'
              ? 'border-amber-400/50 bg-[#19150d]/96'
              : npcDialogue.tone === 'spicy'
              ? 'border-rose-400/50 bg-[#1c1012]/96'
              : 'border-emerald-400/45 bg-[#0e1913]/96'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2">
              <MessageSquare
                className={`mt-0.5 h-4 w-4 shrink-0 ${
                  npcDialogue.tone === 'challenge'
                    ? 'text-amber-400'
                    : npcDialogue.tone === 'spicy'
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <span className="font-semibold text-white">{npcDialogue.speaker}</span>
                  <span className="text-[10px] text-slate-400">· {npcDialogue.role}</span>
                </div>
                <p className="mt-0.5 leading-snug text-slate-200">{npcDialogue.text}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNpcDialogue(null)}
              aria-label="Close NPC remark"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {npcDialogue.actionLabel && npcDialogue.actionKind && (
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const kind = npcDialogue.actionKind;
                  const targetId = npcDialogue.targetId;
                  if (
                    kind === 'chess' ||
                    kind === 'backgammon' ||
                    kind === 'dominoes' ||
                    kind === 'tictactoe' ||
                    kind === 'snake' ||
                    kind === 'whack' ||
                    kind === 'breakout'
                  ) {
                    setNpcDialogue(null);
                    setActiveBoardGame(kind);
                  } else if (kind === 'bbq') {
                    setNpcDialogue(null);
                    engineRef.current?.cookBbqAction();
                  } else if (kind === 'sport') {
                    const spot = parkData?.sports.find((s) => s.id === targetId);
                    setNpcDialogue(null);
                    engineRef.current?.startNearbySportMiniGame(spot);
                  } else if (kind === 'tip') {
                    engineRef.current?.tipMusician(targetId, 2);
                  } else if (kind === 'vehicle') {
                    setNpcDialogue(null);
                    engineRef.current?.enterTwoWheelMode(targetId);
                  } else if (kind === 'festival-egg') {
                    setNpcDialogue(null);
                    engineRef.current?.unlockStreetFestival();
                  } else if (kind === 'festival-stand') {
                    engineRef.current?.interactFestivalStand();
                  } else if (kind === 'festival-stage') {
                    const order: StageTrackId[] = [
                      'mozart_nachtmusik',
                      'mozart_turca',
                      'beethoven_elise',
                      'beethoven_joy',
                      'bach_minuet',
                      'bach_prelude',
                    ];
                    const next = order[(order.indexOf(stats.stageTrack) + 1) % order.length];
                    engineRef.current?.setStageTrack(next);
                  } else if (kind === 'fiaker') {
                    setNpcDialogue(null);
                    engineRef.current?.enterFiakerMode();
                  } else if (kind === 'adopt-dackel') {
                    setNpcDialogue(null);
                    engineRef.current?.adoptCompanionDog();
                  } else if (kind === 'open-kiosk') {
                    setNpcDialogue(null);
                    setParkLifeTab('stand');
                  } else if (kind === 'snowball-duel') {
                    setNpcDialogue(null);
                    engineRef.current?.startSnowballDuel();
                  } else if (kind === 'open-quests') {
                    setNpcDialogue(null);
                    setParkLifeTab('quests');
                  } else if (kind === 'collect-cog') {
                    setNpcDialogue(null);
                    engineRef.current?.collectLostBrassCog();
                  }
                }}
                className={`flex min-h-[32px] items-center gap-1.5 rounded-lg px-3 py-1 text-[11px] font-semibold text-white shadow ${
                  npcDialogue.actionKind === 'tip'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-amber-600 hover:bg-amber-500'
                }`}
              >
                <span>{npcDialogue.actionLabel}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Interactive Sport Mini-Game Overlay */}
      {miniGame && miniGame.active && !showTreeMap && (
        <div
          className={`fixed left-1/2 top-16 z-30 w-[min(460px,92vw)] -translate-x-1/2 rounded-xl border bg-[#0e1712]/96 p-4 text-slate-100 shadow-2xl ${
            miniGame.isMoneyball ? 'border-amber-400/70' : 'border-rose-500/40'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-medium text-rose-300 uppercase tracking-wide">
                {miniGame.kind === 'basketball'
                  ? `3-Point Contest · Rack ${miniGame.shootoutRack ?? 1}/5 · Shot ${miniGame.round}/${miniGame.maxRounds}`
                  : `${miniGame.kind} with NPCs`}
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                {miniGame.spotName}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              {miniGame.kind === 'basketball' ? (
                <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="rounded bg-emerald-950/90 border border-emerald-500/40 px-2 py-0.5 font-semibold text-emerald-300">
                    {miniGame.shootoutPts ?? 0} pts
                  </span>
                  {(miniGame.shootoutStreak ?? 0) >= 2 && (
                    <span className="rounded bg-amber-950/90 border border-amber-500/40 px-2 py-0.5 font-semibold text-amber-300">
                      {miniGame.shootoutStreak}x Streak
                    </span>
                  )}
                  <span
                    className={`font-semibold ${
                      (miniGame.shootoutTimeLeft ?? 45) <= 10 ? 'text-red-400' : 'text-sky-300'
                    }`}
                  >
                    {Math.ceil(miniGame.shootoutTimeLeft ?? 45)}s
                  </span>
                </div>
              ) : (
                <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums">
                  Score {miniGame.score}/{miniGame.maxRounds}
                </span>
              )}
              <button
                onClick={() => engineRef.current?.endMiniGame()}
                aria-label="Exit mini game"
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <p
            className={`mt-1.5 text-xs ${
              miniGame.isMoneyball ? 'font-semibold text-amber-300' : 'text-slate-300'
            }`}
          >
            {miniGame.feedbackText}
          </p>

          {/* Timing Meter */}
          <div className="relative mt-3 h-5 w-full overflow-hidden rounded-lg border border-white/15 bg-[#19261f]">
            <div
              className={`absolute inset-y-0 border-x ${
                miniGame.isMoneyball
                  ? 'bg-amber-400/50 border-amber-300'
                  : 'bg-emerald-500/45 border-emerald-400'
              }`}
              style={{
                left: `${miniGame.sweetSpotStart * 100}%`,
                width: `${(miniGame.sweetSpotEnd - miniGame.sweetSpotStart) * 100}%`,
              }}
            />
            <div
              className="absolute inset-y-0 w-2 -translate-x-1/2 rounded bg-white shadow"
              style={{ left: `${miniGame.meterValue * 100}%` }}
            />
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => engineRef.current?.triggerMiniGameAction()}
              disabled={!miniGame.waitingInput}
              className={`flex-1 rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                miniGame.isMoneyball
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              {miniGame.kind === 'tabletennis'
                ? 'Hit Paddle! (Space)'
                : miniGame.kind === 'basketball'
                ? miniGame.isMoneyball
                  ? 'Shoot Moneyball +2! (Space)'
                  : 'Shoot 3-Pointer! (Space)'
                : miniGame.kind === 'football'
                ? 'Kick Penalty! (Space)'
                : 'Complete Rep! (Space)'}
            </button>
            <button
              onClick={() => engineRef.current?.endMiniGame()}
              className="rounded-lg border border-white/15 bg-[#16231c] px-3 py-2 text-xs font-medium text-slate-300 hover:text-white"
            >
              Leave
            </button>
          </div>
        </div>
      )}

      {/* Game Feedback Toast */}
      {toast && (
        <div
          className={`pointer-events-none fixed bottom-28 left-1/2 z-30 -translate-x-1/2 rounded-lg border px-4 py-2 text-xs font-medium shadow-2xl ${
            toast.tone === 'good'
              ? 'border-emerald-500/45 bg-emerald-950/95 text-emerald-100'
              : toast.tone === 'warn'
              ? 'border-red-500/45 bg-red-950/95 text-red-100'
              : 'border-white/15 bg-[#0f1813]/95 text-slate-100'
          }`}
        >
          {toast.text}
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0d1410]/80">
          <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-[#121d17] px-6 py-4 text-sm text-white shadow-2xl">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            <span>Fetching live Vienna Baumkataster &amp; spawning park actors…</span>
          </div>
        </div>
      )}

      {loadError && !loading && (
        <div className="fixed left-1/2 top-20 z-30 -translate-x-1/2 rounded-xl border border-red-500/40 bg-red-950/95 px-5 py-3 text-xs text-red-100 shadow-xl">
          <span>{loadError}</span>
          <button
            onClick={() => loadParkPreset(selectedPresetId)}
            className="ml-3 underline font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1410] p-6 text-center">
          <div className="max-w-md rounded-xl border border-white/15 bg-[#121d17] p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              3D Graphics Context Paused
            </h2>
            <p className="mt-2 text-xs text-slate-300">
              WebGL context was temporarily suspended. You can still inspect every tree on the
              botanical map or reload the page.
            </p>
            <button
              onClick={() => setShowTreeMap(true)}
              className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Open Tree-Only Map
            </button>
          </div>
        </div>
      )}

      {parkData && !showTreeMap && missions.length > 0 && !activeRoute && (
        <MissionTracker
          missions={missions}
          activeMissionId={activeMissionId}
          beaconEnabled={beaconEnabled}
          playerPos={playerPos}
          quizQuestions={quizQuestions}
          answeredQuizIds={answeredQuizIds}
          onSelectMission={(id) => {
            setActiveMissionId(id);
            setBeaconEnabled(true);
          }}
          onToggleBeacon={() => setBeaconEnabled((v) => !v)}
          onWalkToTarget={handleWalkToMissionTarget}
          onAnswerQuizCorrect={handleAnswerQuizCorrect}
        />
      )}

      {/* Desktop Street Radar + Mobile Toggleable Corner Street Radar */}
      {parkData && !showTreeMap && (
        <>
          <div className="fixed bottom-4 left-4 z-20 hidden sm:block">
            <RadarMinimap
              data={parkData}
              playerPos={playerPos}
              missionTargets={mapMissionTargets}
              routeTarget={activeRoute}
              onOpenFullMap={() => setShowTreeMap(true)}
            />
          </div>

          <button
            type="button"
            onClick={() => setShowMobileRadar((v) => !v)}
            title="Toggle Street & Building Mini Radar"
            className={`fixed right-3 bottom-44 z-20 flex sm:hidden h-9 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-semibold shadow-lg ${
              showMobileRadar
                ? 'border-emerald-400/60 bg-emerald-950/95 text-emerald-200'
                : 'border-white/15 bg-[#0e1712]/92 text-slate-200'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5 text-emerald-400" />
            <span>{showMobileRadar ? 'Hide' : 'Radar'}</span>
          </button>

          {showMobileRadar && (
            <div className="fixed right-3 bottom-56 z-25 sm:hidden">
              <RadarMinimap
                data={parkData}
                playerPos={playerPos}
                missionTargets={mapMissionTargets}
                routeTarget={activeRoute}
                onClose={() => setShowMobileRadar(false)}
                onOpenFullMap={() => {
                  setShowMobileRadar(false);
                  setShowTreeMap(true);
                }}
              />
            </div>
          )}
        </>
      )}

      {showInspector && !showTreeMap && !showFieldGuide && (
        <div className="fixed inset-x-2 bottom-16 z-25 flex justify-center sm:inset-x-auto sm:right-4 sm:bottom-28">
          <TreeInspectorCard
            tree={activeTree}
            distanceMeters={activeTreeDist}
            amenity={activeAmenity}
            isWalkByAuto={false}
            isTallestInPark={Boolean(activeTree && superlatives.tallestTree?.id === activeTree.id)}
            isOldestInPark={Boolean(activeTree && superlatives.oldestTree?.id === activeTree.id)}
            onDismiss={() => {
              setSelectedTree(null);
              setSelectedAmenity(null);
              if (activeCardId) setInspectorDismissedId(activeCardId);
            }}
            onRouteToTarget={handleStartRoute}
            onTeleportToTree={(t) => {
              engineRef.current?.teleportTo(t.x, t.z + 4.5, t.x, t.z);
            }}
            onTeleportToLandmark={(lm) => {
              engineRef.current?.teleportTo(lm.x, lm.z + 8, lm.x, lm.z);
            }}
            onTeleportToToilet={(wc: PublicToilet) => {
              engineRef.current?.teleportTo(wc.x, wc.z + 3.6, wc.x, wc.z);
            }}
            onChopTree={(t) => engineRef.current?.chopTree(t)}
            onBurnTree={(t) => engineRef.current?.burnTree(t)}
            onForageTree={(t) => engineRef.current?.forageTree(t)}
            onDrinkFountain={(f) => {
              engineRef.current?.drinkAtFountain(f);
              updateAchievements((a) => ({
                ...a,
                fountainsVisitedTotal: a.fountainsVisitedTotal + 1,
              }));
            }}
            onVisitToilet={(wc) => engineRef.current?.visitToilet(wc)}
            onPlaySport={(s) => engineRef.current?.startNearbySportMiniGame(s)}
            onTossTreat={() => {
              engineRef.current?.tossDogTreat();
              updateAchievements((a) => ({
                ...a,
                treatsTossedTotal: a.treatsTossedTotal + 1,
              }));
            }}
            onActivateStation={(st) => engineRef.current?.activateStation(st)}
            onOpenBoardGame={(g) => setActiveBoardGame(g)}
            onCookBbq={() => engineRef.current?.cookBbqAction()}
            onBoardFiaker={() => engineRef.current?.enterFiakerMode()}
            onAdoptDackel={() => engineRef.current?.adoptCompanionDog()}
            onToggleKiosk={() => engineRef.current?.toggleParkKiosk()}
            onCollectCog={() => engineRef.current?.collectLostBrassCog()}
            onStartSnowballDuel={() => engineRef.current?.startSnowballDuel()}
          />
        </div>
      )}

      {/* Mobile Touch Thumbpad & Action Buttons (sm:hidden) */}
      {!showTreeMap &&
        !showFieldGuide &&
        !showAchievements &&
        !showRouteFinder &&
        !showWorkoutModal &&
        !activeBoardGame &&
        !showTransitHub &&
        !showNewspaperModal &&
        !parkLifeTab &&
        !stats.consequence.controlsDisabled && (
          <>
            <MobileThumbPad onMove={(x, z) => engineRef.current?.setVirtualMove(x, z)} />
            <MobileActionPad
              throwableKind={throwableKind}
              vehicleMode={vehicleState.mode}
              trapsAvailable={stats.trapsAvailable}
              contextLabel={
                vehicleState.mode !== 'foot'
                  ? 'Park / Exit'
                  : walkByAmenity?.kind === 'bbq'
                  ? `Wald-BBQ (${stats.wildBagNames.length})`
                  : walkByAmenity?.kind === 'festival-egg'
                  ? 'Unlock Fest!'
                  : walkByAmenity?.kind === 'festival-stand'
                  ? 'Grab Treat'
                  : walkByAmenity?.kind === 'festival-stage'
                  ? 'Next Classic'
                  : walkByAmenity?.kind === 'musician'
                  ? `Tip €2`
                  : walkByAmenity?.kind === 'vehicle'
                  ? `Ride`
                  : walkByAmenity?.kind === 'sport'
                  ? 'Play Sport'
                  : walkByAmenity?.kind === 'station'
                  ? 'Open Game'
                  : walkByAmenity?.kind === 'fiaker'
                  ? 'Board Fiaker'
                  : walkByAmenity?.kind === 'dackel'
                  ? 'Adopt Sisi'
                  : walkByAmenity?.kind === 'kiosk'
                  ? 'Park Stand'
                  : walkByAmenity?.kind === 'quest-cog'
                  ? 'Grab Brass Cog'
                  : walkByAmenity?.kind === 'snow-fort'
                  ? 'Snowball Duel'
                  : walkByAmenity?.kind === 'fountain'
                  ? 'Drink'
                  : walkByAmenity?.kind === 'toilet'
                  ? 'WC Check-in'
                  : null
              }
              onThrow={() => engineRef.current?.throwItem()}
              onPunch={() => engineRef.current?.punchAction()}
              onKick={() => engineRef.current?.kickAction()}
              onTrap={() => engineRef.current?.placeTrapAction()}
              onInteract={() => engineRef.current?.triggerContextInteract()}
              onBell={() => engineRef.current?.ringTramBell()}
            />
          </>
        )}

      {/* Compact Live Straßenfest & Classical Musikbühne Selector Bar */}
      {stats.festivalUnlocked && !showTreeMap && (
        <div className="fixed left-3 top-26 sm:top-28 z-20 flex max-w-[260px] flex-col gap-1.5 rounded-xl border border-amber-400/50 bg-[#17120c]/95 p-2 text-[11px] text-slate-100 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1 font-bold text-amber-300 truncate">
              <Music className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Musikbühne Live</span>
            </span>
            <select
              aria-label="Festival Theme"
              value={stats.festivalTheme}
              onChange={(e) =>
                engineRef.current?.setFestivalTheme(e.target.value as FestivalThemeId)
              }
              className="rounded border border-amber-500/40 bg-[#231b10] px-1.5 py-0.5 text-[10px] font-semibold text-amber-100 outline-none"
            >
              <option value="reindorfgassenfest">Reindorfgassenfest</option>
              <option value="schwendermarkt">Schwendermarkt</option>
              <option value="mariahilfer">Mariahilfer Grätzelfest</option>
            </select>
          </div>
          <select
            aria-label="Classical Track"
            value={stats.stageTrack}
            onChange={(e) =>
              engineRef.current?.setStageTrack(e.target.value as StageTrackId)
            }
            className="w-full rounded border border-sky-500/40 bg-[#101c22] px-2 py-1 text-[11px] font-medium text-sky-100 outline-none"
          >
            <option value="mozart_nachtmusik">Mozart · Eine kleine Nachtmusik</option>
            <option value="mozart_turca">Mozart · Rondo Alla Turca</option>
            <option value="beethoven_elise">Beethoven · Für Elise</option>
            <option value="beethoven_joy">Beethoven · Ode to Joy</option>
            <option value="bach_minuet">Bach · Minuet in G Major</option>
            <option value="bach_prelude">Bach · Cello Suite No. 1</option>
          </select>
        </div>
      )}

      {/* Desktop Quick Action Buttons (Throw Stone, Punch, Set Trap, Interact) */}
      {!showTreeMap &&
        !showFieldGuide &&
        !showAchievements &&
        !showRouteFinder &&
        !showWorkoutModal &&
        !activeBoardGame &&
        !showTransitHub &&
        !stats.consequence.controlsDisabled &&
        dockCollapsed && (
          <div className="fixed right-4 bottom-16 z-20 hidden sm:flex items-center gap-1.5">
            {walkByAmenity &&
              (walkByAmenity.kind === 'bbq' ||
                walkByAmenity.kind === 'festival-egg' ||
                walkByAmenity.kind === 'festival-stand' ||
                walkByAmenity.kind === 'festival-stage' ||
                walkByAmenity.kind === 'musician' ||
                walkByAmenity.kind === 'vehicle' ||
                walkByAmenity.kind === 'sport' ||
                walkByAmenity.kind === 'station' ||
                walkByAmenity.kind === 'fiaker' ||
                walkByAmenity.kind === 'dackel' ||
                walkByAmenity.kind === 'kiosk' ||
                walkByAmenity.kind === 'quest-cog' ||
                walkByAmenity.kind === 'snow-fort') && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerContextInteract()}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-400/50 bg-amber-950/92 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg hover:bg-amber-900"
                >
                  {walkByAmenity.kind === 'bbq' && <Flame className="h-3.5 w-3.5 text-orange-300" />}
                  <span>
                    {walkByAmenity.kind === 'bbq'
                      ? `Grill Wild BBQ (${stats.wildBagNames.length}) (E)`
                      : walkByAmenity.kind === 'festival-egg'
                      ? 'Unlock Straßenfest! (E)'
                      : walkByAmenity.kind === 'festival-stand'
                      ? 'Grab Street Treat (E)'
                      : walkByAmenity.kind === 'festival-stage'
                      ? 'Next Classical Track (E)'
                      : walkByAmenity.kind === 'musician'
                      ? 'Tip €2 (E)'
                      : walkByAmenity.kind === 'vehicle'
                      ? 'Ride (E)'
                      : walkByAmenity.kind === 'sport'
                      ? 'Play (E)'
                      : walkByAmenity.kind === 'fiaker'
                      ? 'Board Fiaker (E)'
                      : walkByAmenity.kind === 'dackel'
                      ? 'Adopt Sisi (E)'
                      : walkByAmenity.kind === 'kiosk'
                      ? 'Park Stand (E)'
                      : walkByAmenity.kind === 'quest-cog'
                      ? 'Pick Up Cog (E)'
                      : walkByAmenity.kind === 'snow-fort'
                      ? 'Snowball Duel (E)'
                      : 'Open (E)'}
                  </span>
                </button>
              )}
            <button
              type="button"
              onClick={() => engineRef.current?.placeTrapAction()}
              title="Deploy Cartoon Spring Cage Trap in woods (R)"
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-400/45 bg-[#1e1b10]/92 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg hover:bg-amber-950 tabular-nums"
            >
              <Box className="h-3.5 w-3.5 text-amber-300" />
              <span>Trap ({stats.trapsAvailable}) (R)</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.punchAction()}
              title="Punch nearby visitor, wild animal, or window (V)"
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-orange-400/45 bg-[#201612]/92 px-3 py-1.5 text-xs font-semibold text-orange-100 shadow-lg hover:bg-orange-950"
            >
              <Hand className="h-3.5 w-3.5 text-orange-300" />
              <span>Punch (V)</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.kickAction()}
              title="High kick nearby visitor, critter, or glass (K)"
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-400/50 bg-[#241610]/92 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg hover:bg-amber-950"
            >
              <Footprints className="h-3.5 w-3.5 text-amber-300" />
              <span>Kick (K)</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.throwItem()}
              title="Throw equipped stone/item (G)"
              className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-400/45 bg-[#221418]/92 px-3 py-1.5 text-xs font-semibold text-rose-100 shadow-lg hover:bg-rose-950"
            >
              <Target className="h-3.5 w-3.5 text-rose-300" />
              <span>Throw (G)</span>
            </button>
          </div>
        )}

      {/* Live Facing / Around You Bar when Dashboard is Collapsed */}
      {dockCollapsed && !showTreeMap && !showFieldGuide && !showInspector && (
        <AroundYouBar
          summary={aroundYou}
          onSelectTree={(t) => {
            setSelectedTree(t);
            setSelectedAmenity(null);
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(t.x, t.z, t.crownDiameterMeters * 0.35);
          }}
          onSelectBuilding={(lm) => {
            setSelectedTree(null);
            setSelectedAmenity({
              kind: 'landmark',
              distance: Math.hypot(lm.x - playerPos.x, lm.z - playerPos.z),
              item: lm,
            });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(lm.x, lm.z, 2.2);
            updateAchievements((a) =>
              a.buildingsInspectedIds.includes(lm.id)
                ? a
                : { ...a, buildingsInspectedIds: [...a.buildingsInspectedIds, lm.id] }
            );
          }}
          onSelectToilet={(wc) => {
            setSelectedTree(null);
            setSelectedAmenity({
              kind: 'toilet',
              distance: Math.hypot(wc.x - playerPos.x, wc.z - playerPos.z),
              item: wc,
            });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(wc.x, wc.z, 2.2);
          }}
          onInspectFeature={(feat) => {
            setInspectorDismissedId(null);
            if (feat.kind === 'tree') {
              setSelectedTree(feat.item);
              setSelectedAmenity(null);
              engineRef.current?.highlightPosition(
                feat.item.x,
                feat.item.z,
                feat.item.crownDiameterMeters * 0.35
              );
            } else if (feat.kind === 'musician') {
              engineRef.current?.tipMusician(feat.item.id, 2);
            } else if (feat.kind === 'vehicle') {
              engineRef.current?.enterTwoWheelMode(feat.item.id);
            } else {
              setSelectedTree(null);
              setSelectedAmenity(feat);
            }
          }}
        />
      )}

      <ControlDock
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((v) => !v)}
        controlMode={controlMode}
        onChangeControlMode={(m) => {
          if (m !== 'aerial') {
            lastWalkModeRef.current = m;
          }
          setControlMode(m);
          engineRef.current?.setControlMode(m);
        }}
        treeColorMode={treeColorMode}
        onChangeTreeColorMode={(m) => {
          setTreeColorMode(m);
          engineRef.current?.setTreeColorMode(m);
        }}
        filterMode={filterMode}
        onChangeFilterMode={(f) => {
          setFilterMode(f);
          engineRef.current?.setFilterMode(f);
        }}
        onJumpNearest={handleJumpNearest}
        onHoldMove={(x, z) => engineRef.current?.setVirtualMove(x, z)}
        stats={stats}
        muted={muted}
        onToggleMute={() => {
          const next = !muted;
          parkAudio.muted = next;
          setMuted(next);
        }}
        onTossTreat={() => {
          engineRef.current?.tossDogTreat();
          updateAchievements((a) => ({
            ...a,
            treatsTossedTotal: a.treatsTossedTotal + 1,
          }));
        }}
        vehicleMode={vehicleState.mode}
        onOpenBoardGame={(g) => setActiveBoardGame(g)}
        onToggleTram={() => {
          if (vehicleState.mode === 'tram') engineRef.current?.exitVehicleMode();
          else engineRef.current?.enterTramMode();
        }}
        onToggleBoat={() => {
          if (vehicleState.mode === 'boat') engineRef.current?.exitVehicleMode();
          else engineRef.current?.enterBoatMode();
        }}
        onToggleBike={() => {
          if (vehicleState.mode === 'bike') engineRef.current?.exitVehicleMode();
          else engineRef.current?.enterTwoWheelMode(undefined, 'bike');
        }}
        onToggleScooter={() => {
          if (vehicleState.mode === 'scooter') engineRef.current?.exitVehicleMode();
          else engineRef.current?.enterTwoWheelMode(undefined, 'scooter');
        }}
        onOpenTransitHub={() => setShowTransitHub(true)}
        onSecretClue={() => engineRef.current?.giveSecretClue()}
        throwableKind={throwableKind}
        onChangeThrowableKind={(k) => {
          setThrowableKind(k);
          engineRef.current?.setThrowableKind(k);
        }}
        onThrowItem={() => engineRef.current?.throwItem()}
        onPunch={() => engineRef.current?.punchAction()}
        onKick={() => engineRef.current?.kickAction()}
        onFeedWildlife={() => engineRef.current?.feedParkWildlife()}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={(m) => {
          setTimeOfDay(m);
          engineRef.current?.setTimeOfDay(m);
        }}
        season={season}
        onChangeSeason={(s) => {
          setSeason(s);
          engineRef.current?.setSeason(s);
        }}
        weather={weather}
        onChangeWeather={(w) => {
          setWeather(w);
          engineRef.current?.setWeather(w);
        }}
        onSyncViennaSun={() => {
          const synced = engineRef.current?.syncRealViennaSun();
          if (synced) setTimeOfDay(synced);
        }}
        onCraftPicnicRecipe={(id: PicnicRecipeId) => {
          engineRef.current?.craftPicnicRecipe(id);
        }}
        gyroActive={gyroActive}
        onToggleGyro={handleToggleGyro}
        onOpenRouteFinder={() => setShowRouteFinder(true)}
        onOpenWorkout={() => setShowWorkoutModal(true)}
        onPlaceTrap={() => engineRef.current?.placeTrapAction()}
        onCookBbq={() => engineRef.current?.cookBbqAction()}
        onJumpHunt={handleJumpHunt}
        onChangeFestivalTheme={(theme) => engineRef.current?.setFestivalTheme(theme)}
        onChangeStageTrack={(track) => engineRef.current?.setStageTrack(track)}
        onToggleFiaker={() => {
          if (vehicleState.mode === 'fiaker') engineRef.current?.exitVehicleMode();
          else engineRef.current?.enterFiakerMode();
        }}
        onAdoptDackel={() => engineRef.current?.adoptCompanionDog()}
        onOpenParkLife={(tab) => setParkLifeTab(tab)}
        onOpenNewspaper={() => setShowNewspaperModal(true)}
        onStartSnowballDuel={() => engineRef.current?.startSnowballDuel()}
        stepsCount={workout.steps}
      />

      {showFieldGuide && parkData && !showTreeMap && (
        <FieldGuideDrawer
          data={parkData}
          discoveredTreeIds={discoveredTreeIds}
          onTeleport={(x, z, lx, lz) => {
            engineRef.current?.teleportTo(x, z, lx, lz);
          }}
          onSelectTree={(t) => {
            setSelectedTree(t);
            setSelectedAmenity(null);
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(t.x, t.z, t.crownDiameterMeters * 0.35);
          }}
          onSelectLandmark={(lm) => {
            setSelectedTree(null);
            setSelectedAmenity({ kind: 'landmark', distance: 8, item: lm });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(lm.x, lm.z, 2.2);
            updateAchievements((a) =>
              a.buildingsInspectedIds.includes(lm.id)
                ? a
                : { ...a, buildingsInspectedIds: [...a.buildingsInspectedIds, lm.id] }
            );
          }}
          onSelectToilet={(wc) => {
            setSelectedTree(null);
            setSelectedAmenity({ kind: 'toilet', distance: 3.6, item: wc });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(wc.x, wc.z, 2.2);
          }}
          onClose={() => setShowFieldGuide(false)}
        />
      )}

      {showTreeMap && parkData && (
        <TreeOnlyMap
          data={parkData}
          playerPos={playerPos}
          selectedTreeId={selectedTree?.id ?? walkByTree?.tree.id ?? null}
          missionTargets={mapMissionTargets}
          activeRoute={activeRoute}
          onStartRoute={handleStartRoute}
          onOpenRouteFinder={() => setShowRouteFinder(true)}
          onTeleport={(x, z, lx, lz) => {
            engineRef.current?.teleportTo(x, z, lx, lz);
          }}
          onSelectTree={(t) => {
            setSelectedTree(t);
            setSelectedAmenity(null);
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(t.x, t.z, t.crownDiameterMeters * 0.35);
          }}
          onSelectLandmark={(lm) => {
            setSelectedTree(null);
            setSelectedAmenity({ kind: 'landmark', distance: 8, item: lm });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(lm.x, lm.z, 2.2);
          }}
          onSelectToilet={(wc) => {
            setSelectedTree(null);
            setSelectedAmenity({ kind: 'toilet', distance: 3.6, item: wc });
            setInspectorDismissedId(null);
            engineRef.current?.highlightPosition(wc.x, wc.z, 2.2);
          }}
          onClose={() => setShowTreeMap(false)}
        />
      )}

      {showRouteFinder && parkData && (
        <RouteFinderModal
          data={parkData}
          playerPos={playerPos}
          tallestTree={superlatives.tallestTree}
          onStartRoute={handleStartRoute}
          onClose={() => setShowRouteFinder(false)}
        />
      )}

      {showWorkoutModal && (
        <WorkoutHudModal
          workout={workout}
          gpsWalkActive={gpsWalkActive}
          gpsWalkStatus={gpsWalkStatus}
          onChangeGoal={(goal) => setWorkout((w) => ({ ...w, stepGoal: goal }))}
          onToggleGpsWalk={handleToggleGpsWalk}
          onOpenRouteFinder={() => setShowRouteFinder(true)}
          onStartNatureLoop={handleStartNatureLoop}
          onClose={() => setShowWorkoutModal(false)}
        />
      )}

      {showAchievements && (
        <AchievementsModal
          state={achievementState}
          onClose={() => setShowAchievements(false)}
        />
      )}

      {activeBoardGame === 'chess' && (
        <ChessGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'backgammon' && (
        <BackgammonGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'dominoes' && (
        <DominoesGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'tictactoe' && (
        <TicTacToeLineModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'tetris' && (
        <TetrisGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'sudoku' && (
        <SudokuGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'memory' && (
        <MemoryGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'catcher' && (
        <CatcherGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'snake' && (
        <SnakeGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'whack' && (
        <WhackSquirrelModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {activeBoardGame === 'breakout' && (
        <BreakoutGameModal
          onClose={() => setActiveBoardGame(null)}
          onAwardPoints={handleAwardExternalPoints}
        />
      )}

      {showTransitHub && parkData && (
        <TransitHubModal
          currentPresetId={selectedPresetId}
          parkData={parkData}
          onSelectPark={(id) => setSelectedPresetId(id)}
          onDriveLocalTram={() => engineRef.current?.enterTramMode()}
          onClose={() => setShowTransitHub(false)}
        />
      )}

      <GratzelZeitungModal
        open={showNewspaperModal}
        issues={newspaperIssues}
        onClose={() => setShowNewspaperModal(false)}
      />

      {parkLifeTab && (
        <ParkLifeModal
          open
          initialTab={parkLifeTab}
          stats={stats}
          onClose={() => setParkLifeTab(null)}
          onToggleKiosk={() => engineRef.current?.toggleParkKiosk()}
          onSellKioskItem={(id: ParkKioskItemId) => engineRef.current?.sellKioskItem(id)}
          onSelectSideQuest={(id: SideQuestId) => engineRef.current?.selectSideQuest(id)}
        />
      )}
    </div>
  );
}
