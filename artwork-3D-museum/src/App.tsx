import React from "react";
import { drawingImages } from "./config/imagesConfig";
import SwipeableContainer from "./components/ui/SwipeableContainer";
import { TourProvider } from "./contexts/TourContext";
import { AnimationProvider } from "./contexts/AnimationContext";
import Scene from "./components/Scene";
import UIElements from "./components/ui/UIElements";

function App() {
  // Keep frame counts stable (no async state) so TourControls never desyncs.
  const images = drawingImages;
  const [isInstallationOpen, setIsInstallationOpen] = React.useState(false);

  return (
    <div className="relative w-full h-screen">
      <AnimationProvider>
        <TourProvider totalFrames={images.length}>
          <SwipeableContainer>
            <Scene images={images} onInstallationOpenChange={setIsInstallationOpen} />
            <UIElements hideTourControls={isInstallationOpen} />
          </SwipeableContainer>
        </TourProvider>
      </AnimationProvider>
    </div>
  );
}

export default App;
