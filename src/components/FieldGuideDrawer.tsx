import React, { useMemo, useState } from 'react';
import {
  Droplets,
  Dumbbell,
  Fence,
  Landmark,
  Navigation,
  Search,
  Trees,
  X,
} from 'lucide-react';
import { EDIBILITY_META } from '../data/botanicalKnowledge';
import { SPORT_LABELS } from '../services/viennaGeoService';
import {
  EdibilityCategory,
  ParkLandmark,
  ParkWorldData,
  PublicToilet,
  ViennaTree,
} from '../types/vienna';

interface FieldGuideDrawerProps {
  data: ParkWorldData;
  discoveredTreeIds: Set<string>;
  onTeleport: (x: number, z: number, lookAtX?: number, lookAtZ?: number) => void;
  onSelectTree: (tree: ViennaTree) => void;
  onSelectLandmark?: (landmark: ParkLandmark) => void;
  onSelectToilet?: (toilet: PublicToilet) => void;
  onClose: () => void;
}

type GuideTab = 'trees' | 'landmarks' | 'wc' | 'sports' | 'fountains' | 'dogzones';

export const FieldGuideDrawer: React.FC<FieldGuideDrawerProps> = ({
  data,
  discoveredTreeIds,
  onTeleport,
  onSelectTree,
  onSelectLandmark,
  onSelectToilet,
  onClose,
}) => {
  const [tab, setTab] = useState<GuideTab>('trees');
  const [query, setQuery] = useState('');
  const [edibilityFilter, setEdibilityFilter] = useState<EdibilityCategory | 'all'>('all');

  const edibilityCounts = useMemo(() => {
    const c = { edible: 0, conditional: 0, 'non-edible': 0, poisonous: 0 };
    for (const t of data.trees) c[t.botanical.edibility]++;
    return c;
  }, [data.trees]);

  const filteredTrees = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.trees
      .filter((t) => {
        if (edibilityFilter !== 'all' && t.botanical.edibility !== edibilityFilter) return false;
        if (!q) return true;
        return (
          t.germanName.toLowerCase().includes(q) ||
          t.latinName.toLowerCase().includes(q) ||
          t.botanical.edibilityLabel.toLowerCase().includes(q)
        );
      })
      .slice(0, 120);
  }, [data.trees, query, edibilityFilter]);

  const filteredLandmarks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.landmarks.filter((lm) => {
      if (!q) return true;
      return (
        lm.name.toLowerCase().includes(q) ||
        lm.story.toLowerCase().includes(q) ||
        lm.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [data.landmarks, query]);

  const filteredSports = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.sports.filter((s) => {
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.rawDetails.toLowerCase().includes(q) ||
        s.activities.some((a) => SPORT_LABELS[a].toLowerCase().includes(q))
      );
    });
  }, [data.sports, query]);

  return (
    <div className="fixed inset-x-2 top-14 bottom-16 z-30 flex sm:inset-x-auto sm:right-4 sm:bottom-24 sm:w-[410px] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0e1612]/96 text-slate-100 shadow-2xl">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <h3 className="font-display text-base font-semibold text-white">
            Park Field Guide &amp; Landmarks
          </h3>
          <p className="text-[11px] text-slate-400 tabular-nums">
            {discoveredTreeIds.size}/{data.trees.length} trees · {data.landmarks.length} buildings ·{' '}
            {data.toilets.length} WC
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close field guide"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-6 gap-1 border-b border-white/10 bg-[#131f19] p-1.5 text-[11px]">
        <button
          onClick={() => setTab('trees')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-medium whitespace-nowrap ${
            tab === 'trees' ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Trees className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Trees</span>
        </button>
        <button
          onClick={() => setTab('landmarks')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-medium whitespace-nowrap ${
            tab === 'landmarks' ? 'bg-amber-600 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Landmark className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Places</span>
        </button>
        <button
          onClick={() => setTab('wc')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-mono font-bold whitespace-nowrap ${
            tab === 'wc' ? 'bg-teal-600 text-white' : 'text-teal-300 hover:text-white'
          }`}
        >
          <span>WC</span>
        </button>
        <button
          onClick={() => setTab('sports')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-medium whitespace-nowrap ${
            tab === 'sports' ? 'bg-rose-600 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Dumbbell className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sports</span>
        </button>
        <button
          onClick={() => setTab('fountains')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-medium whitespace-nowrap ${
            tab === 'fountains' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Droplets className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Water</span>
        </button>
        <button
          onClick={() => setTab('dogzones')}
          className={`flex min-h-[36px] items-center justify-center gap-1 rounded-md py-1.5 font-medium whitespace-nowrap ${
            tab === 'dogzones' ? 'bg-amber-700 text-white' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Fence className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Dogs</span>
        </button>
      </div>

      {/* Search & Filter */}
      {(tab === 'trees' || tab === 'sports' || tab === 'landmarks') && (
        <div className="space-y-2 border-b border-white/10 p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'trees'
                  ? 'Search species (e.g. Dirndl, Taxus, Linde)…'
                  : tab === 'landmarks'
                  ? 'Search museums, monuments, stories…'
                  : 'Search Tischtennis, Basketball, Fußball…'
              }
              className="w-full rounded-lg border border-white/12 bg-[#16221c] py-2 pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {tab === 'trees' && (
            <div className="flex flex-wrap gap-1">
              <button
                onClick={() => setEdibilityFilter('all')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                  edibilityFilter === 'all'
                    ? 'bg-white/15 text-white'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                All ({data.trees.length})
              </button>
              {(['edible', 'conditional', 'poisonous', 'non-edible'] as const).map((k) => (
                <button
                  key={k}
                  onClick={() => setEdibilityFilter(k)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium ${
                    edibilityFilter === k
                      ? 'bg-white/15 text-white'
                      : 'bg-white/5 text-slate-400 hover:text-white'
                  }`}
                >
                  {EDIBILITY_META[k].shortLabel} ({edibilityCounts[k]})
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* List Content */}
      <div className="botanical-scroll flex-1 overflow-y-auto divide-y divide-white/8">
        {tab === 'trees' &&
          filteredTrees.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                onSelectTree(t);
                onTeleport(t.x, t.z + 4.5, t.x, t.z);
              }}
              className="flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left hover:bg-white/5"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white">{t.germanName}</div>
                <div className="truncate text-[11px] italic text-slate-400">{t.latinName}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums">
                  <span style={{ color: EDIBILITY_META[t.botanical.edibility].color }}>
                    {EDIBILITY_META[t.botanical.edibility].label}
                  </span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-400">{t.heightText}</span>
                </div>
              </div>
              <Navigation className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            </button>
          ))}

        {tab === 'landmarks' &&
          (filteredLandmarks.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No matching public buildings or monuments in this radius.
            </div>
          ) : (
            filteredLandmarks.map((lm) => (
              <button
                key={lm.id}
                onClick={() => {
                  onSelectLandmark?.(lm);
                  onTeleport(lm.x, lm.z + 8, lm.x, lm.z);
                }}
                className="flex w-full items-start justify-between gap-2 px-4 py-3 text-left hover:bg-white/5"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                    {lm.categoryLabel}
                    {lm.builtYear ? ` · Built ${lm.builtYear}` : ''}
                  </div>
                  <div className="truncate text-xs font-semibold text-white">{lm.name}</div>
                  {lm.builtBy && (
                    <div className="truncate text-[11px] text-emerald-300/90">
                      By {lm.builtBy}
                    </div>
                  )}
                  <div className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-300">
                    {lm.builtWhy || lm.story}
                  </div>
                </div>
                <Navigation className="h-3.5 w-3.5 shrink-0 text-amber-400 mt-1" />
              </button>
            ))
          ))}

        {tab === 'wc' &&
          (data.toilets.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No public WC Anlagen listed in this park radius.
            </div>
          ) : (
            data.toilets.map((wc) => (
              <button
                key={wc.id}
                onClick={() => {
                  onSelectToilet?.(wc);
                  onTeleport(wc.x, wc.z + 3.6, wc.x, wc.z);
                }}
                className="flex w-full items-start justify-between gap-2 px-4 py-3 text-left hover:bg-white/5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wide text-teal-300">
                    <span>MA 48 WC Anlage</span>
                    {wc.accessible && <span>· Barrierefrei</span>}
                  </div>
                  <div className="truncate text-xs font-semibold text-white">{wc.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {wc.openingHours}
                    {wc.locationHint ? ` · ${wc.locationHint}` : ''}
                  </div>
                  {wc.equipment && (
                    <div className="mt-0.5 truncate text-[10px] text-slate-400">{wc.equipment}</div>
                  )}
                </div>
                <Navigation className="h-3.5 w-3.5 shrink-0 text-teal-400 mt-1" />
              </button>
            ))
          ))}

        {tab === 'sports' &&
          (filteredSports.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No matching sport facilities in this park area.
            </div>
          ) : (
            filteredSports.map((s) => (
              <button
                key={s.id}
                onClick={() => onTeleport(s.x, s.z + 6.5, s.x, s.z)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-white/5"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-white">{s.name}</div>
                  <div className="mt-0.5 text-[11px] font-medium text-rose-300">
                    {s.activities.map((a) => SPORT_LABELS[a]).join(' · ')}
                  </div>
                  {s.rawDetails && (
                    <div className="mt-0.5 truncate text-[11px] text-slate-400">{s.rawDetails}</div>
                  )}
                </div>
                <Navigation className="h-3.5 w-3.5 shrink-0 text-rose-400" />
              </button>
            ))
          ))}

        {tab === 'fountains' &&
          (data.fountains.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No municipal drinking fountains found in this radius.
            </div>
          ) : (
            data.fountains.map((f, idx) => (
              <button
                key={f.id}
                onClick={() => onTeleport(f.x, f.z + 3.2, f.x, f.z)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-white/5"
              >
                <div>
                  <div className="text-xs font-semibold text-white">
                    {f.typeText} #{idx + 1}
                  </div>
                  <div className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {f.lat.toFixed(5)}, {f.lon.toFixed(5)}
                  </div>
                </div>
                <Navigation className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              </button>
            ))
          ))}

        {tab === 'dogzones' &&
          (data.dogZones.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              No designated Hundezonen found in this park radius.
            </div>
          ) : (
            data.dogZones.map((dz) => (
              <button
                key={dz.id}
                onClick={() => onTeleport(dz.centroid.x, dz.centroid.z)}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-white/5"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{dz.name}</div>
                  <div className="text-[11px] text-amber-300">
                    {dz.areaText || 'Dog Run'} · {dz.fenced ? 'Fenced' : 'Open Border'}
                  </div>
                </div>
                <Navigation className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              </button>
            ))
          ))}
      </div>
    </div>
  );
};

