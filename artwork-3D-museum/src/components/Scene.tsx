import React, { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { AdaptiveDpr, AdaptiveEvents, Preload } from "@react-three/drei";
import Museum from "./Museum";
import { ImageMetadata } from "../types/museum";
import { useAnimation } from "../contexts/AnimationContext";
import { X } from "lucide-react";

interface SceneProps {
  images: ImageMetadata[];
  onInstallationOpenChange?: (isOpen: boolean) => void;
}

const POPUP_FRAMES: Record<
  string,
  { baseWidth: number; baseHeight: number; scale: number; scrollable: boolean }
> = {
  // Fixed popup parameters confirmed by user.
  "density-topography": {
    baseWidth: 1010,
    baseHeight: 900,
    scale: 0.81,
    scrollable: true,
  },
  "temporal-panorama": {
    baseWidth: 1200,
    baseHeight: 730,
    scale: 0.99,
    scrollable: true,
  },
  "ancient-catalog": {
    baseWidth: 1110,
    baseHeight: 720,
    scale: 0.88,
    scrollable: true,
  },
  "residence-matrix": {
    baseWidth: 1400,
    baseHeight: 900,
    scale: 0.82,
    scrollable: true,
  },
  "env-layer-map": {
    baseWidth: 1400,
    baseHeight: 900,
    scale: 0.82,
    scrollable: true,
  },
  "habitat-parallel-evolution": {
    baseWidth: 1440,
    baseHeight: 920,
    scale: 0.82,
    scrollable: true,
  },
};

const Scene: React.FC<SceneProps> = ({ images, onInstallationOpenChange }) => {
  const { sceneOpacity, sceneBlur } = useAnimation();
  const [activeInstallation, setActiveInstallation] = React.useState<string | null>(null);
  const activeFrame = React.useMemo(() => {
    if (!activeInstallation) return null;
    return POPUP_FRAMES[activeInstallation] ?? null;
  }, [activeInstallation]);

  const scaledPopupWidth = activeFrame
    ? Math.round(activeFrame.baseWidth * activeFrame.scale)
    : 0;
  const scaledPopupHeight = activeFrame
    ? Math.round(activeFrame.baseHeight * activeFrame.scale)
    : 0;

  const installationSrc = React.useMemo(() => {
    if (activeInstallation === "temporal-panorama") {
      const panoramaPath = "/platform/museum/temporal-panorama";
      if (typeof window === "undefined") return panoramaPath;
      return `${window.location.origin}${panoramaPath}`;
    }
    if (activeInstallation === "density-topography") {
      const museumPath = "/platform/museum/density-topography";
      if (typeof window === "undefined") return museumPath;
      return `${window.location.origin}${museumPath}`;
    }
    if (activeInstallation === "ancient-catalog") {
      const catalogPath = "/platform/museum/ancient-catalog";
      if (typeof window === "undefined") return catalogPath;
      return `${window.location.origin}${catalogPath}`;
    }
    if (activeInstallation === "residence-matrix") {
      const matrixPath = "/platform/museum/residence-matrix";
      if (typeof window === "undefined") return matrixPath;
      return `${window.location.origin}${matrixPath}`;
    }
    if (activeInstallation === "env-layer-map") {
      const envPath = "/platform/museum/env-layer-map";
      if (typeof window === "undefined") return envPath;
      return `${window.location.origin}${envPath}`;
    }
    if (activeInstallation === "habitat-parallel-evolution") {
      const habitatPath = "/platform/museum/habitat-parallel-evolution";
      if (typeof window === "undefined") return habitatPath;
      return `${window.location.origin}${habitatPath}`;
    }
    return null;
  }, [activeInstallation]);

  React.useEffect(() => {
    onInstallationOpenChange?.(Boolean(activeInstallation));
    return () => {
      onInstallationOpenChange?.(false);
    };
  }, [activeInstallation, onInstallationOpenChange]);

  return (
    <div
      className="absolute inset-0 w-full h-full"
      style={{
        opacity: sceneOpacity,
        filter: `blur(${sceneBlur}px)`,
        transition: "opacity 1.5s ease-in-out, filter 1s ease-out",
      }}
    >
      <Canvas
        shadows
        camera={{
          position: [0, 2.1, 13],
          fov: 60,
        }}
        dpr={[1.5, 2.5]}
      >
        <Preload all />
        <AdaptiveDpr pixelated />
        <AdaptiveEvents />
        <color attach="background" args={["#FDFBF0"]} />
        <Suspense fallback={null}>
          <Museum images={images} onOpenInstallation={setActiveInstallation} />
        </Suspense>
      </Canvas>

      {installationSrc && (
        <div
          className="fixed inset-0"
          style={{
            zIndex: 9999,
            background: "rgba(250, 244, 232, 0.72)",
            backdropFilter: "blur(2px)",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              width: `${scaledPopupWidth}px`,
              height: `${scaledPopupHeight}px`,
              transform: "translate(-50%, -50%)",
              background: "#f2ecdc",
              border: "1px solid rgba(0,0,0,0.15)",
              boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
              overflow: activeFrame?.scrollable ? "auto" : "hidden",
              zIndex: 10000,
            }}
          >
            <button
              onClick={() => setActiveInstallation(null)}
              style={{
                position: "absolute",
                top: 12,
                right: 12,
                zIndex: 2,
                width: 36,
                height: 36,
                borderRadius: 999,
                border: "1px solid rgba(0,0,0,0.16)",
                background: "rgba(255,255,255,0.9)",
                color: "#2a2a2a",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
              }}
              aria-label="Close installation"
            >
              <X size={18} />
            </button>

            <iframe
              title="千年遗珍的全样本数字化编目"
              src={installationSrc}
              style={{
                width: "100%",
                height: "100%",
                border: 0,
                background: "#f2ecdc",
              }}
              allow="fullscreen"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default Scene;
