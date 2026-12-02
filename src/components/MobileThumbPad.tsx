import React, { useRef, useState } from 'react';
import { Bell, Box, Footprints, Hand, Sparkles, Target } from 'lucide-react';
import { ActiveVehicleMode, ThrowableKind } from '../types/vienna';

interface MobileThumbPadProps {
  onMove: (x: number, z: number) => void;
}

export const MobileThumbPad: React.FC<MobileThumbPadProps> = ({ onMove }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const activePointerId = useRef<number | null>(null);

  const maxRadius = 26;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy, active: true });
    // Screen up (-dy) corresponds to forward (+z in virtualMove)
    onMove(dx / maxRadius, -dy / maxRadius);
  };

  const reset = () => {
    activePointerId.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="Walk joystick"
      onPointerDown={(e) => {
        e.stopPropagation();
        activePointerId.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        e.stopPropagation();
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointerId.current !== e.pointerId) return;
        reset();
      }}
      style={{ touchAction: 'none' }}
      className="fixed bottom-26 left-3 z-20 flex h-[76px] w-[76px] select-none items-center justify-center rounded-full border border-white/20 bg-[#0d1510]/88 shadow-xl sm:hidden"
    >
      <div className="pointer-events-none absolute inset-2 rounded-full border border-white/10" />
      <div
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`pointer-events-none h-8 w-8 rounded-full border transition-colors ${
          knob.active
            ? 'border-emerald-300 bg-emerald-500/85'
            : 'border-white/30 bg-[#1e3126]'
        }`}
      />
    </div>
  );
};

interface MobileActionPadProps {
  throwableKind: ThrowableKind;
  vehicleMode: ActiveVehicleMode;
  trapsAvailable: number;
  contextLabel?: string | null;
  onThrow: () => void;
  onPunch: () => void;
  onKick: () => void;
  onTrap: () => void;
  onInteract: () => void;
  onBell: () => void;
}

export const MobileActionPad: React.FC<MobileActionPadProps> = ({
  throwableKind,
  vehicleMode,
  trapsAvailable,
  contextLabel,
  onThrow,
  onPunch,
  onKick,
  onTrap,
  onInteract,
  onBell,
}) => {
  const throwTag =
    throwableKind === 'rock'
      ? 'Stone'
      : throwableKind === 'pinecone'
      ? 'Cone'
      : throwableKind === 'chestnut'
      ? 'Nut'
      : throwableKind === 'snowball'
      ? 'Snow'
      : 'Duck';

  return (
    <div className="fixed bottom-26 right-3 z-20 flex flex-col items-end gap-1.5 sm:hidden">
      {contextLabel && (
        <button
          type="button"
          onClick={onInteract}
          className="flex min-h-[38px] items-center gap-1.5 rounded-xl border border-amber-400/55 bg-amber-950/92 px-3 py-1.5 text-[11px] font-semibold text-amber-100 shadow-xl active:scale-95"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
          <span>{contextLabel}</span>
        </button>
      )}
      <div className="flex items-center gap-1.5">
        {vehicleMode !== 'foot' ? (
          <button
            type="button"
            onClick={onBell}
            aria-label="Ring bell"
            className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-amber-400/50 bg-[#172118]/92 text-[10px] font-semibold text-amber-200 shadow-xl active:scale-95"
          >
            <Bell className="h-4 w-4 text-amber-300" />
            <span>Bell</span>
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={onKick}
              aria-label="High kick nearby target"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-amber-400/50 bg-[#241610]/92 text-[10px] font-semibold text-amber-200 shadow-xl active:scale-95"
            >
              <Footprints className="h-4 w-4 text-amber-300" />
              <span>Kick</span>
            </button>
            <button
              type="button"
              onClick={onPunch}
              aria-label="Punch nearby target"
              className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-orange-400/45 bg-[#201612]/92 text-[10px] font-semibold text-orange-200 shadow-xl active:scale-95"
            >
              <Hand className="h-4 w-4 text-orange-300" />
              <span>Punch</span>
            </button>
          </>
        )}
        <button
          type="button"
          onClick={onTrap}
          aria-label="Set spring trap for wild game"
          className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-amber-400/45 bg-[#1e1b10]/92 text-[10px] font-semibold text-amber-200 shadow-xl active:scale-95 tabular-nums"
        >
          <Box className="h-4 w-4 text-amber-300" />
          <span>Trap {trapsAvailable}</span>
        </button>
        <button
          type="button"
          onClick={onThrow}
          aria-label={`Throw ${throwTag}`}
          className="flex h-12 w-12 flex-col items-center justify-center rounded-xl border border-rose-400/50 bg-[#221418]/92 text-[10px] font-semibold text-rose-100 shadow-xl active:scale-95"
        >
          <Target className="h-4 w-4 text-rose-300" />
          <span>{throwTag}</span>
        </button>
      </div>
    </div>
  );
};

