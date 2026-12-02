import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Axe,
  Bone,
  CheckCircle2,
  Crown,
  Droplets,
  Dumbbell,
  ExternalLink,
  Eye,
  Fence,
  Flame,
  Gamepad2,
  Info,
  Landmark,
  Leaf,
  Maximize2,
  Navigation,
  Play,
  Ship,
  Sparkles,
  TrainFront,
  TramFront,
  Trees,
  X,
} from 'lucide-react';
import { EDIBILITY_META, HEIGHT_TIERS } from '../data/botanicalKnowledge';
import { SPORT_LABELS } from '../services/viennaGeoService';
import { fetchLandmarkWikiMedia, fetchTreeWikiMedia } from '../services/wikiPhotoService';
import {
  ActiveBoardGame,
  ActiveRouteTarget,
  NearbyFeature,
  ParkActivityStation,
  ParkLandmark,
  PublicToilet,
  SportSpot,
  ViennaTree,
  WaterFountain,
  WikiMediaResult,
} from '../types/vienna';
import { LeafDetailIllustration } from './LeafDetailIllustration';

interface TreeInspectorCardProps {
  tree: ViennaTree | null;
  distanceMeters?: number;
  amenity: NearbyFeature | null;
  isWalkByAuto?: boolean;
  onDismiss: () => void;
  onRouteToTarget?: (target: ActiveRouteTarget) => void;
  onTeleportToTree?: (tree: ViennaTree) => void;
  onTeleportToLandmark?: (landmark: ParkLandmark) => void;
  onTeleportToToilet?: (toilet: PublicToilet) => void;
  onChopTree?: (tree: ViennaTree) => void;
  onBurnTree?: (tree: ViennaTree) => void;
  onForageTree?: (tree: ViennaTree) => void;
  onDrinkFountain?: (fountain: WaterFountain) => void;
  onVisitToilet?: (toilet: PublicToilet) => void;
  onPlaySport?: (sport: SportSpot) => void;
  onTossTreat?: () => void;
  onActivateStation?: (station: ParkActivityStation) => void;
  onOpenBoardGame?: (game: ActiveBoardGame) => void;
  onCookBbq?: () => void;
  onBoardFiaker?: () => void;
  onAdoptDackel?: () => void;
  onToggleKiosk?: () => void;
  onCollectCog?: () => void;
  onStartSnowballDuel?: () => void;
  isTallestInPark?: boolean;
  isOldestInPark?: boolean;
}

