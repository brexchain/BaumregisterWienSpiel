import React from 'react';
import { Compass, Landmark, MapPin } from 'lucide-react';
import { EDIBILITY_META } from '../data/botanicalKnowledge';
import {
  AroundYouSummary,
  FruitVisualKind,
  LeafShape,
  NearbyFeature,
  ParkLandmark,
  PublicToilet,
  ViennaTree,
} from '../types/vienna';

const VisualBotanyBadge: React.FC<{
  leafShape: LeafShape;
  fruitVisual: FruitVisualKind;
  foliageHex: string;
}> = ({ leafShape, fruitVisual, foliageHex }) => {
  const fruitColor =
    fruitVisual === 'apple' || fruitVisual === 'cherry'
      ? '#ef4444'
      : fruitVisual === 'apricot'
      ? '#fb923c'
      : fruitVisual === 'pear'
      ? '#bef264'
      : fruitVisual === 'plum' || fruitVisual === 'berry'
      ? '#a855f7'
      : fruitVisual === 'walnut' || fruitVisual === 'hazelnut'
      ? '#d97706'
      : fruitVisual === 'blossom'
      ? '#f9a8d4'
      : fruitVisual === 'toxic'
      ? '#dc2626'
      : null;

  return (
    <svg width="20" height="16" viewBox="0 0 20 16" className="shrink-0" aria-hidden="true">
      {leafShape === 'maple' && (
        <path
          d="M 8 14 L 8 11 L 3 10 L 5 7 L 2 4 L 6 5 L 8 1 L 10 5 L 14 4 L 11 7 L 13 10 L 8 11"
          fill={foliageHex}
          stroke="#d9f99d"
          strokeWidth="0.9"
        />
      )}
      {leafShape === 'oak' && (
        <path
          d="M 8 14 C 5 13 4 11 5 9 C 3 8 4 6 6 5 C 5 3 7 1 8 1 C 9 1 11 3 10 5 C 12 6 13 8 11 9 C 12 11 11 13 8 14 Z"
          fill={foliageHex}
          stroke="#d9f99d"
          strokeWidth="0.9"
        />
      )}
      {leafShape === 'heart' && (
        <path
          d="M 8 14 C 3 12 2 7 4 4 C 6 2 8 1 8 1 C 8 1 10 2 12 4 C 14 7 13 12 8 14 Z"
          fill={foliageHex}
          stroke="#d9f99d"
          strokeWidth="0.9"
        />
      )}
      {leafShape === 'ginkgo' && (
        <path
          d="M 8 14 L 3 6 C 4 2 7 2 8 5 C 9 2 12 2 13 6 Z"
          fill="#eab308"
          stroke="#fef08a"
          strokeWidth="0.9"
        />
      )}
      {leafShape === 'needle' && (
        <path
          d="M 8 14 L 8 2 M 8 10 L 3 7 M 8 10 L 13 7 M 8 6 L 4 3 M 8 6 L 12 3"
          stroke="#4ade80"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      )}
      {(leafShape === 'orchard' || leafShape === 'compound' || leafShape === 'willow') && (
        <path
          d={
            leafShape === 'willow'
              ? 'M 8 14 C 6 10 6 4 8 1 C 10 4 10 10 8 14 Z'
              : 'M 8 14 C 4 12 3 7 8 1 C 13 7 12 12 8 14 Z'
          }
          fill={foliageHex}
          stroke="#bef264"
          strokeWidth="0.9"
        />
      )}
      {fruitColor && (
        <circle cx="15" cy="11" r="4" fill={fruitColor} stroke="#ffffff" strokeWidth="0.9" />
      )}
    </svg>
  );
};

interface AroundYouBarProps {
  summary: AroundYouSummary | null;
  onSelectTree: (tree: ViennaTree) => void;
  onSelectBuilding: (landmark: ParkLandmark) => void;
  onSelectToilet: (toilet: PublicToilet) => void;
  onInspectFeature?: (feature: NearbyFeature) => void;
}

function getFeatureLabel(f: NearbyFeature): string {
  switch (f.kind) {
    case 'tree':
      return f.item.botanical.fruitLabel
        ? `${f.item.germanName} · ${f.item.botanical.fruitLabel}`
        : f.item.germanName;
    case 'landmark':
      return f.item.name;
    case 'toilet':
      return f.item.name;
    case 'fountain':
      return f.item.typeText || 'Wasserbrunnen';
    case 'sport':
      return f.item.name;
    case 'dogzone':
      return f.item.name;
    case 'station':
      return f.item.title;
    case 'musician':
      return `${f.item.name} (${f.item.pieceTitle})`;
    case 'vehicle':
      return f.item.label;
    case 'bbq':
      return f.item.name;
    case 'festival-egg':
      return f.item.name;
    case 'festival-stand':
      return `${f.item.name} · ${f.item.treatLabel}`;
    case 'festival-stage':
      return f.item.name;
    case 'fiaker':
    case 'dackel':
    case 'kiosk':
    case 'quest-cog':
    case 'snow-fort':
      return f.item.name;
  }
}

