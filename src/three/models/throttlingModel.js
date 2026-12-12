import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeAccentMaterial, makeMetalMaterial, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.3 Kısılma vanası modeli: Boru + vana kapağı yuvası (bonnet) + disk / gözenekli tapa.
 */
export function buildThrottlingModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  addAxialShell(root, 0.52, 0.52, 4.6, 0, 28);
  addFlangeRing(root, -2.3, 0.52);
  addFlangeRing(root, 2.3, 0.52);

  // Vana kapağı (bonnet): diskin yukarı çekilince içinde kaldığı dikey yuva
  const bonnetGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.56, 20, 1, true);
  const bonnetMesh = new THREE.Mesh(bonnetGeo, makeShellMaterial());
  bonnetMesh.position.set(0, 0.78, 0);
  const bonnetWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(bonnetGeo),
    makeWireMaterial(0x7c63d6, 0.28)
  );
  bonnetWire.position.copy(bonnetMesh.position);
  root.add(bonnetMesh, bonnetWire);

  const metal = makeMetalMaterial(0xb9a6ff);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.85, 14), metal);
  stem.position.set(0, 0.92, 0);
  root.add(stem);

  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 10, 24), makeAccentMaterial(0xf0b45a));
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, 1.35, 0);
  root.add(wheel);

  // Vana sürgüsü (disk R=0.38 boru içinde veya üst yuvada kalır)
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.09, 24), makeAccentMaterial(0xf0b45a));
  disk.rotation.z = Math.PI / 2;
  disk.position.set(0, 0.14, 0);
  root.add(disk);

  // Gözenekli tapa
  const plugMat = new THREE.MeshStandardMaterial({
    color: 0x8b6cf0,
    roughness: 0.9,
    wireframe: true,
  });
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.52, 16), plugMat);
  plug.rotation.z = Math.PI / 2;
  plug.visible = false;
  root.add(plug);

  function buildValveCurve(dipY) {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.3, 0, 0),
      new THREE.Vector3(-0.65, -0.06, 0),
      new THREE.Vector3(0, dipY, 0),
      new THREE.Vector3(0.65, -0.06, 0),
      new THREE.Vector3(2.3, 0, 0),
    ]);
  }

  const stream = createParticleStream({
    curve: buildValveCurve(-0.28),
    count: 42,
    speed: 0.35,
    colorStart: tempToColor(300),
    colorEnd: tempToColor(300),
    radialSpread: 0.12,
  });
  root.add(stream.mesh);

  stage.onTick((dt) => {
    stream.update(dt);
  });

  return {
    setParams({ pressureRatio, isPlug = false, T1 = 300, T2 = 300 }) {
      disk.visible = !isPlug;
      stem.visible = !isPlug;
      wheel.visible = !isPlug;
      bonnetMesh.visible = !isPlug;
      bonnetWire.visible = !isPlug;
      plug.visible = isPlug;

      const closeAmount = THREE.MathUtils.clamp((pressureRatio - 1) / 8, 0.15, 0.85);
      // closeAmount yüksekse disk aşağı iner (-0.02..+0.40) ve akış alttan sıyrılır
      const diskY = 0.42 - closeAmount * 0.40;
      disk.position.y = diskY;
      stem.position.y = diskY + 0.65;
      wheel.position.y = diskY + 1.08;
      stream.setCurve(buildValveCurve(isPlug ? 0 : -0.18 - closeAmount * 0.16));
      stream.setColors(tempToColor(T1, 240, 360), tempToColor(T2, 240, 360));
    },
    dispose() {
      stream.dispose();
    },
  };
}
