import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.4a Karışma odası modeli: Ana boruya dik alttan temiz bağlanan T-kolu.
 */
export function buildMixingModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  addAxialShell(root, 0.45, 0.45, 4.8, 0, 26);
  addFlangeRing(root, -2.4, 0.45);
  addFlangeRing(root, 2.4, 0.45);

  // Alt soğuk branşı: y = -0.45 (ana boru altı) ile y = -1.85 arası (uzunluk 1.40, merkez -1.15)
  const branchGeo = new THREE.CylinderGeometry(0.34, 0.34, 1.4, 22, 1, true);
  const branchMesh = new THREE.Mesh(branchGeo, makeShellMaterial());
  branchMesh.position.set(-0.4, -1.15, 0);
  const branchWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(branchGeo),
    makeWireMaterial(0x7c63d6, 0.25)
  );
  branchWire.position.copy(branchMesh.position);
  root.add(branchMesh, branchWire);

  const jointRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.35, 0.03, 10, 24),
    makeShellMaterial()
  );
  jointRing.rotation.x = Math.PI / 2;
  jointRing.position.set(-0.4, -0.45, 0);
  root.add(jointRing);

  const hotCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, 0.06, 0),
    new THREE.Vector3(-0.4, 0.06, 0),
    new THREE.Vector3(0.7, 0.02, 0),
    new THREE.Vector3(2.4, 0, 0),
  ]);
  const coldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.4, -1.85, 0),
    new THREE.Vector3(-0.4, -0.45, 0),
    new THREE.Vector3(0.35, -0.06, 0),
    new THREE.Vector3(2.4, 0, 0),
  ]);

  const hotStream = createParticleStream({
    curve: hotCurve,
    count: 28,
    speed: 0.4,
    colorStart: tempToColor(353, 280, 365),
    colorEnd: tempToColor(315, 280, 365),
    radialSpread: 0.09,
  });
  const coldStream = createParticleStream({
    curve: coldCurve,
    count: 28,
    speed: 0.4,
    colorStart: tempToColor(288, 280, 365),
    colorEnd: tempToColor(315, 280, 365),
    radialSpread: 0.09,
  });
  root.add(hotStream.mesh, coldStream.mesh);

  stage.onTick((dt) => {
    hotStream.update(dt);
    coldStream.update(dt);
  });

  return {
    setParams({ m1, T1, m2, T2, T3 }) {
      const mSum = Math.max(m1 + m2, 0.1);
      hotStream.setColors(tempToColor(T1, 280, 370), tempToColor(T3, 280, 370));
      coldStream.setColors(tempToColor(T2, 280, 370), tempToColor(T3, 280, 370));
      hotStream.setActiveRatio(m1 / mSum);
      coldStream.setActiveRatio(m2 / mSum);
    },
    dispose() {
      hotStream.dispose();
      coldStream.dispose();
    },
  };
}
