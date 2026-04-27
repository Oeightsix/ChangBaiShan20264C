<template>
  <div class="gov-page">
    <!-- 其他头部内容 -->
    
    <!-- 新增：3D模型展示区域 -->
    <div ref="modelContainer" class="3d-model-container" style="width: 100%; height: 400px; margin-bottom: 20px;"></div>

    <!-- 原有的典藏案例部分 -->
    <div class="collection-cases">
      <h2>典藏案例</h2>
      <!-- 典藏案例内容 -->
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const modelContainer = ref(null);

onMounted(() => {
  if (!modelContainer.value) return;

  // 1. 创建场景
  const scene = new THREE.Scene();
  
  // 2. 创建相机
  const camera = new THREE.PerspectiveCamera(75, modelContainer.value.clientWidth / modelContainer.value.clientHeight, 0.1, 1000);
  camera.position.z = 5;

  // 3. 创建渲染器
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(modelContainer.value.clientWidth, modelContainer.value.clientHeight);
  modelContainer.value.appendChild(renderer.domElement);

  // 4. 添加灯光
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambientLight);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
  directionalLight.position.set(5, 5, 5);
  scene.add(directionalLight);

  // 5. 加载模型
  const loader = new GLTFLoader();
  // 注意：路径是相对于 public 目录的
  loader.load(
    '/model/直隶总督属.glb', 
    (gltf) => {
      const model = gltf.scene;
      // 调整模型大小和位置以适应视图
      model.scale.set(1, 1, 1); 
      model.position.set(0, 0, 0);
      scene.add(model);
    },
    (xhr) => {
      console.log((xhr.loaded / xhr.total * 100) + '% loaded');
    },
    (error) => {
      console.error('An error happened', error);
    }
  );

  // 6. 添加控制器
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  // 7. 动画循环
  const animate = () => {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  // 8. 处理窗口大小变化
  window.addEventListener('resize', () => {
    if (modelContainer.value) {
      camera.aspect = modelContainer.value.clientWidth / modelContainer.value.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(modelContainer.value.clientWidth, modelContainer.value.clientHeight);
    }
  });
});
</script>

<style scoped>
.3d-model-container {
  background-color: #f0f0f0; /* 可选：背景色 */
  border-radius: 8px;
  overflow: hidden;
}
</style>