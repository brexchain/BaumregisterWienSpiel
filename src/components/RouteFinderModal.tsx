import React, { useMemo, useState } from 'react';
import {
  Building2,
  Cherry,
  Compass,
  Droplets,
  Dumbbell,
  Fence,
  Footprints,
  Navigation,
  Play,
  Search,
  Sparkles,
  Trees,
  X,
} from 'lucide-react';
import { EDIBILITY_META } from '../data/botanicalKnowledge';
import { SPORT_LABELS } from '../services/viennaGeoService';
import {
  ActiveRouteTarget,
  ParkWorldData,
  RouteTargetCategory,
  ViennaTree,
} from '../types/vienna';

interface RouteFinderModalProps {
  data: ParkWorldData;
  playerPos: { x: number; z: number };
  tallestTree: ViennaTree | null;
  onStartRoute: (target: ActiveRouteTarget) => void;
  onClose: () => void;
}

type FinderTab = 'all' | 'edible' | 'sport' | 'building' | 'tall' | 'facility';

function bearingTo(px: number, pz: number, tx: number, tz: number): { dist: number; dir: string; steps: number } {
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.hypot(dx, dz);
  const deg = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return {
    dist,
    dir: dirs[Math.round(deg / 45) % 8],
    steps: Math.max(1, Math.round(dist / 0.74)),
  };
}

