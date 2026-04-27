import React, { useState, useRef, forwardRef } from "react";
import { useTexture, Text, useCursor, useFont } from "@react-three/drei";
import * as THREE from "three";
import { ImageMetadata } from "../../types/museum";

interface FrameProps {
  position: [number, number, number];
  rotation: [number, number, number];
  image: ImageMetadata;
  index: number;
  width?: number; // 添加可选的 width 属性
  onFrameClick?: (index: number) => void;
}

useFont.preload(`${import.meta.env.BASE_URL}fonts/Inter_28pt-SemiBold.ttf`);

const Frame = forwardRef<THREE.Mesh, FrameProps>(
  ({ position, rotation, image, index, width = 1.5, onFrameClick }, ref) => {
    const [hovered, setHovered] = useState(false);

    const [error, setError] = useState(false);
    const internalRef = useRef<THREE.Mesh>(null);

    useCursor(hovered);

    const texture = useTexture(image.url);

    React.useEffect(() => {
      const handleError = () => {
        console.warn(`Failed to load image ${index + 1}`);
        setError(true);
      };

      if (texture && texture.source) {
        texture.source.data.addEventListener("error", handleError);
        return () => {
          texture.source.data.removeEventListener("error", handleError);
        };
      }
    }, [texture, index]);

    if (texture) {
      texture.minFilter = THREE.LinearFilter;
    }

    const aspectRatio =
      texture && texture.image ? texture.image.width / texture.image.height : 1;
    const height = width / aspectRatio;

    React.useEffect(() => {
      if (!internalRef.current) return;

      if (typeof ref === "function") {
        ref(internalRef.current);
      } else if (ref) {
        (ref as React.MutableRefObject<THREE.Mesh>).current =
          internalRef.current;
      }
    }, [ref]);

    const handleClick = () => {
      if (onFrameClick) {
        onFrameClick(index);
      }
    };

    return (
      <group position={position} rotation={rotation}>
        <mesh
          ref={internalRef}
          onPointerOver={() => setHovered(true)}
          onPointerOut={() => setHovered(false)}
          onClick={handleClick}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[width + 0.1, height + 0.1, 0.1]} />
          <meshStandardMaterial color="#222" />

          <mesh position={[0, 0, 0.051]}>
            <planeGeometry args={[width, height]} />
            {error ? (
              <meshBasicMaterial color="#444">
                <Text
                  position={[0, 0, 0.01]}
                  fontSize={0.1}
                  color="white"
                  anchorX="center"
                  anchorY="middle"
                  font="Times New Roman"
                >
                  Image not available
                </Text>
              </meshBasicMaterial>
            ) : (
              <meshBasicMaterial map={texture} toneMapped={true} color="#ddd" />
            )}
          </mesh>
        </mesh>

        <mesh position={[width / 2 + 0.1, height / 2 - 0.2, -0.05]}>
          <Text
            position={[0, 0, 0.015]}
            fontSize={0.045}
            color="#8A8378"
            anchorX="left"
            anchorY="middle"
            maxWidth={0.7}
            textAlign="left"
            lineHeight={1.3}
            font={`${import.meta.env.BASE_URL}fonts/Inter_28pt-SemiBold.ttf`}
          >
            {`${image.title}\n${image.date}`}
          </Text>
        </mesh>
      </group>
    );
  }
);

export default Frame;
