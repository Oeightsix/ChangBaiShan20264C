import React from "react";
import * as THREE from "three";
import Floor from "./Floor";
import { MetalBench } from "./Bench";

interface RoomProps {
  width: number;
  length: number;
  height: number;
  wallTiltAngle: number;
}

const Room: React.FC<RoomProps> = ({
  width,
  length,
  height,
  wallTiltAngle = 0.15,
}) => {
  // 建筑色彩系统 - 象牙白皙
  const wallBaseColor = "#E3DED5"; // 象牙白主墙
  const wallFrontColor = "#E8E4DC"; // 宣纸主展墙
  
  const ceilingOuterColor = "#C9C3B8"; // 米色顶
  const ceilingInnerColor = "#E8E4DC"; // 亮色芯
  const ceilingSideColor = "#BDB6AB";  // 灰木边
  
  const baseboardColor = "#C8C2B8";
  const grooveLineColor = "#D5D0C5"; // 浅色分层

  const frontWidth = width - 1 * (length * Math.sin(wallTiltAngle));
  const ceilingWidth = width + 1 * (length * Math.tan(wallTiltAngle));
  const sideWallLength = length / Math.cos(wallTiltAngle);

  return (
    <group>
      {/* 1. 地面层 */}
      <Floor
        width={ceilingWidth}
        length={length}
        position={[0, 0, length / 2]}
      />

      {/* 2. 天花板系统：浅凹式博物馆吊顶 - 真正凹进去的结构 */}
      <group>
        {/* 外圈顶面 - 保持在 height */}
        <mesh
          position={[0, height, length / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[ceilingWidth, length]} />
          <meshStandardMaterial
            color={ceilingOuterColor}
            metalness={0}
            roughness={0.86}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 中央浅凹顶面 - 略低于外圈 (height - 0.08) */}
        <mesh
          position={[0, height - 0.08, length / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[ceilingWidth - 1.25, length - 1.55]} />
          <meshStandardMaterial
            color={ceilingInnerColor}
            metalness={0}
            roughness={0.82}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 凹槽侧壁：连接高低两层顶面 */}
        {/* 左右侧壁 */}
        <mesh position={[-(ceilingWidth / 2 - 0.62), height - 0.04, length / 2]}>
          <boxGeometry args={[0.06, 0.12, length - 1.55]} />
          <meshStandardMaterial color={ceilingSideColor} roughness={0.82} />
        </mesh>
        <mesh position={[(ceilingWidth / 2 - 0.62), height - 0.04, length / 2]}>
          <boxGeometry args={[0.06, 0.12, length - 1.55]} />
          <meshStandardMaterial color={ceilingSideColor} roughness={0.82} />
        </mesh>
        {/* 前后侧壁 */}
        <mesh position={[0, height - 0.04, length / 2 - (length / 2 - 0.78)]}>
          <boxGeometry args={[ceilingWidth - 1.25, 0.12, 0.06]} />
          <meshStandardMaterial color={ceilingSideColor} roughness={0.82} />
        </mesh>
        <mesh position={[0, height - 0.04, length / 2 + (length / 2 - 0.78)]}>
          <boxGeometry args={[ceilingWidth - 1.25, 0.12, 0.06]} />
          <meshStandardMaterial color={ceilingSideColor} roughness={0.82} />
        </mesh>
      </group>

      {/* 3. 墙面与建筑分缝 */}
      <group>
        {/* 左墙 */}
        <mesh
          position={[-width / 2, height / 2, length / 2]}
          rotation={[0, Math.PI / 2 - wallTiltAngle, 0]}
          receiveShadow
        >
          <planeGeometry args={[sideWallLength, height]} />
          <meshStandardMaterial 
            color={wallBaseColor} 
            metalness={0.1} 
            roughness={0.8} 
          />
        </mesh>
        
        {/* 弱壁柱/分缝 */}
        {[-1, 1].map((s) => (
          <mesh 
            key={s}
            position={[-width / 2 + 0.01, height / 2, length / 2 + s * (sideWallLength / 4)]}
            rotation={[0, Math.PI / 2 - wallTiltAngle, 0]}
          >
            <planeGeometry args={[0.015, height]} />
            <meshStandardMaterial color={grooveLineColor} opacity={0.6} transparent />
          </mesh>
        ))}

        {/* 左踢脚线 */}
        <mesh
          position={[-width / 2 + 0.02, 0.11, length / 2]}
          rotation={[0, Math.PI / 2 - wallTiltAngle, 0]}
        >
          <boxGeometry args={[sideWallLength, 0.22, 0.04]} />
          <meshStandardMaterial color={baseboardColor} roughness={0.75} metalness={0} />
        </mesh>
      </group>

      <group>
        {/* 右墙 */}
        <mesh
          position={[width / 2, height / 2, length / 2]}
          rotation={[0, -Math.PI / 2 + wallTiltAngle, 0]}
          receiveShadow
        >
          <planeGeometry args={[sideWallLength, height]} />
          <meshStandardMaterial color={wallBaseColor} metalness={0} roughness={0.9} />
        </mesh>

        {/* 弱壁柱/分缝 */}
        {[-1, 1].map((s) => (
          <mesh 
            key={s}
            position={[width / 2 - 0.01, height / 2, length / 2 + s * (sideWallLength / 4)]}
            rotation={[0, -Math.PI / 2 + wallTiltAngle, 0]}
          >
            <planeGeometry args={[0.015, height]} />
            <meshStandardMaterial color={grooveLineColor} opacity={0.6} transparent />
          </mesh>
        ))}

        {/* 右踢脚线 */}
        <mesh
          position={[width / 2 - 0.02, 0.11, length / 2]}
          rotation={[0, -Math.PI / 2 + wallTiltAngle, 0]}
        >
          <boxGeometry args={[sideWallLength, 0.22, 0.04]} />
          <meshStandardMaterial color={baseboardColor} roughness={0.75} metalness={0} />
        </mesh>
      </group>

      {/* 4. 前面主展墙 */}
      <group>
        <mesh position={[0, height / 2, 0]} receiveShadow>
          <planeGeometry args={[frontWidth, height]} />
          <meshStandardMaterial color={wallFrontColor} metalness={0} roughness={0.75} />
        </mesh>
        
        {/* 主展位区划 */}
        <mesh position={[0, height / 2, 0.01]}>
          <planeGeometry args={[5.2, 2.6]} />
          <meshStandardMaterial color={ceilingSideColor} opacity={0.3} transparent />
        </mesh>

        {/* 结构框 */}
        <mesh position={[0, height / 2, 0.02]}>
          <boxGeometry args={[4.8, 2.2, 0.02]} />
          <meshStandardMaterial color={wallBaseColor} metalness={0} roughness={0.8} />
        </mesh>

        {/* 前墙踢脚线 */}
        <mesh position={[0, 0.11, 0.02]}>
          <boxGeometry args={[frontWidth, 0.22, 0.04]} />
          <meshStandardMaterial color={baseboardColor} roughness={0.75} metalness={0} />
        </mesh>
      </group>

      {/* 5. 家具配置 */}
      <MetalBench position={[0, 0, 2]} rotation={[0, Math.PI / 2, 0]} scale={[0.35, 0.5, 0.4]} />
      <MetalBench position={[2.2, 0, 4.8]} rotation={[0, wallTiltAngle, 0]} scale={[0.35, 0.5, 0.4]} />
      <MetalBench position={[-2.2, 0, 4.8]} rotation={[0, -wallTiltAngle, 0]} scale={[0.35, 0.5, 0.4]} />
      
      {/* 前景长凳 */}
      <MetalBench position={[2.65, 0, 8.2]} rotation={[0, wallTiltAngle, 0]} scale={[0.32, 0.5, 0.36]} />
      <MetalBench position={[-2.65, 0, 8.2]} rotation={[0, -wallTiltAngle, 0]} scale={[0.32, 0.5, 0.36]} />
    </group>
  );
};

export default Room;
