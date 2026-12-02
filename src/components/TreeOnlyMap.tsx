import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Dumbbell,
  Fence,
  Landmark,
  Minimize2,
  Navigation,
  Play,
  SlidersHorizontal,
  Trees,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EDIBILITY_META, HEIGHT_TIER_LIST, HEIGHT_TIERS } from '../data/botanicalKnowledge';
import { SPORT_LABELS } from '../services/viennaGeoService';
import {
  ActiveRouteTarget,
  DogZone,
  EdibilityCategory,
  HeightTierKey,
  MapColorMode,
  ParkLandmark,
  ParkWorldData,
  PublicToilet,
  SportSpot,
  ViennaTree,
  WaterFountain,
} from '../types/vienna';

type MapBasemapStyle = 'wien' | 'osm' | 'dark';

interface TreeOnlyMapProps {
  data: ParkWorldData;
  playerPos: { x: number; z: number; yaw: number };
  selectedTreeId: string | null;
  missionTargets?: Array<{ x: number; z: number; label: string; completed: boolean }>;
  activeRoute?: ActiveRouteTarget | null;
  onStartRoute?: (target: ActiveRouteTarget) => void;
  onOpenRouteFinder?: () => void;
  onTeleport: (x: number, z: number, lookAtX?: number, lookAtZ?: number) => void;
  onSelectTree: (tree: ViennaTree) => void;
  onSelectLandmark?: (landmark: ParkLandmark) => void;
  onSelectToilet?: (toilet: PublicToilet) => void;
  onClose: () => void;
}

type HoveredItem =
  | { kind: 'tree'; tree: ViennaTree; screenX: number; screenY: number }
  | { kind: 'fountain'; fountain: WaterFountain; screenX: number; screenY: number }
  | { kind: 'toilet'; toilet: PublicToilet; screenX: number; screenY: number }
  | { kind: 'sport'; sport: SportSpot; screenX: number; screenY: number }
  | { kind: 'dogzone'; zone: DogZone; screenX: number; screenY: number }
  | { kind: 'landmark'; landmark: ParkLandmark; screenX: number; screenY: number };

const mapTileCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();

function localToLonLat(wx: number, wz: number, originLon: number, originLat: number) {
  const cosLat = Math.cos((originLat * Math.PI) / 180);
  return {
    lon: originLon + wx / (111320 * cosLat),
    lat: originLat - wz / 110540,
  };
}

function lonLatToTileFrac(lon: number, lat: number, zoom: number) {
  const n = Math.pow(2, zoom);
  const latRad = (lat * Math.PI) / 180;
  return {
    xt: ((lon + 180) / 360) * n,
    yt: ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
  };
}

function drawBroadleafTreeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke: string,
  highlighted: boolean
) {
  const r = size * 0.44;
  ctx.save();
  ctx.translate(cx, cy);

  if (highlighted) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.14, r * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.fill();
  }

  ctx.fillStyle = '#5c4033';
  const tw = Math.max(1.4, size * 0.14);
  ctx.fillRect(-tw / 2, size * 0.12, tw, size * 0.34);

  ctx.beginPath();
  ctx.arc(0, -size * 0.24, r * 0.78, 0, Math.PI * 2);
  ctx.arc(-r * 0.48, -size * 0.02, r * 0.62, 0, Math.PI * 2);
  ctx.arc(r * 0.48, -size * 0.02, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = highlighted ? 2 : 1;
  ctx.strokeStyle = highlighted ? '#fef08a' : stroke;
  ctx.stroke();

  ctx.restore();
}

function drawConiferTreeIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
  stroke: string,
  highlighted: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);

  if (highlighted) {
    ctx.beginPath();
    ctx.arc(0, -size * 0.08, size * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.fill();
  }

  ctx.fillStyle = '#5c4033';
  const tw = Math.max(1.4, size * 0.14);
  ctx.fillRect(-tw / 2, size * 0.2, tw, size * 0.26);

  ctx.beginPath();
  ctx.moveTo(0, -size * 0.56);
  ctx.lineTo(size * 0.38, -size * 0.06);
  ctx.lineTo(size * 0.18, -size * 0.06);
  ctx.lineTo(size * 0.46, size * 0.24);
  ctx.lineTo(-size * 0.46, size * 0.24);
  ctx.lineTo(-size * 0.18, -size * 0.06);
  ctx.lineTo(-size * 0.38, -size * 0.06);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = highlighted ? 2 : 1;
  ctx.strokeStyle = highlighted ? '#fef08a' : stroke;
  ctx.stroke();

  ctx.restore();
}

