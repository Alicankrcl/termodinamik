import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addDashedBox, addFlangeRing, makeMetalMaterial, makeShellMaterial } from './materials.js';

/**
 * 4.2 Çok girişli sürekli akış kontrol hacmi (giriş/çıkış ağızları ve mil işi çarkı).
 */
export function buildSteadyFlowModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  addDashedBox(root, 2.4, 1.7, 1.5, 0xb9a6ff);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.68, 1.48), makeShellMaterial());
  root.add(shell);

  // Sol 2 giriş ve sağ 1 çıkış boru ağızları (x=±1.2 sınırlarına oturur)
  const pipeMat = makeShellMaterial();
  for (const py of [0.4, -0.45]) {
    const inP = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 1.3, 18, 1, true), pipeMat);
    inP.rotation.z = Math.PI / 2;
    inP.position.set(-1.85, py, 0);
    root.add(inP);
    const fl = addFlangeRing(root, -1.2, 0.2, 0.022);
    fl.position.y = py;
  }
  const outP = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.3, 18, 1, true), pipeMat);
  outP.rotation.z = Math.PI / 2;
  outP.position.set(1.85, 0, 0);
  root.add(outP);
  addFlangeRing(root, 1.2, 0.24, 0.024);

  const metal = makeMetalMaterial(0xf0b45a);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.35, 16), metal);
  shaft.position.set(0, 0.58, 0);
  root.add(shaft);

  const rotor = new THREE.Group();
  rotor.position.set(0, 0.08, 0);
  for (let i = 0; i < 6; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.03), metal);
    blade.rotation.y = (i * Math.PI) / 3;
    rotor.add(blade);
  }
  root.add(rotor);

  const curve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.5, 0.4, 0),
    new THREE.Vector3(-0.8, 0.2, 0),
    new THREE.Vector3(0.4, 0.05, 0),
    new THREE.Vector3(2.5, 0, 0),
  ]);
  const curve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.5, -0.45, 0),
    new THREE.Vector3(-0.8, -0.22, 0),
    new THREE.Vector3(0.4, -0.05, 0),
    new THREE.Vector3(2.5, 0, 0),
  ]);

  const s1 = createParticleStream({
    curve: curve1,
    count: 26,
    speed: 0.42,
    colorStart: tempToColor(540),
    colorEnd: tempToColor(400),
    radialSpread: 0.07,
  });
  const s2 = createParticleStream({
    curve: curve2,
    count: 26,
    speed: 0.36,
    colorStart: tempToColor(290),
    colorEnd: tempToColor(400),
    radialSpread: 0.07,
  });
  root.add(s1.mesh, s2.mesh);

  let rotorOmega = 2.4;

  stage.onTick((dt) => {
    rotor.rotation.y += dt * rotorOmega;
    s1.update(dt);
    s2.update(dt);
  });

  return {
    setSpeed(mult) {
      rotorOmega = 2.4 * mult;
      s1.setSpeed(0.42 * mult);
      s2.setSpeed(0.36 * mult);
    },
    dispose() {
      s1.dispose();
      s2.dispose();
    },
  };
}
