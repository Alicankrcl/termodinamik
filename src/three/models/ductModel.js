import * as THREE from 'three';
import { createParticleStream, tempToColor } from '../particles.js';
import { makeMetalMaterial, makeShellMaterial, makeWireMaterial } from './materials.js';

/**
 * 4.3.5 Boru ve Kanal akışı modeli:
 * İki ucu açık 4 duvarlı dikdörtgen kanal, elektrik ısıtma sargısı ve sınırı kesen kablo uçları.
 */
export function buildDuctModel(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);

  const L = 4.4;
  const H = 1.25;
  const wallMat = makeShellMaterial();

  // Uçları açık 4 duvar (üst, alt, ön, arka)
  const hPanel = new THREE.BoxGeometry(L, 0.03, H);
  const vPanel = new THREE.BoxGeometry(L, H, 0.03);
  const topW = new THREE.Mesh(hPanel, wallMat);
  topW.position.y = H / 2;
  const botW = new THREE.Mesh(hPanel, wallMat);
  botW.position.y = -H / 2;
  const frontW = new THREE.Mesh(vPanel, wallMat);
  frontW.position.z = H / 2;
  const backW = new THREE.Mesh(vPanel, wallMat);
  backW.position.z = -H / 2;
  root.add(topW, botW, frontW, backW);

  const edgeBox = new THREE.BoxGeometry(L, H, H);
  root.add(
    new THREE.LineSegments(new THREE.EdgesGeometry(edgeBox), makeWireMaterial(0xb9a6ff, 0.65))
  );
  edgeBox.dispose();

  // Elektrikli ısıtma rezistans sargısı + kontrol yüzeyinden çıkan W_e kablo uçları
  const coilPts = [];
  for (let i = 0; i <= 48; i++) {
    const t = i / 48;
    const x = -0.65 + t * 1.3;
    const ang = t * Math.PI * 10;
    coilPts.push(new THREE.Vector3(x, Math.cos(ang) * 0.34, Math.sin(ang) * 0.34));
  }
  const coilCurve = new THREE.CatmullRomCurve3(coilPts);
  const coilGeo = new THREE.TubeGeometry(coilCurve, 80, 0.04, 10, false);
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xf0b45a,
    emissive: 0xf0852a,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  root.add(new THREE.Mesh(coilGeo, coilMat));

  const leadMat = makeMetalMaterial(0xf0b45a);
  for (const lx of [-0.65, 0.65]) {
    const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 10), leadMat);
    lead.position.set(lx, 0.68, 0);
    root.add(lead);
  }

  const streamCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.5, 0, 0),
    new THREE.Vector3(-0.7, 0, 0),
    new THREE.Vector3(0.7, 0, 0),
    new THREE.Vector3(2.5, 0, 0),
  ]);

  const stream = createParticleStream({
    curve: streamCurve,
    count: 42,
    speed: 0.4,
    colorStart: tempToColor(290, 275, 360),
    colorEnd: tempToColor(315, 275, 360),
    radialSpread: 0.24,
  });
  root.add(stream.mesh);

  stage.onTick((dt) => {
    stream.update(dt);
  });

  return {
    setParams({ T1, T2, We_kW, mdot }) {
      coilMat.emissiveIntensity = THREE.MathUtils.clamp(We_kW / 20, 0.05, 1.8);
      stream.setColors(tempToColor(T1, 275, 360), tempToColor(T2, 275, 360));
      stream.setSpeed(THREE.MathUtils.clamp(0.2 + mdot * 0.08, 0.15, 0.9));
    },
    dispose() {
      stream.dispose();
    },
  };
}
