import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeAccentMaterial, makeMetalMaterial } from './materials.js';

/**
 * 4.3.2a Türbin modeli:
 * Yüksek basınçlı dar giriş (-X, R=0.52) -> genişleyen çıkış (+X, R=1.15).
 * Kanatçıklar hub üzerinden eksene dik çıkıp gövde içinde 0.06 boşlukla döner.
 */
export function buildTurbineModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const R_IN = 0.52;
  const R_OUT = 1.15;
  const CASING_LEN = 2.8;
  const X_START = -CASING_LEN / 2; // -1.4
  const R_HUB = 0.20;

  // Ana genişleyen gövde + giriş/çıkış ağızları ve flanşlar
  addAxialShell(root, R_IN, R_OUT, CASING_LEN, 0);
  addAxialShell(root, R_IN, R_IN, 0.7, -1.75, 24);
  addAxialShell(root, R_OUT, R_OUT, 0.7, 1.75, 28);
  addFlangeRing(root, -1.4, R_IN);
  addFlangeRing(root, 1.4, R_OUT);

  // Dönen rotor ve 4 kademeli kanatçıklar
  const rotorGroup = new THREE.Group();
  const metal = makeMetalMaterial(0xbeb5e6);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 4.4, 20), metal);
  shaft.rotation.z = Math.PI / 2;
  rotorGroup.add(shaft);

  const stageXs = [-0.95, -0.32, 0.32, 0.95];
  const bladeMat = makeAccentMaterial(0x8b6cf0);

  for (let sIdx = 0; sIdx < stageXs.length; sIdx++) {
    const x = stageXs[sIdx];
    const t = (x - X_START) / CASING_LEN;
    const rLocal = R_IN + t * (R_OUT - R_IN);
    const bladeLen = rLocal - R_HUB - 0.06;
    const bladeCount = 10 + sIdx * 2;

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(R_HUB, R_HUB, 0.18, 20), metal);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = x;
    rotorGroup.add(hub);

    for (let i = 0; i < bladeCount; i++) {
      const pivot = new THREE.Group();
      pivot.position.x = x;
      pivot.rotation.x = (i / bladeCount) * Math.PI * 2;

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, bladeLen, 0.028), bladeMat);
      blade.position.set(0, R_HUB + bladeLen / 2, 0);
      blade.rotation.y = 0.38;
      pivot.add(blade);
      rotorGroup.add(pivot);
    }
  }
  root.add(rotorGroup);

  // Göbek ile gövde arasında kalan halka akış çizgileri (üst ve alt)
  function makeAnnularCurve(signY, signZ) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const x = -2.1 + (i / 6) * 4.2;
      const cl = THREE.MathUtils.clamp((x - X_START) / CASING_LEN, 0, 1);
      const rLocal = R_IN + cl * (R_OUT - R_IN);
      const rMid = (R_HUB + 0.08 + (rLocal - 0.10)) * 0.5;
      pts.push(new THREE.Vector3(x, signY * rMid * 0.85, signZ * rMid * 0.5));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  const streamTop = createParticleStream({
    curve: makeAnnularCurve(1, 0.25),
    count: 26,
    speed: 0.45,
    radius: 0.048,
    colorStart: tempToColor(1100, 300, 1200),
    colorEnd: tempToColor(650, 300, 1200),
    radialSpread: 0.04,
  });
  const streamBot = createParticleStream({
    curve: makeAnnularCurve(-1, -0.25),
    count: 26,
    speed: 0.45,
    radius: 0.048,
    colorStart: tempToColor(1100, 300, 1200),
    colorEnd: tempToColor(650, 300, 1200),
    radialSpread: 0.04,
  });
  root.add(streamTop.mesh, streamBot.mesh);

  let spinRate = 3.0;

  stage.onTick((dt) => {
    rotorGroup.rotation.x += dt * spinRate;
    streamTop.update(dt);
    streamBot.update(dt);
  });

  return {
    setParams({ T1, T2, powerKw }) {
      spinRate = THREE.MathUtils.clamp(Math.abs(powerKw) / 250, 0.6, 8.0);
      const c1 = tempToColor(T1, 300, 1300);
      const c2 = tempToColor(T2, 300, 1300);
      const spd = THREE.MathUtils.clamp(0.3 + spinRate * 0.08, 0.25, 1.0);
      streamTop.setColors(c1, c2);
      streamBot.setColors(c1, c2);
      streamTop.setSpeed(spd);
      streamBot.setSpeed(spd);
    },
    dispose() {
      streamTop.dispose();
      streamBot.dispose();
    },
  };
}
