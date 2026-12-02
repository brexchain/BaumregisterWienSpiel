import React, { useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Bird,
  Bone,
  Clock,
  CloudRain,
  Compass,
  Crown,
  Droplets,
  Dumbbell,
  Euro,
  Eye,
  Fence,
  Flame,
  Flower2,
  Footprints,
  Gamepad2,
  Grid3X3,
  Hand,
  Heart,
  Landmark,
  Leaf,
  Moon,
  Music,
  Navigation,
  Newspaper,
  Rainbow,
  Ship,
  SlidersHorizontal,
  Smartphone,
  Snowflake,
  Sparkles,
  Store,
  Sun,
  Sunrise,
  Target,
  TrainFront,
  TramFront,
  Trophy,
  User,
  Utensils,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ParkLayerFilter } from '../three/ParkSceneEngine';
import {
  ActiveBoardGame,
  ActiveVehicleMode,
  CameraControlMode,
  FestivalThemeId,
  GameStats,
  PicnicRecipeId,
  SeasonMode,
  StageTrackId,
  ThrowableKind,
  TimeOfDayMode,
  TreeColorMode,
  WeatherMode,
} from '../types/vienna';

interface ControlDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  controlMode: CameraControlMode;
  onChangeControlMode: (mode: CameraControlMode) => void;
  treeColorMode: TreeColorMode;
  onChangeTreeColorMode: (mode: TreeColorMode) => void;
  filterMode: ParkLayerFilter;
  onChangeFilterMode: (filter: ParkLayerFilter) => void;
  onJumpNearest: (
    target: 'fountain' | 'wc' | 'sport' | 'edible' | 'poisonous' | 'dogzone' | 'landmark'
  ) => void;
  onHoldMove: (x: number, z: number) => void;
  stats: GameStats;
  muted: boolean;
  onToggleMute: () => void;
  onTossTreat: () => void;
  vehicleMode: ActiveVehicleMode;
  onOpenBoardGame: (game: ActiveBoardGame) => void;
  onToggleTram: () => void;
  onToggleBoat: () => void;
  onToggleBike: () => void;
  onToggleScooter: () => void;
  onOpenTransitHub: () => void;
  onSecretClue: () => void;
  throwableKind: ThrowableKind;
  onChangeThrowableKind: (kind: ThrowableKind) => void;
  onThrowItem: () => void;
  onPunch: () => void;
  onKick: () => void;
  onFeedWildlife: () => void;
  timeOfDay: TimeOfDayMode;
  onChangeTimeOfDay: (mode: TimeOfDayMode) => void;
  season: SeasonMode;
  onChangeSeason: (season: SeasonMode) => void;
  weather: WeatherMode;
  onChangeWeather: (weather: WeatherMode) => void;
  onSyncViennaSun: () => void;
  onCraftPicnicRecipe: (id: PicnicRecipeId) => void;
  gyroActive: boolean;
  onToggleGyro: () => void;
  onOpenRouteFinder: () => void;
  onOpenWorkout: () => void;
  onPlaceTrap: () => void;
  onCookBbq: () => void;
  onJumpHunt: () => void;
  onChangeFestivalTheme: (theme: FestivalThemeId) => void;
  onChangeStageTrack: (track: StageTrackId) => void;
  onToggleFiaker: () => void;
  onAdoptDackel: () => void;
  onOpenParkLife: (tab: 'stand' | 'quests' | 'league') => void;
  onOpenNewspaper: () => void;
  onStartSnowballDuel: () => void;
  stepsCount: number;
}

type DockTab = 'filters' | 'walkto' | 'play';

