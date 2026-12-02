import React, { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Navigation,
  Trees,
  X,
} from 'lucide-react';
import { BotanyQuizQuestion, MissionTargetItem, ParkMission } from '../types/vienna';

interface MissionTrackerProps {
  missions: ParkMission[];
  activeMissionId: string | null;
  beaconEnabled: boolean;
  playerPos: { x: number; z: number };
  quizQuestions: BotanyQuizQuestion[];
  answeredQuizIds: Set<string>;
  onSelectMission: (missionId: string) => void;
  onToggleBeacon: () => void;
  onWalkToTarget: (target: MissionTargetItem) => void;
  onAnswerQuizCorrect: (questionId: string, points: number, explanation: string) => void;
}

function formatBearing(px: number, pz: number, tx: number, tz: number): { dist: number; dir: string } {
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.round(Math.hypot(dx, dz));
  // Three.js park space: +X = East, -Z = North
  const deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(((deg + 360) % 360) / 45) % 8;
  return { dist, dir: dirs[idx] };
}

export const MissionTracker: React.FC<MissionTrackerProps> = ({
  missions,
  activeMissionId,
  beaconEnabled,
  playerPos,
  quizQuestions,
  answeredQuizIds,
  onSelectMission,
  onToggleBeacon,
  onWalkToTarget,
  onAnswerQuizCorrect,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<'missions' | 'quiz'>('missions');
  const [quizIndex, setQuizIndex] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  if (missions.length === 0) return null;

  const completedCount = missions.filter((m) => m.completed).length;
  const activeMission =
    missions.find((m) => m.id === activeMissionId) ??
    missions.find((m) => !m.completed) ??
    missions[0];

  const nextTarget =
    activeMission.targets.find((t) => !t.completed) ?? activeMission.targets[0];
  const nav = nextTarget
    ? formatBearing(playerPos.x, playerPos.z, nextTarget.x, nextTarget.z)
    : null;

  const currentQuestion = quizQuestions[quizIndex % Math.max(1, quizQuestions.length)];

  return (
    <div className="fixed left-2 sm:left-4 top-14 z-20 w-[calc(100vw-1rem)] sm:w-[330px] max-w-[360px] rounded-xl border border-white/15 bg-[#0d1611]/95 text-xs text-slate-100 shadow-2xl">
      {/* Compact Header Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <Compass
            className="h-4 w-4 shrink-0"
            style={{ color: activeMission.accentHex }}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-white truncate">
                {activeMission.title}
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300 tabular-nums shrink-0">
                {completedCount}/{missions.length}
              </span>
            </div>
            {nextTarget && !activeMission.completed && nav && (
              <div className="truncate text-[11px] text-slate-300 tabular-nums">
                {nextTarget.label} · {nav.dist} m {nav.dir}
              </div>
            )}
            {activeMission.completed && (
              <div className="truncate text-[11px] text-emerald-300">
                Mission complete · Expand for next discovery
              </div>
            )}
          </div>
          {expanded ? (
            <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
          )}
        </button>

        {nextTarget && !activeMission.completed && (
          <button
            type="button"
            onClick={() => onWalkToTarget(nextTarget)}
            title="Walk to next mission target"
            className="flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500 shrink-0"
          >
            <Navigation className="h-3 w-3" />
            <span>Go</span>
          </button>
        )}
        {expanded && (
          <button
            type="button"
            onClick={() => setExpanded(false)}
            aria-label="Collapse mission tracker"
            title="Close"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/15 bg-[#15231b] text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Expanded Mission & Quiz Drawer */}
      {expanded && (
        <div className="border-t border-white/10">
          {/* Sub-Tabs & Beacon Toggle */}
          <div className="flex items-center justify-between gap-2 bg-[#121e17] px-3 py-1.5 border-b border-white/10">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTab('missions')}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                  tab === 'missions'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Trees className="h-3 w-3" />
                <span>Park Missions</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('quiz')}
                className={`flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                  tab === 'quiz'
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <GraduationCap className="h-3 w-3" />
                <span>
                  Quiz ({answeredQuizIds.size}/{quizQuestions.length})
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleBeacon}
              title="Toggle tall 3D light beacon over active target"
              className={`flex items-center gap-1 rounded px-2 py-1 text-[10px] font-medium border ${
                beaconEnabled
                  ? 'border-amber-400/50 bg-amber-950/70 text-amber-200'
                  : 'border-white/15 bg-[#16231b] text-slate-400'
              }`}
            >
              {beaconEnabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              <span>Beacon</span>
            </button>
          </div>

          {tab === 'missions' && (
            <div className="botanical-scroll max-h-[54vh] overflow-y-auto p-2.5 space-y-2">
              {missions.map((m) => {
                const isSelected = m.id === activeMission.id;
                const doneTargets = m.targets.filter((t) => t.completed).length;

                return (
                  <div
                    key={m.id}
                    className={`rounded-lg border p-2.5 transition-colors ${
                      m.completed
                        ? 'border-emerald-500/35 bg-emerald-950/35'
                        : isSelected
                        ? 'border-amber-400/50 bg-[#15241c]'
                        : 'border-white/10 bg-[#111c16]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMission(m.id)}
                      className="flex w-full items-start justify-between gap-2 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          {m.completed ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          ) : (
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: m.accentHex }}
                            />
                          )}
                          <span className="font-semibold text-white truncate">{m.title}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{m.subtitle}</p>
                      </div>
                      <span className="font-mono text-[10px] text-amber-300 tabular-nums shrink-0">
                        {doneTargets}/{m.targets.length} · +{m.rewardPts}
                      </span>
                    </button>

                    {/* Checklist of targets when selected or multi-target fruit hunt */}
                    {(isSelected || m.kind === 'fruits') && (
                      <div className="mt-2 space-y-1 border-t border-white/10 pt-2">
                        {m.targets.map((t) => {
                          const bearing = formatBearing(playerPos.x, playerPos.z, t.x, t.z);
                          return (
                            <div
                              key={t.id}
                              className="flex items-center justify-between gap-2 rounded bg-[#0c1410]/85 px-2 py-1.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <CheckCircle2
                                    className={`h-3 w-3 shrink-0 ${
                                      t.completed ? 'text-emerald-400' : 'text-slate-600'
                                    }`}
                                  />
                                  <span
                                    className={`truncate text-[11px] font-medium ${
                                      t.completed ? 'text-emerald-300 line-through' : 'text-slate-100'
                                    }`}
                                  >
                                    {t.label}
                                  </span>
                                </div>
                                <div className="pl-4 text-[10px] text-slate-400 truncate">
                                  {t.completed
                                    ? 'Discovered!'
                                    : `${bearing.dist} m ${bearing.dir} · ${t.sublabel}`}
                                </div>
                              </div>

                              {!t.completed && (
                                <button
                                  type="button"
                                  onClick={() => onWalkToTarget(t)}
                                  className="rounded bg-emerald-700/90 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-600 shrink-0"
                                >
                                  Walk
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {(isSelected || m.completed) && (
                          <div className="mt-1.5 rounded bg-[#0f1c15] px-2 py-1.5 text-[11px] leading-relaxed text-emerald-100/90 border border-emerald-500/20">
                            <span className="font-semibold text-amber-300">Park Fact: </span>
                            {m.learningFact}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'quiz' && currentQuestion && (
            <div className="p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px] text-amber-300">
                <span className="flex items-center gap-1 font-semibold">
                  <HelpCircle className="h-3.5 w-3.5" />
                  <span>
                    Question {(quizIndex % quizQuestions.length) + 1} / {quizQuestions.length}
                  </span>
                </span>
                <span className="font-mono text-emerald-300">+45 pts each</span>
              </div>

              <p className="text-xs font-medium leading-snug text-white">
                {currentQuestion.prompt}
              </p>

              <div className="space-y-1.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const alreadyAnswered = answeredQuizIds.has(currentQuestion.id);
                  const chosen = pickedOption === idx;

                  let btnClass =
                    'border-white/12 bg-[#132018] text-slate-200 hover:bg-[#1a2c22]';
                  if (pickedOption !== null || alreadyAnswered) {
                    if (isCorrect) {
                      btnClass = 'border-emerald-500/60 bg-emerald-950/80 text-emerald-100';
                    } else if (chosen) {
                      btnClass = 'border-red-500/60 bg-red-950/75 text-red-100';
                    }
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={pickedOption !== null || alreadyAnswered}
                      onClick={() => {
                        setPickedOption(idx);
                        if (isCorrect && !alreadyAnswered) {
                          onAnswerQuizCorrect(
                            currentQuestion.id,
                            45,
                            currentQuestion.explanation
                          );
                        }
                      }}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left text-[11px] leading-snug transition-colors ${btnClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {(pickedOption !== null || answeredQuizIds.has(currentQuestion.id)) && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-950/35 p-2 text-[11px] leading-relaxed text-amber-100">
                  <div className="flex items-center gap-1 font-semibold text-amber-300 mb-0.5">
                    <Award className="h-3.5 w-3.5" />
                    <span>Botanical Takeaway</span>
                  </div>
                  {currentQuestion.explanation}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setPickedOption(null);
                    setQuizIndex((i) => (i + 1) % quizQuestions.length);
                  }}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  Next Question
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
