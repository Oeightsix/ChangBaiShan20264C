import React, { useState, useEffect, useRef } from "react";
import { useProgress } from "@react-three/drei";

interface LoadingScreenProps {
  setIsLoading: (isLoading: boolean) => void;
  assetsReady?: boolean;
}

const LoadingScreen = ({
  setIsLoading,
  assetsReady = false,
}: LoadingScreenProps) => {
  const { progress, item, loaded, total } = useProgress();
  const [opacity, setOpacity] = useState(1);
  const hasStartedFadeRef = useRef(false);

  useEffect(() => {
    // Hard fallback: never block the museum forever, even if progress callbacks hang.
    const safetyTimer = window.setTimeout(() => {
      if (!hasStartedFadeRef.current) {
        hasStartedFadeRef.current = true;
        setOpacity(0);
      }
    }, 2500);
    return () => window.clearTimeout(safetyTimer);
  }, []);

  useEffect(() => {
    if (!assetsReady || progress < 100 || hasStartedFadeRef.current) return;

    const timer = window.setTimeout(() => {
      hasStartedFadeRef.current = true;
      setOpacity(0);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [assetsReady, progress]);

  const handleTransitionEnd = () => {
    if (opacity === 0) {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (opacity !== 0) return;
    // Additional guarantee in case transitionend is skipped by browser/compositor.
    const forceUnmount = window.setTimeout(() => setIsLoading(false), 1700);
    return () => window.clearTimeout(forceUnmount);
  }, [opacity, setIsLoading]);

  return (
    <div
      className="fixed inset-0 w-full h-full flex flex-col items-center justify-center bg-[#FDFCF8] z-50"
      style={{
        opacity,
        transition: "opacity 1.5s ease-in-out",
        pointerEvents: opacity === 0 ? "none" : "auto",
      }}
      onTransitionEnd={handleTransitionEnd}
    >
      <div className="mb-8">
        <h1 className="text-[#1A1612] text-3xl font-bold font-serif tracking-widest uppercase">3D Museum</h1>
      </div>

      <div className="w-64 h-1.5 bg-[#1A1612]/10 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#B03A2E] rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-8 flex flex-col items-center text-[#1A1612]">
        <div className="text-lg font-serif font-bold mb-2">
          {Math.round(progress)}%
        </div>
        <div className="text-[10px] uppercase tracking-widest text-[#1A1612]/40 font-sans">
          Initializing Digital Archive
        </div>
        {item && (
          <div className="text-[10px] text-[#1A1612]/30 max-w-xs text-center truncate mt-4 font-sans">
            Processing: {item}
          </div>
        )}
      </div>
    </div>
  );
};

export default LoadingScreen;
