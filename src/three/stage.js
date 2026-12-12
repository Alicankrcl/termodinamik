import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Ortak Three.js sahne yöneticisi.
 * Kaydırma tabanlı kamera rotası (scrollytelling), serbest yörünge geçişi,
 * ResizeObserver, pixelRatio sınırı (<=2) ve prefers-reduced-motion desteği içerir.
 */
export function createStage(container, { cameraPos = [0, 1.8, 5.2], fov = 42 } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0e0a19);
  scene.fog = new THREE.FogExp2(0x0e0a19, 0.036);

  const width = container.clientWidth || 720;
  const height = container.clientHeight || 480;

  const camera = new THREE.PerspectiveCamera(fov, width / height, 0.08, 70);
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
      setCameraPath: () => {},
      setScrollProgress: () => {},
      setFreeOrbit: () => {},
      isFreeOrbit: () => true,
      setPaused: () => {},
      isPaused: () => false,
      dispose: () => {},
    };
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 1.1;
  controls.maxDistance = 14;

  // Mor temalı derinlikli aydınlatma (hemisphere + key + mor rim + sıcak/soğuk iç dolgu)
  const hemi = new THREE.HemisphereLight(0xd9d2f5, 0x241744, 0.85);
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
  keyLight.position.set(4, 6, 5);
  const rimLight = new THREE.DirectionalLight(0x8b6cf0, 0.72);
  rimLight.position.set(-5, -2, -4);
  const warmFill = new THREE.PointLight(0xf0b45a, 0.65, 10);
  warmFill.position.set(-1.6, 0.8, 1.5);
  const coolFill = new THREE.PointLight(0x5fd4c4, 0.55, 10);
  coolFill.position.set(1.8, -0.5, 1.5);
  scene.add(hemi, keyLight, rimLight, warmFill, coolFill);

  const tickHandlers = [];
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userPaused = false;
  let reducedMotion = reducedMotionQuery.matches;

  let posCurve = null;
  let lookCurve = null;
  let heroPosVec = new THREE.Vector3(...cameraPos);
  let heroTargetVec = new THREE.Vector3(0, 0, 0);
  let targetScroll = 0;
  let currentScroll = 0;
  let freeOrbit = reducedMotion;

  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function applyControlState() {
    const activeOrbit = freeOrbit || !posCurve || reducedMotion;
    controls.enabled = activeOrbit;
    controls.enableZoom = activeOrbit;
  }
  applyControlState();

  const onMotionChange = (e) => {
    reducedMotion = e.matches;
    applyControlState();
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

  function renderFrame(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(renderFrame);

    const rawDt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (!userPaused && !reducedMotion) {
      elapsed += rawDt;
      for (const fn of tickHandlers) fn(rawDt, elapsed);
    }

    if (!freeOrbit && !reducedMotion && posCurve && lookCurve) {
      currentScroll += (targetScroll - currentScroll) * Math.min(1, rawDt * 8 + 0.08);
      const u = THREE.MathUtils.clamp(currentScroll, 0, 1);
      posCurve.getPointAt(u, tmpPos);
      lookCurve.getPointAt(u, tmpLook);
      camera.position.lerp(tmpPos, Math.min(1, rawDt * 10 + 0.12));
      controls.target.lerp(tmpLook, Math.min(1, rawDt * 10 + 0.12));
      camera.lookAt(controls.target);
    } else {
      controls.update();
    }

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
      fn(0, 0);
    },
    setCameraPath({ posPoints, lookPoints, heroPos, heroTarget }) {
      posCurve = new THREE.CatmullRomCurve3(posPoints.map((p) => new THREE.Vector3(...p)));
      lookCurve = new THREE.CatmullRomCurve3(lookPoints.map((p) => new THREE.Vector3(...p)));
      if (heroPos) heroPosVec.set(...heroPos);
      if (heroTarget) heroTargetVec.set(...heroTarget);
      applyControlState();
      if (reducedMotion) {
        camera.position.copy(heroPosVec);
        controls.target.copy(heroTargetVec);
        controls.update();
      } else if (!freeOrbit) {
        posCurve.getPointAt(0, tmpPos);
        lookCurve.getPointAt(0, tmpLook);
        camera.position.copy(tmpPos);
        controls.target.copy(tmpLook);
        camera.lookAt(controls.target);
      }
    },
    setScrollProgress(p) {
      targetScroll = THREE.MathUtils.clamp(p, 0, 1);
    },
    setFreeOrbit(enabled, snapToHero = false) {
      const next = Boolean(enabled);
      const changed = next !== freeOrbit;
      freeOrbit = next;
      applyControlState();
      if ((changed && next) || snapToHero) {
        camera.position.copy(heroPosVec);
        controls.target.copy(heroTargetVec);
        controls.update();
      }
    },
    isFreeOrbit() {
      return freeOrbit;
    },
    setPaused(flag) {
      userPaused = Boolean(flag);
    },
    isPaused() {
      return userPaused;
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
