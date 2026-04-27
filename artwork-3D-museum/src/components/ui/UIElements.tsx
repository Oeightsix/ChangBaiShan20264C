import React from "react";
import TourControls from "./TourControls";
import { useAnimation } from "../../contexts/AnimationContext";
import TitleScreen from "./TitleOverlay";

interface UIElementsProps {
  hideTourControls?: boolean;
}

const UIElements: React.FC<UIElementsProps> = ({ hideTourControls = false }) => {
  const {
    currentScreen,
    handleTitleFading,
    handleTitleComplete,
  } = useAnimation();

  return (
    <>
      {/* Title screen - with blurred scene in background */}
      {currentScreen === "title" && (
        <TitleScreen
          onFading={handleTitleFading}
          onComplete={handleTitleComplete}
        />
      )}

      {/* UI controls (visible only in scene mode) */}
      {currentScreen === "scene" && !hideTourControls && (
        <>
          <TourControls
            style={{
              animation: "fadeIn 1s ease-out forwards",
            }}
          />
        </>
      )}
    </>
  );
};

export default UIElements;
