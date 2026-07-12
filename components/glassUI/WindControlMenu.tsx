'use client';

import { useState, type ReactNode } from 'react';
import { Mountain, PlaneTakeoff, SlidersHorizontal, Tornado, Wind, X, Zap } from 'lucide-react';
import { useProgress } from '@react-three/drei';
import { useLevaStore } from '@/stores/levaStore';
import { setWindControls } from '@/hooks/leva/useWindTweaks';
import { setCanopyControls } from '@/hooks/leva/useCanopyTweaks';
import { setEnvironmentControls } from '@/hooks/leva/useEnvironmentTweaks';
import LiquidGlass from './LiquidGlass';

function ControlSlider({
  icon,
  label,
  value,
  min,
  max,
  step,
  readout,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  readout: string;
  onChange: (value: number) => void;
}) {
  const fill = `${((value - min) / (max - min)) * 100}%`;

  return (
    <label className="flex w-full flex-col gap-2.5">
      <span className="flex items-center justify-between gap-4">
        <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">
          {icon}
          {label}
        </span>
        <span className="font-numeric text-[11px] tabular-nums text-white/90">{readout}</span>
      </span>
      <input
        type="range"
        className="glass-slider"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--fill': fill } as React.CSSProperties}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

function ControlToggle({
  icon,
  label,
  value,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      onClick={() => onChange(!value)}
      className="flex w-full cursor-pointer items-center justify-between gap-4"
    >
      <span className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-white/55">
        {icon}
        {label}
      </span>
      <span
        className={`relative h-4 w-7 rounded-full transition-colors ${
          value ? 'bg-white/90' : 'bg-white/20'
        }`}
      >
        <span
          className={`absolute left-0.5 top-0.5 h-3 w-3 rounded-full shadow transition-transform ${
            value ? 'translate-x-3 bg-black/70' : 'bg-white'
          }`}
        />
      </span>
    </button>
  );
}

export default function WindControlMenu() {
  const glass = useLevaStore((s) => s.glassCard);
  const speed = useLevaStore((s) => s.wind.speed);
  const turbulence = useLevaStore((s) => s.wind.turbulence);
  const gust = useLevaStore((s) => s.wind.gustStrength);
  const pitch = useLevaStore((s) => s.canopy.pitch);
  const envEnabled = useLevaStore((s) => s.environment.enabled);
  const bgLoading = useProgress((s) => s.active) && envEnabled;
  const [open, setOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed left-[max(1.5rem,env(safe-area-inset-left))] top-[max(1.5rem,env(safe-area-inset-top))] z-10">
      <div className={`pointer-events-auto ${open ? 'hidden' : ''} sm:hidden`}>
        <button
          type="button"
          aria-label="Show controls"
          onClick={() => setOpen(true)}
          className="block cursor-pointer"
        >
          <LiquidGlass {...glass} cornerRadius={999} padding="14px 14px">
            <SlidersHorizontal size={18} strokeWidth={2.25} />
          </LiquidGlass>
        </button>
      </div>
      <div className={`pointer-events-auto ${open ? '' : 'hidden'} sm:block`}>
        <LiquidGlass {...glass} cornerRadius={Math.min(glass.cornerRadius, 28)} padding="28px 30px">
          <div className="font-display flex w-48 flex-col gap-7">
            <button
              type="button"
              aria-label="Hide controls"
              onClick={() => setOpen(false)}
              className="-mb-2 flex cursor-pointer items-center justify-between text-white/55 sm:hidden"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.14em]">Controls</span>
              <X size={15} strokeWidth={2.25} />
            </button>
            <ControlSlider
              icon={<Wind size={13} strokeWidth={2.25} />}
              label="Wind"
              value={speed}
              min={0}
              max={14}
              step={0.1}
              readout={`${speed.toFixed(1)} m/s`}
              onChange={(v) => setWindControls.current?.({ speed: v })}
            />
            <ControlSlider
              icon={<Tornado size={13} strokeWidth={2.25} />}
              label="Turbulence"
              value={turbulence}
              min={0}
              max={1}
              step={0.01}
              readout={`${Math.round(turbulence * 100)}%`}
              onChange={(v) => setWindControls.current?.({ turbulence: v })}
            />
            <ControlSlider
              icon={<PlaneTakeoff size={13} strokeWidth={2.25} />}
              label="Glider angle"
              value={pitch}
              min={-25}
              max={25}
              step={0.5}
              readout={`${pitch.toFixed(1)}°`}
              onChange={(v) => setCanopyControls.current?.({ pitch: v })}
            />
            <ControlSlider
              icon={<Zap size={13} strokeWidth={2.25} />}
              label="Gust"
              value={gust}
              min={0}
              max={1}
              step={0.01}
              readout={`${Math.round(gust * 100)}%`}
              onChange={(v) =>
                setWindControls.current?.({
                  gustStrength: v,
                  gustFrequency: 0.05 + 0.35 * v,
                })
              }
            />
            <ControlToggle
              icon={<Mountain size={13} strokeWidth={2.25} />}
              label={bgLoading ? 'Loading…' : 'Background'}
              value={envEnabled}
              onChange={(v) => setEnvironmentControls.current?.({ enabled: v })}
            />
          </div>
        </LiquidGlass>
      </div>
    </div>
  );
}
