import React from "react";
import TourControls from "./TourControls";
import { useAnimation } from "../../contexts/AnimationContext";
import TitleScreen from "./TitleOverlay";
import LoadingScreen from "./LoadingScreen";

interface UIElementsProps {
  hideTourControls?: boolean;
  onExit?: () => void;
}

const UIElements: React.FC<UIElementsProps> = ({ hideTourControls = false, onExit }) => {
  const {
    currentScreen,
    handleTitleFading,
    handleTitleComplete,
  } = useAnimation();
  
  const [isLoading, setIsLoading] = React.useState(true);

  return (
    <>
      {/* Title screen - with blurred scene in background */}
      {currentScreen === "title" && !isLoading && (
        <TitleScreen
          onFading={handleTitleFading}
          onComplete={handleTitleComplete}
        />
      )}

      {!hideTourControls && <TourControls onExit={onExit} />}

      {isLoading ? (
        <LoadingScreen setIsLoading={setIsLoading} assetsReady={true} />
      ) : null}
    </>
  );
};

export default UIElements;
