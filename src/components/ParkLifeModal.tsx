import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Compass, Crown, Store, Trophy, X, Zap } from 'lucide-react';
import { PARK_KIOSK_MENU, SIDE_QUEST_CATALOG } from '../data/parkElevationsData';
import { getLeagueSummary } from '../services/gameChallengers';
import { GameStats, ParkKioskItemId, SideQuestId } from '../types/vienna';

interface ParkLifeModalProps {
  open: boolean;
  initialTab?: 'stand' | 'quests' | 'league';
  stats: GameStats;
  onClose: () => void;
  onToggleKiosk: () => void;
  onSellKioskItem: (itemId: ParkKioskItemId) => void;
  onSelectSideQuest: (id: SideQuestId) => void;
  onCollectLostCog?: () => void;
}

export const ParkLifeModal: React.FC<ParkLifeModalProps> = ({
  open,
  initialTab = 'stand',
  stats,
  onClose,
  onToggleKiosk,
  onSellKioskItem,
  onSelectSideQuest,
}) => {
  const [tab, setTab] = useState<'stand' | 'quests' | 'league'>(initialTab);
  const league = useMemo(() => getLeagueSummary(), [open, stats.leagueTotalWins, stats.score]);

  if (!open) return null;

  const questIds: SideQuestId[] = ['museum-cog', 'species-survey', 'market-delivery'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-[min(640px,96vw)] max-h-[86vh] flex flex-col overflow-hidden rounded-xl border border-emerald-500/30 bg-[#0f1813] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#142019] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Vienna Park Life · Hustle, Quests &amp; League
              </h2>
              <p className="text-[11px] text-slate-400 tabular-nums">
                €{stats.moneyEur} Cash · {stats.leagueRank} ({stats.leagueTotalWins} League Wins)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Park Life hub"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#18261e] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/10 bg-[#111c16] px-4 pt-2 gap-1.5">
          {(
            [
              { id: 'stand', label: 'Park Stand', icon: Store },
              { id: 'quests', label: 'City Quests', icon: Compass },
              { id: 'league', label: 'League Ladder', icon: Crown },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                  active
                    ? 'border-emerald-500/35 bg-[#0f1813] text-emerald-300'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          {tab === 'stand' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-950/35 p-3">
                <div>
                  <div className="font-semibold text-amber-200">
                    Pop-Up Maroni &amp; Holunder Stand
                  </div>
                  <div className="text-[11px] text-slate-300 tabular-nums">
                    Fruit Basket: {stats.foragedBasket.length} · Forest Game Bag:{' '}
                    {stats.wildBagNames.length} · Sales: {stats.kioskSalesCount} (€
                    {stats.kioskEarnedEur} earned)
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleKiosk}
                  className={`min-h-[38px] rounded-lg px-3.5 py-1.5 font-semibold whitespace-nowrap ${
                    stats.kioskActive
                      ? 'bg-rose-600 text-white hover:bg-rose-500'
                      : 'bg-amber-600 text-white hover:bg-amber-500'
                  }`}
                >
                  {stats.kioskActive ? 'Pack Stand Away' : 'Open Pop-Up Stand'}
                </button>
              </div>

              <div className="space-y-2">
                {PARK_KIOSK_MENU.map((item) => {
                  const hasFruit = stats.foragedBasket.length >= item.requiresFruit;
                  const hasWild = stats.wildBagNames.length >= item.requiresWild;
                  const canSell = hasFruit && hasWild;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#142019] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{item.title}</span>
                          <span className="font-mono font-bold text-amber-300 tabular-nums">
                            +€{item.priceEur}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">{item.subtitle}</p>
                        <div className="mt-1 text-[10px] font-mono text-emerald-300/90 tabular-nums">
                          Needs:{' '}
                          {item.requiresFruit > 0
                            ? `${item.requiresFruit} Foraged Fruit/Nut`
                            : `${item.requiresWild} Wild Catch`}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canSell}
                        onClick={() => onSellKioskItem(item.id)}
                        className={`min-h-[36px] rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap tabular-nums ${
                          canSell
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                            : 'cursor-not-allowed border border-white/10 bg-[#1a261f] text-slate-500'
                        }`}
                      >
                        Serve (+€{item.priceEur})
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-2.5">
              {questIds.map((qId) => {
                const def = SIDE_QUEST_CATALOG[qId];
                const isDone = stats.completedSideQuestIds.includes(qId);
                const isActive = stats.activeSideQuest?.id === qId;
                const progress = isDone
                  ? def.goal
                  : isActive
                  ? stats.activeSideQuest!.progress
                  : qId === 'species-survey'
                  ? Math.min(def.goal, stats.surveyedGeneraCount)
                  : 0;
                const pct = Math.round((progress / def.goal) * 100);

                return (
                  <div
                    key={qId}
                    className={`rounded-lg border p-3 ${
                      isDone
                        ? 'border-emerald-500/40 bg-emerald-950/35'
                        : isActive
                        ? 'border-amber-400/50 bg-[#17241c]'
                        : 'border-white/10 bg-[#142019]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                          {def.giver}
                        </div>
                        <div className="font-semibold text-white">{def.title}</div>
                      </div>
                      <div className="text-right font-mono text-[11px] text-emerald-300 tabular-nums whitespace-nowrap">
                        +€{def.rewardEur} · +{def.rewardPts} pts
                      </div>
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-300">{def.description}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/50">
                        <div
                          className="h-full bg-emerald-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-300 tabular-nums">
                        {progress}/{def.goal}
                      </span>
                      {isDone ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 whitespace-nowrap">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Completed</span>
                        </span>
                      ) : isActive ? (
                        <span className="text-[11px] font-semibold text-amber-300 whitespace-nowrap">
                          Tracking Now
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectSideQuest(qId)}
                          className="rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-sky-500 whitespace-nowrap"
                        >
                          Track Quest
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'league' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div
                  className={`rounded-lg border p-2.5 ${
                    league.crownUnlocked
                      ? 'border-amber-400/50 bg-amber-950/40'
                      : 'border-white/10 bg-[#142019]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-amber-200">
                    <Crown className="h-4 w-4 text-amber-400" />
                    <span>Golden Crown</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                    {league.crownUnlocked ? 'Unlocked (3+ Wins)' : `${league.totalWins}/3 Wins`}
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    league.scooterPaintUnlocked
                      ? 'border-amber-400/50 bg-amber-950/40'
                      : 'border-white/10 bg-[#142019]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-200">
                    <Zap className="h-4 w-4 text-amber-400" />
                    <span>Gold E-Scooter Paint</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                    {league.scooterPaintUnlocked
                      ? 'Unlocked (5+ Wins)'
                      : `${league.totalWins}/5 Wins`}
                  </div>
                </div>
                <div
                  className={`rounded-lg border p-2.5 ${
                    league.legendUnlocked
                      ? 'border-emerald-400/50 bg-emerald-950/40'
                      : 'border-white/10 bg-[#142019]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold text-sky-200">
                    <Award className="h-4 w-4 text-sky-400" />
                    <span>Wien Legend</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300 tabular-nums">
                    {league.legendUnlocked
                      ? 'Unlocked (12+ Wins)'
                      : `${league.totalWins}/12 Wins`}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#142019] p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  <span>All Vienna Park Divisions</span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    Total Wins: {league.totalWins}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {league.entries.map((div) => (
                    <div
                      key={div.id}
                      className="flex items-center justify-between rounded border border-white/8 bg-[#0e1712] px-2.5 py-1.5"
                    >
                      <span className="font-medium text-slate-200">{div.label}</span>
                      <span className="font-mono text-[11px] text-emerald-300 tabular-nums">
                        Tier {div.tier} · {div.wins}W
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
