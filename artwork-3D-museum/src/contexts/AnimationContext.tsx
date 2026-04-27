import React, {
  createContext,
  useState,
  useContext,
  useEffect,
  ReactNode,
} from "react";

type ScreenState = "title" | "scene";

interface AnimationContextType {
  currentScreen: ScreenState;
  sceneOpacity: number;
  sceneBlur: number;
  setCurrentScreen: (screen: ScreenState) => void;
  handleTitleFading: () => void;
  handleTitleComplete: () => void;
  handleAssetsLoaded: () => void;
}

const AnimationContext = createContext<AnimationContextType | undefined>(
  undefined
);

export const AnimationProvider: React.FC<{ children: ReactNode }> = ({
  children,
}) => {
  const [currentScreen, setCurrentScreen] = useState<ScreenState>("title");
  const [sceneOpacity, setSceneOpacity] = useState(0);
  const [sceneBlur, setSceneBlur] = useState(8);

  useEffect(() => {
    if (currentScreen === "title") {
      setSceneOpacity(1);
      setSceneBlur(8);
    } else if (currentScreen === "scene") {
      setSceneOpacity(1);
      setSceneBlur(0);
    } else {
      setSceneOpacity(0);
      setSceneBlur(8);
    }
  }, [currentScreen]);

  const handleTitleFading = () => {
    setSceneBlur(0);
  };

  const handleTitleComplete = () => {
    setCurrentScreen("scene");
  };

  const handleAssetsLoaded = () => {};

  return (
    <AnimationContext.Provider
      value={{
        currentScreen,
        sceneOpacity,
        sceneBlur,
        setCurrentScreen,
        handleTitleFading,
        handleTitleComplete,
        handleAssetsLoaded,
      }}
    >
      {children}
    </AnimationContext.Provider>
  );
};

export const useAnimation = (): AnimationContextType => {
  const context = useContext(AnimationContext);
  if (context === undefined) {
    throw new Error("useAnimation must be used within an AnimationProvider");
  }
  return context;
};
