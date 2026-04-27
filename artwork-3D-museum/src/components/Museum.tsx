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

const Museum: React.FC<MuseumProps> = ({ images, onOpenInstallation }) => {
  const { currentFrameIndex, setCurrentFrameIndex, startTour, quitTour } =
    useTour();
  const frameRefs = useRef<(THREE.Mesh | null)[]>([]);

  React.useEffect(() => {
    frameRefs.current = frameRefs.current.slice(0, images.length);
    while (frameRefs.current.length < images.length) {
      frameRefs.current.push(null);
    }
  }, [images.length]);

  const { framePositions, frameRotations } = calculateFramePositions(
    defaultRoomDimensions,
    images.length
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
              4: 2.0, // 右一：智慧波动
              5: 1.8, // 右二：形制矩阵
              6: 2.0, // 右三：大地融合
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
                  ref={(el) => {
                    frameRefs.current[index] = el;
                  }}
                  onFrameClick={(idx) => {
                    // The "time panorama" frame opens the embedded density topology installation.
                    if (idx === 0 && onOpenInstallation) {
                      onOpenInstallation("temporal-panorama");
                      return;
                    }

                    if (idx === 1 && onOpenInstallation) {
                      onOpenInstallation("density-topography");
                      return;
                    }

                    if (idx === 2 && onOpenInstallation) {
                      onOpenInstallation("ancient-catalog");
                      return;
                    }

                    if ((idx === 4 || idx === 5) && onOpenInstallation) {
                      onOpenInstallation("residence-matrix");
                      return;
                    }

                    if (setCurrentFrameIndex) {
                      if (idx === currentFrameIndex) {
                        quitTour();
                        setCurrentFrameIndex(-1);
                      } else {
                        startTour();
                        setCurrentFrameIndex(idx);
                      }
                    }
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