export const AroundYouBar: React.FC<AroundYouBarProps> = ({
  summary,
  onSelectTree,
  onSelectBuilding,
  onSelectToilet,
  onInspectFeature,
}) => {
  if (!summary) return null;

  const {
    compassLabel,
    nearestStreet,
    facingTree,
    facingBuilding,
    nearestToilet,
    walkByHighlight,
  } = summary;

  return (
    <div className="pointer-events-none fixed bottom-14 left-1/2 z-15 flex w-[min(680px,96vw)] -translate-x-1/2 justify-center">
      <div className="pointer-events-auto flex w-full items-center gap-2 overflow-x-auto rounded-lg border border-white/12 bg-[#0d1510]/94 px-2.5 py-1.5 text-[11px] text-slate-200 shadow-lg">
        <span className="flex shrink-0 items-center gap-1 font-mono font-semibold text-emerald-300 tabular-nums">
          <Compass className="h-3.5 w-3.5" />
          <span>{compassLabel}</span>
        </span>

        {nearestStreet && (
          <>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <span className="flex shrink-0 items-center gap-1 text-slate-300">
              <MapPin className="h-3 w-3 text-sky-400 shrink-0" />
              <span className="max-w-[120px] truncate">{nearestStreet}</span>
            </span>
          </>
        )}

        {walkByHighlight && onInspectFeature && (
          <>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onInspectFeature(walkByHighlight)}
              className="flex min-w-0 shrink items-center gap-1 rounded bg-emerald-950/90 border border-emerald-500/35 px-1.5 py-0.5 text-left text-emerald-200 hover:bg-emerald-900/90"
            >
              {walkByHighlight.kind === 'tree' && (
                <VisualBotanyBadge
                  leafShape={walkByHighlight.item.botanical.leafShape}
                  fruitVisual={walkByHighlight.item.botanical.fruitVisual}
                  foliageHex={walkByHighlight.item.botanical.foliageHex}
                />
              )}
              <span className="text-[10px] font-semibold uppercase text-emerald-400">Near:</span>
              <span className="max-w-[140px] truncate font-medium text-white">
                {getFeatureLabel(walkByHighlight)}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-emerald-300 tabular-nums">
                {Math.round(walkByHighlight.distance)}m
              </span>
            </button>
          </>
        )}

        {facingTree &&
          !(walkByHighlight?.kind === 'tree' && walkByHighlight.item.id === facingTree.tree.id) && (
            <>
              <span className="text-white/20" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => onSelectTree(facingTree.tree)}
                className="flex min-w-0 shrink items-center gap-1.5 text-left hover:text-white"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{
                    backgroundColor: EDIBILITY_META[facingTree.tree.botanical.edibility].color,
                  }}
                />
                <VisualBotanyBadge
                  leafShape={facingTree.tree.botanical.leafShape}
                  fruitVisual={facingTree.tree.botanical.fruitVisual}
                  foliageHex={facingTree.tree.botanical.foliageHex}
                />
                <span className="max-w-[138px] truncate font-medium text-white">
                  {facingTree.tree.botanical.fruitLabel
                    ? `${facingTree.tree.germanName} (${facingTree.tree.botanical.fruitLabel})`
                    : facingTree.tree.germanName}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                  {Math.round(facingTree.distance)}m
                </span>
              </button>
            </>
          )}

        {facingBuilding && (
          <>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onSelectBuilding(facingBuilding.landmark)}
              className="flex min-w-0 shrink items-center gap-1.5 text-left hover:text-amber-200"
            >
              <Landmark className="h-3 w-3 shrink-0 text-amber-400" />
              <span className="max-w-[130px] truncate font-medium text-amber-200">
                {facingBuilding.landmark.name}
              </span>
              {facingBuilding.landmark.builtYear && (
                <span className="hidden sm:inline shrink-0 font-mono text-[10px] text-amber-300/80">
                  {facingBuilding.landmark.builtYear}
                </span>
              )}
              <span className="shrink-0 font-mono text-[10px] text-slate-400 tabular-nums">
                {Math.round(facingBuilding.distance)}m
              </span>
            </button>
          </>
        )}

        {nearestToilet && (
          <>
            <span className="text-white/20" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => onSelectToilet(nearestToilet.toilet)}
              className="flex shrink-0 items-center gap-1 text-left font-medium text-teal-300 hover:text-teal-200 tabular-nums"
            >
              <span className="font-mono text-[10px] font-bold">WC</span>
              <span>{Math.round(nearestToilet.distance)}m</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