export const ControlDock: React.FC<ControlDockProps> = ({
  collapsed,
  onToggleCollapse,
  controlMode,
  onChangeControlMode,
  treeColorMode,
  onChangeTreeColorMode,
  filterMode,
  onChangeFilterMode,
  onJumpNearest,
  onHoldMove,
  stats,
  muted,
  onToggleMute,
  onTossTreat,
  vehicleMode,
  onOpenBoardGame,
  onToggleTram,
  onToggleBoat,
  onToggleBike,
  onToggleScooter,
  onOpenTransitHub,
  onSecretClue,
  throwableKind,
  onChangeThrowableKind,
  onThrowItem,
  onPunch,
  onKick,
  onFeedWildlife,
  timeOfDay,
  onChangeTimeOfDay,
  season,
  onChangeSeason,
  weather,
  onChangeWeather,
  onSyncViennaSun,
  onCraftPicnicRecipe,
  gyroActive,
  onToggleGyro,
  onOpenRouteFinder,
  onOpenWorkout,
  onPlaceTrap,
  onCookBbq,
  onJumpHunt,
  onChangeFestivalTheme,
  onChangeStageTrack,
  onToggleFiaker,
  onAdoptDackel,
  onOpenParkLife,
  onOpenNewspaper,
  onStartSnowballDuel,
  stepsCount,
}) => {
  const [activeTab, setActiveTab] = useState<DockTab>('filters');
  const controlsLocked = stats.consequence.controlsDisabled;

  if (collapsed) {
    return (
      <div className="pointer-events-none fixed bottom-2 left-1/2 z-20 flex w-[min(680px,96vw)] -translate-x-1/2 justify-center">
        <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-white/15 bg-[#0d1510]/94 px-1.5 py-1 text-xs font-medium text-slate-200 shadow-2xl overflow-x-auto">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex min-h-[38px] items-center gap-1 rounded-lg bg-emerald-700/90 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Menu</span>
            {filterMode !== 'all' && (
              <span className="font-mono text-[10px] text-emerald-100 uppercase">
                · {filterMode}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenRouteFinder}
            title="Pick a destination (Basketball, Tallest Tree, Kirsche, Building, WC)"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-sky-500/45 bg-sky-950/80 px-2.5 py-1.5 text-xs font-semibold text-sky-100 hover:bg-sky-900/90 whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5 text-sky-300" />
            <span>Go To</span>
          </button>

          <button
            type="button"
            onClick={onOpenWorkout}
            title="Park Workout, Steps & Nature Goal"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-emerald-500/35 bg-[#15241b] px-2.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-200 hover:bg-[#1c3024] whitespace-nowrap shrink-0 tabular-nums"
          >
            <Footprints className="h-3.5 w-3.5 text-emerald-400" />
            <span>{stepsCount.toLocaleString()}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGyro}
            title="Turn around with your phone (360° Gyro Look)"
            className={`flex min-h-[38px] items-center gap-1 rounded-lg border px-2 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              gyroActive
                ? 'border-emerald-400/60 bg-emerald-950/90 text-emerald-200'
                : 'border-white/12 bg-[#16231b] text-slate-200 hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>{gyroActive ? '360°' : '360°'}</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpNearest('wc')}
            title="Route to nearest public WC Anlage"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-teal-500/35 bg-teal-950/70 px-2 py-1.5 font-mono text-xs font-bold text-teal-200 hover:bg-teal-900/80 whitespace-nowrap shrink-0"
          >
            <span>WC</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenParkLife('stand')}
            title="Park Stand, Quests & League Ladder"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-950/75 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/80 whitespace-nowrap shrink-0"
          >
            <Store className="h-3.5 w-3.5 text-amber-300" />
            <span>Park Life</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewspaper}
            title="Read Die Grätzl-Zeitung"
            className="flex min-h-[38px] items-center gap-1 rounded-lg border border-white/15 bg-[#16231b] px-2 py-1.5 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap shrink-0 tabular-nums"
          >
            <Newspaper className="h-3.5 w-3.5 text-amber-300" />
            {stats.newspaperCount > 0 && (
              <span className="font-mono text-[10px] text-amber-300">{stats.newspaperCount}</span>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 border-l border-white/12 pl-2 text-[11px] tabular-nums shrink-0">
            <span className="flex items-center gap-1">
              <Heart className="h-3 w-3 text-rose-400" />
              <span>{stats.hp}</span>
            </span>
            <span className="flex items-center gap-1 text-amber-300">
              <Trophy className="h-3 w-3" />
              <span>{stats.score}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="flex h-[38px] w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none fixed bottom-2 left-1/2 z-25 flex w-[min(920px,96vw)] -translate-x-1/2 flex-col items-center">
      <div className="pointer-events-auto flex max-h-[62dvh] w-full flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0d1510]/96 shadow-2xl">
        {/* Top Sheet Header: Stats + Collapse Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#121e17] px-3 py-2 text-xs text-slate-200">
          <div className="flex flex-wrap items-center gap-2.5 tabular-nums">
            <span className="flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-rose-400" />
              <span>
                {stats.hp}/{stats.maxHp}
              </span>
            </span>
            <span className="flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-sky-400" />
              <span>{Math.round(stats.stamina)}%</span>
            </span>
            <span className="flex items-center gap-1 text-amber-300 font-semibold">
              <Trophy className="h-3.5 w-3.5" />
              <span>{stats.score} pts</span>
            </span>
            <span className="flex items-center gap-1 rounded bg-emerald-950/80 border border-emerald-500/35 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
              <Euro className="h-3 w-3 text-emerald-400" />
              <span>{stats.moneyEur}</span>
            </span>
            <span className="flex items-center gap-1 rounded bg-[#18281e] border border-white/12 px-1.5 py-0.5 text-[11px] font-medium text-emerald-200">
              {stats.crownUnlocked && <Crown className="h-3 w-3 text-amber-300" />}
              {stats.musicianDuetsUnlocked && <Music className="h-3 w-3 text-sky-300" />}
              <span>{stats.karmaTitle}</span>
              <span className="font-mono text-[10px] text-slate-400">
                ({stats.karma >= 0 ? `+${stats.karma}` : stats.karma})
              </span>
            </span>
            <span className="hidden md:inline text-[11px] text-slate-400">
              {stats.foragedCount} foraged · {stats.wildCaughtCount} hunted · {stats.bbqCookedCount}{' '}
              BBQ · {stats.windowsBroken} glass · {stats.npcsKnockedOut} KO · {stats.policeStopsCount} stops
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onTossTreat}
              title="Toss dog treat to calm Hundezone dogs (T)"
              className="flex min-h-[34px] items-center gap-1 rounded-md border border-amber-500/35 bg-amber-950/80 px-2 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-900/80 tabular-nums"
            >
              <Bone className="h-3 w-3" />
              <span>{stats.treats}</span>
            </button>
            <button
              type="button"
              onClick={onToggleGyro}
              className={`flex min-h-[34px] items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                gyroActive
                  ? 'border-emerald-400/60 bg-emerald-700 text-white'
                  : 'border-white/15 bg-[#17251d] text-slate-200 hover:text-white'
              }`}
            >
              <Smartphone className="h-3 w-3" />
              <span>{gyroActive ? '360° On' : '360° Look'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-white/12 bg-[#17251d] text-slate-300 hover:text-white"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Close dashboard"
              title="Close dashboard"
              className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-white/15 bg-[#1a2b22] text-slate-200 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile-First Dashboard Tabs */}
        <div className="grid grid-cols-3 gap-1 border-b border-white/10 bg-[#101a14] p-1.5 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('filters')}
            className={`min-h-[36px] rounded-lg font-semibold transition-colors ${
              activeTab === 'filters'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            View &amp; Filters
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('walkto')}
            className={`min-h-[36px] rounded-lg font-semibold transition-colors ${
              activeTab === 'walkto'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Quick Walk-To
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className={`min-h-[36px] rounded-lg font-semibold transition-colors ${
              activeTab === 'play'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            Play, Tram &amp; Wildlife
          </button>
        </div>

        {/* Scrollable Tab Body */}
        <div className="botanical-scroll flex-1 overflow-y-auto p-3 space-y-3">
          {controlsLocked && (
            <div className="rounded-lg border border-amber-400/50 bg-amber-950/70 px-3 py-2 text-xs font-semibold text-amber-200">
              {stats.consequence.mode === 'paralyzed'
                ? `Paralyzed by angry crowd — controls disabled for ${stats.consequence.remainingSec}s`
                : `Arrested by Wiener Polizei — driven to ${stats.consequence.stationName} (${stats.consequence.distanceToStationMeters}m)`}
            </div>
          )}
          {activeTab === 'filters' && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {/* Camera Mode */}
                <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onChangeControlMode('chase')}
                    className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      controlMode === 'chase'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>3P Hero</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeControlMode('fpv')}
                    className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      controlMode === 'fpv'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Footprints className="h-3.5 w-3.5" />
                    <span>FPV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeControlMode('aerial')}
                    className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                      controlMode === 'aerial'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Aerial</span>
                  </button>
                </div>

                {/* Color Mode */}
                <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
                  {(
                    [
                      { id: 'natural', label: 'Natural' },
                      { id: 'edibility', label: 'Edible / Toxic' },
                      { id: 'height', label: 'Height' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeTreeColorMode(opt.id)}
                      className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        treeColorMode === opt.id
                          ? opt.id === 'edibility'
                            ? 'bg-emerald-700/85 text-white'
                            : 'bg-white/15 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Time of Day & Real Vienna CET Sun */}
                <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
                  {(
                    [
                      { id: 'day', label: 'Day', icon: Sun },
                      { id: 'sunset', label: 'Sunset', icon: Sunrise },
                      { id: 'twilight', label: 'Lamps', icon: Moon },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangeTimeOfDay(t.id)}
                        className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          timeOfDay === t.id
                            ? t.id === 'sunset'
                              ? 'bg-amber-700/85 text-white'
                              : t.id === 'twilight'
                              ? 'bg-indigo-700/85 text-white'
                              : 'bg-white/15 text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={onSyncViennaSun}
                    title="Sync sky lighting to current Europe/Vienna CET hour"
                    className="flex min-h-[34px] items-center gap-1 rounded-md border border-amber-400/30 bg-amber-950/60 px-2 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/70 whitespace-nowrap"
                  >
                    <Clock className="h-3 w-3" />
                    <span>Vienna Sun</span>
                  </button>
                </div>
              </div>

              {/* Seasons & Living Weather */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
                  {(
                    [
                      { id: 'spring', label: 'Spring', icon: Flower2, activeCls: 'bg-pink-700/85 text-white' },
                      { id: 'summer', label: 'Summer', icon: Sun, activeCls: 'bg-emerald-700/85 text-white' },
                      { id: 'autumn', label: 'Autumn', icon: Leaf, activeCls: 'bg-amber-700/85 text-white' },
                      { id: 'winter', label: 'Winter', icon: Snowflake, activeCls: 'bg-sky-700/85 text-white' },
                    ] as const
                  ).map((s) => {
                    const Icon = s.icon;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onChangeSeason(s.id)}
                        className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          season === s.id ? s.activeCls : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-[#16231b] p-1 border border-white/10">
                  {(
                    [
                      { id: 'clear', label: 'Clear', icon: Sun, activeCls: 'bg-white/15 text-white' },
                      { id: 'rain', label: 'Rain', icon: CloudRain, activeCls: 'bg-slate-600 text-white' },
                      { id: 'rainbow', label: 'Rainbow', icon: Rainbow, activeCls: 'bg-indigo-700/85 text-white' },
                    ] as const
                  ).map((w) => {
                    const Icon = w.icon;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onChangeWeather(w.id)}
                        className={`flex min-h-[34px] items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                          weather === w.id ? w.activeCls : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{w.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Layer Filters including WC Anlagen */}
              <div>
                <div className="mb-1.5 text-[11px] font-medium text-slate-400">
                  Filter 3D Park Layers
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Layers' },
                      { id: 'edible', label: 'Edible Trees' },
                      { id: 'conditional', label: 'Conditional' },
                      { id: 'poisonous', label: 'Poisonous' },
                      { id: 'berries', label: 'Berries & Fruit' },
                      { id: 'landmarks', label: 'Public Buildings' },
                      { id: 'wc', label: 'WC Anlagen' },
                      { id: 'fountains', label: 'Wasserbrunnen' },
                      { id: 'sports', label: 'Sports' },
                      { id: 'dogzones', label: 'Hundezonen' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => onChangeFilterMode(f.id)}
                      className={`min-h-[36px] rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        filterMode === f.id
                          ? f.id === 'poisonous'
                            ? 'border-red-400/60 bg-red-700/85 text-white'
                            : f.id === 'wc'
                            ? 'border-teal-400/60 bg-teal-700/85 text-white'
                            : f.id === 'conditional' || f.id === 'landmarks'
                            ? 'border-amber-400/60 bg-amber-700/85 text-white'
                            : 'border-emerald-400/60 bg-emerald-700/85 text-white'
                          : 'border-white/10 bg-[#16231b] text-slate-300 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'walkto' && (
            <div className={`space-y-3 ${controlsLocked ? 'pointer-events-none opacity-45' : ''}`}>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('wc');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-teal-500/40 bg-teal-950/75 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-900/80 whitespace-nowrap"
                >
                  <span className="font-mono font-bold">WC</span>
                  <span>Nearest WC Anlage</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('landmark');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-950/70 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/75 whitespace-nowrap"
                >
                  <Landmark className="h-3.5 w-3.5" />
                  <span>Public Building / Monument</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('edible');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-950/70 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-900/75 whitespace-nowrap"
                >
                  <Leaf className="h-3.5 w-3.5" />
                  <span>Edible Tree</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('poisonous');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-950/70 px-3 py-1.5 text-xs font-medium text-red-200 hover:bg-red-900/75 whitespace-nowrap"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Poisonous Tree</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('fountain');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-950/70 px-3 py-1.5 text-xs font-medium text-sky-200 hover:bg-sky-900/75 whitespace-nowrap"
                >
                  <Droplets className="h-3.5 w-3.5" />
                  <span>Wasserbrunnen</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('sport');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-950/70 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/75 whitespace-nowrap"
                >
                  <Dumbbell className="h-3.5 w-3.5" />
                  <span>Sport Court</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpNearest('dogzone');
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-950/70 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-900/75 whitespace-nowrap"
                >
                  <Fence className="h-3.5 w-3.5" />
                  <span>Hundezone</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onJumpHunt();
                    onToggleCollapse();
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-orange-500/45 bg-orange-950/80 px-3 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-900/85 whitespace-nowrap"
                >
                  <Flame className="h-3.5 w-3.5 text-orange-300" />
                  <span>Jagdgebiet &amp; BBQ</span>
                </button>
              </div>

              {/* Desktop / Backup Walk Pad */}
              <div className="hidden sm:flex items-center gap-2 border-t border-white/10 pt-2">
                <span className="text-[11px] text-slate-400">Step Controls:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onPointerDown={() => onHoldMove(-1, 0)}
                    onPointerUp={() => onHoldMove(0, 0)}
                    onPointerLeave={() => onHoldMove(0, 0)}
                    aria-label="Strafe left"
                    className="rounded border border-white/15 bg-[#18261e] px-2.5 py-1 font-mono text-xs text-slate-200 active:bg-emerald-700"
                  >
                    A
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onHoldMove(0, 1)}
                    onPointerUp={() => onHoldMove(0, 0)}
                    onPointerLeave={() => onHoldMove(0, 0)}
                    aria-label="Walk forward"
                    className="rounded border border-white/15 bg-[#18261e] px-2.5 py-1 font-mono text-xs text-slate-200 active:bg-emerald-700"
                  >
                    W
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onHoldMove(0, -1)}
                    onPointerUp={() => onHoldMove(0, 0)}
                    onPointerLeave={() => onHoldMove(0, 0)}
                    aria-label="Walk backward"
                    className="rounded border border-white/15 bg-[#18261e] px-2.5 py-1 font-mono text-xs text-slate-200 active:bg-emerald-700"
                  >
                    S
                  </button>
                  <button
                    type="button"
                    onPointerDown={() => onHoldMove(1, 0)}
                    onPointerUp={() => onHoldMove(0, 0)}
                    onPointerLeave={() => onHoldMove(0, 0)}
                    aria-label="Strafe right"
                    className="rounded border border-white/15 bg-[#18261e] px-2.5 py-1 font-mono text-xs text-slate-200 active:bg-emerald-700"
                  >
                    D
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'play' && (
            <div className={`space-y-2.5 ${controlsLocked ? 'pointer-events-none opacity-45' : ''}`}>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('chess')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-950/60 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/70 whitespace-nowrap"
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>Chess vs NPC</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('backgammon')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-950/60 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Backgammon</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('dominoes')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Dominoes</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('tictactoe')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-950/60 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-900/70 whitespace-nowrap"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>3×3 &amp; Line</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('memory')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-teal-500/30 bg-teal-950/60 px-2.5 py-1 text-xs font-medium text-teal-200 hover:bg-teal-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Memory</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('catcher')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-orange-500/30 bg-orange-950/60 px-2.5 py-1 text-xs font-medium text-orange-200 hover:bg-orange-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Catcher</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('tetris')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-950/60 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Tetris</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('sudoku')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-950/60 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-900/70 whitespace-nowrap"
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                  <span>Sudoku</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('snake')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-lime-500/35 bg-lime-950/60 px-2.5 py-1 text-xs font-medium text-lime-200 hover:bg-lime-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Fruit Snake</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('whack')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-950/60 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Whac-a-Squirrel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenBoardGame('breakout')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-orange-500/35 bg-orange-950/60 px-2.5 py-1 text-xs font-medium text-orange-200 hover:bg-orange-900/70 whitespace-nowrap"
                >
                  <Gamepad2 className="h-3.5 w-3.5" />
                  <span>Brick Breaker</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBoat}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    vehicleMode === 'boat'
                      ? 'border-sky-400 bg-sky-600 text-white'
                      : 'border-sky-500/30 bg-sky-950/60 text-sky-200 hover:bg-sky-900/70'
                  }`}
                >
                  <Ship className="h-3.5 w-3.5" />
                  <span>{vehicleMode === 'boat' ? 'Dock Boat' : 'River Boat'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleTram}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    vehicleMode === 'tram'
                      ? 'border-red-400 bg-red-600 text-white'
                      : 'border-red-500/30 bg-red-950/60 text-red-200 hover:bg-red-900/70'
                  }`}
                >
                  <TramFront className="h-3.5 w-3.5" />
                  <span>{vehicleMode === 'tram' ? 'Hop Off Bim' : 'Drive Bim'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBike}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    vehicleMode === 'bike'
                      ? 'border-rose-400 bg-rose-600 text-white'
                      : 'border-rose-500/30 bg-rose-950/60 text-rose-200 hover:bg-rose-900/70'
                  }`}
                >
                  <Bike className="h-3.5 w-3.5" />
                  <span>{vehicleMode === 'bike' ? 'Park Bike' : 'City Bike'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleScooter}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    vehicleMode === 'scooter'
                      ? 'border-emerald-400 bg-emerald-600 text-white'
                      : 'border-emerald-500/30 bg-emerald-950/60 text-emerald-200 hover:bg-emerald-900/70'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>{vehicleMode === 'scooter' ? 'Park Scooter' : 'E-Scooter'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTransitHub}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-indigo-400/30 bg-indigo-950/60 px-2.5 py-1 text-xs font-medium text-indigo-200 hover:bg-indigo-900/70 whitespace-nowrap"
                >
                  <TrainFront className="h-3.5 w-3.5" />
                  <span>U-Bahn Lines</span>
                </button>
                <button
                  type="button"
                  onClick={onSecretClue}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-950/65 px-2.5 py-1 text-xs font-medium text-amber-200 hover:bg-amber-900/75 whitespace-nowrap"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>Secret Clue</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleFiaker}
                  className={`flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                    vehicleMode === 'fiaker'
                      ? 'border-amber-400 bg-amber-600 text-white'
                      : 'border-amber-500/35 bg-amber-950/65 text-amber-200 hover:bg-amber-900/75'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5" />
                  <span>{vehicleMode === 'fiaker' ? 'Exit Fiaker' : 'Board Fiaker'}</span>
                </button>
                <button
                  type="button"
                  onClick={onAdoptDackel}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-950/65 px-2.5 py-1 text-xs font-medium text-emerald-200 hover:bg-emerald-900/75 whitespace-nowrap"
                >
                  <Bone className="h-3.5 w-3.5" />
                  <span>{stats.companionAdopted ? 'Sniff Clue (Sisi)' : 'Adopt Sisi Dackel'}</span>
                </button>
                <button
                  type="button"
                  onClick={onStartSnowballDuel}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-sky-400/35 bg-sky-950/65 px-2.5 py-1 text-xs font-medium text-sky-200 hover:bg-sky-900/75 whitespace-nowrap"
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  <span>Snowball Duel</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenParkLife('stand')}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-950/75 px-2.5 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-900/80 whitespace-nowrap"
                >
                  <Store className="h-3.5 w-3.5 text-amber-300" />
                  <span>Stand · Quests · League</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenNewspaper}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#16231b] px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white whitespace-nowrap tabular-nums"
                >
                  <Newspaper className="h-3.5 w-3.5 text-amber-300" />
                  <span>Grätzl-Zeitung ({stats.newspaperCount})</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2">
                <div className="flex items-center gap-0.5 rounded-lg bg-[#16231b] p-0.5 border border-white/10 overflow-x-auto">
                  {(
                    [
                      { id: 'rock', label: 'Pebble' },
                      { id: 'pinecone', label: 'Pinecone' },
                      { id: 'chestnut', label: 'Chestnut' },
                      { id: 'duck', label: 'Duck' },
                      { id: 'snowball', label: 'Snowball' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeThrowableKind(item.id)}
                      className={`min-h-[32px] rounded px-2 py-1 text-xs font-medium whitespace-nowrap ${
                        throwableKind === item.id
                          ? item.id === 'duck'
                            ? 'bg-amber-600 text-white'
                            : item.id === 'snowball'
                            ? 'bg-sky-600 text-white'
                            : 'bg-emerald-700 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onThrowItem}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-rose-400/35 bg-rose-950/75 px-3 py-1 text-xs font-semibold text-rose-200 hover:bg-rose-900/80 whitespace-nowrap"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Throw (G)</span>
                </button>
                <button
                  type="button"
                  onClick={onPunch}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-orange-400/35 bg-orange-950/75 px-3 py-1 text-xs font-semibold text-orange-200 hover:bg-orange-900/80 whitespace-nowrap"
                >
                  <Hand className="h-3.5 w-3.5" />
                  <span>Punch (V)</span>
                </button>
                <button
                  type="button"
                  onClick={onKick}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-950/75 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-900/80 whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Kick (K)</span>
                </button>
                <button
                  type="button"
                  onClick={onPlaceTrap}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-950/75 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-900/80 whitespace-nowrap tabular-nums"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Set Trap (R · {stats.trapsAvailable})</span>
                </button>
                <button
                  type="button"
                  onClick={onCookBbq}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-orange-400/45 bg-orange-950/80 px-3 py-1 text-xs font-semibold text-orange-100 hover:bg-orange-900/85 whitespace-nowrap tabular-nums"
                >
                  <Flame className="h-3.5 w-3.5 text-orange-300" />
                  <span>Wald-BBQ ({stats.wildBagNames.length})</span>
                </button>
                <button
                  type="button"
                  onClick={onFeedWildlife}
                  className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-950/75 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/80 whitespace-nowrap"
                >
                  <Bird className="h-3.5 w-3.5" />
                  <span>Feed Birds</span>
                </button>
              </div>

              {/* Foraged Picnic Basket Craft */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-200">
                  <Utensils className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span className="font-semibold tabular-nums">
                    Picnic Basket ({stats.foragedBasket.length}):
                  </span>
                  <span className="text-slate-400 truncate max-w-[200px]">
                    {stats.foragedBasket.length > 0
                      ? stats.foragedBasket.slice(0, 3).join(', ') +
                        (stats.foragedBasket.length > 3
                          ? ` +${stats.foragedBasket.length - 3}`
                          : '')
                      : 'Forage edible trees to craft buffs'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onCraftPicnicRecipe('holunder')}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-950/75 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-900/80 whitespace-nowrap"
                  >
                    <Sparkles className="h-3 w-3 text-emerald-300" />
                    <span>Holunder Tonic · 1</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCraftPicnicRecipe('strudel')}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-950/75 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-900/80 whitespace-nowrap"
                  >
                    <Zap className="h-3 w-3 text-amber-300" />
                    <span>Apfelstrudel Speed · 2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCraftPicnicRecipe('schmarrn')}
                    className="flex min-h-[34px] items-center gap-1 rounded-lg border border-orange-500/40 bg-orange-950/75 px-2.5 py-1 text-[11px] font-semibold text-orange-100 hover:bg-orange-900/80 whitespace-nowrap"
                  >
                    <Flame className="h-3 w-3 text-orange-300" />
                    <span>Kaiserschmarrn Power · 3</span>
                  </button>
                </div>
              </div>

              {/* Straßenfest Parade & Classical Musikbühne */}
              <div className="border-t border-white/10 pt-2 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-semibold text-amber-200">
                    <Music className="h-3.5 w-3.5 text-amber-400" />
                    <span>
                      {stats.festivalUnlocked
                        ? 'Straßenfest & Musikbühne (Mozart · Beethoven · Bach)'
                        : 'Straßenfest Easter Egg: Search perimeter streets or tap Secret Clue!'}
                    </span>
                  </span>
                </div>
                {stats.festivalUnlocked && (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'reindorfgassenfest', label: 'Reindorfgassenfest' },
                          { id: 'schwendermarkt', label: 'Schwendermarkt' },
                          { id: 'mariahilfer', label: 'Mariahilfer Grätzelfest' },
                        ] as const
                      ).map((th) => (
                        <button
                          key={th.id}
                          type="button"
                          onClick={() => onChangeFestivalTheme(th.id)}
                          className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                            stats.festivalTheme === th.id
                              ? 'border-amber-400 bg-amber-600 text-white'
                              : 'border-white/12 bg-[#16231b] text-slate-300 hover:text-white'
                          }`}
                        >
                          {th.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'mozart_nachtmusik', label: 'Mozart · Nachtmusik' },
                          { id: 'mozart_turca', label: 'Mozart · Alla Turca' },
                          { id: 'beethoven_elise', label: 'Beethoven · Für Elise' },
                          { id: 'beethoven_joy', label: 'Beethoven · Ode to Joy' },
                          { id: 'bach_minuet', label: 'Bach · Minuet in G' },
                          { id: 'bach_prelude', label: 'Bach · Cello Prelude' },
                        ] as const
                      ).map((tr) => (
                        <button
                          key={tr.id}
                          type="button"
                          onClick={() => onChangeStageTrack(tr.id)}
                          className={`min-h-[32px] rounded-lg border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                            stats.stageTrack === tr.id
                              ? 'border-sky-400 bg-sky-600 text-white'
                              : 'border-white/12 bg-[#16231b] text-slate-300 hover:text-white'
                          }`}
                        >
                          {tr.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
