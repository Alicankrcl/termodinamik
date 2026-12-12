import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addDashedBox, addFlangeRing, makeAccentMaterial, makeMetalMaterial, makeShellMaterial } from './materials.js';

/**
 * 4.1 Kontrol hacmi modeli:
 * Kesikli kontrol yüzeyi, boru içinde kalan sanal piston ve akışkan paketi (Pv).
 */
export function buildControlVolumeModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  addDashedBox(root, 2.2, 1.5, 1.5, 0xb9a6ff);
  const shell = new THREE.Mesh(new THREE.BoxGeometry(2.18, 1.48, 1.48), makeShellMaterial());
  root.add(shell);

  const pipeMat = makeShellMaterial();
  const inPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.8, 22, 1, true), pipeMat);
  inPipe.rotation.z = Math.PI / 2;
  inPipe.position.set(-2.0, 0, 0);
  root.add(inPipe);

  const outPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.8, 22, 1, true), pipeMat);
  outPipe.rotation.z = Math.PI / 2;
  outPipe.position.set(2.0, 0, 0);
  root.add(outPipe);

  addFlangeRing(root, -1.1, 0.32, 0.025);
  addFlangeRing(root, 1.1, 0.32, 0.025);

  // Sanal piston ve itilen akışkan paketi borunun (R=0.32) içinde kalır (R=0.25)
  const parcelMat = makeAccentMaterial(0x5fd4c4);
  const parcel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.44, 20), parcelMat);
  parcel.rotation.z = Math.PI / 2;
  root.add(parcel);

  const pistonMat = makeMetalMaterial(0xf0b45a);
  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 20), pistonMat);
  piston.rotation.z = Math.PI / 2;
  root.add(piston);

  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.85, 12), pistonMat);
  rod.rotation.z = Math.PI / 2;
  root.add(rod);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.7, 0, 0),
    new THREE.Vector3(-1.1, 0, 0),
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(1.1, 0, 0),
    new THREE.Vector3(2.8, 0, 0),
  ]);

  const stream = createParticleStream({
    curve,
    count: 36,
    speed: 0.36,
    colorStart: tempToColor(300),
    colorEnd: tempToColor(420),
    radialSpread: 0.11,
  });
  root.add(stream.mesh);

  let pressureScale = 1;
  let speedScale = 1;

  stage.onTick((dt, elapsed) => {
    const cycle = (elapsed * 0.45 * speedScale) % 1;
    const xPiston = -2.45 + cycle * 1.15;
    piston.position.set(xPiston, 0, 0);
    rod.position.set(xPiston - 0.46, 0, 0);
    parcel.position.set(xPiston + 0.28, 0, 0);
    // Basınç arttıkça eksenel itme boyunu göster (boru duvarını asla taşmaz)
    parcel.scale.set(1, 0.75 + 0.25 * THREE.MathUtils.clamp(pressureScale, 0.4, 2.0), 1);

    stream.setSpeed(0.32 * speedScale);
    stream.update(dt);
  });

  return {
    setParams({ pressureRatio = 1, flowSpeed = 1 }) {
      pressureScale = pressureRatio;
      speedScale = flowSpeed;
    },
    dispose() {
      stream.dispose();
    },
  };
}
