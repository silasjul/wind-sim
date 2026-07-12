'use client';

import { useEffect, useState } from 'react';
import { Leva } from 'leva';
import { useWindTweaks } from '@/hooks/leva/useWindTweaks';
import { useCanopyTweaks } from '@/hooks/leva/useCanopyTweaks';
import { useParticlesTweaks } from '@/hooks/leva/useParticlesTweaks';
import { useSceneTweaks } from '@/hooks/leva/useSceneTweaks';
import { useEnvironmentTweaks } from '@/hooks/leva/useEnvironmentTweaks';
import { useGlassCardTweaks } from '@/hooks/leva/useGlassCardTweaks';

const GLASS_THEME = {
  colors: {
    elevation1: 'rgba(255, 255, 255, 0.08)',
    elevation2: 'rgba(10, 14, 22, 0.55)',
    elevation3: 'rgba(255, 255, 255, 0.1)',
    accent1: 'rgba(255, 255, 255, 0.35)',
    accent2: 'rgba(255, 255, 255, 0.55)',
    accent3: 'rgba(255, 255, 255, 0.75)',
    highlight1: 'rgba(255, 255, 255, 0.45)',
    highlight2: 'rgba(255, 255, 255, 0.8)',
    highlight3: '#ffffff',
    folderWidgetColor: 'rgba(255, 255, 255, 0.45)',
    folderTextColor: 'rgba(255, 255, 255, 0.85)',
  },
  radii: { lg: '16px' },
  fonts: { mono: 'var(--font-roboto-mono), ui-monospace, monospace' },
};

export default function LevaControls() {
  useWindTweaks();
  useCanopyTweaks();
  useParticlesTweaks();
  useSceneTweaks();
  useEnvironmentTweaks();
  useGlassCardTweaks();

  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'h') return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      setHidden((prev) => !prev);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 3) return;
      setHidden((prev) => !prev);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('touchstart', onTouchStart);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('touchstart', onTouchStart);
    };
  }, []);

  return <Leva theme={GLASS_THEME} collapsed hidden={hidden} />;
}
