import React, { useRef } from "react";
import * as THREE from "three";
import Frame from "./museum/Frame";
import Room from "./museum/Room";
import { calculateFramePositions } from "../utils/framePositioning";
import { defaultRoomDimensions } from "../config/roomConfig";
import { ImageMetadata } from "../types/museum";
import { BakeShadows } from "@react-three/drei";
import { ZoomProvider } from "../contexts/ZoomContext";
import { CameraManager } from "./museum/CameraManager";
import SpotlightGroup from "./museum/SpotlightGroup";
import { useTour } from "../contexts/TourContext";
import CeilingLight from "./museum/CeilingLight";
import GalleryAmbientLights from "./museum/GalleryAmbientLights";

interface MuseumProps {
  images: ImageMetadata[];
  onOpenInstallation?: (installationId: string) => void;
}

const INSTALLATION_BY_FRAME_INDEX: Partial<Record<number, string>> = {
  0: "density-topography",
  1: "temporal-panorama",
  2: "ancient-catalog",
  4: "residence-matrix",
  5: "habitat-parallel-evolution",
  6: "env-layer-map",
};

const Museum: React.FC<MuseumProps> = ({ images, onOpenInstallation }) => {
  const { currentFrameIndex, isTourStarted, setCurrentFrameIndex, startTour } =
    useTour();
  const frameRefs = useRef<(THREE.Mesh | null)[]>([]);
  const [armedInstallationIndex, setArmedInstallationIndex] = React.useState<number | null>(null);

  React.useEffect(() => {
    frameRefs.current = frameRefs.current.slice(0, images.length);
    while (frameRefs.current.length < images.length) {
      frameRefs.current.push(null);
    }
  }, [images.length]);

  React.useEffect(() => {
    if (armedInstallationIndex !== null && currentFrameIndex !== armedInstallationIndex) {
      setArmedInstallationIndex(null);
    }
  }, [armedInstallationIndex, currentFrameIndex]);

  const { framePositions, frameRotations } = calculateFramePositions(
    defaultRoomDimensions,
    images.length
  );

  const focusFrame = React.useCallback(
    (idx: number) => {
      if (!isTourStarted) {
        startTour();
      }
      setCurrentFrameIndex(idx);
    },
    [isTourStarted, setCurrentFrameIndex, startTour]
  );

  return (
    <ZoomProvider>
      <CameraManager
        onFrameChange={setCurrentFrameIndex}
        currentFrameIndex={currentFrameIndex}
        frameRefs={frameRefs as React.MutableRefObject<THREE.Mesh[]>}
        imagesCount={images.length}
      />
      <BakeShadows />

      <group>
        <Room
          width={defaultRoomDimensions.width}
          length={defaultRoomDimensions.length}
          height={defaultRoomDimensions.height}
          wallTiltAngle={defaultRoomDimensions.wallTiltAngle}
        />

        {images.map((image, index) => {
          if (index < framePositions.length) {
            // 展位宽度配置表 (在此直接修改数字即可调节大小)
            const EXHIBIT_WIDTHS: Record<number, number> = {
              0: 2.0, // 左一：空间脉动
              1: 1.8, // 左二：时空长卷
              2: 1.5, // 左三：古建万象
              3: 4.0, // 正中：木石章匾额 (大)
              4: 1.8, // 右一：形制矩阵 (5x5)
              5: 2.0, // 右二：平行演变 (Flow)
              6: 2.2, // 右三：大地融合 (Map) - 最后一项，靠近入口
            };

            const frameWidth = EXHIBIT_WIDTHS[index] || 1.5;

            return (
              <React.Fragment key={index}>
                <Frame
                  position={framePositions[index]}
                  rotation={frameRotations[index]}
                  image={image}
                  index={index}
                  width={frameWidth}
                  hideFrame={index === 3} // 正中间的木石章不加边框，直接融合进墙壁
                  ref={(el) => {
                    frameRefs.current[index] = el;
                  }}
                  onFrameClick={(idx) => {
                    const installationId = INSTALLATION_BY_FRAME_INDEX[idx];

                    if (!installationId) {
                      setArmedInstallationIndex(null);
                      focusFrame(idx);
                      return;
                    }

                    if (
                      idx === currentFrameIndex &&
                      armedInstallationIndex === idx &&
                      onOpenInstallation
                    ) {
                      setArmedInstallationIndex(null);
                      onOpenInstallation(installationId);
                      return;
                    }

                    setArmedInstallationIndex(idx);
                    focusFrame(idx);
                  }}
                />
              </React.Fragment>
            );
          }
          return null;
        })}

        <GalleryAmbientLights />

        <SpotlightGroup roomHeight={defaultRoomDimensions.height} />
        <CeilingLight position={[-0.75, 3.95, 5]} />
        <CeilingLight position={[0.75, 3.95, 5]} />

        <CeilingLight position={[-0.95, 3.95, 8]} />
        <CeilingLight position={[0.95, 3.95, 8]} />

        <CeilingLight position={[-1.15, 3.95, 11]} />
        <CeilingLight position={[1.15, 3.95, 11]} />
      </group>
    </ZoomProvider>
  );
};

export default Museum;
