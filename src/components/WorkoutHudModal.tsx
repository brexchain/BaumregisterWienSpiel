import React from 'react';
import {
  Flame,
  Footprints,
  LocateFixed,
  Navigation,
  Sparkles,
  Timer,
  Trees,
  X,
} from 'lucide-react';
import { WorkoutStats } from '../types/vienna';

interface WorkoutHudModalProps {
  workout: WorkoutStats;
  gpsWalkActive: boolean;
  gpsWalkStatus: string | null;
  onChangeGoal: (goal: number) => void;
  onToggleGpsWalk: () => void;
  onOpenRouteFinder: () => void;
  onStartNatureLoop: () => void;
  onClose: () => void;
}

const STEP_GOALS = [
  { steps: 1000, label: '1,000 · Stroll' },
  { steps: 2500, label: '2,500 · Park Walk' },
  { steps: 5000, label: '5,000 · Active' },
  { steps: 10000, label: '10,000 · Explorer' },
];

export const WorkoutHudModal: React.FC<WorkoutHudModalProps> = ({
  workout,
  gpsWalkActive,
  gpsWalkStatus,
  onChangeGoal,
  onToggleGpsWalk,
  onOpenRouteFinder,
  onStartNatureLoop,
  onClose,
}) => {
  const pct = Math.min(100, Math.round((workout.steps / Math.max(1, workout.stepGoal)) * 100));
  const mins = Math.floor(workout.activeSeconds / 60);
  const secs = Math.floor(workout.activeSeconds % 60);

  return (
    <div className="fixed inset-0 z-45 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
      <div className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-emerald-500/25 bg-[#0e1712] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#122018] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Footprints className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Park Workout &amp; Nature Steps
              </h2>
              <p className="text-[11px] text-slate-400">
                Stay active outdoors, count your steps &amp; enjoy the park
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout tracker"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="botanical-scroll overflow-y-auto p-4 space-y-4 text-xs">
          {/* Main Step Progress */}
          <div className="rounded-xl border border-emerald-500/30 bg-[#132219] p-3.5">
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-[11px] font-medium text-emerald-300 uppercase tracking-wide">
                  Daily Walk Progress
                </div>
                <div className="mt-0.5 font-display text-2xl font-bold text-white tabular-nums">
                  {workout.steps.toLocaleString()}{' '}
                  <span className="text-sm font-normal text-slate-400">
                    / {workout.stepGoal.toLocaleString()} steps
                  </span>
                </div>
              </div>
              <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-bold text-emerald-300 tabular-nums">
                {pct}%
              </span>
            </div>

            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0b130e]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 text-center tabular-nums">
              <div className="rounded-lg bg-[#0d1711] p-2">
                <div className="text-[10px] text-slate-400">Distance</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-white">
                  {workout.distanceMeters >= 1000
                    ? `${(workout.distanceMeters / 1000).toFixed(2)} km`
                    : `${Math.round(workout.distanceMeters)} m`}
                </div>
              </div>
              <div className="rounded-lg bg-[#0d1711] p-2">
                <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  <Flame className="h-3 w-3 text-amber-400" />
                  <span>Energy</span>
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-amber-300">
                  {workout.calories} kcal
                </div>
              </div>
              <div className="rounded-lg bg-[#0d1711] p-2">
                <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  <Timer className="h-3 w-3 text-sky-400" />
                  <span>Active</span>
                </div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-sky-300">
                  {mins}:{secs.toString().padStart(2, '0')}
                </div>
              </div>
            </div>
          </div>

          {/* Nature Enjoyed */}
          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-xl border border-white/10 bg-[#121d17] p-2.5">
              <Trees className="mx-auto h-4 w-4 text-emerald-400" />
              <div className="mt-1 font-mono text-sm font-semibold text-white">
                {workout.treesPassedCount}
              </div>
              <div className="text-[10px] text-slate-400">Trees Enjoyed</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#121d17] p-2.5">
              <Sparkles className="mx-auto h-4 w-4 text-lime-400" />
              <div className="mt-1 font-mono text-sm font-semibold text-white">
                {workout.ediblesSpottedCount}
              </div>
              <div className="text-[10px] text-slate-400">Edibles Spotted</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-[#121d17] p-2.5">
              <Navigation className="mx-auto h-4 w-4 text-sky-400" />
              <div className="mt-1 font-mono text-sm font-semibold text-white">
                {workout.routesCompleted}
              </div>
              <div className="text-[10px] text-slate-400">Routes Done</div>
            </div>
          </div>

          {/* Step Goal Picker */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-slate-300">
              Select Step Goal
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {STEP_GOALS.map((g) => (
                <button
                  key={g.steps}
                  type="button"
                  onClick={() => onChangeGoal(g.steps)}
                  className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    workout.stepGoal === g.steps
                      ? 'border-emerald-400/60 bg-emerald-950/80 text-emerald-200'
                      : 'border-white/12 bg-[#142018] text-slate-300 hover:text-white'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Real-world Phone GPS Step Tracking */}
          <div className="rounded-xl border border-white/12 bg-[#132018] p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-white">Live Phone GPS Walk Sync</div>
                <div className="text-[11px] text-slate-400">
                  Sync physical steps outdoors with your 3D park walker
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleGpsWalk}
                className={`flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                  gpsWalkActive
                    ? 'bg-emerald-600 text-white'
                    : 'border border-white/15 bg-[#1b2b21] text-slate-200 hover:text-white'
                }`}
              >
                <LocateFixed className="h-3.5 w-3.5" />
                <span>{gpsWalkActive ? 'GPS Sync ON' : 'Enable GPS'}</span>
              </button>
            </div>
            {gpsWalkStatus && (
              <p className="mt-1.5 text-[11px] text-emerald-300">{gpsWalkStatus}</p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStartNatureLoop();
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Sparkles className="h-4 w-4" />
              <span>Nature Walk Route</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRouteFinder();
              }}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-sky-500/45 bg-sky-950/70 px-3 py-2 text-xs font-semibold text-sky-100 hover:bg-sky-900/80"
            >
              <Navigation className="h-4 w-4" />
              <span>Choose Destination</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
