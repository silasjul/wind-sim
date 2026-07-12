"use client";

import { Environment } from "@react-three/drei";
import { useLevaStore } from "@/stores/levaStore";

const HDR_FILE = "/kloofendal_48d_partly_cloudy_puresky_2k.hdr";

export default function EnvironmentHDR() {
  const env = useLevaStore((s) => s.environment);

  if (!env.enabled) return null;

  const rotY = (env.rotation * Math.PI) / 180;

  return (
    <Environment
      files={HDR_FILE}
      background={env.background}
      environmentIntensity={env.intensity}
      backgroundIntensity={env.backgroundIntensity}
      backgroundBlurriness={env.blur}
      environmentRotation={[0, rotY, 0]}
      backgroundRotation={[0, rotY, 0]}
    />
  );
}
