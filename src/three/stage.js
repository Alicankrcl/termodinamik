import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Ortak Three.js sahne yöneticisi.
 * ResizeObserver, pixelRatio sınırı (<=2), prefers-reduced-motion ve tam bellek temizliği içerir.
 */
export function createStage(container, { cameraPos = [0, 1.8, 5.2], fov = 40 } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0a19);

  const width = container.clientWidth || 560;
  const height = container.clientHeight || 360;

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 60);
  camera.position.set(...cameraPos);

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.append(renderer.domElement);
  } catch {
    const fallback = document.createElement('div');
    fallback.className = 'alert-inline';
    fallback.style.margin = '1rem';
    fallback.textContent = '3B görünüm bu tarayıcı ortamında başlatılamadı.';
    container.append(fallback);
    return {
      scene,
      camera,
      renderer: null,
      controls: null,
      onTick: () => {},
      dispose: () => {},
    };
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 2.2;
  controls.maxDistance = 14;

  // Mor temaya uyumlu temiz ışıklandırma
  const ambient = new THREE.AmbientLight(0xd9d2f5, 0.75);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
  keyLight.position.set(4, 6, 5);
  const rimLight = new THREE.DirectionalLight(0x8b6cf0, 0.65);
  rimLight.position.set(-5, -2, -4);
  scene.add(ambient, keyLight, rimLight);

  const tickHandlers = [];
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reducedMotionQuery.matches;

  const onMotionChange = (e) => {
    paused = e.matches;
  };
  reducedMotionQuery.addEventListener?.('change', onMotionChange);

  const resizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let disposed = false;

  // İlk karede hareketsiz modda da model görünsün diye dt=0 ile bir kez çalıştır
  function renderFrame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(renderFrame);

    const rawDt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!paused) {
      elapsed += rawDt;
      for (const fn of tickHandlers) fn(rawDt, elapsed);
    }

    controls.update();
    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(renderFrame);

  function disposeObject(obj) {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    onTick(fn) {
      tickHandlers.push(fn);
      // Reduced motion açıksa ilk durumu yerleştir
      fn(0, 0);
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      reducedMotionQuery.removeEventListener?.('change', onMotionChange);
      controls.dispose();
      scene.traverse(disposeObject);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
