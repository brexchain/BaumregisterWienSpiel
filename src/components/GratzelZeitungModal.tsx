import React, { useState } from 'react';
import { Newspaper, X } from 'lucide-react';
import { GratzelNewspaperIssue } from '../types/vienna';

interface GratzelZeitungModalProps {
  open: boolean;
  issues: GratzelNewspaperIssue[];
  onClose: () => void;
}

const TAG_LABELS: Record<GratzelNewspaperIssue['tag'], string> = {
  polizei: 'POLIZEI REPORT',
  kultur: 'GRÄTZEL KULTUR',
  sport: 'SPORT & LEAGUE',
  natur: 'NATUR & SAISON',
  hustle: 'PARK HUSTLE',
};

export const GratzelZeitungModal: React.FC<GratzelZeitungModalProps> = ({
  open,
  issues,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);

  if (!open) return null;

  const current = issues[selectedIdx] ?? issues[0] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-[min(600px,95vw)] max-h-[86vh] flex flex-col overflow-hidden rounded-xl border border-amber-500/35 bg-[#0f1813] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 bg-[#142019] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Newspaper className="h-5 w-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Die Grätzl-Zeitung · Wiener Parkblatt
              </h2>
              <p className="text-[11px] text-slate-400 tabular-nums">
                {issues.length} {issues.length === 1 ? 'edition' : 'editions'} printed this session
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close newspaper"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-[#18261e] text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {!current ? (
            <div className="rounded-lg border border-white/10 bg-[#142019] p-6 text-center text-sm text-slate-300">
              No special editions printed yet. Win a park league trophy, unlock Straßenfest, solve a
              City Quest, or trigger a big Wiener Polizei chase to make the front page!
            </div>
          ) : (
            <div className="rounded-lg border-2 border-stone-400/50 bg-[#f6f0e2] p-5 text-stone-900 shadow-inner">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-stone-800 pb-2 text-[11px] font-mono uppercase tracking-wider text-stone-700 tabular-nums">
                <span>
                  Ausgabe #{current.issueNumber} · {current.parkName}
                </span>
                <span>{current.timestampLabel}</span>
              </div>

              <div className="mt-2 inline-block rounded bg-stone-900 px-2 py-0.5 text-[10px] font-bold tracking-wider text-amber-300">
                {TAG_LABELS[current.tag]}
              </div>

              <h3 className="mt-2 font-display text-2xl font-extrabold leading-tight tracking-tight text-stone-950">
                {current.headline}
              </h3>

              <p className="mt-1.5 border-b border-stone-400/80 pb-2.5 text-sm font-semibold italic text-stone-700">
                {current.subhead}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-stone-800">{current.body}</p>
            </div>
          )}

          {issues.length > 1 && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Edition Archive
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {issues.map((iss, idx) => (
                  <button
                    key={iss.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                      idx === selectedIdx
                        ? 'border-amber-400 bg-amber-950/60 text-amber-100'
                        : 'border-white/10 bg-[#142019] text-slate-300 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-amber-300 tabular-nums">
                      <span>#{iss.issueNumber}</span>
                      <span>{iss.timestampLabel}</span>
                    </div>
                    <div className="mt-0.5 truncate font-semibold">{iss.headline}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
