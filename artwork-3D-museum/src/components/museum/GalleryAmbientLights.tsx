import * as THREE from "three";
import React from "react";

export default function GalleryAmbientLights() {
  return (
    <>
      {/* 基础环境光：为空间提供最底层的漫反射亮度 */}
      <ambientLight intensity={0.22} color="#F2EDE4" />

      {/* 半球光：模拟顶部微弱的冷天光与地面暖反光的平衡 */}
      <hemisphereLight
        args={["#F7F3EA", "#8E8A82", 0.45]}
      />

      {/* 顶部大面积天窗光：这是消除游戏感、营造美术馆高级感的关键 */}
      <rectAreaLight
        position={[0, 3.85, 5.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        width={5.5}
        height={9}
        intensity={4.5}
        color="#F6F1E8"
      />
    </>
  );
}
