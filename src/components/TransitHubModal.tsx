import React from 'react';
import { ArrowRight, TrainFront, TramFront, X } from 'lucide-react';
import { VIENNA_PARK_PRESETS } from '../services/viennaGeoService';
import { ParkWorldData } from '../types/vienna';

const PARK_TRANSIT_META: Record<
  string,
  { lineBadge: string; badgeBg: string; stationName: string; rideMinutes: number }
> = {
  'auer-welsbach': {
    lineBadge: 'U4 · Bim 52',
    badgeBg: 'bg-emerald-600',
    stationName: 'Schönbrunn / Winckelmannstraße',
    rideMinutes: 0,
  },
  stadtpark: {
    lineBadge: 'U4 · Bim 2',
    badgeBg: 'bg-emerald-600',
    stationName: 'Stadtpark / Stubentor',
    rideMinutes: 14,
  },
  augarten: {
    lineBadge: 'U2 · Bim 5',
    badgeBg: 'bg-purple-600',
    stationName: 'Taborstraße / Gaußplatz',
    rideMinutes: 21,
  },
  'prater-jesuitenwiese': {
    lineBadge: 'U1 · U2 · Bim 1',
    badgeBg: 'bg-red-600',
    stationName: 'Praterstern / Rustenschacher Allee',
    rideMinutes: 24,
  },
  tuerkenschanzpark: {
    lineBadge: 'U6 · Bim 40/41',
    badgeBg: 'bg-amber-700',
    stationName: 'Währinger Straße / Gregor-Mendel-Str.',
    rideMinutes: 22,
  },
  donaupark: {
    lineBadge: 'U1',
    badgeBg: 'bg-red-600',
    stationName: 'Alte Donau / Kaisermühlen VIC',
    rideMinutes: 28,
  },
  'schweizer-garten': {
    lineBadge: 'U1 · Bim O/D',
    badgeBg: 'bg-red-600',
    stationName: 'Südtiroler Platz / Quartier Belvedere',
    rideMinutes: 18,
  },
};

interface TransitHubModalProps {
  currentPresetId: string;
  parkData: ParkWorldData;
  onSelectPark: (presetId: string) => void;
  onDriveLocalTram: () => void;
  onClose: () => void;
}

export const TransitHubModal: React.FC<TransitHubModalProps> = ({
  currentPresetId,
  parkData,
  onSelectPark,
  onDriveLocalTram,
  onClose,
}) => {
  const uniqueLocalTramLines = Array.from(
    new Set(
      parkData.transitLines
        .filter((l) => l.kind === 'tram')
        .flatMap((l) => l.lines.split(',').map((s) => s.trim()))
        .filter(Boolean)
    )
  ).slice(0, 8);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-[min(560px,96vw)] max-h-[85vh] flex flex-col overflow-hidden rounded-xl border border-sky-400/35 bg-[#0f1813] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#132119] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 font-display text-base font-bold text-white">
              U
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Wiener Linien · U-Bahn &amp; Straßenbahn Explorer
              </h2>
              <p className="text-[11px] text-sky-200/85">
                Ride directly across Vienna’s parks or hop into the local Straßenbahn!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close transit hub"
            className="rounded-lg border border-white/15 bg-[#16231b] p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="botanical-scroll flex-1 overflow-y-auto p-4 space-y-3 text-xs">
          {/* Local Live OGD Stations & Tram Drive Launch */}
          <div className="rounded-xl border border-red-500/35 bg-[#1a1516] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-white flex items-center gap-1.5">
                  <TramFront className="h-4 w-4 text-red-400" />
                  <span>Drive Local Straßenbahn around {parkData.parkName}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">
                  {uniqueLocalTramLines.length > 0
                    ? `Real Vienna OGD lines here: Tram ${uniqueLocalTramLines.join(', ')}`
                    : 'Perimeter Wiener Straßenbahn rail loop ready to drive!'}
                  {parkData.ubahnStations.length > 0 &&
                    ` · Nearby U-Bahn: ${parkData.ubahnStations
                      .map((s) => `${s.lines} ${s.name}`)
                      .join(', ')}`}
                </p>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onDriveLocalTram();
                }}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
              >
                <TramFront className="h-3.5 w-3.5" />
                <span>Drive Bim Now</span>
              </button>
            </div>
          </div>

          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            U-Bahn City Park Connections
          </div>

          <div className="space-y-2">
            {VIENNA_PARK_PRESETS.map((preset) => {
              const meta = PARK_TRANSIT_META[preset.id];
              const isCurrent = preset.id === currentPresetId;
              return (
                <button
                  key={preset.id}
                  onClick={() => {
                    onSelectPark(preset.id);
                    onClose();
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                    isCurrent
                      ? 'border-emerald-500/50 bg-emerald-950/45'
                      : 'border-white/10 bg-[#142019] hover:border-sky-400/45 hover:bg-[#192920]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`shrink-0 rounded-md px-2 py-1 font-mono text-[11px] font-bold text-white ${
                        meta?.badgeBg || 'bg-sky-600'
                      }`}
                    >
                      {meta?.lineBadge || 'U-Bahn'}
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold text-white truncate">
                        {preset.name}{' '}
                        <span className="font-normal text-slate-400">({preset.districtLabel})</span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        Stop: {meta?.stationName || preset.name}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-sky-300">
                    {isCurrent ? (
                      <span className="text-emerald-300 font-sans font-semibold">Here now</span>
                    ) : (
                      <>
                        <TrainFront className="h-3.5 w-3.5" />
                        <span>Ride</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
