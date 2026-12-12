import * as THREE from 'three';
import { tempToColor } from '../particles.js';
import { addFlangeRing, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.1 Lüle (daralan) ve Yayıcı (genişleyen) modeli.
 * Parçacıklar x konumundaki tam yarıçap profili içinde kalarak daralır/genişler.
 */
export function buildNozzleModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const profile = [
    new THREE.Vector2(0.80, -1.6),
    new THREE.Vector2(0.73, -1.1),
    new THREE.Vector2(0.51, 0.0),
    new THREE.Vector2(0.32, 1.1),
    new THREE.Vector2(0.28, 1.6),
  ];

  const latheGeo = new THREE.LatheGeometry(profile, 32);
  latheGeo.rotateZ(-Math.PI / 2);

  const bodyGroup = new THREE.Group();
  bodyGroup.add(new THREE.Mesh(latheGeo, makeShellMaterial()));
  bodyGroup.add(
    new THREE.LineSegments(new THREE.WireframeGeometry(latheGeo), makeWireMaterial(0x7c63d6, 0.34))
  );
  addFlangeRing(bodyGroup, -1.6, 0.80);
  addFlangeRing(bodyGroup, 1.6, 0.28);
  root.add(bodyGroup);

  // Özel parçacık bulutu: x boyunca yerel yarıçapın içinde hareket eder
  const count = 48;
  const pGeo = new THREE.SphereGeometry(0.05, 8, 6);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pMesh = new THREE.InstancedMesh(pGeo, pMat, count);
  pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  root.add(pMesh);

  const particles = [];
  for (let i = 0; i < count; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const frac = 0.22 + 0.65 * (((i * 7) % 13) / 13);
    particles.push({ t: i / count, angle, frac });
  }

  let diffuserMode = false;
  let speedScale = 0.45;
  let c1 = tempToColor(470, 270, 620);
  let c2 = tempToColor(430, 270, 620);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  function radiusAtX(x) {
    // [-1.6, 1.6] içinde konik iç yarıçap
    const u = THREE.MathUtils.clamp((x + 1.6) / 3.2, 0, 1);
    const r = diffuserMode ? 0.28 + u * (0.80 - 0.28) : 0.80 - u * (0.80 - 0.28);
    return Math.max(0.18, r - 0.08);
  }

  stage.onTick((dt) => {
    const targetRot = diffuserMode ? Math.PI : 0;
    bodyGroup.rotation.y += (targetRot - bodyGroup.rotation.y) * Math.min(1, dt * 8);

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      // Boğaza doğru akış biraz hızlanır (lüle) veya yavaşlar (yayıcı)
      const localBoost = diffuserMode ? 1.35 - 0.65 * p.t : 0.7 + 0.75 * p.t;
      p.t = (p.t + dt * speedScale * localBoost) % 1;

      const x = -2.2 + p.t * 4.4;
      const rMax = radiusAtX(x);
      const r = rMax * p.frac;
      dummy.position.set(x, Math.cos(p.angle) * r, Math.sin(p.angle) * r);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pMesh.setMatrixAt(i, dummy.matrix);

      cTmp.lerpColors(c1, c2, p.t);
      pMesh.setColorAt(i, cTmp);
    }
    pMesh.instanceMatrix.needsUpdate = true;
    if (pMesh.instanceColor) pMesh.instanceColor.needsUpdate = true;
  });

  return {
    setMode({ isDiffuser, T1, T2, avgSpeed }) {
      diffuserMode = isDiffuser;
      c1 = tempToColor(T1, 270, 620);
      c2 = tempToColor(T2, 270, 620);
      speedScale = THREE.MathUtils.clamp(avgSpeed / 300, 0.18, 1.05);
    },
    dispose() {
      pGeo.dispose();
      pMat.dispose();
    },
  };
}
