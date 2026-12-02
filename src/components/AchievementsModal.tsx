import React, { useState } from 'react';
import { Award, CheckCircle2, Lock, Trophy, X } from 'lucide-react';
import {
  ACHIEVEMENT_DEFS,
  getAchievementProgressValue,
  getExplorerRank,
} from '../data/achievements';
import { AchievementDef, AchievementProgressState } from '../types/vienna';

interface AchievementsModalProps {
  state: AchievementProgressState;
  onClose: () => void;
}

type CategoryFilter = 'all' | AchievementDef['category'];

const CATEGORY_LABELS: Record<CategoryFilter, string> = {
  all: 'All',
  botany: 'Botany',
  buildings: 'Buildings',
  parklife: 'Park Life',
  explorer: 'Explorer',
};

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ state, onClose }) => {
  const [category, setCategory] = useState<CategoryFilter>('all');

  const unlockedSet = new Set(state.unlockedIds);
  const unlockedCount = unlockedSet.size;
  const totalCount = ACHIEVEMENT_DEFS.length;
  const rank = getExplorerRank(unlockedCount);

  const visibleDefs = ACHIEVEMENT_DEFS.filter(
    (def) => category === 'all' || def.category === category
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-2 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-xl border border-amber-400/30 bg-[#0d1611] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Vienna Park Achievements
              </h2>
              <p className="text-xs text-amber-200/90 tabular-nums">
                Rank: {rank} · {unlockedCount}/{totalCount} unlocked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievements"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#15231b] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Overall Progress */}
        <div className="border-b border-white/10 bg-[#121e17] px-4 py-2.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-amber-400 transition-all duration-300"
              style={{ width: `${Math.round((unlockedCount / totalCount) * 100)}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center gap-1 overflow-x-auto">
            {(['all', 'botany', 'buildings', 'parklife', 'explorer'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[34px] shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'bg-amber-600 text-white'
                    : 'bg-white/5 text-slate-300 hover:text-white'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        {/* Achievements List */}
        <div className="botanical-scroll flex-1 overflow-y-auto divide-y divide-white/8">
          {visibleDefs.map((def) => {
            const unlocked = unlockedSet.has(def.id);
            const val = Math.min(def.target, getAchievementProgressValue(def.id, state));
            const pct = Math.round((val / def.target) * 100);

            return (
              <div
                key={def.id}
                className={`flex items-start gap-3 px-4 py-3 ${
                  unlocked ? 'bg-emerald-950/20' : ''
                }`}
              >
                <div
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                    unlocked
                      ? 'border-amber-400/50 bg-amber-950/70 text-amber-300'
                      : 'border-white/10 bg-[#15221a] text-slate-500'
                  }`}
                >
                  {unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        unlocked ? 'text-white' : 'text-slate-200'
                      }`}
                    >
                      {def.title}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] font-semibold text-amber-300 tabular-nums">
                      <Award className="h-3 w-3" />
                      <span>+{def.rewardPts} pts</span>
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
                    {def.description}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full transition-all ${
                          unlocked ? 'bg-emerald-400' : 'bg-amber-400/70'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {val}/{def.target}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
