import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { EDIBILITY_META } from '../data/botanicalKnowledge';
import { ActiveRouteTarget, ParkWorldData } from '../types/vienna';

type BasemapProvider = 'osm' | 'wien';

interface RadarMinimapProps {
  data: ParkWorldData;
  playerPos: { x: number; z: number; yaw: number };
  missionTargets?: Array<{ x: number; z: number; completed: boolean; color?: string }>;
  routeTarget?: ActiveRouteTarget | null;
  onOpenFullMap: () => void;
  onClose?: () => void;
}

const tileCache = new Map<string, HTMLImageElement | 'loading' | 'error'>();

function localToLonLat(
  wx: number,
  wz: number,
  originLon: number,
  originLat: number
): { lon: number; lat: number } {
  const cosLat = Math.cos((originLat * Math.PI) / 180);
  return {
    lon: originLon + wx / (111320 * cosLat),
    lat: originLat - wz / 110540,
  };
}

function lonLatToTileFrac(lon: number, lat: number, zoom: number): { xt: number; yt: number } {
  const n = Math.pow(2, zoom);
  const latRad = (lat * Math.PI) / 180;
  const xt = ((lon + 180) / 360) * n;
  const yt = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { xt, yt };
}

function buildTileUrl(provider: BasemapProvider, z: number, x: number, y: number): string {
  if (provider === 'wien') {
    // basemap.at geolandbasemap uses {z}/{y}/{x} order
    return `https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/${z}/${y}/${x}.png`;
  }
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
}