export const RouteFinderModal: React.FC<RouteFinderModalProps> = ({
  data,
  playerPos,
  tallestTree,
  onStartRoute,
  onClose,
}) => {
  const [tab, setTab] = useState<FinderTab>('all');
  const [query, setQuery] = useState('');

  const quickPicks = useMemo(() => {
    const picks: Array<{
      key: string;
      badge: string;
      accent: string;
      icon: React.ReactNode;
      target: ActiveRouteTarget;
    }> = [];

    const px = playerPos.x;
    const pz = playerPos.z;

    // 1. Nearest Basketball (or any sport court)
    const basketballs = data.sports.filter((s) => s.activities.includes('basketball') || s.primaryActivity === 'basketball');
    const sportPool = basketballs.length > 0 ? basketballs : data.sports;
    if (sportPool.length > 0) {
      const s = [...sportPool].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-bball',
        badge: basketballs.length > 0 ? 'Basketball' : SPORT_LABELS[s.primaryActivity],
        accent: '#fb7185',
        icon: <Dumbbell className="h-4 w-4 text-rose-400" />,
        target: {
          id: `route-sport-${s.id}`,
          label: s.name,
          sublabel: s.activities.map((a) => SPORT_LABELS[a]).join(' · '),
          category: 'sport',
          x: s.x,
          z: s.z,
          colorHex: '#fb7185',
          autoWalk: false,
          sport: s,
        },
      });
    }

    // 2. Tallest Tree
    if (tallestTree) {
      picks.push({
        key: 'quick-tallest',
        badge: `Tallest · ${tallestTree.heightMeters.toFixed(0)}m`,
        accent: '#34d399',
        icon: <Trees className="h-4 w-4 text-emerald-400" />,
        target: {
          id: `route-tree-${tallestTree.id}`,
          label: tallestTree.germanName,
          sublabel: `${tallestTree.latinName} · Tallest tree in park`,
          category: 'tallest',
          x: tallestTree.x,
          z: tallestTree.z,
          colorHex: '#34d399',
          autoWalk: false,
          tree: tallestTree,
        },
      });
    }

    // 3. Nearest Kirsche (Cherry tree)
    const cherries = data.trees.filter((t) =>
      /kirsch|prunus avium|prunus cerasus/i.test(`${t.germanName} ${t.latinName} ${t.rawSpecies}`)
    );
    const ediblePool = cherries.length > 0
      ? cherries
      : data.trees.filter((t) => t.botanical.edibility === 'edible');
    if (ediblePool.length > 0) {
      const ch = [...ediblePool].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-kirsche',
        badge: cherries.length > 0 ? 'Nearest Kirsche' : 'Nearest Edible',
        accent: '#22c55e',
        icon: <Cherry className="h-4 w-4 text-emerald-400" />,
        target: {
          id: `route-tree-${ch.id}`,
          label: ch.germanName,
          sublabel: ch.botanical.edibleParts || ch.latinName,
          category: 'edible',
          x: ch.x,
          z: ch.z,
          colorHex: '#22c55e',
          autoWalk: false,
          tree: ch,
        },
      });
    }

    // 4. Nearest General Edible (distinct from Kirsche if possible)
    const otherEdibles = data.trees.filter(
      (t) =>
        t.botanical.edibility === 'edible' &&
        !picks.some((p) => p.target.tree?.id === t.id)
    );
    if (otherEdibles.length > 0) {
      const ed = [...otherEdibles].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-edible',
        badge: 'Edible Tree',
        accent: '#4ade80',
        icon: <Sparkles className="h-4 w-4 text-lime-400" />,
        target: {
          id: `route-tree-${ed.id}`,
          label: ed.germanName,
          sublabel: ed.botanical.edibleParts || ed.latinName,
          category: 'edible',
          x: ed.x,
          z: ed.z,
          colorHex: '#4ade80',
          autoWalk: false,
          tree: ed,
        },
      });
    }

    // 5. Nearest Public Building / Heritage Landmark
    if (data.landmarks.length > 0) {
      const lm = [...data.landmarks].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-building',
        badge: lm.builtYear ? `Built ${lm.builtYear}` : lm.categoryLabel,
        accent: '#fbbf24',
        icon: <Building2 className="h-4 w-4 text-amber-400" />,
        target: {
          id: `route-lm-${lm.id}`,
          label: lm.name,
          sublabel: lm.builtBy ? `${lm.builtBy} · ${lm.categoryLabel}` : lm.categoryLabel,
          category: 'building',
          x: lm.x,
          z: lm.z,
          colorHex: '#fbbf24',
          autoWalk: false,
          landmark: lm,
        },
      });
    }

    // 6. Nearest WC Anlage
    if (data.toilets.length > 0) {
      const wc = [...data.toilets].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-wc',
        badge: 'WC Anlage',
        accent: '#2dd4bf',
        icon: <span className="font-mono text-xs font-bold text-teal-300">WC</span>,
        target: {
          id: `route-wc-${wc.id}`,
          label: wc.name,
          sublabel: wc.openingHours,
          category: 'wc',
          x: wc.x,
          z: wc.z,
          colorHex: '#2dd4bf',
          autoWalk: false,
          toilet: wc,
        },
      });
    }

    // 7. Nearest Table Tennis (Tischtennis)
    const tableTennisPool = data.sports.filter(
      (s) => s.activities.includes('tabletennis') || s.primaryActivity === 'tabletennis'
    );
    if (tableTennisPool.length > 0) {
      const tt = [...tableTennisPool].sort(
        (a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz)
      )[0];
      picks.push({
        key: 'quick-tabletennis',
        badge: 'Table Tennis',
        accent: '#fb923c',
        icon: <Dumbbell className="h-4 w-4 text-orange-400" />,
        target: {
          id: `route-tt-${tt.id}`,
          label: tt.name,
          sublabel: 'Tischtennis · Playable Park Table',
          category: 'sport',
          x: tt.x,
          z: tt.z,
          colorHex: '#fb923c',
          autoWalk: false,
          sport: tt,
        },
      });
    }

    // 8. Nearest Hundezone (Dog Zone)
    if (data.dogZones.length > 0) {
      const dz = [...data.dogZones].sort(
        (a, b) =>
          Math.hypot(a.centroid.x - px, a.centroid.z - pz) -
          Math.hypot(b.centroid.x - px, b.centroid.z - pz)
      )[0];
      picks.push({
        key: 'quick-dogzone',
        badge: 'Hundezone',
        accent: '#f59e0b',
        icon: <Fence className="h-4 w-4 text-amber-400" />,
        target: {
          id: `route-dz-${dz.id}`,
          label: dz.name,
          sublabel: dz.areaText ? `Hundezone · ${dz.areaText}` : 'Off-Leash Dog Zone',
          category: 'dogzone',
          x: dz.centroid.x,
          z: dz.centroid.z,
          colorHex: '#f59e0b',
          autoWalk: false,
          dogZone: dz,
        },
      });
    }

    // 9. Nearest Drinking Fountain
    if (data.fountains.length > 0) {
      const f = [...data.fountains].sort((a, b) => Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz))[0];
      picks.push({
        key: 'quick-fountain',
        badge: 'Drinking Water',
        accent: '#38bdf8',
        icon: <Droplets className="h-4 w-4 text-sky-400" />,
        target: {
          id: `route-f-${f.id}`,
          label: f.typeText || 'Wasserbrunnen',
          sublabel: 'Refresh stamina along your walk',
          category: 'fountain',
          x: f.x,
          z: f.z,
          colorHex: '#38bdf8',
          autoWalk: false,
          fountain: f,
        },
      });
    }

    return picks;
  }, [data, playerPos.x, playerPos.z, tallestTree]);

  const allItems = useMemo(() => {
    const list: Array<{ target: ActiveRouteTarget; dist: number; dir: string; steps: number }> = [];
    const px = playerPos.x;
    const pz = playerPos.z;

    const pushTarget = (t: Omit<ActiveRouteTarget, 'autoWalk'>) => {
      const b = bearingTo(px, pz, t.x, t.z);
      list.push({ target: { ...t, autoWalk: false }, ...b });
    };

    if (tab === 'all' || tab === 'sport') {
      for (const s of data.sports) {
        pushTarget({
          id: `route-sport-${s.id}`,
          label: s.name,
          sublabel: s.activities.map((a) => SPORT_LABELS[a]).join(' · '),
          category: 'sport',
          x: s.x,
          z: s.z,
          colorHex: '#fb7185',
          sport: s,
        });
      }
    }

    if (tab === 'all' || tab === 'building') {
      for (const lm of data.landmarks) {
        pushTarget({
          id: `route-lm-${lm.id}`,
          label: lm.name,
          sublabel: [lm.categoryLabel, lm.builtYear, lm.builtBy].filter(Boolean).join(' · '),
          category: 'building',
          x: lm.x,
          z: lm.z,
          colorHex: '#fbbf24',
          landmark: lm,
        });
      }
    }

    if (tab === 'all' || tab === 'facility') {
      for (const wc of data.toilets) {
        pushTarget({
          id: `route-wc-${wc.id}`,
          label: wc.name,
          sublabel: `${wc.openingHours}${wc.accessible ? ' · Accessible' : ''}`,
          category: 'wc',
          x: wc.x,
          z: wc.z,
          colorHex: '#2dd4bf',
          toilet: wc,
        });
      }
      for (const dz of data.dogZones) {
        pushTarget({
          id: `route-dz-${dz.id}`,
          label: dz.name,
          sublabel: dz.areaText ? `Hundezone · ${dz.areaText}` : 'Hundezone · Dog Area',
          category: 'dogzone',
          x: dz.centroid.x,
          z: dz.centroid.z,
          colorHex: '#f59e0b',
          dogZone: dz,
        });
      }
      for (const f of data.fountains) {
        pushTarget({
          id: `route-f-${f.id}`,
          label: f.typeText || 'Wasserbrunnen',
          sublabel: 'Vienna public drinking fountain',
          category: 'fountain',
          x: f.x,
          z: f.z,
          colorHex: '#38bdf8',
          fountain: f,
        });
      }
    }

    if (tab === 'all' || tab === 'edible' || tab === 'tall') {
      const treesFiltered = data.trees.filter((t) => {
        if (tab === 'edible') {
          return t.botanical.edibility === 'edible' || t.botanical.edibility === 'conditional';
        }
        if (tab === 'tall') return t.heightMeters >= 18;
        // In 'all', prioritize edibles & tall specimens + search matches
        return (
          query.trim().length > 0 ||
          t.botanical.edibility === 'edible' ||
          t.heightMeters >= 24
        );
      });

      const sortedTrees = [...treesFiltered]
        .sort((a, b) => {
          if (tab === 'tall') return b.heightMeters - a.heightMeters;
          return Math.hypot(a.x - px, a.z - pz) - Math.hypot(b.x - px, b.z - pz);
        })
        .slice(0, query.trim() ? 60 : 32);

      for (const t of sortedTrees) {
        const cat: RouteTargetCategory =
          t.botanical.edibility === 'edible' ? 'edible' : t.heightMeters >= 24 ? 'tallest' : 'tree';
        pushTarget({
          id: `route-tree-${t.id}`,
          label: t.germanName,
          sublabel: `${EDIBILITY_META[t.botanical.edibility].label} · ${t.heightText}${
            t.street ? ` · ${t.street}` : ''
          }`,
          category: cat,
          x: t.x,
          z: t.z,
          colorHex: EDIBILITY_META[t.botanical.edibility].color,
          tree: t,
        });
      }
    }

    const q = query.trim().toLowerCase();
    const filtered = q
      ? list.filter(
          (item) =>
            item.target.label.toLowerCase().includes(q) ||
            item.target.sublabel.toLowerCase().includes(q)
        )
      : list;

    if (tab !== 'tall') {
      filtered.sort((a, b) => a.dist - b.dist);
    }
    return filtered.slice(0, 60);
  }, [data, playerPos.x, playerPos.z, tab, query]);

  return (
    <div className="fixed inset-0 z-45 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4">
      <div className="flex h-[84dvh] sm:h-auto sm:max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-white/15 bg-[#0e1712] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-[#121f17] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Navigation className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Park Route &amp; Guided Walk
              </h2>
              <p className="text-[11px] text-slate-400">
                Pick any spot — follow glowing 3D trajectory points or auto-walk there
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close route finder"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="border-b border-white/10 bg-[#101c15] px-4 py-2.5 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Kirsche, Basketball, Kastanie, WC, Museum…"
              className="w-full rounded-lg border border-white/12 bg-[#16241b] py-2 pl-9 pr-3 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {(
              [
                ['all', 'All POIs'],
                ['edible', 'Kirsche & Edibles'],
                ['sport', 'Sport & Ping-Pong'],
                ['building', 'Buildings'],
                ['tall', 'Tallest Trees'],
                ['facility', 'WC, Dogs & Water'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-sky-600 text-white'
                    : 'bg-[#17261d] text-slate-300 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="botanical-scroll flex-1 overflow-y-auto p-3.5 space-y-4">
          {query.trim() === '' && tab === 'all' && quickPicks.length > 0 && (
            <div>
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                <span>1-Tap Nearest Picks</span>
                <span>Distance · Steps</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {quickPicks.map((qp) => {
                  const b = bearingTo(playerPos.x, playerPos.z, qp.target.x, qp.target.z);
                  return (
                    <div
                      key={qp.key}
                      className="rounded-xl border border-white/12 bg-[#132018] p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <div className="mt-0.5 shrink-0">{qp.icon}</div>
                          <div className="min-w-0">
                            <div
                              className="text-[10px] font-semibold uppercase tracking-wide"
                              style={{ color: qp.accent }}
                            >
                              {qp.badge}
                            </div>
                            <div className="truncate text-xs font-semibold text-white">
                              {qp.target.label}
                            </div>
                            <div className="truncate text-[10px] text-slate-400">
                              {Math.round(b.dist)} m {b.dir} · ~{b.steps} steps
                            </div>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onStartRoute({ ...qp.target, autoWalk: false });
                            onClose();
                          }}
                          className="flex flex-1 min-h-[34px] items-center justify-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/60 px-2 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-900/70"
                        >
                          <Compass className="h-3 w-3" />
                          <span>Trajectory</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onStartRoute({ ...qp.target, autoWalk: true });
                            onClose();
                          }}
                          className="flex flex-1 min-h-[34px] items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                        >
                          <Play className="h-3 w-3" />
                          <span>Walk Me</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              <span>All Matching Locations ({allItems.length})</span>
              <span className="flex items-center gap-1 text-emerald-300">
                <Footprints className="h-3 w-3" />
                <span>Steps Estimate</span>
              </span>
            </div>

            {allItems.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#121d17] p-6 text-center text-xs text-slate-400">
                No matching park locations found for “{query}”. Try “Kirsche”, “Basketball”, “Linde”, or “WC”.
              </div>
            ) : (
              <div className="space-y-1.5">
                {allItems.map(({ target, dist, dir, steps }) => (
                  <div
                    key={target.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#121d17] px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: target.colorHex }}
                        />
                        <span className="truncate text-xs font-semibold text-white">
                          {target.label}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-slate-400 tabular-nums">
                        {Math.round(dist)} m {dir} (~{steps} steps) · {target.sublabel}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onStartRoute({ ...target, autoWalk: false });
                          onClose();
                        }}
                        title="Show 3D Trajectory Waypoints"
                        className="flex min-h-[36px] items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/60 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-900/70"
                      >
                        <Compass className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Path</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onStartRoute({ ...target, autoWalk: true });
                          onClose();
                        }}
                        title="Walk me there along trajectory"
                        className="flex min-h-[36px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Walk</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
