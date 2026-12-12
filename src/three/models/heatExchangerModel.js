import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import {
  addAxialShell,
  addBoltedFlange,
  makeCopperMaterial,
  makeDarkSteelMaterial,
  makeMetalMaterial,
  makeShellMaterial,
  makeWireMaterial,
} from './materials.js';

/**
 * 4.3.4b TEMA Gövde-Boru Tipi Isı Değiştiricisi (Endüstriyel Kesit):
 * - Cıvatalı ana gövde, bombeli arka kapak, geçiş bölmeli ön kanal kapağı (header)
 * - Delikli boru aynası (tube-sheet), 6 borulu bakır U-demeti
 * - 4 adet şaşırtmalı segment perdesi (baffle) + bağlama çubukları + cıvatalı soğuk ağızlar
 */
export function buildHeatExchangerModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const shellMat = makeShellMaterial();
  const steelMat = makeDarkSteelMaterial();
  const copperMat = makeCopperMaterial();
  const rodMat = makeMetalMaterial(0x9b88e8);

  // Ana şeffaf gövde (x = -1.65..+1.50, uzunluk 3.15, merkez -0.075, R=1.00)
  addAxialShell(root, 1.00, 1.00, 3.15, -0.075, 32);
  addBoltedFlange(root, [-1.65, 0, 0], 1.00, 1.18, 12, 'x');
  addBoltedFlange(root, [1.50, 0, 0], 1.00, 1.18, 12, 'x');

  // Bombeli arka kapak (x = 1.50 -> 2.15)
  const domePts = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    domePts.push(new THREE.Vector2(Math.cos(a) * 1.00, 1.50 + Math.sin(a) * 0.65));
  }
  const domeGeo = new THREE.LatheGeometry(domePts, 28);
  domeGeo.rotateZ(-Math.PI / 2);
  root.add(new THREE.Mesh(domeGeo, shellMat));
  root.add(new THREE.LineSegments(new THREE.WireframeGeometry(domeGeo), makeWireMaterial(0x7c63d6, 0.26)));

  // Ön kanal kapağı (header bonnet: x = -2.30..-1.65) + yatay geçiş bölme plakası + boru tarafı flanşlı giriş/çıkışlar
  addAxialShell(root, 0.96, 0.96, 0.65, -1.975, 28);
  const frontCap = new THREE.Mesh(new THREE.CircleGeometry(0.96, 28), shellMat);
  frontCap.rotation.y = Math.PI / 2;
  frontCap.position.x = -2.30;
  root.add(frontCap);

  const passPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 1.84), steelMat);
  passPlate.position.set(-1.98, 0, 0);
  root.add(passPlate);

  // Ön sıcak boru ağızları
  addAxialShell(root, 0.22, 0.22, 0.55, -2.55, 20);
  root.children[root.children.length - 2].position.y = 0.44;
  root.children[root.children.length - 1].position.y = 0.44;
  addAxialShell(root, 0.22, 0.22, 0.55, -2.55, 20);
  root.children[root.children.length - 2].position.y = -0.44;
  root.children[root.children.length - 1].position.y = -0.44;
  addBoltedFlange(root, [-2.82, 0.44, 0], 0.22, 0.34, 6, 'x');
  addBoltedFlange(root, [-2.82, -0.44, 0], 0.22, 0.34, 6, 'x');

  // Boru aynası diski (tube sheet, x = -1.65)
  const tubeSheet = new THREE.Mesh(new THREE.CylinderGeometry(1.01, 1.01, 0.09, 32), steelMat);
  tubeSheet.rotation.z = Math.PI / 2;
  tubeSheet.position.x = -1.65;
  root.add(tubeSheet);

  // 4 adet şaşırtmalı segment perdesi (baffle) + 2 yatay bağlama çubuğu
  const baffleGeo = new THREE.CircleGeometry(0.92, 24, -Math.PI * 0.68, Math.PI * 1.36);
  [-1.00, -0.35, 0.30, 0.95].forEach((bx, idx) => {
    const bf = new THREE.Mesh(baffleGeo, shellMat);
    bf.rotation.y = Math.PI / 2;
    bf.rotation.z = idx % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    bf.position.set(bx, 0, 0);
    root.add(bf);
  });

  for (const [ry, rz] of [
    [0.78, 0.25],
    [-0.78, -0.25],
  ]) {
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.75, 10), rodMat);
    tie.rotation.z = Math.PI / 2;
    tie.position.set(-0.30, ry, rz);
    root.add(tie);
  }

  // Gövde tarafı soğuk giriş (-1.25, -1.32) ve çıkış (+1.10, +1.32) cıvatalı ağızları
  const shellNozzleGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.65, 20, 1, true);
  const nIn = new THREE.Mesh(shellNozzleGeo, shellMat);
  nIn.position.set(-1.25, -1.32, 0);
  const nOut = new THREE.Mesh(shellNozzleGeo, shellMat);
  nOut.position.set(1.10, 1.32, 0);
  root.add(nIn, nOut);
  addBoltedFlange(root, [-1.25, -1.64, 0], 0.24, 0.38, 6, 'y');
  addBoltedFlange(root, [1.10, 1.64, 0], 0.24, 0.38, 6, 'y');

  // 3 çift (6 boru) bakır U-boru demeti (z = -0.36, 0, +0.36)
  const bundleConfigs = [
    { z: -0.36, yOff: 0.30 },
    { z: 0.0, yOff: 0.48 },
    { z: 0.36, yOff: 0.30 },
  ];
  const hotStreams = [];
  for (const bc of bundleConfigs) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.60, bc.yOff, bc.z * 0.4),
      new THREE.Vector3(-1.65, bc.yOff, bc.z),
      new THREE.Vector3(0.0, bc.yOff, bc.z),
      new THREE.Vector3(1.15, bc.yOff, bc.z),
      new THREE.Vector3(1.52, 0.0, bc.z),
      new THREE.Vector3(1.15, -bc.yOff, bc.z),
      new THREE.Vector3(0.0, -bc.yOff, bc.z),
      new THREE.Vector3(-1.65, -bc.yOff, bc.z),
      new THREE.Vector3(-2.60, -bc.yOff, bc.z * 0.4),
    ]);
    const tGeo = new THREE.TubeGeometry(curve, 64, 0.078, 12, false);
    const tMesh = new THREE.Mesh(tGeo, copperMat);
    root.add(tMesh);

    const hs = createParticleStream({
      curve,
      count: 18,
      speed: 0.34,
      radius: 0.042,
      colorStart: tempToColor(360, 280, 370),
      colorEnd: tempToColor(315, 280, 370),
      radialSpread: 0.015,
    });
    root.add(hs.mesh);
    hotStreams.push(hs);
  }

  // Gövde tarafı soğuk akış yolu: alt ağızdan girer, 4 perde arasından zikzak yaparak üst ağza çıkar
  const coldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.25, -1.75, 0),
    new THREE.Vector3(-1.25, -0.65, 0.15),
    new THREE.Vector3(-0.70, 0.55, 0.22),
    new THREE.Vector3(-0.05, -0.58, -0.22),
    new THREE.Vector3(0.60, 0.58, 0.22),
    new THREE.Vector3(1.10, 0.72, 0),
    new THREE.Vector3(1.10, 1.75, 0),
  ]);

  const coldStream = createParticleStream({
    curve: coldCurve,
    count: 38,
    speed: 0.34,
    radius: 0.055,
    colorStart: tempToColor(288, 280, 370),
    colorEnd: tempToColor(325, 280, 370),
    radialSpread: 0.08,
  });
  root.add(coldStream.mesh);

  stage.onTick((dt) => {
    hotStreams.forEach((s) => s.update(dt));
    coldStream.update(dt);
  });

  return {
    setParams({ Th_in, Th_out, Tc_in, Tc_out, mh, mc }) {
      const ch1 = tempToColor(Th_in, 280, 375);
      const ch2 = tempToColor(Th_out, 280, 375);
      const hSpd = THREE.MathUtils.clamp(0.18 + mh * 0.06, 0.15, 0.75);
      hotStreams.forEach((s) => {
        s.setColors(ch1, ch2);
        s.setSpeed(hSpd);
      });
      coldStream.setColors(tempToColor(Tc_in, 280, 375), tempToColor(Tc_out, 280, 375));
      coldStream.setSpeed(THREE.MathUtils.clamp(0.18 + mc * 0.06, 0.15, 0.75));
    },
    dispose() {
      hotStreams.forEach((s) => s.dispose());
      coldStream.dispose();
    },
  };
}