export const RadarMinimap: React.FC<RadarMinimapProps> = ({
  data,
  playerPos,
  missionTargets = [],
  routeTarget = null,
  onOpenFullMap,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [provider, setProvider] = useState<BasemapProvider>('wien');
  const [tileTick, setTileTick] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 192;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0c1510';
    ctx.fillRect(0, 0, size, size);

    // Zoom 16 gives crisp, readable real Vienna street names & institutions at 1:1 pixel ratio
    const zoom = 16;
    const { lon, lat } = localToLonLat(
      playerPos.x,
      playerPos.z,
      data.originLon,
      data.originLat
    );
    const { xt, yt } = lonLatToTileFrac(lon, lat, zoom);
    const metersPerTilePx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / (256 * Math.pow(2, zoom));
    // Wait: 156543.03392 / 2^zoom IS meters per pixel (at 256px per tile)
    const mPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / Math.pow(2, zoom);
    void metersPerTilePx;

    // 1.08x tile scale covers ~140m radius inside 192x192px while keeping street labels legible
    const tileRenderScale = 1.05;
    const pxPerMeter = tileRenderScale / mPerPx;
    const tileDrawSize = 256 * tileRenderScale;

    const centerTileX = Math.floor(xt);
    const centerTileY = Math.floor(yt);
    const fracX = xt - centerTileX;
    const fracY = yt - centerTileY;

    // Draw 3x3 open map tiles centered on player's IRL GPS coordinates
    ctx.save();
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        const key = `${provider}-${zoom}-${tx}-${ty}`;
        const drawX = size / 2 + (dx - fracX) * tileDrawSize;
        const drawY = size / 2 + (dy - fracY) * tileDrawSize;

        if (
          drawX + tileDrawSize < 0 ||
          drawX > size ||
          drawY + tileDrawSize < 0 ||
          drawY > size
        ) {
          continue;
        }

        const cached = tileCache.get(key);
        if (cached instanceof HTMLImageElement) {
          ctx.drawImage(cached, drawX, drawY, tileDrawSize, tileDrawSize);
        } else if (!cached) {
          tileCache.set(key, 'loading');
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            tileCache.set(key, img);
            setTileTick((t) => (t + 1) % 10000);
          };
          img.onerror = () => {
            tileCache.set(key, 'error');
          };
          img.src = buildTileUrl(provider, zoom, tx, ty);
        }
      }
    }
    // Light veil so street names & buildings remain crisp alongside botanical dots
    ctx.fillStyle = provider === 'osm' ? 'rgba(9, 17, 13, 0.14)' : 'rgba(9, 17, 13, 0.08)';
    ctx.fillRect(0, 0, size, size);
    ctx.restore();

    const toRadar = (wx: number, wz: number) => ({
      rx: size / 2 + (wx - playerPos.x) * pxPerMeter,
      ry: size / 2 + (wz - playerPos.z) * pxPerMeter,
    });

    // Dog zone borders
    for (const dz of data.dogZones) {
      for (const ring of dz.polygonLocal) {
        if (ring.length < 3) continue;
        ctx.beginPath();
        ring.forEach((pt, idx) => {
          const { rx, ry } = toRadar(pt.x, pt.z);
          if (idx === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        });
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
    }

    // Mini tree dots colored by EDIBILITY so users spot edible & toxic trees instantly
    const radarRange = (size * 0.52) / pxPerMeter;
    for (const t of data.trees) {
      const dist = Math.hypot(t.x - playerPos.x, t.z - playerPos.z);
      if (dist > radarRange + 15) continue;
      const { rx, ry } = toRadar(t.x, t.z);
      const isHighlight =
        t.botanical.edibility === 'edible' || t.botanical.edibility === 'poisonous';
      const r = isHighlight ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.arc(rx, ry, r, 0, Math.PI * 2);
      ctx.fillStyle = EDIBILITY_META[t.botanical.edibility].color;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = 'rgba(8, 14, 10, 0.85)';
      ctx.stroke();
    }

    // Fountains
    for (const f of data.fountains) {
      const { rx, ry } = toRadar(f.x, f.z);
      if (rx < -4 || rx > size + 4 || ry < -4 || ry > size + 4) continue;
      ctx.beginPath();
      ctx.arc(rx, ry, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#0c4a6e';
      ctx.stroke();
    }

    // Public Toilets (WC Anlagen)
    for (const wc of data.toilets) {
      const { rx, ry } = toRadar(wc.x, wc.z);
      if (rx < -6 || rx > size + 6 || ry < -6 || ry > size + 6) continue;
      ctx.fillStyle = '#14b8a6';
      ctx.strokeStyle = '#042f2e';
      ctx.lineWidth = 1;
      ctx.fillRect(rx - 4, ry - 4, 8, 8);
      ctx.strokeRect(rx - 4, ry - 4, 8, 8);
    }

    // Sports
    for (const s of data.sports) {
      const { rx, ry } = toRadar(s.x, s.z);
      if (rx < -4 || rx > size + 4 || ry < -4 || ry > size + 4) continue;
      ctx.fillStyle = '#fb7185';
      ctx.strokeStyle = '#4c0519';
      ctx.lineWidth = 1;
      ctx.fillRect(rx - 3, ry - 3, 6, 6);
      ctx.strokeRect(rx - 3, ry - 3, 6, 6);
    }

    // Public Institutions, Museums & Landmarks with crisp short label
    for (const lm of data.landmarks) {
      const { rx, ry } = toRadar(lm.x, lm.z);
      if (rx < -14 || rx > size + 14 || ry < -14 || ry > size + 14) continue;
      ctx.beginPath();
      ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#fbbf24';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#1c1917';
      ctx.stroke();

      const shortName = lm.name.length > 18 ? lm.name.slice(0, 17) + '…' : lm.name;
      ctx.font = '700 8.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(9, 15, 11, 0.92)';
      ctx.strokeText(shortName, rx, ry - 7);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(shortName, rx, ry - 7);
    }

    // North Compass Badge (top-right inside radar)
    ctx.fillStyle = 'rgba(11, 18, 14, 0.85)';
    ctx.fillRect(size - 21, 5, 16, 15);
    ctx.fillStyle = '#34d399';
    ctx.font = '700 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', size - 13, 13);

    // Active Mission Targets (star markers, clamped to edge if distant so you always have direction!)
    for (const mt of missionTargets) {
      if (mt.completed) continue;
      const { rx, ry } = toRadar(mt.x, mt.z);
      const cx = Math.max(10, Math.min(size - 10, rx));
      const cy = Math.max(10, Math.min(size - 10, ry));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.beginPath();
      ctx.arc(0, 0, 5.8, 0, Math.PI * 2);
      ctx.fillStyle = mt.color || '#fbbf24';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0b120e';
      ctx.stroke();
      ctx.fillStyle = '#0b120e';
      ctx.font = '800 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 0.5);
      ctx.restore();
    }

    // Active Route Trajectory line
    if (routeTarget) {
      const dest = toRadar(routeTarget.x, routeTarget.z);
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.moveTo(size / 2, size / 2);
      ctx.lineTo(dest.rx, dest.ry);
      ctx.strokeStyle = routeTarget.colorHex || '#38bdf8';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.setLineDash([]);

      const clampedX = Math.max(8, Math.min(size - 8, dest.rx));
      const clampedY = Math.max(8, Math.min(size - 8, dest.ry));
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 5, 0, Math.PI * 2);
      ctx.fillStyle = routeTarget.colorHex || '#38bdf8';
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = '#0b120e';
      ctx.stroke();
      ctx.restore();
    }

    // Player heading cone & marker
    ctx.save();
    ctx.translate(size / 2, size / 2);
    const heading = -playerPos.yaw - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 24, heading - 0.45, heading + 0.45);
    ctx.closePath();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.34)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#059669';
    ctx.stroke();
    ctx.restore();
  }, [data, playerPos, missionTargets, routeTarget, provider, tileTick]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/15 bg-[#0c1510]/96 p-1.5 shadow-2xl">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close radar minimap"
          className="absolute right-2.5 top-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-md border border-white/20 bg-[#0d1510]/90 text-slate-200 hover:bg-white/20 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        onClick={onOpenFullMap}
        title="Open full Botanical & Edibility Map (M)"
        className="group relative block overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-400"
      >
        <canvas ref={canvasRef} className="block h-[192px] w-[192px] rounded-lg" />
      </button>

      <div className="mt-1.5 flex items-center justify-between gap-1 px-1 text-[10px] font-medium text-slate-300">
        <div className="flex items-center gap-0.5 rounded bg-[#16231b] p-0.5 border border-white/10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setProvider('osm');
            }}
            className={`rounded px-1.5 py-0.5 transition-colors ${
              provider === 'osm' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            OSM Streets
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setProvider('wien');
            }}
            className={`rounded px-1.5 py-0.5 transition-colors ${
              provider === 'wien' ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            Wien Plan
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenFullMap}
          className="flex items-center gap-1 text-emerald-300 hover:text-white"
        >
          <span>Full Map</span>
          <Maximize2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
};
