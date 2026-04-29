import React, { useState, useRef, forwardRef } from "react";
import { useTexture, Text, useCursor, useFont } from "@react-three/drei";
import * as THREE from "three";
import { ImageMetadata } from "../../types/museum";

interface FrameProps {
  position: [number, number, number];
  rotation: [number, number, number];
  image: ImageMetadata;
  index: number;
  width?: number;
  hideFrame?: boolean; // 新增：是否隐藏边框
  onFrameClick?: (index: number) => void;
}

useFont.preload(`${import.meta.env.BASE_URL}fonts/Inter_28pt-SemiBold.ttf`);

const Frame = forwardRef<THREE.Mesh, FrameProps>(
  ({ position, rotation, image, index, width = 1.5, hideFrame = false, onFrameClick }, ref) => {
    const [hovered, setHovered] = useState(false);

    const [error, setError] = useState(false);
    const internalRef = useRef<THREE.Mesh>(null);

    useCursor(hovered);

    const texture = useTexture(image.url);
    // `4.png` is a full opaque image. If an old build still carries `4_mask.png`,
    // applying it here incorrectly cuts out the subject's dark hair as transparency.
    const alphaUrl =
      image.url.endsWith("/4.png") || image.url.endsWith("4.png")
        ? undefined
        : image.alphaUrl;
    const alphaTexture = alphaUrl ? useTexture(alphaUrl) : null;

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
    if (alphaTexture) {
      alphaTexture.minFilter = THREE.LinearFilter;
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
        {hideFrame ? (
          // 融合模式：直接渲染平面，无边框，无厚度，使用 meshBasicMaterial 避免高光模糊
          <mesh
            ref={internalRef}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onClick={handleClick}
            position={[0, 0, 0.005]} // 极微小偏移避免 z-fighting
          >
            <planeGeometry args={[width, height]} />
            {error ? (
              <meshBasicMaterial color="#444" />
            ) : (
              <meshBasicMaterial
                map={texture}
                alphaMap={alphaTexture}
                transparent={true}
                toneMapped={false} // 关闭色调映射避免过曝
                color="white"
              />
            )}
          </mesh>
        ) : (
          // 画框模式：保留传统的博物馆画框效果
          <mesh
            ref={internalRef}
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onClick={handleClick}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[width + 0.1, height + 0.1, 0.08]} />
            <meshStandardMaterial color="#E8E4DC" metalness={0.1} roughness={0.8} />

            <mesh position={[0, 0, 0.051]}>
              <planeGeometry args={[width, height]} />
              {error ? (
                <meshBasicMaterial color="#444" />
              ) : (
                <meshBasicMaterial
                  map={texture}
                  alphaMap={alphaTexture}
                  toneMapped={false} // 关闭色调映射避免光照过曝
                  transparent={true}
                  color="white"
                  alphaTest={0.5}
                />
              )}
            </mesh>
          </mesh>
        )}

        {!hideFrame && (
          <mesh position={[width / 2 + 0.1, height / 2 - 0.2, -0.05]}>
            <Text
              position={[0, 0, 0.015]}
              fontSize={0.042}
              color="#2A241E"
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
        )}
      </group>
    );
  }
);

export default Frame;
