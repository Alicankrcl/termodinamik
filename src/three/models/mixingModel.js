import * as THREE from 'three';
import { tempToColor } from '../particles.js';
import {
  addAxialShell,
  addBoltedFlange,
  makeAccentMaterial,
  makeCopperMaterial,
  makeDarkSteelMaterial,
  makeShellMaterial,
  makeWireMaterial,
} from './materials.js';

/**
 * 4.3.4a Karışma odası endüstriyel kesit modeli:
 * Redüksiyonlu geniş karışma tamburu, 3 cıvatalı flanş, delikli sparger enjeksiyon başlığı
 * ve sarmal statik karıştırıcı kanatçıkları.
 */
export function buildMixingModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const shellMat = makeShellMaterial();
  const steelMat = makeDarkSteelMaterial();
  const copperMat = makeCopperMaterial();

  // Sıcak giriş borusu (-2.35..-1.25), redüksiyon, ana tambur (-0.85..+1.05), redüksiyon, çıkış (+1.45..+2.35)
  addAxialShell(root, 0.40, 0.40, 1.1, -1.80, 24);
  addAxialShell(root, 0.40, 0.66, 0.4, -1.05, 28);
  addAxialShell(root, 0.66, 0.66, 1.9, 0.10, 32);
  addAxialShell(root, 0.66, 0.44, 0.4, 1.25, 28);
  addAxialShell(root, 0.44, 0.44, 0.9, 1.90, 24);

  addBoltedFlange(root, [-2.35, 0, 0], 0.40, 0.56, 8, 'x');
  addBoltedFlange(root, [2.35, 0, 0], 0.44, 0.60, 8, 'x');

  // Alt soğuk branş borusu (x=-0.35, y=-1.95..-0.66) + eyer flanşı
  const riserGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.29, 24, 1, true);
  const riser = new THREE.Mesh(riserGeo, shellMat);
  riser.position.set(-0.35, -1.305, 0);
  const riserWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(riserGeo),
    makeWireMaterial(0x7c63d6, 0.28)
  );
  riserWire.position.copy(riser.position);
  root.add(riser, riserWire);
  addBoltedFlange(root, [-0.35, -1.95, 0], 0.32, 0.46, 8, 'y');
  addBoltedFlange(root, [-0.35, -0.68, 0], 0.32, 0.46, 8, 'y');

  // İç sparger enjeksiyon başlığı (tambura uzanan delikli dağıtıcı)
  const sparger = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.68, 18), copperMat);
  sparger.position.set(-0.35, -0.34, 0);
  root.add(sparger);
  for (const ry of [-0.45, -0.25, -0.08]) {
    const difRing = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.025, 8, 20), steelMat);
    difRing.rotation.x = Math.PI / 2;
    difRing.position.set(-0.35, ry, 0);
    root.add(difRing);
  }

  // Statik karıştırıcı kanatçıkları (x = 0.22, 0.55, 0.88)
  const vaneMat = makeAccentMaterial(0x8b6cf0);
  const vaneAngles = [0.65, -0.65, 0.65];
  [0.22, 0.55, 0.88].forEach((vx, idx) => {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.02, 0.045), vaneMat);
    vane.position.set(vx, 0, 0);
    vane.rotation.x = idx * (Math.PI / 3);
    vane.rotation.y = vaneAngles[idx];
    root.add(vane);
  });

  // --- SICAK VE SOĞUK KARIŞIM PARÇACIKLARI ---
  const hotCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 0.08, 0),
    new THREE.Vector3(-0.65, 0.14, 0.12),
    new THREE.Vector3(0.25, 0.22, -0.18),
    new THREE.Vector3(0.85, -0.15, 0.16),
    new THREE.Vector3(1.50, 0.0, 0),
    new THREE.Vector3(2.35, 0.0, 0),
  ]);
  const coldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.35, -1.95, 0),
    new THREE.Vector3(-0.35, -0.45, 0),
    new THREE.Vector3(-0.10, -0.10, 0.16),
    new THREE.Vector3(0.45, -0.22, -0.16),
    new THREE.Vector3(0.95, 0.12, 0.12),
    new THREE.Vector3(1.50, 0.0, 0),
    new THREE.Vector3(2.35, 0.0, 0),
  ]);

  const countPerStream = 28;
  const pGeo = new THREE.SphereGeometry(0.052, 8, 6);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const hotMesh = new THREE.InstancedMesh(pGeo, pMat, countPerStream);
  const coldMesh = new THREE.InstancedMesh(pGeo, pMat, countPerStream);
  hotMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  coldMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(hotMesh, coldMesh);

  const makeOffsets = (n) =>
    Array.from({ length: n }, (_, i) => ({
      t: i / n,
      ang: (i * 2.39996) % (Math.PI * 2),
      rFrac: ((i * 5) % 9) / 9,
    }));
  const hotOff = makeOffsets(countPerStream);
  const coldOff = makeOffsets(countPerStream);

  let hotActive = countPerStream;
  let coldActive = countPerStream;
  let cHot = tempToColor(353, 280, 370);
  let cCold = tempToColor(288, 280, 370);
  let cMix = tempToColor(315, 280, 370);

  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();
  const col = new THREE.Color();

  function stepMesh(mesh, curve, offs, activeCount, startColor, mixAt, dt) {
    for (let i = 0; i < offs.length; i++) {
      const o = offs[i];
      o.t = (o.t + dt * 0.36) % 1;
      if (i >= activeCount) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -100, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      curve.getPointAt(o.t, pos);
      const r = o.rFrac * 0.11;
      dummy.position.set(pos.x, pos.y + Math.cos(o.ang) * r, pos.z + Math.sin(o.ang) * r);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      const blend = THREE.MathUtils.smoothstep(o.t, mixAt, mixAt + 0.35);
      col.lerpColors(startColor, cMix, blend);
      mesh.setColorAt(i, col);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  stage.onTick((dt) => {
    stepMesh(hotMesh, hotCurve, hotOff, hotActive, cHot, 0.36, dt);
    stepMesh(coldMesh, coldCurve, coldOff, coldActive, cCold, 0.32, dt);
  });

  return {
    setParams({ m1, T1, m2, T2, T3 }) {
      const mSum = Math.max(m1 + m2, 0.1);
      cHot = tempToColor(T1, 280, 370);
      cCold = tempToColor(T2, 280, 370);
      cMix = tempToColor(T3, 280, 370);
      hotActive = Math.max(5, Math.round(countPerStream * THREE.MathUtils.clamp((m1 / mSum) * 1.4, 0.25, 1)));
      coldActive = Math.max(5, Math.round(countPerStream * THREE.MathUtils.clamp((m2 / mSum) * 1.4, 0.25, 1)));
    },
    dispose() {
      pGeo.dispose();
      pMat.dispose();
    },
  };
}
