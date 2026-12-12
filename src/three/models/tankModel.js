import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeAccentMaterial, makeMetalMaterial, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.4 Zamanla değişen açık sistem:
 * Tank duvarında (x=-0.40) tam flanşla biten besleme hattı, vana ve içinde biriken ısınan gaz.
 */
export function buildTankModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const TANK_X = 0.65;
  const TANK_R = 1.05;
  const WALL_X = TANK_X - TANK_R; // -0.40

  const tankGeo = new THREE.CylinderGeometry(TANK_R, TANK_R, 2.2, 30);
  const tankMesh = new THREE.Mesh(tankGeo, makeShellMaterial());
  tankMesh.position.set(TANK_X, -0.1, 0);
  const tankWire = new THREE.LineSegments(
    new THREE.WireframeGeometry(tankGeo),
    makeWireMaterial(0xb9a6ff, 0.28)
  );
  tankWire.position.copy(tankMesh.position);
  root.add(tankMesh, tankWire);

  // Besleme hattı: x = -2.40'tan tam tank duvarı x = -0.40'a (uzunluk 2.0, merkez -1.40)
  addAxialShell(root, 0.18, 0.18, 2.0, -1.40, 20);
  root.children[root.children.length - 2].position.y = 0.45;
  root.children[root.children.length - 1].position.y = 0.45;

  const wallFlange = addFlangeRing(root, WALL_X, 0.20, 0.035, 0xb9a6ff);
  wallFlange.position.y = 0.45;

  const valveWheel = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.04, 10, 20),
    makeAccentMaterial(0xf0b45a)
  );
  valveWheel.rotation.x = Math.PI / 2;
  valveWheel.position.set(-1.35, 0.98, 0);
  root.add(valveWheel);

  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 0.45, 12),
    makeMetalMaterial(0xb9a6ff)
  );
  valveStem.position.set(-1.35, 0.74, 0);
  root.add(valveStem);

  // Tank içi dolan gaz hacmi (opacity + renk T_tank'a gider)
  const fillMat = new THREE.MeshStandardMaterial({
    color: 0xf0b45a,
    transparent: true,
    opacity: 0.15,
    roughness: 0.5,
  });
  const fillCore = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 2.05, 24), fillMat);
  fillCore.position.copy(tankMesh.position);
  root.add(fillCore);

  const fillCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.4, 0.45, 0),
    new THREE.Vector3(-0.4, 0.45, 0),
    new THREE.Vector3(0.45, 0.25, 0),
    new THREE.Vector3(0.75, -0.55, 0.25),
    new THREE.Vector3(0.85, 0.0, -0.25),
  ]);

  const stream = createParticleStream({
    curve: fillCurve,
    count: 38,
    speed: 0.4,
    colorStart: tempToColor(300, 270, 500),
    colorEnd: tempToColor(420, 270, 500),
    radialSpread: 0.07,
  });
  root.add(stream.mesh);

  let fillFraction = 0;
  let playing = true;
  let targetTTank = 420;

  stage.onTick((dt) => {
    if (playing) {
      fillFraction = (fillFraction + dt * 0.22) % 1;
    }
    fillMat.opacity = 0.04 + fillFraction * 0.34;
    fillMat.color.copy(tempToColor(targetTTank, 270, 520));
    stream.setActiveRatio(Math.max(0.18, 1 - fillFraction * 0.75));
    stream.update(dt);
  });

  return {
    setParams({ T_line, T_tank }) {
      targetTTank = T_tank;
      stream.setColors(tempToColor(T_line, 270, 520), tempToColor(T_tank, 270, 520));
    },
    setFill(frac) {
      playing = false;
      fillFraction = THREE.MathUtils.clamp(frac, 0, 1);
    },
    playLoop() {
      playing = true;
    },
    dispose() {
      stream.dispose();
    },
  };
}
