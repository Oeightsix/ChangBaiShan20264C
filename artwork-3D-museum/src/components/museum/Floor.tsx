import React from "react";

interface FloorProps {
  width: number;
  length: number;
  position: [number, number, number];
}

const Floor: React.FC<FloorProps> = ({ width, length, position }) => {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, length]} />
      <meshStandardMaterial color="#D1B07B" roughness={0.92} metalness={0.02} />
    </mesh>
  );
};

export default Floor;
