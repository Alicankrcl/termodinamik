import * as THREE from 'three';
import { tempToColor } from '../particles.js';
import {
  addAxialShell,
  addBoltedFlange,
  makeAccentMaterial,
  makeCeramicMaterial,
  makeCopperMaterial,
  makeDarkSteelMaterial,
  makeMetalMaterial,
  makeShellMaterial,
  makeWireMaterial,
} from './materials.js';

/**
 * 4.3.3 Kısılma vanası endüstriyel kesit modeli:
 * - Vana modu: Şişkin küresel gövde (LatheGeometry), cıvatalı flanşlar, iç bölme + bronz oturma halkası,
 *   konik iğne vana, üst kapak (bonnet), salmastra somunu ve 4 kollu volan.
 * - Gözenekli tapa modu: Flanşlı kartuş içinde 96 adet sinterlenmiş seramik küre (InstancedMesh).
 */
export function buildThrottlingModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const shellMat = makeShellMaterial();
  const steelMat = makeDarkSteelMaterial();
  const copperMat = makeCopperMaterial();
  const metalMat = makeMetalMaterial(0xc2b8ec);

  // Ortak giriş/çıkış boruları ve cıvatalı flanşlar
  addAxialShell(root, 0.44, 0.44, 1.45, -1.625, 28);
  addAxialShell(root, 0.44, 0.44, 1.45, 1.625, 28);
  addBoltedFlange(root, [-2.35, 0, 0], 0.44, 0.60, 8, 'x');
  addBoltedFlange(root, [-0.90, 0, 0], 0.44, 0.60, 8, 'x');
  addBoltedFlange(root, [0.90, 0, 0], 0.44, 0.60, 8, 'x');
  addBoltedFlange(root, [2.35, 0, 0], 0.44, 0.60, 8, 'x');

  // --- KÜRESEL VANA GRUBU ---
  const valveGroup = new THREE.Group();
  root.add(valveGroup);

  const globeProfile = [
    new THREE.Vector2(0.44, -0.90),
    new THREE.Vector2(0.62, -0.68),
    new THREE.Vector2(0.84, -0.32),
    new THREE.Vector2(0.88, 0.0),
    new THREE.Vector2(0.84, 0.32),
    new THREE.Vector2(0.62, 0.68),
    new THREE.Vector2(0.44, 0.90),
  ];
  const globeGeo = new THREE.LatheGeometry(globeProfile, 32);
  globeGeo.rotateZ(-Math.PI / 2);
  valveGroup.add(new THREE.Mesh(globeGeo, shellMat));
  valveGroup.add(
    new THREE.LineSegments(new THREE.WireframeGeometry(globeGeo), makeWireMaterial(0x7c63d6, 0.28))
  );

  // İç yatay bölme plakası ve işlenmiş bronz oturma halkası (seat ring, delik R=0.22)
  const seatY = -0.10;
  const partShape = new THREE.Shape();
  partShape.absarc(0, 0, 0.78, 0, Math.PI * 2, false);
  const boreHole = new THREE.Path();
  boreHole.absarc(0, 0, 0.22, 0, Math.PI * 2, true);
  partShape.holes.push(boreHole);

  const partGeo = new THREE.ExtrudeGeometry(partShape, { depth: 0.07, bevelEnabled: false, curveSegments: 24 });
  partGeo.rotateX(Math.PI / 2);
  const partition = new THREE.Mesh(partGeo, steelMat);
  partition.position.set(0, seatY, 0);
  valveGroup.add(partition);

  const seatRing = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.042, 12, 28), copperMat);
  seatRing.rotation.x = Math.PI / 2;
  seatRing.position.set(0, seatY + 0.015, 0);
  valveGroup.add(seatRing);

  // Üst kapak boynu (bonnet) + cıvatalı kapak flanşı + salmastra somunu
  const bonnetGeo = new THREE.CylinderGeometry(0.30, 0.34, 0.62, 24, 1, true);
  const bonnet = new THREE.Mesh(bonnetGeo, shellMat);
  bonnet.position.set(0, 1.03, 0);
  const bonnetWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(bonnetGeo),
    makeWireMaterial(0x7c63d6, 0.3)
  );
  bonnetWire.position.copy(bonnet.position);
  valveGroup.add(bonnet, bonnetWire);
  addBoltedFlange(valveGroup, [0, 0.78, 0], 0.32, 0.48, 6, 'y');

  const glandNut = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.14, 6), steelMat);
  glandNut.position.set(0, 1.38, 0);
  valveGroup.add(glandNut);

  // Hareketli mil + konik kısılma iğnesi + 4 kollu volan
  const movingAssembly = new THREE.Group();
  valveGroup.add(movingAssembly);

  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 0.34, 24), copperMat);
  needle.position.set(0, 0.17, 0);
  movingAssembly.add(needle);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.42, 16), metalMat);
  stem.position.set(0, 1.02, 0);
  movingAssembly.add(stem);

  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0, 1.72, 0);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.042, 12, 28), makeAccentMaterial(0xf0b45a));
  rim.rotation.x = Math.PI / 2;
  wheelGroup.add(rim);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 10), metalMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = (i * Math.PI) / 4;
    wheelGroup.add(spoke);
  }
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.09, 12), steelMat);
  wheelGroup.add(hubCap);
  movingAssembly.add(wheelGroup);

  // --- GÖZENİKLİ TAPA KARTUŞU GRUBU ---
  const plugGroup = new THREE.Group();
  plugGroup.visible = false;
  root.add(plugGroup);

  addAxialShell(plugGroup, 0.48, 0.48, 1.8, 0, 28);
  for (const px of [-0.52, 0.52]) {
    const ret = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 10, 24), steelMat);
    ret.rotation.y = Math.PI / 2;
    ret.position.x = px;
    plugGroup.add(ret);
  }

  // 96 adet sinterlenmiş seramik küre
  const spheres = [];
  for (let ix = -3; ix <= 3; ix++) {
    for (let iy = -2; iy <= 2; iy++) {
      for (let iz = -2; iz <= 2; iz++) {
        const y = iy * 0.145 + (ix % 2 ? 0.04 : -0.04);
        const z = iz * 0.145 + (iy % 2 ? 0.03 : -0.03);
        if (Math.hypot(y, z) <= 0.37) {
          spheres.push([ix * 0.135, y, z]);
        }
      }
    }
  }
  const beadGeo = new THREE.SphereGeometry(0.078, 10, 8);
  const beadMesh = new THREE.InstancedMesh(beadGeo, makeCeramicMaterial(), spheres.length);
  const dummy = new THREE.Object3D();
  spheres.forEach(([x, y, z], idx) => {
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    beadMesh.setMatrixAt(idx, dummy.matrix);
  });
  beadMesh.instanceMatrix.needsUpdate = true;
  plugGroup.add(beadMesh);

  // --- AKIŞ PARÇACIKLARI (S-akış veya gözenekli sızma) ---
  const pCount = 46;
  const pGeo = new THREE.SphereGeometry(0.048, 8, 6);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pMesh = new THREE.InstancedMesh(pGeo, pMat, pCount);
  pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(pMesh);

  const offsets = Array.from({ length: pCount }, (_, i) => ({
    t: i / pCount,
    ang: (i * 2.39996) % (Math.PI * 2),
    rFrac: ((i * 5) % 9) / 9,
  }));

  let isPlugMode = false;
  let gapLift = 0.22;
  let c1 = tempToColor(300, 240, 360);
  let c2 = tempToColor(300, 240, 360);
  let flowCurve = buildValveCurve(-0.18);
  const tmpPos = new THREE.Vector3();
  const tmpCol = new THREE.Color();

  function buildValveCurve(dipY) {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, -0.05, 0),
      new THREE.Vector3(-0.75, -0.26, 0),
      new THREE.Vector3(0.0, dipY, 0),
      new THREE.Vector3(0.45, 0.14, 0),
      new THREE.Vector3(1.15, 0.04, 0),
      new THREE.Vector3(2.35, 0.0, 0),
    ]);
  }

  stage.onTick((dt) => {
    for (let i = 0; i < pCount; i++) {
      const o = offsets[i];
      // Çıkışta özgül hacim arttığı için hızlanmayı göster
      const boost = o.t > 0.5 ? 1.25 : 0.8;
      o.t = (o.t + dt * 0.34 * boost) % 1;
      flowCurve.getPointAt(o.t, tmpPos);
      const spread = isPlugMode ? 0.24 : o.t > 0.42 && o.t < 0.60 ? 0.09 : 0.20;
      const r = o.rFrac * spread;
      dummy.position.set(tmpPos.x, tmpPos.y + Math.cos(o.ang) * r, tmpPos.z + Math.sin(o.ang) * r);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pMesh.setMatrixAt(i, dummy.matrix);

      tmpCol.lerpColors(c1, c2, o.t);
      pMesh.setColorAt(i, tmpCol);
    }
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
  });

  return {
    setParams({ pressureRatio, isPlug = false, T1 = 300, T2 = 300 }) {
      isPlugMode = isPlug;
      valveGroup.visible = !isPlug;
      plugGroup.visible = isPlug;

      const closeAmount = THREE.MathUtils.clamp((pressureRatio - 1) / 8, 0.15, 0.85);
      gapLift = 0.28 - closeAmount * 0.22; // oturma halkası üstünde temiz açıklık
      movingAssembly.position.y = seatY + gapLift;
      flowCurve = isPlug
        ? new THREE.CatmullRomCurve3([
            new THREE.Vector3(-2.35, 0, 0),
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(2.35, 0, 0),
          ])
        : buildValveCurve(seatY + gapLift * 0.4);
      c1 = tempToColor(T1, 240, 360);
      c2 = tempToColor(T2, 240, 360);
    },
    dispose() {
      beadGeo.dispose();
      pGeo.dispose();
      pMat.dispose();
    },
  };
}
