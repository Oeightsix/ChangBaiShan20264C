import React, { useEffect } from "react";
import { drawingImages } from "./config/imagesConfig";
import SwipeableContainer from "./components/ui/SwipeableContainer";
import { TourProvider, useTour } from "./contexts/TourContext";
import { AnimationProvider } from "./contexts/AnimationContext";
import Scene from "./components/Scene";
import PanoramaDashboard from "./components/ui/PanoramaDashboard";
import UIElements from "./components/ui/UIElements";
import TransitionScreen from "./components/ui/TransitionScreen";

const MuseumContent: React.FC<{
  images: any[];
  isInstallationOpen: boolean;
  setIsInstallationOpen: (open: boolean) => void;
  handleExit: () => void;
  isExiting: boolean;
}> = ({ images, isInstallationOpen, setIsInstallationOpen, handleExit, isExiting }) => {
  const { setCurrentFrameIndex } = useTour();

  useEffect(() => {
    if (isExiting) {
      setCurrentFrameIndex(-2);
    }
  }, [isExiting, setCurrentFrameIndex]);

  return (
    <SwipeableContainer>
      <Scene images={images} onInstallationOpenChange={setIsInstallationOpen} />
      <UIElements hideTourControls={isInstallationOpen} onExit={handleExit} />
    </SwipeableContainer>
  );
};

function App() {
  const images = drawingImages;
  const [isInstallationOpen, setIsInstallationOpen] = React.useState(false);
  const [showDashboard, setShowDashboard] = React.useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("skipDashboard") !== "1";
  });
  const [isExiting, setIsExiting] = React.useState(false);

  const handleExit = () => setIsExiting(true);
  const finalizeExit = () => {
    window.parent.postMessage({ type: 'NAVIGATE', payload: '/platform/governance-order' }, '*');
    setTimeout(() => { window.location.href = '/platform/governance-order'; }, 500);
  };

  return (
    <div className="relative w-full h-screen bg-[#FDFBF0]">
      <AnimationProvider>
        <TourProvider totalFrames={images.length}>
          {/* Transition Screen for Exiting to next chapter */}
          <TransitionScreen active={isExiting} onFinished={finalizeExit} />

          {/* Main Museum Content (Always mounted for preloading) */}
          <div className="absolute inset-0 z-0">
            <MuseumContent 
              images={images}
              isInstallationOpen={isInstallationOpen}
              setIsInstallationOpen={setIsInstallationOpen}
              handleExit={handleExit}
              isExiting={isExiting}
            />
          </div>

          {/* Panorama Dashboard (Overlay) */}
          {showDashboard && (
            <div className="absolute inset-0 z-[60] transition-opacity duration-1000">
              <PanoramaDashboard onEnter={() => setShowDashboard(false)} />
            </div>
          )}
        </TourProvider>
      </AnimationProvider>
    </div>
  );
}

export default App;
