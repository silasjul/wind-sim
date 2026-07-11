'use client';

import { useEffect, useState } from 'react';
import { Leva } from 'leva';
import { useWindTweaks } from '@/hooks/leva/useWindTweaks';
import { useCanopyTweaks } from '@/hooks/leva/useCanopyTweaks';
import { useParticlesTweaks } from '@/hooks/leva/useParticlesTweaks';
import { useSceneTweaks } from '@/hooks/leva/useSceneTweaks';

export default function LevaControls() {
  useWindTweaks();
  useCanopyTweaks();
  useParticlesTweaks();
  useSceneTweaks();

  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'h') return;
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      setHidden((prev) => !prev);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return <Leva collapsed hidden={hidden} />;
}
