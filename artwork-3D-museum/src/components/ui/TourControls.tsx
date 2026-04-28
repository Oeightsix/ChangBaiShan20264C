import React, { useEffect } from "react";
import { Play, X, ChevronLeft, ChevronRight } from "lucide-react";
import { useDetectGPU } from "@react-three/drei";
import { useTour } from "../../contexts/TourContext";

interface TourControlsProps {
  style?: React.CSSProperties;
  onExit?: () => void;
}

const TourControls: React.FC<TourControlsProps> = ({ style, onExit }) => {
  const { isMobile } = useDetectGPU();

  const {
    isTourStarted,
    currentFrameIndex,
    totalFrames,
    startTour,
    nextFrame,
    previousFrame,
    quitTour,
  } = useTour();

  // Keyboard controls management
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTourStarted) {
        // If tour hasn't started, space or enter to start
        if (event.key === " " || event.key === "Enter") {
          startTour();
        }
      } else {
        // If tour is in progress
        switch (event.key) {
          case "ArrowRight":
          case "d":
            if (currentFrameIndex < totalFrames - 1) {
              nextFrame();
            } else if (currentFrameIndex === totalFrames - 1 && onExit) {
              onExit();
            }
            break;
          case "ArrowLeft":
          case "q":
          case "a":
            if (currentFrameIndex > 0) {
              previousFrame();
            }
            break;
          case "Escape":
            quitTour();
            break;
        }
      }
    };

    // Add event listener
    window.addEventListener("keydown", handleKeyDown);

    // Clean up event listener
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    isTourStarted,
    currentFrameIndex,
    totalFrames,
    startTour,
    nextFrame,
    previousFrame,
    quitTour,
    onExit
  ]);

  if (!isTourStarted) {
    return (
      <div style={style}>
        <div className="fixed bottom-8 md:bottom-16 left-1/2 transform -translate-x-1/2 flex gap-4 items-center">
          <button
            onClick={startTour}
            className="bg-[#8B7355] hover:bg-[#A68D6A] px-6 py-3 md:px-12 md:py-5 rounded-full text-white flex items-center gap-4 shadow-2xl transition-all hover:scale-105 active:scale-95"
          >
            <Play size={isMobile ? 18 : 24} fill="currentColor" />
            <span className="text-md md:text-xl font-serif tracking-widest">
              开卷入境
            </span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={style}>
      <div
        className="fixed bottom-8 md:bottom-16 left-1/2 transform -translate-x-1/2 flex gap-4 items-center bg-[#FDFCF8]/90 backdrop-blur-xl p-3 rounded-full border border-[#1A1612]/10 shadow-2xl"
        style={{ width: "auto", height: "auto" }}
      >
        <button
          onClick={previousFrame}
          disabled={currentFrameIndex === 0}
          className={`bg-[#1A1612]/5 p-2 rounded-full text-[#1A1612] w-[42px] h-[42px] flex items-center justify-center transition-all
          ${
            currentFrameIndex === 0
              ? "opacity-10 cursor-not-allowed"
              : "hover:bg-[#1A1612]/10 hover:scale-110"
          }`}
        >
          <ChevronLeft size={20} />
        </button>

        <div className="text-[#1A1612] bg-[#1A1612]/5 px-6 py-2 rounded-full text-sm font-serif min-w-[100px] text-center border border-[#1A1612]/5">
          <span className="opacity-40 text-[10px] mr-2">SEC.</span>
          {String(currentFrameIndex + 1).padStart(2, '0')} 
          <span className="mx-2 opacity-20">/</span> 
          {String(totalFrames).padStart(2, '0')}
        </div>

        {currentFrameIndex === totalFrames - 1 ? (
          <button
            onClick={onExit}
            className="bg-[#C14B3A] hover:bg-[#A33D2F] px-6 py-2 rounded-full text-white text-sm font-serif tracking-widest transition-all hover:scale-105 animate-pulse shadow-[0_0_20px_rgba(193,75,58,0.2)]"
          >
            前往官府篇 →
          </button>
        ) : (
          <button
            onClick={nextFrame}
            className="bg-[#1A1612]/5 p-2 rounded-full text-[#1A1612] w-[42px] h-[42px] flex items-center justify-center transition-all hover:bg-[#1A1612]/10 hover:scale-110"
          >
            <ChevronRight size={20} />
          </button>
        )}

        <button
          onClick={quitTour}
          className="bg-[#1A1612]/5 hover:bg-[#1A1612]/10 px-2 py-2 rounded-full text-[#1A1612]/60 hover:text-[#1A1612] flex items-center justify-center transition-colors ml-2"
          title="Exit tour (Esc)"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default TourControls;
