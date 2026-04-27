import React from "react";
import { Grid } from "@react-three/drei";

interface FloorProps {
  width: number;
  length: number;
  position: [number, number, number];
}

const Floor: React.FC<FloorProps> = ({ width, length, position }) => {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[width, length]} />
        <meshStandardMaterial 
          color="#AAA69E" 
          roughness={0.68} 
          metalness={0} 
        />
      </mesh>
      {/* 优化的地砖格线：减弱对比度，增加间距，模拟真实拼缝 */}
      <Grid
        position={[0, 0.012, 0]}
        args={[width, length]}
        cellSize={1.4}
        cellThickness={0.35}
        cellColor="#C9C5BC"
        sectionSize={1.4}
        sectionThickness={0}
        fadeDistance={18}
        infiniteGrid={false}
      />
    </group>
  );
};

export default Floor;
