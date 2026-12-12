import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeAccentMaterial, makeMetalMaterial, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.2b Kompresör (geniş giriş -X R=1.12 -> dar çıkış +X R=0.50)
 * ve Sıvı Pompası (santrifüj salyangoz gövde + radyal çark + dikey basma ağzı).
 */
export function buildCompressorModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  // --- KOMPRESÖR GRUBU ---
  const compGroup = new THREE.Group();
  root.add(compGroup);

  const R_IN = 1.12;
  const R_OUT = 0.50;
  const CASING_LEN = 2.7;
  const X_START = -CASING_LEN / 2;
  const R_HUB = 0.20;

  addAxialShell(compGroup, R_IN, R_OUT, CASING_LEN, 0);
  addAxialShell(compGroup, R_IN, R_IN, 0.7, -1.7, 28);
  addAxialShell(compGroup, R_OUT, R_OUT, 0.7, 1.7, 24);
  addFlangeRing(compGroup, -1.35, R_IN);
  addFlangeRing(compGroup, 1.35, R_OUT);

  const compRotor = new THREE.Group();
  const metal = makeMetalMaterial(0xf0b45a);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 4.3, 20), metal);
  shaft.rotation.z = Math.PI / 2;
  compRotor.add(shaft);

  const bladeMat = makeAccentMaterial(0xb9a6ff);
  const stageXs = [-0.9, -0.3, 0.3, 0.9];

  for (let sIdx = 0; sIdx < stageXs.length; sIdx++) {
    const x = stageXs[sIdx];
    const t = (x - X_START) / CASING_LEN;
    const rLocal = R_IN + t * (R_OUT - R_IN);
    const bladeLen = rLocal - R_HUB - 0.06;
    const bladeCount = 14 - sIdx;

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(R_HUB, R_HUB, 0.18, 20), metal);
    hub.rotation.z = Math.PI / 2;
    hub.position.x = x;
    compRotor.add(hub);

    for (let i = 0; i < bladeCount; i++) {
      const pivot = new THREE.Group();
      pivot.position.x = x;
      pivot.rotation.x = (i / bladeCount) * Math.PI * 2;

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, bladeLen, 0.028), bladeMat);
      blade.position.set(0, R_HUB + bladeLen / 2, 0);
      blade.rotation.y = -0.38;
      pivot.add(blade);
      compRotor.add(pivot);
    }
  }
  compGroup.add(compRotor);

  function makeCompCurve(signY, signZ) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const x = -2.05 + (i / 6) * 4.1;
      const cl = THREE.MathUtils.clamp((x - X_START) / CASING_LEN, 0, 1);
      const rLocal = R_IN + cl * (R_OUT - R_IN);
      const rMid = (R_HUB + 0.08 + (rLocal - 0.10)) * 0.5;
      pts.push(new THREE.Vector3(x, signY * rMid * 0.85, signZ * rMid * 0.5));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  const cStream1 = createParticleStream({
    curve: makeCompCurve(1, 0.2),
    count: 24,
    speed: 0.4,
    radius: 0.048,
    colorStart: tempToColor(290, 270, 620),
    colorEnd: tempToColor(520, 270, 620),
    radialSpread: 0.04,
  });
  const cStream2 = createParticleStream({
    curve: makeCompCurve(-1, -0.2),
    count: 24,
    speed: 0.4,
    radius: 0.048,
    colorStart: tempToColor(290, 270, 620),
    colorEnd: tempToColor(520, 270, 620),
    radialSpread: 0.04,
  });
  compGroup.add(cStream1.mesh, cStream2.mesh);

  // --- SIVI POMPASI GRUBU (Santrifüj pompa) ---
  const pumpGroup = new THREE.Group();
  pumpGroup.visible = false;
  root.add(pumpGroup);

  const voluteGeo = new THREE.CylinderGeometry(1.0, 1.0, 0.58, 32);
  voluteGeo.rotateX(Math.PI / 2);
  pumpGroup.add(new THREE.Mesh(voluteGeo, makeShellMaterial()));
  pumpGroup.add(
    new THREE.LineSegments(new THREE.WireframeGeometry(voluteGeo), makeWireMaterial(0x7c63d6, 0.35))
  );

  // Emiş borusu (-Z yönünden merkeze) ve basma borusu (+Y yukarı teğetsel)
  const suctionGeo = new THREE.CylinderGeometry(0.34, 0.34, 1.2, 24, 1, true);
  suctionGeo.rotateX(Math.PI / 2);
  const suctionMesh = new THREE.Mesh(suctionGeo, makeShellMaterial());
  suctionMesh.position.set(0, 0, 0.88);
  pumpGroup.add(suctionMesh);

  const dischGeo = new THREE.CylinderGeometry(0.28, 0.28, 1.2, 24, 1, true);
  const dischMesh = new THREE.Mesh(dischGeo, makeShellMaterial());
  dischMesh.position.set(0.68, 1.05, 0);
  pumpGroup.add(dischMesh);

  // Dönen radyal çark
  const impeller = new THREE.Group();
  const impHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.36, 18).rotateX(Math.PI / 2),
    metal
  );
  impeller.add(impHub);
  for (let i = 0; i < 8; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.z = (i / 8) * Math.PI * 2;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.28), makeAccentMaterial(0x5fd4c4));
    vane.position.y = 0.50;
    vane.rotation.z = -0.3;
    pivot.add(vane);
    impeller.add(pivot);
  }
  pumpGroup.add(impeller);

  const pumpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 1.5),
    new THREE.Vector3(0, 0, 0.35),
    new THREE.Vector3(0.45, -0.45, 0.1),
    new THREE.Vector3(0.68, 0.25, 0),
    new THREE.Vector3(0.68, 1.65, 0),
  ]);
  const pStream = createParticleStream({
    curve: pumpCurve,
    count: 34,
    speed: 0.48,
    radius: 0.055,
    colorStart: new THREE.Color(0x5fd4c4),
    colorEnd: new THREE.Color(0x5fd4c4),
    radialSpread: 0.07,
  });
  pumpGroup.add(pStream.mesh);

  let spinRate = 3.0;
  let isPumpMode = false;

  stage.onTick((dt) => {
    if (!isPumpMode) {
      compRotor.rotation.x -= dt * spinRate;
      cStream1.update(dt);
      cStream2.update(dt);
    } else {
      impeller.rotation.z -= dt * spinRate;
      pStream.update(dt);
    }
  });

  return {
    setParams({ T1, T2, powerInKw, isPump = false }) {
      isPumpMode = isPump;
      compGroup.visible = !isPump;
      pumpGroup.visible = isPump;
      spinRate = THREE.MathUtils.clamp(powerInKw / 120, 0.8, 7.5);
      const c1 = tempToColor(T1, 270, 620);
      const c2 = tempToColor(T2, 270, 620);
      const spd = THREE.MathUtils.clamp(0.25 + spinRate * 0.07, 0.2, 0.95);
      cStream1.setColors(c1, c2);
      cStream2.setColors(c1, c2);
      cStream1.setSpeed(spd);
      cStream2.setSpeed(spd);
      pStream.setSpeed(THREE.MathUtils.clamp(0.3 + powerInKw / 150, 0.25, 1.0));
    },
    dispose() {
      cStream1.dispose();
      cStream2.dispose();
      pStream.dispose();
    },
  };
}
