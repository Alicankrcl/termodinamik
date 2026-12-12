import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { addAxialShell, addFlangeRing, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.4b Gövde-boru tipi ısı değiştiricisi:
 * Kapalı uç kapaklı dış gövde + soğuk giriş/çıkış ağızları + perde plakaları + U-boru.
 */
export function buildHeatExchangerModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const shellMat = makeShellMaterial();
  addAxialShell(root, 0.95, 0.95, 3.8, 0, 28);
  addFlangeRing(root, -1.9, 0.95);
  addFlangeRing(root, 1.9, 0.95);

  // Sol/sağ uç kapaklar (gövde içi kapalı hacim)
  const capGeo = new THREE.CircleGeometry(0.95, 28);
  const leftCap = new THREE.Mesh(capGeo, shellMat);
  leftCap.rotation.y = Math.PI / 2;
  leftCap.position.x = -1.9;
  const rightCap = new THREE.Mesh(capGeo, shellMat);
  rightCap.rotation.y = Math.PI / 2;
  rightCap.position.x = 1.9;
  root.add(leftCap, rightCap);

  // İç perde plakaları (baffle)
  const baffleGeo = new THREE.CircleGeometry(0.88, 22, 0, Math.PI * 1.25);
  const b1 = new THREE.Mesh(baffleGeo, shellMat);
  b1.rotation.y = Math.PI / 2;
  b1.position.set(-0.5, 0, 0);
  const b2 = new THREE.Mesh(baffleGeo, shellMat);
  b2.rotation.y = Math.PI / 2;
  b2.rotation.z = Math.PI;
  b2.position.set(0.5, 0, 0);
  root.add(b1, b2);

  // Gövde soğuk giriş (-1.3, -1.25) ve çıkış (+1.3, +1.25) boru ağızları
  const nozzleGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.65, 20, 1, true);
  const nIn = new THREE.Mesh(nozzleGeo, shellMat);
  nIn.position.set(-1.3, -1.25, 0);
  const nOut = new THREE.Mesh(nozzleGeo, shellMat);
  nOut.position.set(1.3, 1.25, 0);
  root.add(nIn, nOut);

  // İç U-serpantin boru (sol kapaktan girip döner, sol kapaktan çıkar)
  const tubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.35, 0.34, 0),
    new THREE.Vector3(-0.6, 0.34, 0),
    new THREE.Vector3(1.15, 0.34, 0),
    new THREE.Vector3(1.45, 0.0, 0),
    new THREE.Vector3(1.15, -0.34, 0),
    new THREE.Vector3(-0.6, -0.34, 0),
    new THREE.Vector3(-2.35, -0.34, 0),
  ]);
  const tubeGeo = new THREE.TubeGeometry(tubeCurve, 64, 0.13, 14, false);
  const tubeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0b45a,
    transparent: true,
    opacity: 0.34,
    roughness: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  root.add(new THREE.Mesh(tubeGeo, tubeMat));

  // Dış gövde soğuk akış yolu (alt ağızdan girip perdeler arasından üst ağza)
  const coldCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.3, -1.55, 0),
    new THREE.Vector3(-1.3, -0.65, 0),
    new THREE.Vector3(-0.5, 0.45, 0.32),
    new THREE.Vector3(0.5, -0.45, -0.32),
    new THREE.Vector3(1.3, 0.65, 0),
    new THREE.Vector3(1.3, 1.55, 0),
  ]);

  const hotStream = createParticleStream({
    curve: tubeCurve,
    count: 40,
    speed: 0.32,
    radius: 0.05,
    colorStart: tempToColor(360, 280, 370),
    colorEnd: tempToColor(315, 280, 370),
    radialSpread: 0.035,
  });

  const coldStream = createParticleStream({
    curve: coldCurve,
    count: 34,
    speed: 0.34,
    radius: 0.055,
    colorStart: tempToColor(288, 280, 370),
    colorEnd: tempToColor(325, 280, 370),
    radialSpread: 0.08,
  });

  root.add(hotStream.mesh, coldStream.mesh);

  stage.onTick((dt) => {
    hotStream.update(dt);
    coldStream.update(dt);
  });

  return {
    setParams({ Th_in, Th_out, Tc_in, Tc_out, mh, mc }) {
      hotStream.setColors(tempToColor(Th_in, 280, 375), tempToColor(Th_out, 280, 375));
      coldStream.setColors(tempToColor(Tc_in, 280, 375), tempToColor(Tc_out, 280, 375));
      hotStream.setSpeed(THREE.MathUtils.clamp(0.18 + mh * 0.06, 0.15, 0.75));
      coldStream.setSpeed(THREE.MathUtils.clamp(0.18 + mc * 0.06, 0.15, 0.75));
    },
    dispose() {
      hotStream.dispose();
      coldStream.dispose();
    },
  };
}