export const TreeOnlyMap: React.FC<TreeOnlyMapProps> = ({
  data,
  playerPos,
  selectedTreeId,
  missionTargets = [],
  activeRoute = null,
  onStartRoute,
  onOpenRouteFinder,
  onTeleport,
  onSelectTree,
  onSelectLandmark,
  onSelectToilet,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Default to crisp Wien Streets & Buildings basemap so street names & buildings are super clear
  const [colorMode, setColorMode] = useState<MapColorMode>('edibility');
  const [basemapStyle, setBasemapStyle] = useState<MapBasemapStyle>('wien');
  const [tileTick, setTileTick] = useState(0);
  const [pickedItem, setPickedItem] = useState<HoveredItem | null>(null);

  const [visibleEdibility, setVisibleEdibility] = useState<Record<EdibilityCategory, boolean>>({
    edible: true,
    conditional: true,
    poisonous: true,
    'non-edible': true,
  });
  const [visibleTiers, setVisibleTiers] = useState<Record<HeightTierKey, boolean>>({
    over35: true,
    '20to35': true,
    '10to20': true,
    '5to10': true,
    '0to5': true,
  });
  const [showHeightFilter, setShowHeightFilter] = useState(false);

  const [showFountains, setShowFountains] = useState(true);
  const [showToilets, setShowToilets] = useState(true);
  const [showSports, setShowSports] = useState(true);
  const [showDogZones, setShowDogZones] = useState(true);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [legendOpen, setLegendOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );

  const [zoom, setZoom] = useState(1.2);
  const [pan, setPan] = useState({ x: 0, z: 0 });
  const [hovered, setHovered] = useState<HoveredItem | null>(null);

  const MIN_ZOOM = 0.35;
  const MAX_ZOOM = 18;

  const dragRef = useRef<{ active: boolean; moved: boolean; lx: number; ly: number }>({
    active: false,
    moved: false,
    lx: 0,
    ly: 0,
  });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchDistRef = useRef<number | null>(null);

  const edibilityCounts = useMemo(() => {
    const c: Record<EdibilityCategory, number> = {
      edible: 0,
      conditional: 0,
      poisonous: 0,
      'non-edible': 0,
    };
    for (const t of data.trees) c[t.botanical.edibility]++;
    return c;
  }, [data.trees]);

  const tierCounts = useMemo(() => {
    const counts: Record<HeightTierKey, number> = {
      over35: 0,
      '20to35': 0,
      '10to20': 0,
      '5to10': 0,
      '0to5': 0,
    };
    for (const t of data.trees) counts[t.heightTier]++;
    return counts;
  }, [data.trees]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = container.clientWidth;
    const h = container.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#0c1410';
    ctx.fillRect(0, 0, w, h);

    const baseScale = Math.min(w, h) / (data.radiusMeters * 2.15);
    const pxPerMeter = baseScale * zoom;

    const toScreen = (wx: number, wz: number) => ({
      sx: w / 2 + (wx - pan.x) * pxPerMeter,
      sy: h / 2 + (wz - pan.z) * pxPerMeter,
    });

    // Real Vienna Streets & Buildings Basemap (basemap.at or OSM)
    const showStreetTiles = basemapStyle !== 'dark';
    if (showStreetTiles) {
      const tileZoom = zoom >= 4.5 ? 18 : zoom >= 2.0 ? 17 : 16;
      const centerGeo = localToLonLat(pan.x, pan.z, data.originLon, data.originLat);
      const { xt, yt } = lonLatToTileFrac(centerGeo.lon, centerGeo.lat, tileZoom);
      const mPerPx =
        (156543.03392 * Math.cos((centerGeo.lat * Math.PI) / 180)) / Math.pow(2, tileZoom);
      const tileScale = pxPerMeter * mPerPx;
      const tileDrawSize = 256 * tileScale;

      const cxTile = Math.floor(xt);
      const cyTile = Math.floor(yt);
      const fracX = xt - cxTile;
      const fracY = yt - cyTile;
      const halfCols = Math.ceil(w / 2 / Math.max(40, tileDrawSize)) + 1;
      const halfRows = Math.ceil(h / 2 / Math.max(40, tileDrawSize)) + 1;

      ctx.save();
      for (let dx = -halfCols; dx <= halfCols; dx++) {
        for (let dy = -halfRows; dy <= halfRows; dy++) {
          const tx = cxTile + dx;
          const ty = cyTile + dy;
          const key = `${basemapStyle}-${tileZoom}-${tx}-${ty}`;
          const drawX = w / 2 + (dx - fracX) * tileDrawSize;
          const drawY = h / 2 + (dy - fracY) * tileDrawSize;

          const cached = mapTileCache.get(key);
          if (cached instanceof HTMLImageElement) {
            ctx.drawImage(cached, drawX, drawY, tileDrawSize, tileDrawSize);
          } else if (!cached) {
            mapTileCache.set(key, 'loading');
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              mapTileCache.set(key, img);
              setTileTick((t) => (t + 1) % 10000);
            };
            img.onerror = () => mapTileCache.set(key, 'error');
            img.src =
              basemapStyle === 'wien'
                ? `https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/${tileZoom}/${ty}/${tx}.png`
                : `https://tile.openstreetmap.org/${tileZoom}/${tx}/${ty}.png`;
          }
        }
      }
      // Subtle tint only so real street names & building blocks stay super clear
      ctx.fillStyle = basemapStyle === 'wien' ? 'rgba(10, 18, 14, 0.08)' : 'rgba(10, 18, 14, 0.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      const origin = toScreen(0, 0);
      for (const rMeters of [100, 200, 300, 400]) {
        ctx.beginPath();
        ctx.arc(origin.sx, origin.sy, rMeters * pxPerMeter, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Green park boundary silhouettes
    for (const area of data.greenAreas) {
      for (const ring of area.ringsLocal) {
        if (ring.length < 3) continue;
        ctx.beginPath();
        ring.forEach((pt, idx) => {
          const { sx, sy } = toScreen(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fillStyle = showStreetTiles ? 'rgba(34, 84, 48, 0.08)' : 'rgba(34, 84, 48, 0.2)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Park Walkways & Building Footprints in Dark Mode (subtle outlines on street maps)
    if (basemapStyle === 'dark') {
      for (const wk of data.walkways) {
        if (wk.ringLocal.length < 3) continue;
        ctx.beginPath();
        wk.ringLocal.forEach((pt, idx) => {
          const { sx, sy } = toScreen(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(214, 204, 184, 0.16)';
        ctx.fill();
      }
      for (const b of data.buildings) {
        if (b.ringLocal.length < 3) continue;
        ctx.beginPath();
        b.ringLocal.forEach((pt, idx) => {
          const { sx, sy } = toScreen(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(217, 179, 130, 0.24)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Hundezonen Borders
    if (showDogZones) {
      for (const dz of data.dogZones) {
        for (const ring of dz.polygonLocal) {
          if (ring.length < 3) continue;
          ctx.beginPath();
          ring.forEach((pt, idx) => {
            const { sx, sy } = toScreen(pt.x, pt.z);
            if (idx === 0) ctx.moveTo(sx, sy);
            else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
          ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
          ctx.fill();
          ctx.setLineDash([6, 4]);
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const c = toScreen(dz.centroid.x, dz.centroid.z);
        ctx.fillStyle = '#fbbf24';
        ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Hundezone', c.sx, c.sy);
      }
    }

    // Trees sorted by height order so canopies layer cleanly
    const sortedTrees = [...data.trees].sort(
      (a, b) => HEIGHT_TIERS[a.heightTier].order - HEIGHT_TIERS[b.heightTier].order
    );

    const zoomFactor = Math.max(0.65, Math.min(1.65, Math.sqrt(zoom)));
    for (const t of sortedTrees) {
      if (!visibleEdibility[t.botanical.edibility]) continue;
      if (!visibleTiers[t.heightTier]) continue;
      const { sx, sy } = toScreen(t.x, t.z);
      if (sx < -30 || sx > w + 30 || sy < -30 || sy > h + 30) continue;

      const tier = HEIGHT_TIERS[t.heightTier];
      const edScale =
        t.botanical.edibility === 'edible' || t.botanical.edibility === 'poisonous' ? 1.12 : 0.92;
      const iconSize = 11.2 * (colorMode === 'height' ? tier.iconScale : edScale) * zoomFactor;
      const fill =
        colorMode === 'edibility' ? EDIBILITY_META[t.botanical.edibility].color : tier.mapColor;
      const stroke = 'rgba(10, 18, 13, 0.9)';
      const isSelected = selectedTreeId === t.id;

      if (t.botanical.isConifer) {
        drawConiferTreeIcon(ctx, sx, sy, iconSize, fill, stroke, isSelected);
      } else {
        drawBroadleafTreeIcon(ctx, sx, sy, iconSize, fill, stroke, isSelected);
      }
    }

    // Water Fountains
    if (showFountains) {
      for (const f of data.fountains) {
        const { sx, sy } = toScreen(f.x, f.z);
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.bezierCurveTo(6, -1, 6, 6, 0, 7);
        ctx.bezierCurveTo(-6, 6, -6, -1, 0, -8);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#0c4a6e';
        ctx.stroke();
        ctx.restore();
      }
    }

    // Public Toilets (WC Anlagen)
    if (showToilets) {
      for (const wc of data.toilets) {
        const { sx, sy } = toScreen(wc.x, wc.z);
        if (sx < -24 || sx > w + 24 || sy < -24 || sy > h + 24) continue;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#0f766e';
        ctx.strokeStyle = '#99f6e4';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-10, -8, 20, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 8.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('WC', 0, 0.5);
        ctx.restore();
      }
    }

    // Sport Activities
    if (showSports) {
      for (const s of data.sports) {
        const { sx, sy } = toScreen(s.x, s.z);
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.fillStyle = '#fb7185';
        ctx.strokeStyle = '#1e1b4b';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-8, -8, 16, 16, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fff';
        ctx.font = '700 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const glyph =
          s.primaryActivity === 'tabletennis'
            ? 'TT'
            : s.primaryActivity === 'basketball'
            ? 'BB'
            : s.primaryActivity === 'football'
            ? 'FB'
            : s.primaryActivity === 'volleyball'
            ? 'VB'
            : 'SP';
        ctx.fillText(glyph, 0, 0.5);
        ctx.restore();
      }
    }

    // Public Institutions, Museums & Monuments with Names
    if (showLandmarks) {
      for (const lm of data.landmarks) {
        const { sx, sy } = toScreen(lm.x, lm.z);
        if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) continue;

        ctx.save();
        ctx.translate(sx, sy);
        ctx.beginPath();
        ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = lm.kind === 'museum' ? '#f59e0b' : lm.kind === 'sight' ? '#38bdf8' : '#34d399';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#0b120e';
        ctx.stroke();

        ctx.fillStyle = '#0b120e';
        ctx.font = '800 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lm.kind === 'museum' ? 'M' : lm.kind === 'sight' ? '★' : '❖', 0, 0.5);

        const label = lm.name.length > 26 ? lm.name.slice(0, 25) + '…' : lm.name;
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(11, 18, 14, 0.94)';
        ctx.strokeText(label, 0, -14);
        ctx.fillStyle = '#fef3c7';
        ctx.fillText(label, 0, -14);
        ctx.restore();
      }
    }

    // Active Mission Targets
    for (const mt of missionTargets) {
      if (mt.completed) continue;
      const { sx, sy } = toScreen(mt.x, mt.z);
      if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0b120e';
      ctx.stroke();
      ctx.fillStyle = '#0b120e';
      ctx.font = '800 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 0.5);

      const tag = mt.label.length > 22 ? mt.label.slice(0, 21) + '…' : mt.label;
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(11, 18, 14, 0.94)';
      ctx.strokeText(tag, 0, -14);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(tag, 0, -14);
      ctx.restore();
    }

    // Active Route Trajectory Path
    if (activeRoute) {
      const pFrom = toScreen(playerPos.x, playerPos.z);
      const pDest = toScreen(activeRoute.x, activeRoute.z);
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([8, 6]);
      ctx.moveTo(pFrom.sx, pFrom.sy);
      ctx.lineTo(pDest.sx, pDest.sy);
      ctx.strokeStyle = activeRoute.colorHex || '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(pDest.sx, pDest.sy, 11, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pDest.sx, pDest.sy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = activeRoute.colorHex || '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0b120e';
      ctx.stroke();
      ctx.restore();
    }

    // Player FPV marker & heading cone
    const pScreen = toScreen(playerPos.x, playerPos.z);
    ctx.save();
    ctx.translate(pScreen.sx, pScreen.sy);
    const canvasHeading = -playerPos.yaw - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, canvasHeading - 0.42, canvasHeading + 0.42);
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.36)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#059669';
    ctx.stroke();
    ctx.restore();
  }, [
    data,
    playerPos,
    missionTargets,
    activeRoute,
    zoom,
    pan,
    colorMode,
    basemapStyle,
    tileTick,
    visibleEdibility,
    visibleTiers,
    showFountains,
    showToilets,
    showSports,
    showDogZones,
    showLandmarks,
    selectedTreeId,
  ]);

  const hitTest = (clientX: number, clientY: number): HoveredItem | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const w = rect.width;
    const h = rect.height;

    const baseScale = Math.min(w, h) / (data.radiusMeters * 2.15);
    const pxPerMeter = baseScale * zoom;
    const toScreen = (wx: number, wz: number) => ({
      sx: w / 2 + (wx - pan.x) * pxPerMeter,
      sy: h / 2 + (wz - pan.z) * pxPerMeter,
    });

    if (showLandmarks) {
      for (const lm of data.landmarks) {
        const { sx, sy } = toScreen(lm.x, lm.z);
        if (Math.hypot(mx - sx, my - sy) < 16) {
          return { kind: 'landmark', landmark: lm, screenX: mx, screenY: my };
        }
      }
    }
    if (showToilets) {
      for (const wc of data.toilets) {
        const { sx, sy } = toScreen(wc.x, wc.z);
        if (Math.hypot(mx - sx, my - sy) < 14) {
          return { kind: 'toilet', toilet: wc, screenX: mx, screenY: my };
        }
      }
    }
    if (showFountains) {
      for (const f of data.fountains) {
        const { sx, sy } = toScreen(f.x, f.z);
        if (Math.hypot(mx - sx, my - sy) < 11) {
          return { kind: 'fountain', fountain: f, screenX: mx, screenY: my };
        }
      }
    }
    if (showSports) {
      for (const s of data.sports) {
        const { sx, sy } = toScreen(s.x, s.z);
        if (Math.hypot(mx - sx, my - sy) < 12) {
          return { kind: 'sport', sport: s, screenX: mx, screenY: my };
        }
      }
    }

    let bestTree: ViennaTree | null = null;
    let bestDist = 14;
    for (const t of data.trees) {
      if (!visibleEdibility[t.botanical.edibility]) continue;
      if (!visibleTiers[t.heightTier]) continue;
      const { sx, sy } = toScreen(t.x, t.z);
      const d = Math.hypot(mx - sx, my - sy);
      if (d < bestDist) {
        bestDist = d;
        bestTree = t;
      }
    }
    if (bestTree) {
      return { kind: 'tree', tree: bestTree, screenX: mx, screenY: my };
    }

    if (showDogZones) {
      for (const dz of data.dogZones) {
        const { sx, sy } = toScreen(dz.centroid.x, dz.centroid.z);
        if (Math.hypot(mx - sx, my - sy) < 28) {
          return { kind: 'dogzone', zone: dz, screenX: mx, screenY: my };
        }
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      pinchDistRef.current = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragRef.current.active = false;
      dragRef.current.moved = true;
      return;
    }
    dragRef.current = { active: true, moved: false, lx: e.clientX, ly: e.clientY };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (pointersRef.current.size >= 2) {
      const pts = Array.from(pointersRef.current.values());
      const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const canvas = canvasRef.current;
      if (pinchDistRef.current && pinchDistRef.current > 8 && curDist > 8 && canvas) {
        const factor = curDist / pinchDistRef.current;
        const rect = canvas.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) * 0.5 - rect.left;
        const midY = (pts[0].y + pts[1].y) * 0.5 - rect.top;
        const baseScale = Math.min(rect.width, rect.height) / (data.radiusMeters * 2.15);
        const oldPxPerMeter = baseScale * zoom;
        const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
        const newPxPerMeter = baseScale * nextZoom;
        const worldX = pan.x + (midX - rect.width / 2) / oldPxPerMeter;
        const worldZ = pan.z + (midY - rect.height / 2) / oldPxPerMeter;
        setZoom(nextZoom);
        setPan({
          x: worldX - (midX - rect.width / 2) / newPxPerMeter,
          z: worldZ - (midY - rect.height / 2) / newPxPerMeter,
        });
      }
      pinchDistRef.current = curDist;
      return;
    }

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lx;
      const dy = e.clientY - dragRef.current.ly;
      dragRef.current.lx = e.clientX;
      dragRef.current.ly = e.clientY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        dragRef.current.moved = true;
      }
      const canvas = canvasRef.current;
      if (canvas) {
        const baseScale =
          Math.min(canvas.clientWidth, canvas.clientHeight) / (data.radiusMeters * 2.15);
        const pxPerMeter = baseScale * zoom;
        setPan((p) => ({ x: p.x - dx / pxPerMeter, z: p.z - dy / pxPerMeter }));
      }
      return;
    }
    setHovered(hitTest(e.clientX, e.clientY));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchDistRef.current = null;
    }
    const wasClick = dragRef.current.active && !dragRef.current.moved && pointersRef.current.size === 0;
    dragRef.current.active = false;
    if (!wasClick) return;

    const hit = hitTest(e.clientX, e.clientY);
    if (hit) {
      setPickedItem(hit);
    } else {
      setPickedItem(null);
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    if (!canvas) {
      setZoom((z) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z * factor)));
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const baseScale = Math.min(rect.width, rect.height) / (data.radiusMeters * 2.15);
    const oldPxPerMeter = baseScale * zoom;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    const newPxPerMeter = baseScale * nextZoom;
    const worldX = pan.x + (mx - rect.width / 2) / oldPxPerMeter;
    const worldZ = pan.z + (my - rect.height / 2) / oldPxPerMeter;
    setZoom(nextZoom);
    setPan({
      x: worldX - (mx - rect.width / 2) / newPxPerMeter,
      z: worldZ - (my - rect.height / 2) / newPxPerMeter,
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#0b120e] text-slate-100">
      {/* Top Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 border-b border-white/10 bg-[#101914] px-3 sm:px-5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <Trees className="h-5 w-5 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold tracking-tight text-white truncate">
              {data.parkName} — Streets, Buildings &amp; Map
            </h2>
            <p className="text-[11px] text-slate-400 tabular-nums truncate">
              Tap any tree, building, sport court or WC to route or walk there
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-0.5 rounded-lg bg-[#17231c] p-0.5 border border-white/10">
            {(
              [
                ['wien', 'Wien Plan'],
                ['osm', 'OSM Streets'],
                ['dark', 'Park Only'],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                onClick={() => setBasemapStyle(id)}
                className={`rounded-md px-2 sm:px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  basemapStyle === id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 rounded-lg bg-[#17231c] p-0.5 border border-white/10">
            <button
              onClick={() => setColorMode('edibility')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                colorMode === 'edibility'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Edibility
            </button>
            <button
              onClick={() => setColorMode('height')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                colorMode === 'height'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Height
            </button>
          </div>

          {onOpenRouteFinder && (
            <button
              onClick={() => {
                onClose();
                onOpenRouteFinder();
              }}
              className="flex items-center gap-1 rounded-lg border border-sky-500/45 bg-sky-950/75 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/80 whitespace-nowrap"
            >
              <Navigation className="h-3.5 w-3.5" />
              <span>Pick POI</span>
            </button>
          )}

          <button
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 whitespace-nowrap"
          >
            <Minimize2 className="h-3.5 w-3.5" />
            <span>3D Park</span>
          </button>
        </div>
      </div>

      {/* Main Canvas + Floating Legend */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden cursor-crosshair">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onWheel={handleWheel}
          style={{ touchAction: 'none' }}
          className="h-full w-full block"
        />

        {/* Hover Tooltip */}
        {hovered && (
          <div
            className="pointer-events-none absolute z-20 max-w-xs rounded-lg border border-white/15 bg-[#0e1712]/95 px-3 py-2 text-xs shadow-xl"
            style={{
              left: Math.min(hovered.screenX + 14, (containerRef.current?.clientWidth || 800) - 240),
              top: Math.max(12, hovered.screenY - 12),
            }}
          >
            {hovered.kind === 'tree' && (
              <>
                <div className="font-semibold text-white">{hovered.tree.germanName}</div>
                <div className="italic text-slate-400">{hovered.tree.latinName}</div>
                <div className="mt-1 flex items-center gap-2 tabular-nums text-[11px]">
                  <span style={{ color: EDIBILITY_META[hovered.tree.botanical.edibility].color }}>
                    {hovered.tree.botanical.edibilityLabel}
                  </span>
                  <span>·</span>
                  <span className="text-slate-300">{hovered.tree.heightText}</span>
                </div>
              </>
            )}
            {hovered.kind === 'landmark' && (
              <>
                <div className="font-semibold text-amber-300">{hovered.landmark.name}</div>
                <div className="text-[11px] text-slate-300">
                  {hovered.landmark.categoryLabel}
                  {hovered.landmark.builtYear ? ` · ${hovered.landmark.builtYear}` : ''}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-400 line-clamp-2">
                  {hovered.landmark.builtWhy || hovered.landmark.story}
                </div>
              </>
            )}
            {hovered.kind === 'toilet' && (
              <>
                <div className="font-semibold text-teal-300">{hovered.toilet.name}</div>
                <div className="text-[11px] text-slate-300">
                  {hovered.toilet.openingHours}
                  {hovered.toilet.accessible ? ' · Barrierefrei' : ''}
                </div>
              </>
            )}
            {hovered.kind === 'fountain' && (
              <>
                <div className="font-semibold text-sky-300">{hovered.fountain.typeText}</div>
                <div className="text-slate-400">Public Vienna drinking fountain</div>
              </>
            )}
            {hovered.kind === 'sport' && (
              <>
                <div className="font-semibold text-rose-300">{hovered.sport.name}</div>
                <div className="text-slate-300">
                  {hovered.sport.activities.map((a) => SPORT_LABELS[a]).join(' · ')}
                </div>
              </>
            )}
            {hovered.kind === 'dogzone' && (
              <>
                <div className="font-semibold text-amber-300">{hovered.zone.name}</div>
                <div className="text-slate-400">
                  Hundezone · {hovered.zone.areaText} ·{' '}
                  {hovered.zone.fenced ? 'Fenced' : 'Unfenced'}
                </div>
              </>
            )}
          </div>
        )}

        {/* Toggle for Full Map Options & Filters (Desktop & Mobile) */}
        <button
          type="button"
          onClick={() => setLegendOpen((v) => !v)}
          className="absolute left-3 top-3 z-20 flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#101914]/95 px-3 py-1.5 text-xs font-semibold text-white shadow-lg hover:bg-[#17251d]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-emerald-400" />
          <span>{legendOpen ? 'Hide Options' : 'Options & Filters'}</span>
        </button>

        {/* Left Interactive Legend: Basemap Options, Color Mode, Edibility, Height & Facilities */}
        {legendOpen && (
        <div className="botanical-scroll absolute left-3 sm:left-4 top-14 max-h-[calc(100%-4.5rem)] w-72 max-w-[86vw] overflow-y-auto rounded-xl border border-white/12 bg-[#101914]/96 p-4 text-xs shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <span className="font-semibold text-white">Map Options &amp; Filters</span>
            <button
              type="button"
              onClick={() => setLegendOpen(false)}
              aria-label="Close options and filters"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/12 bg-[#17251d] text-slate-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mb-3 space-y-2 border-b border-white/10 pb-3">
            <div className="text-[11px] font-medium text-slate-400">Basemap Layer</div>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#17231c] p-0.5 border border-white/10">
              {(
                [
                  ['wien', 'Wien Plan'],
                  ['osm', 'OSM'],
                  ['dark', 'Park Only'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setBasemapStyle(id)}
                  className={`rounded-md px-1.5 py-1 text-[11px] font-medium transition-colors ${
                    basemapStyle === id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div className="text-[11px] font-medium text-slate-400">Tree Color Mode</div>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#17231c] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => setColorMode('edibility')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  colorMode === 'edibility'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Edibility
              </button>
              <button
                type="button"
                onClick={() => setColorMode('height')}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                  colorMode === 'height'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Tree Height
              </button>
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between">
            <span className="font-semibold text-white">Edibility &amp; Toxicity Filter</span>
            <button
              onClick={() =>
                setVisibleEdibility({
                  edible: true,
                  conditional: true,
                  poisonous: true,
                  'non-edible': true,
                })
              }
              className="text-[11px] text-emerald-300 hover:underline"
            >
              Show All
            </button>
          </div>
          <div className="space-y-1.5">
            {(['edible', 'conditional', 'poisonous', 'non-edible'] as const).map((key) => {
              const active = visibleEdibility[key];
              const meta = EDIBILITY_META[key];
              return (
                <button
                  key={key}
                  onClick={() =>
                    setVisibleEdibility((prev) => ({ ...prev, [key]: !prev[key] }))
                  }
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
                    active ? 'bg-white/6 text-slate-100' : 'text-slate-500 opacity-50'
                  } hover:bg-white/12`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-sm shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="font-medium">{meta.label}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-slate-400">
                    {edibilityCounts[key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-3 border-t border-white/10 pt-3 space-y-1.5">
            <div className="mb-1 font-semibold text-white">Park Landmarks &amp; Facilities</div>
            <button
              onClick={() => setShowLandmarks((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 ${
                showLandmarks ? 'bg-amber-500/15 text-amber-200' : 'text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Landmark className="h-3.5 w-3.5 text-amber-400" />
                <span>Museums &amp; Sights</span>
              </span>
              <span className="font-mono tabular-nums">{data.landmarks.length}</span>
            </button>
            <button
              onClick={() => setShowFountains((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 ${
                showFountains ? 'bg-sky-500/15 text-sky-200' : 'text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Droplets className="h-3.5 w-3.5 text-sky-400" />
                <span>Wasserbrunnen</span>
              </span>
              <span className="font-mono tabular-nums">{data.fountains.length}</span>
            </button>
            <button
              onClick={() => setShowToilets((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 ${
                showToilets ? 'bg-teal-500/15 text-teal-200' : 'text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-bold text-teal-300">WC</span>
                <span>WC Anlagen</span>
              </span>
              <span className="font-mono tabular-nums">{data.toilets.length}</span>
            </button>
            <button
              onClick={() => setShowSports((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 ${
                showSports ? 'bg-rose-500/15 text-rose-200' : 'text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Dumbbell className="h-3.5 w-3.5 text-rose-400" />
                <span>Sports &amp; Courts</span>
              </span>
              <span className="font-mono tabular-nums">{data.sports.length}</span>
            </button>
            <button
              onClick={() => setShowDogZones((v) => !v)}
              className={`flex w-full items-center justify-between rounded-md px-2 py-1.5 ${
                showDogZones ? 'bg-amber-500/15 text-amber-200' : 'text-slate-400'
              }`}
            >
              <span className="flex items-center gap-2">
                <Fence className="h-3.5 w-3.5 text-amber-400" />
                <span>Hundezonen Borders</span>
              </span>
              <span className="font-mono tabular-nums">{data.dogZones.length}</span>
            </button>
          </div>

          {/* Secondary Collapsible Tree Height Filter */}
          <div className="mt-3 border-t border-white/10 pt-2.5">
            <button
              onClick={() => setShowHeightFilter((v) => !v)}
              className="flex w-full items-center justify-between text-[11px] font-medium text-slate-400 hover:text-white"
            >
              <span>Filter by Tree Height</span>
              <span>{showHeightFilter ? 'Hide' : 'Show'}</span>
            </button>
            {showHeightFilter && (
              <div className="mt-2 space-y-1">
                {HEIGHT_TIER_LIST.map((tier) => {
                  const active = visibleTiers[tier.key];
                  return (
                    <button
                      key={tier.key}
                      onClick={() =>
                        setVisibleTiers((prev) => ({ ...prev, [tier.key]: !prev[tier.key] }))
                      }
                      className={`flex w-full items-center justify-between rounded px-2 py-1 text-[11px] ${
                        active ? 'bg-white/5 text-slate-200' : 'text-slate-500 opacity-50'
                      }`}
                    >
                      <span>{tier.label}</span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {tierCounts[tier.key]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        )}

        {/* Bottom-Right Deep Zoom (0.35x - 18x) & Recenter */}
        <div className="absolute bottom-5 right-5 flex flex-col items-center gap-1.5">
          <button
            onClick={() => setZoom((z) => Math.min(MAX_ZOOM, z * 1.4))}
            aria-label="Zoom in"
            title="Zoom in deep (up to 18x)"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101914]/95 text-white hover:bg-[#1a2820]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <span className="rounded bg-[#101914]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 tabular-nums border border-white/10">
            {zoom.toFixed(1)}x
          </span>
          <button
            onClick={() => setZoom((z) => Math.max(MIN_ZOOM, z * 0.72))}
            aria-label="Zoom out"
            title="Zoom out"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101914]/95 text-white hover:bg-[#1a2820]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setPan({ x: playerPos.x, z: playerPos.z });
              setZoom(2.8);
            }}
            aria-label="Center on walker"
            title="Center on your position"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#101914]/95 text-emerald-300 hover:bg-[#1a2820]"
          >
            <Navigation className="h-4 w-4" />
          </button>
        </div>

        {/* Selected Map Point Action Sheet (Route Trajectory / Walk Me / Inspect) */}
        {pickedItem && (
          <div className="absolute bottom-4 left-1/2 z-30 w-[min(420px,94vw)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#0e1712]/96 p-3 text-xs text-slate-100 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">
                  {pickedItem.kind === 'tree'
                    ? pickedItem.tree.germanName
                    : pickedItem.kind === 'landmark'
                    ? pickedItem.landmark.name
                    : pickedItem.kind === 'toilet'
                    ? pickedItem.toilet.name
                    : pickedItem.kind === 'fountain'
                    ? pickedItem.fountain.typeText || 'Wasserbrunnen'
                    : pickedItem.kind === 'sport'
                    ? pickedItem.sport.name
                    : pickedItem.zone.name}
                </div>
                <div className="text-[11px] text-slate-400 truncate">
                  {pickedItem.kind === 'tree'
                    ? `${EDIBILITY_META[pickedItem.tree.botanical.edibility].label} · ${pickedItem.tree.heightText}`
                    : pickedItem.kind === 'landmark'
                    ? `${pickedItem.landmark.categoryLabel}${pickedItem.landmark.builtYear ? ` · ${pickedItem.landmark.builtYear}` : ''}`
                    : pickedItem.kind === 'sport'
                    ? pickedItem.sport.activities.map((a) => SPORT_LABELS[a]).join(' · ')
                    : pickedItem.kind === 'toilet'
                    ? pickedItem.toilet.openingHours
                    : 'Vienna Park POI'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickedItem(null)}
                aria-label="Close selection"
                className="rounded p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
              {onStartRoute && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const target = buildRouteTargetFromPicked(pickedItem, false);
                      onStartRoute(target);
                      setPickedItem(null);
                      onClose();
                    }}
                    className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg border border-sky-500/45 bg-sky-950/70 px-2.5 py-1.5 font-semibold text-sky-200 hover:bg-sky-900/80"
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    <span>3D Path</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = buildRouteTargetFromPicked(pickedItem, true);
                      onStartRoute(target);
                      setPickedItem(null);
                      onClose();
                    }}
                    className="flex min-h-[36px] flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-500"
                  >
                    <Play className="h-3.5 w-3.5" />
                    <span>Walk Me</span>
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => {
                  if (pickedItem.kind === 'tree') {
                    onSelectTree(pickedItem.tree);
                    onTeleport(pickedItem.tree.x, pickedItem.tree.z + 4.5, pickedItem.tree.x, pickedItem.tree.z);
                  } else if (pickedItem.kind === 'landmark') {
                    onSelectLandmark?.(pickedItem.landmark);
                    onTeleport(pickedItem.landmark.x, pickedItem.landmark.z + 8, pickedItem.landmark.x, pickedItem.landmark.z);
                  } else if (pickedItem.kind === 'toilet') {
                    onSelectToilet?.(pickedItem.toilet);
                    onTeleport(pickedItem.toilet.x, pickedItem.toilet.z + 3.6, pickedItem.toilet.x, pickedItem.toilet.z);
                  } else if (pickedItem.kind === 'fountain') {
                    onTeleport(pickedItem.fountain.x, pickedItem.fountain.z + 3.2, pickedItem.fountain.x, pickedItem.fountain.z);
                  } else if (pickedItem.kind === 'sport') {
                    onTeleport(pickedItem.sport.x, pickedItem.sport.z + 6.5, pickedItem.sport.x, pickedItem.sport.z);
                  } else {
                    onTeleport(pickedItem.zone.centroid.x, pickedItem.zone.centroid.z);
                  }
                  setPickedItem(null);
                  onClose();
                }}
                className="flex min-h-[36px] items-center justify-center rounded-lg border border-white/15 bg-[#17251d] px-3 py-1.5 font-medium text-slate-200 hover:text-white"
              >
                Inspect
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function buildRouteTargetFromPicked(item: HoveredItem, autoWalk: boolean): ActiveRouteTarget {
  switch (item.kind) {
    case 'tree':
      return {
        id: `route-tree-${item.tree.id}`,
        label: item.tree.germanName,
        sublabel: `${EDIBILITY_META[item.tree.botanical.edibility].label} · ${item.tree.heightText}`,
        category: item.tree.botanical.edibility === 'edible' ? 'edible' : 'tree',
        x: item.tree.x,
        z: item.tree.z,
        colorHex: EDIBILITY_META[item.tree.botanical.edibility].color,
        autoWalk,
        tree: item.tree,
      };
    case 'landmark':
      return {
        id: `route-lm-${item.landmark.id}`,
        label: item.landmark.name,
        sublabel: item.landmark.categoryLabel,
        category: 'building',
        x: item.landmark.x,
        z: item.landmark.z,
        colorHex: '#fbbf24',
        autoWalk,
        landmark: item.landmark,
      };
    case 'toilet':
      return {
        id: `route-wc-${item.toilet.id}`,
        label: item.toilet.name,
        sublabel: item.toilet.openingHours,
        category: 'wc',
        x: item.toilet.x,
        z: item.toilet.z,
        colorHex: '#2dd4bf',
        autoWalk,
        toilet: item.toilet,
      };
    case 'fountain':
      return {
        id: `route-f-${item.fountain.id}`,
        label: item.fountain.typeText || 'Wasserbrunnen',
        sublabel: 'Public drinking fountain',
        category: 'fountain',
        x: item.fountain.x,
        z: item.fountain.z,
        colorHex: '#38bdf8',
        autoWalk,
        fountain: item.fountain,
      };
    case 'sport':
      return {
        id: `route-s-${item.sport.id}`,
        label: item.sport.name,
        sublabel: item.sport.activities.map((a) => SPORT_LABELS[a]).join(' · '),
        category: 'sport',
        x: item.sport.x,
        z: item.sport.z,
        colorHex: '#fb7185',
        autoWalk,
        sport: item.sport,
      };
    case 'dogzone':
      return {
        id: `route-dz-${item.zone.id}`,
        label: item.zone.name,
        sublabel: 'Hundezone',
        category: 'dogzone',
        x: item.zone.centroid.x,
        z: item.zone.centroid.z,
        colorHex: '#f59e0b',
        autoWalk,
        dogZone: item.zone,
      };
  }
}