export const TreeInspectorCard: React.FC<TreeInspectorCardProps> = ({
  tree,
  distanceMeters,
  amenity,
  isWalkByAuto,
  onDismiss,
  onRouteToTarget,
  onTeleportToTree,
  onTeleportToLandmark,
  onTeleportToToilet,
  onChopTree,
  onBurnTree,
  onForageTree,
  onDrinkFountain,
  onVisitToilet,
  onPlaySport,
  onTossTreat,
  onActivateStation,
  onOpenBoardGame,
  onCookBbq,
  onBoardFiaker,
  onAdoptDackel,
  onToggleKiosk,
  onCollectCog,
  onStartSnowballDuel,
  isTallestInPark,
  isOldestInPark,
}) => {
  const [wiki, setWiki] = useState<WikiMediaResult | null>(null);
  const [loadingWiki, setLoadingWiki] = useState(false);
  const [imgError, setImgError] = useState(false);

  const [landmarkWiki, setLandmarkWiki] = useState<WikiMediaResult | null>(null);
  const [landmarkImgErr, setLandmarkImgErr] = useState(false);
  const [leafZoomOpen, setLeafZoomOpen] = useState(false);

  const activeLandmark = !tree && amenity?.kind === 'landmark' ? amenity.item : null;

  useEffect(() => {
    setLeafZoomOpen(false);
    if (!tree) {
      setWiki(null);
      return;
    }
    let cancelled = false;
    setImgError(false);
    setLoadingWiki(true);
    fetchTreeWikiMedia(tree.latinName, tree.germanName, tree.genus)
      .then((res) => {
        if (!cancelled) {
          setWiki(res);
          setLoadingWiki(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingWiki(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tree?.id]);

  useEffect(() => {
    if (!activeLandmark) {
      setLandmarkWiki(null);
      return;
    }
    let cancelled = false;
    setLandmarkImgErr(false);
    fetchLandmarkWikiMedia(activeLandmark.name, activeLandmark.wikiQuery)
      .then((res) => {
        if (!cancelled) setLandmarkWiki(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeLandmark?.id]);

  if (!tree && !amenity) return null;

  // Landmark / Museum / Monument / Public Building Story Card
  if (!tree && amenity && amenity.kind === 'landmark') {
    const lm = amenity.item;
    const heroPhoto = landmarkWiki?.thumbnailUrl || lm.thumbnailUrl || null;
    const hasArchitectureFacts = Boolean(lm.builtYear || lm.builtBy || lm.builtWhy);

    return (
      <div className="w-[calc(100vw-1rem)] sm:w-[376px] max-h-[46dvh] sm:max-h-[70vh] flex flex-col overflow-hidden rounded-xl border border-amber-400/25 bg-[#0f1813]/96 text-slate-100 shadow-2xl">
        <div className="relative h-24 sm:h-32 w-full shrink-0 overflow-hidden bg-[#1a221c]">
          {heroPhoto && !landmarkImgErr ? (
            <img
              src={heroPhoto}
              alt={lm.name}
              referrerPolicy="no-referrer"
              onError={() => setLandmarkImgErr(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#231e14] via-[#171d18] to-[#0d1410] px-6 text-center">
              <Landmark className="h-8 w-8 text-amber-400/85 mb-1" />
              <span className="text-xs font-medium text-amber-200/85">{lm.categoryLabel}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1813] via-[#0f1813]/40 to-transparent" />
          <button
            onClick={onDismiss}
            aria-label="Close landmark story"
            className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0b120e]/85 text-slate-200 hover:bg-[#0b120e] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute bottom-2.5 left-3.5 right-3.5">
            <div className="text-[11px] font-medium text-amber-300 tabular-nums">
              {lm.categoryLabel}
              {amenity.distance !== undefined ? ` · ${amenity.distance.toFixed(0)} m away` : ''}
            </div>
            <h3 className="font-display text-base font-semibold leading-tight text-white">
              {lm.name}
            </h3>
            {lm.address && (
              <p className="text-[11px] text-slate-300 truncate">
                {lm.address}
                {lm.yearText ? ` · ${lm.yearText}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="botanical-scroll flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
          {hasArchitectureFacts && (
            <div className="rounded-lg border border-amber-400/30 bg-[#172119] p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
                Public Building &amp; Architectural History
              </div>
              {lm.builtYear && (
                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="text-slate-400 shrink-0">When Built:</span>
                  <span className="font-mono font-semibold text-white text-right">
                    {lm.builtYear}
                  </span>
                </div>
              )}
              {lm.builtBy && (
                <div className="flex items-baseline justify-between gap-2 text-[11px]">
                  <span className="text-slate-400 shrink-0">Built By:</span>
                  <span className="font-medium text-emerald-200 text-right">{lm.builtBy}</span>
                </div>
              )}
              {lm.builtWhy && (
                <div className="border-t border-white/10 pt-1 text-[11px] leading-relaxed text-slate-200">
                  <span className="font-semibold text-amber-200">Purpose: </span>
                  {lm.builtWhy}
                </div>
              )}
            </div>
          )}

          <div className="rounded-lg border border-amber-500/30 bg-amber-950/35 p-2.5">
            <div className="flex items-center gap-1.5 font-semibold text-amber-300">
              <Landmark className="h-3.5 w-3.5 shrink-0" />
              <span>Place Story &amp; Heritage</span>
            </div>
            <p className="mt-1 leading-relaxed text-slate-200">{lm.story}</p>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#142019] p-2.5">
            <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Why It’s Interesting</span>
            </div>
            <p className="mt-1 leading-relaxed text-slate-300">{lm.interestingFact}</p>
          </div>

          {landmarkWiki?.extract && (
            <div className="border-t border-white/10 pt-2">
              <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>Wikipedia ({landmarkWiki.lang.toUpperCase()})</span>
                {(landmarkWiki.wikiUrl || lm.website) && (
                  <a
                    href={landmarkWiki.wikiUrl || lm.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                  >
                    <span>Read More</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="leading-relaxed text-slate-300">{landmarkWiki.extract}</p>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            {onRouteToTarget && amenity.distance > 6 && (
              <button
                onClick={() => {
                  onRouteToTarget({
                    id: `route-lm-${lm.id}`,
                    label: lm.name,
                    sublabel: lm.categoryLabel,
                    category: 'building',
                    x: lm.x,
                    z: lm.z,
                    colorHex: '#fbbf24',
                    autoWalk: false,
                    landmark: lm,
                  });
                  onDismiss();
                }}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-950/70 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/80"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Show Route</span>
              </button>
            )}
            {onTeleportToLandmark && amenity.distance > 10 && (
              <button
                onClick={() => onTeleportToLandmark(lm)}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-500"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Jump Here</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!tree && amenity && amenity.kind !== 'tree') {
    return (
      <div className="w-[calc(100vw-1rem)] sm:w-[356px] max-h-[46dvh] sm:max-h-[64vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0f1813]/96 p-3.5 text-sm text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {amenity.kind === 'fountain' && <Droplets className="h-5 w-5 text-sky-400 shrink-0" />}
            {amenity.kind === 'toilet' && (
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-teal-400/50 bg-teal-950/90 font-mono text-[11px] font-bold text-teal-300">
                WC
              </span>
            )}
            {amenity.kind === 'sport' && <Dumbbell className="h-5 w-5 text-rose-400 shrink-0" />}
            {amenity.kind === 'dogzone' && <Fence className="h-5 w-5 text-amber-400 shrink-0" />}
            {amenity.kind === 'station' && amenity.item.kind === 'chess' && (
              <Crown className="h-5 w-5 text-amber-400 shrink-0" />
            )}
            {amenity.kind === 'station' &&
              (amenity.item.kind === 'arcade' ||
                amenity.item.kind === 'backgammon' ||
                amenity.item.kind === 'dominoes' ||
                amenity.item.kind === 'tictactoe' ||
                amenity.item.kind === 'snake' ||
                amenity.item.kind === 'whack' ||
                amenity.item.kind === 'breakout') && (
                <Gamepad2 className="h-5 w-5 text-emerald-400 shrink-0" />
              )}
            {amenity.kind === 'station' && amenity.item.kind === 'boat' && (
              <Ship className="h-5 w-5 text-sky-400 shrink-0" />
            )}
            {amenity.kind === 'station' && amenity.item.kind === 'tram' && (
              <TramFront className="h-5 w-5 text-red-400 shrink-0" />
            )}
            {amenity.kind === 'station' && amenity.item.kind === 'ubahn' && (
              <TrainFront className="h-5 w-5 text-sky-400 shrink-0" />
            )}
            {amenity.kind === 'station' &&
              (amenity.item.kind === 'memory' || amenity.item.kind === 'gem') && (
                <Sparkles className="h-5 w-5 text-emerald-400 shrink-0" />
              )}
            {amenity.kind === 'station' && amenity.item.kind === 'catcher' && (
              <Flame className="h-5 w-5 text-amber-400 shrink-0" />
            )}
            {amenity.kind === 'bbq' && <Flame className="h-5 w-5 text-orange-400 shrink-0" />}
            <div>
              <div className="text-xs font-medium text-slate-400">
                {amenity.kind === 'fountain'
                  ? 'Wasserbrunnen'
                  : amenity.kind === 'toilet'
                  ? 'MA 48 Public WC Anlage'
                  : amenity.kind === 'sport'
                  ? 'Park Sport Facility'
                  : amenity.kind === 'station'
                  ? amenity.item.subtitle
                  : amenity.kind === 'musician'
                  ? `${amenity.item.pieceTitle} · ${amenity.item.composer}`
                  : amenity.kind === 'vehicle'
                  ? 'Street Mobility'
                  : amenity.kind === 'bbq'
                  ? 'Jagdgebiet & Grillplatz'
                  : amenity.kind === 'fiaker'
                  ? 'Historic Horse Carriage'
                  : amenity.kind === 'dackel'
                  ? 'Park Companion Dog'
                  : amenity.kind === 'kiosk'
                  ? 'Grätzl Pop-Up Stand'
                  : amenity.kind === 'quest-cog'
                  ? 'Technisches Museum Quest'
                  : amenity.kind === 'snow-fort'
                  ? 'Winter Snowball Arena'
                  : 'Hundezone'}
                {amenity.distance !== undefined ? ` · ${amenity.distance.toFixed(1)} m away` : ''}
              </div>
              <h3 className="font-display text-base font-semibold text-white">
                {amenity.kind === 'fountain'
                  ? amenity.item.typeText
                  : amenity.kind === 'toilet'
                  ? amenity.item.name
                  : amenity.kind === 'sport'
                  ? amenity.item.name
                  : amenity.kind === 'station'
                  ? amenity.item.title
                  : amenity.kind === 'musician'
                  ? amenity.item.name
                  : amenity.kind === 'vehicle'
                  ? amenity.item.label
                  : amenity.item.name}
              </h3>
            </div>
          </div>
          <button
            onClick={onDismiss}
            aria-label="Close card"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 text-xs leading-relaxed text-slate-300">
          {amenity.kind === 'toilet' && (
            <div className="space-y-2.5">
              {amenity.item.locationHint && (
                <p className="text-slate-200">{amenity.item.locationHint}</p>
              )}
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#142019] p-2.5 text-[11px]">
                <div>
                  <div className="text-slate-400">Opening Hours</div>
                  <div className="font-medium text-white">{amenity.item.openingHours}</div>
                </div>
                <div>
                  <div className="text-slate-400">Accessibility</div>
                  <div
                    className={`font-medium ${
                      amenity.item.accessible ? 'text-teal-300' : 'text-slate-200'
                    }`}
                  >
                    {amenity.item.accessible ? 'Barrierefrei / Accessible' : 'Standard WC'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Staffing</div>
                  <div className="font-medium text-slate-200">{amenity.item.staffed}</div>
                </div>
                <div>
                  <div className="text-slate-400">Status</div>
                  <div className="font-medium text-emerald-300">
                    {amenity.item.isActive ? 'Open / Active' : 'Check Hours'}
                  </div>
                </div>
              </div>
              {amenity.item.equipment && (
                <div className="text-[11px] text-slate-300">
                  <span className="font-semibold text-teal-300">Facilities: </span>
                  {amenity.item.equipment}
                </div>
              )}
              <div className="flex items-center gap-2 pt-0.5">
                {onVisitToilet && (
                  <button
                    onClick={() => onVisitToilet(amenity.item)}
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                  >
                    <span>Check In at WC (+25 pts)</span>
                  </button>
                )}
                {onTeleportToToilet && amenity.distance > 9 && (
                  <button
                    onClick={() => onTeleportToToilet(amenity.item)}
                    className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-teal-400/40 bg-teal-950/70 px-3 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-900/80"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>Walk Here</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {amenity.kind === 'fountain' && (
            <div className="space-y-3">
              <p>
                Official Vienna municipal drinking fountain. Drink to restore full stamina and
                recover health.
              </p>
              {onDrinkFountain && (
                <button
                  onClick={() => onDrinkFountain(amenity.item)}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Droplets className="h-3.5 w-3.5" />
                  <span>Drink Water (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'sport' && (
            <div className="space-y-2.5">
              <div className="text-slate-400">{amenity.item.categoryText}</div>
              <div className="font-medium text-rose-300">
                {amenity.item.activities.map((a) => SPORT_LABELS[a]).join(' · ')}
              </div>
              {amenity.item.rawDetails && (
                <p className="text-slate-300">{amenity.item.rawDetails}</p>
              )}
              {onPlaySport && (
                <button
                  onClick={() => onPlaySport(amenity.item)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>
                    {amenity.item.primaryActivity === 'basketball'
                      ? 'Start 3-Point Shootout Contest (E)'
                      : 'Join & Play with NPCs (E)'}
                  </span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'dogzone' && (
            <div className="space-y-2.5">
              <p>
                Off-leash Hundezone · {amenity.item.areaText || 'Designated zone'} ·{' '}
                {amenity.item.fenced ? 'Fenced perimeter' : 'Open border'}. Guard dogs patrol inside!
              </p>
              {onTossTreat && (
                <button
                  onClick={onTossTreat}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Bone className="h-3.5 w-3.5" />
                  <span>Toss Dog Treat (T)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'station' && (
            <div className="space-y-2.5">
              <p>{amenity.item.description}</p>
              {amenity.item.kind === 'arcade' && onOpenBoardGame ? (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => onOpenBoardGame('backgammon')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-amber-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Backgammon</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('dominoes')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Dominoes</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('tictactoe')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-sky-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>3×3 &amp; Line</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('snake')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-teal-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Fruit Snake</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('whack')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-orange-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-orange-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Whac-a-Squirrel</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('breakout')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-rose-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Brick Breaker</span>
                  </button>
                  <button
                    onClick={() => onOpenBoardGame('tetris')}
                    className="flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    <Gamepad2 className="h-3.5 w-3.5" />
                    <span>Tetris</span>
                  </button>
                </div>
              ) : (
                onActivateStation && (
                  <button
                    onClick={() => onActivateStation(amenity.item)}
                    className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white ${
                      amenity.item.kind === 'tram'
                        ? 'bg-red-600 hover:bg-red-500'
                        : amenity.item.kind === 'boat' || amenity.item.kind === 'ubahn'
                        ? 'bg-sky-600 hover:bg-sky-500'
                        : amenity.item.kind === 'memory' ||
                          amenity.item.kind === 'gem' ||
                          amenity.item.kind === 'snake'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-amber-600 hover:bg-amber-500'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>
                      {amenity.item.kind === 'chess'
                        ? 'Play Chess vs NPC (E)'
                        : amenity.item.kind === 'backgammon'
                        ? 'Play Lawn Backgammon vs NPC (E)'
                        : amenity.item.kind === 'dominoes'
                        ? 'Play Lawn Dominoes vs NPC (E)'
                        : amenity.item.kind === 'tictactoe'
                        ? 'Play 3×3 & Line vs NPC (E)'
                        : amenity.item.kind === 'snake'
                        ? 'Play Fruit Snake Arcade (E)'
                        : amenity.item.kind === 'whack'
                        ? 'Play Whac-a-Squirrel (E)'
                        : amenity.item.kind === 'breakout'
                        ? 'Play Chestnut Brick Breaker (E)'
                        : amenity.item.kind === 'gem'
                        ? 'Collect Hidden Park Gem & Play Bonus (E)'
                        : amenity.item.kind === 'boat'
                        ? 'Board River Boat (E)'
                        : amenity.item.kind === 'tram'
                        ? 'Drive Straßenbahn (E)'
                        : amenity.item.kind === 'memory'
                        ? 'Play Squirrel Memory (E)'
                        : amenity.item.kind === 'catcher'
                        ? 'Play Chestnut Catcher (E)'
                        : 'Open U-Bahn City Map (E)'}
                    </span>
                  </button>
                )
              )}
            </div>
          )}

          {amenity.kind === 'bbq' && (
            <div className="space-y-2.5">
              <p>
                {amenity.item.name} — glowing embers and rotisserie grill! Catch Wildschwein, Reh,
                Bambi or Wolf in the woods with stones or spring traps (R), then sizzle them here!
              </p>
              {onCookBbq && (
                <button
                  onClick={onCookBbq}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-3 py-2 text-xs font-semibold text-white hover:bg-orange-500"
                >
                  <Flame className="h-4 w-4" />
                  <span>Start Wald-BBQ Sizzle (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'fiaker' && (
            <div className="space-y-2.5">
              <p>
                Classic two-horse Wiener Fiaker carriage! Climb aboard to trot along the park
                boulevards and ring the brass carriage bell (Space).
              </p>
              {onBoardFiaker && (
                <button
                  onClick={onBoardFiaker}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Board Wiener Fiaker (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'dackel' && (
            <div className="space-y-2.5">
              <p>
                Friendly Dachshund Sisi is looking for a walking buddy! Give her 1 Dog Treat to
                adopt her — she sniffs out hidden gems and chases off angry crowds.
              </p>
              {onAdoptDackel && (
                <button
                  onClick={onAdoptDackel}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  <Bone className="h-3.5 w-3.5" />
                  <span>Adopt Sisi · 1 Treat (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'kiosk' && (
            <div className="space-y-2.5">
              <p>
                Your pop-up Wiener Park Stand! Sell roasted Maroni, Holunder Lemonade, and
                Wald-Grill Spezial to strolling visitors.
              </p>
              {onToggleKiosk && (
                <button
                  onClick={onToggleKiosk}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Toggle Stand (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'quest-cog' && (
            <div className="space-y-2.5">
              <p>
                An antique glinting brass clockwork gear dropped by a mischievous park squirrel from
                Technisches Museum Wien!
              </p>
              {onCollectCog && (
                <button
                  onClick={onCollectCog}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-500"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Pick Up Brass Cog (E)</span>
                </button>
              )}
            </div>
          )}

          {amenity.kind === 'snow-fort' && (
            <div className="space-y-2.5">
              <p>
                Frozen ice rink &amp; snow-brick forts! Challenge the 35-second Winter Snowball Duel
                to topple frosty snowman targets for league wins &amp; Euro prizes.
              </p>
              {onStartSnowballDuel && (
                <button
                  onClick={onStartSnowballDuel}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-sky-600 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Start 35s Snowball Duel (E)</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!tree) return null;

  const edMeta = EDIBILITY_META[tree.botanical.edibility];
  const heightMeta = HEIGHT_TIERS[tree.heightTier];
  const currentYear = new Date().getFullYear();
  const ageYears = tree.plantingYear ? currentYear - tree.plantingYear : null;
  const canClear =
    tree.botanical.edibility === 'poisonous' || tree.botanical.edibility === 'conditional';
  const canForage =
    tree.botanical.edibility === 'edible' || tree.botanical.edibility === 'conditional';

  return (
    <>
      <div className="w-[calc(100vw-1rem)] sm:w-[376px] max-h-[46dvh] sm:max-h-[70vh] flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0f1813]/96 text-slate-100 shadow-2xl">
        {/* Photo Header */}
        <div className="relative h-24 sm:h-30 w-full shrink-0 overflow-hidden bg-[#16241b]">
          {wiki?.thumbnailUrl && !imgError ? (
            <img
              src={wiki.thumbnailUrl}
              alt={`${tree.germanName} (${tree.latinName})`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#172b1e] via-[#122017] to-[#0c140f] px-6 text-center">
              <Trees className="h-8 w-8 text-emerald-400/80 mb-1" />
              <span className="text-xs font-medium text-emerald-200/80">
                {loadingWiki ? 'Loading Wikipedia botanical photo…' : tree.latinName}
              </span>
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1813] via-[#0f1813]/35 to-transparent" />

          <button
            onClick={onDismiss}
            aria-label="Close tree details"
            className="absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-lg bg-[#0b120e]/85 text-slate-200 hover:bg-[#0b120e] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-2 left-3.5 right-3.5">
            <div className="flex items-center gap-2 text-[11px] text-slate-300 tabular-nums">
              <span>{isWalkByAuto ? 'Passing by tree' : 'Selected specimen'}</span>
              {distanceMeters !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{distanceMeters.toFixed(1)} m away</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>Baum #{tree.baumNummer || tree.baumId}</span>
            </div>
            <h3 className="font-display text-lg font-semibold leading-tight text-white truncate">
              {tree.germanName}
            </h3>
            <p className="text-xs italic text-emerald-200/90 truncate">{tree.latinName}</p>
          </div>
        </div>

        {/* Playable Tree Actions Bar */}
        {(canClear || canForage) && (
          <div className="flex items-center gap-2 border-b border-white/10 bg-[#132019] px-3.5 py-2">
            {canForage && onForageTree && (
              <button
                onClick={() => onForageTree(tree)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
              >
                <Leaf className="h-3.5 w-3.5" />
                <span>Forage (E)</span>
              </button>
            )}
            {canClear && onChopTree && (
              <button
                onClick={() => onChopTree(tree)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/70 px-2.5 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-900/80 whitespace-nowrap"
              >
                <Axe className="h-3.5 w-3.5" />
                <span>Chop (X)</span>
              </button>
            )}
            {canClear && onBurnTree && (
              <button
                onClick={() => onBurnTree(tree)}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-orange-500/40 bg-orange-950/70 px-2.5 py-1.5 text-xs font-semibold text-orange-200 hover:bg-orange-900/80 whitespace-nowrap"
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Burn (B)</span>
              </button>
            )}
          </div>
        )}

        {/* Scrollable Botanical Details */}
        <div className="botanical-scroll flex-1 overflow-y-auto p-3.5 space-y-2.5 text-xs">
          {(isTallestInPark || isOldestInPark) && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-amber-200">
              <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>
                {isTallestInPark && isOldestInPark
                  ? 'Park Record: Tallest & Oldest Specimen!'
                  : isTallestInPark
                  ? `Park Record: Tallest Tree (${tree.heightText})`
                  : `Park Record: Oldest Veteran${
                      tree.plantingYear ? ` (Planted ${tree.plantingYear})` : ''
                    }`}
              </span>
            </div>
          )}

          <div
            className={`flex items-start gap-2.5 rounded-lg border p-2.5 ${edMeta.bgClass} ${edMeta.borderClass}`}
          >
            {tree.botanical.edibility === 'edible' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : tree.botanical.edibility === 'poisonous' ? (
              <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            ) : tree.botanical.edibility === 'conditional' ? (
              <Leaf className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div>
              <div className={`font-semibold ${edMeta.textClass}`}>{edMeta.label}</div>
              <p className="mt-0.5 leading-relaxed text-slate-200">{tree.botanical.summary}</p>
            </div>
          </div>

          {/* Close-Up Leaf Anatomy Section */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-300">
                <Leaf className="h-3.5 w-3.5 shrink-0" />
                <span>Close-Up Leaf Recognition</span>
              </div>
              <button
                onClick={() => setLeafZoomOpen(true)}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-950/70 px-2 py-0.5 text-[11px] font-medium text-emerald-200 hover:bg-emerald-900/80"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Zoom Leaf</span>
              </button>
            </div>
            <LeafDetailIllustration tree={tree} />
          </div>

          <div className="rounded-lg border border-white/10 bg-[#142019] p-2.5">
            <div className="flex items-center gap-1.5 font-semibold text-amber-200">
              <Eye className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>How to Recognize IRL</span>
            </div>
            <p className="mt-0.5 leading-relaxed text-slate-300">
              {tree.botanical.recognitionTip}
            </p>
          </div>

          {(tree.botanical.fruitLabel || tree.botanical.edibleParts || tree.botanical.flavorNote) && (
            <div className="rounded-lg border border-emerald-500/25 bg-[#13221a] p-2.5 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-emerald-300">
                  {tree.botanical.fruitLabel
                    ? `Fruit & Harvest: ${tree.botanical.fruitLabel}`
                    : 'Edible Parts & Season'}
                </div>
                {tree.botanical.season && (
                  <span className="font-mono text-[10px] text-emerald-200/80">
                    {tree.botanical.season}
                  </span>
                )}
              </div>
              {tree.botanical.flavorNote && (
                <p className="font-medium text-amber-200">{tree.botanical.flavorNote}</p>
              )}
              {tree.botanical.edibleParts && (
                <p className="text-slate-300">{tree.botanical.edibleParts}</p>
              )}
            </div>
          )}

          {tree.botanical.toxicWarning && (
            <div className="rounded-lg border border-red-500/30 bg-red-950/50 p-2.5">
              <div className="font-semibold text-red-300">Toxicity &amp; Safety Notice</div>
              <p className="mt-0.5 text-red-100/90">{tree.botanical.toxicWarning}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
              <div className="text-[11px] text-slate-400">Height Tier</div>
              <div className="mt-0.5 flex items-center gap-1.5 font-mono font-semibold text-white tabular-nums">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: heightMeta.mapColor }}
                />
                <span>{tree.heightText}</span>
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
              <div className="text-[11px] text-slate-400">Crown Width</div>
              <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                {tree.crownDiameterText}
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
              <div className="text-[11px] text-slate-400">Trunk Circumference</div>
              <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                {tree.trunkCircumferenceCm} cm
              </div>
            </div>
            <div className="rounded-lg border border-white/10 bg-[#142019] p-2">
              <div className="text-[11px] text-slate-400">Planted</div>
              <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
                {tree.plantingYear ? `${tree.plantingYear} (${ageYears} yrs)` : 'Historic / N/A'}
              </div>
            </div>
          </div>

          {wiki?.extract && (
            <div className="border-t border-white/10 pt-2">
              <div className="mb-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>Wikipedia ({wiki.lang.toUpperCase()})</span>
                {wiki.wikiUrl && (
                  <a
                    href={wiki.wikiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                  >
                    <span>Article</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              <p className="leading-relaxed text-slate-300">{wiki.extract}</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            {onRouteToTarget && distanceMeters !== undefined && distanceMeters > 6 && (
              <button
                onClick={() => {
                  onRouteToTarget({
                    id: `route-tree-${tree.id}`,
                    label: tree.germanName,
                    sublabel: `${edMeta.label} · ${tree.heightText}`,
                    category: 'tree',
                    x: tree.x,
                    z: tree.z,
                    colorHex: edMeta.color,
                    autoWalk: false,
                    tree,
                  });
                  onDismiss();
                }}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-sky-500/45 bg-sky-950/70 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/80"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Show Route</span>
              </button>
            )}
            {onTeleportToTree && distanceMeters !== undefined && distanceMeters > 8 && (
              <button
                onClick={() => onTeleportToTree(tree)}
                className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
              >
                <Play className="h-3.5 w-3.5" />
                <span>Jump Here</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Expanded Leaf Close-Up Sheet Modal */}
      {leafZoomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setLeafZoomOpen(false)}
        >
          <div
            className="w-[min(520px,95vw)] rounded-xl border border-emerald-500/35 bg-[#0f1813] p-4 text-slate-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div className={`text-xs font-semibold ${edMeta.textClass}`}>
                  {edMeta.label} · Close-Up Leaf Identification
                </div>
                <h3 className="font-display text-lg font-semibold text-white">
                  {tree.germanName}
                </h3>
                <p className="text-xs italic text-emerald-200/85">{tree.latinName}</p>
              </div>
              <button
                onClick={() => setLeafZoomOpen(false)}
                aria-label="Close leaf zoom"
                className="rounded-lg border border-white/15 bg-[#17241c] p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <LeafDetailIllustration tree={tree} expanded />

            <div className="mt-3 rounded-lg border border-white/10 bg-[#142019] p-3 text-xs leading-relaxed text-slate-200">
              <span className="font-semibold text-amber-200">Field Tip: </span>
              {tree.botanical.recognitionTip}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
