import { useRef, useEffect } from "react";
import * as THREE from "three";

type SpotLightProps = {
  height: number;
  position?: [number, number, number];
  rotation?: [number, number, number];
  lightAngle?: number;
};

export default function SpotLight({
  height,
  position = [-2, 0, 0],
  rotation = [0, 0, 0],
  lightAngle = 0.46, // 略微收窄角度
}: SpotLightProps) {
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const targetRef = useRef<THREE.Object3D>(null);

  useEffect(() => {
    if (spotLightRef.current && targetRef.current) {
      spotLightRef.current.target = targetRef.current;
    }
  }, []);

  const finalPosition: [number, number, number] = [
    position[0],
    height - 0.05,
    position[2],
  ];

  return (
    <group position={finalPosition} rotation={rotation}>
      {/* 灯具外壳 */}
      <mesh position={[0, -0.1, 0.01]} rotation={[-Math.PI / 4, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.2, 16]} />
        <meshStandardMaterial color="#333" metalness={0.5} roughness={0.5} />
      </mesh>
      
      {/* 挂杆 */}
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.015, 0.015, 0.2, 16]} />
        <meshStandardMaterial color="#333" metalness={0.5} roughness={0.5} />
      </mesh>

      {/* 模拟发光面 */}
      <mesh position={[0, -0.17, 0.08]} rotation={[-Math.PI / 4, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 0.01, 16]} />
        <meshBasicMaterial color="#F6EFE2" />
      </mesh>

      <object3D ref={targetRef} position={[0, -5, 5]} />

      {/* 优化后的洗墙灯：更低的强度，更大的衰减，消除圆斑边界 */}
      <spotLight
        ref={spotLightRef}
        position={[0, -0.2, 0.07]}
        intensity={48}
        color="#F6EFE2"
        angle={lightAngle}
        penumbra={1}
        decay={1.7}
        distance={11}
        castShadow
      />
    </group>
  );
}
