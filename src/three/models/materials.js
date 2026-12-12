import * as THREE from 'three';

export function makeShellMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x8b6cf0,
    transparent: true,
    opacity: 0.2,
    roughness: 0.35,
    metalness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function makeWireMaterial(color = 0x6c56b8, opacity = 0.5) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity });
}

export function makeMetalMaterial(color = 0xa79cd6) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.4,
    metalness: 0.65,
  });
}

export function makeAccentMaterial(color = 0xf0b45a) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.35,
    metalness: 0.3,
  });
}

export function addDashedBox(parent, w, h, d, color = 0xb9a6ff) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const edges = new THREE.EdgesGeometry(geo);
  geo.dispose();
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.16,
    gapSize: 0.1,
  });
  const box = new THREE.LineSegments(edges, mat);
  box.computeLineDistances();
  parent.add(box);
  return box;
}

/**
 * X ekseni boyunca silindirik/konik gövde ve çerçeve çizgisi ekler.
 * rIn: sol (-X) yarıçapı, rOut: sağ (+X) yarıçapı.
 */
export function addAxialShell(parent, rIn, rOut, length, xCenter = 0, radialSegs = 32) {
  const geo = new THREE.CylinderGeometry(rOut, rIn, length, radialSegs, 1, true);
  geo.rotateZ(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, makeShellMaterial());
  mesh.position.x = xCenter;
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geo), makeWireMaterial(0x7c63d6, 0.28));
  wire.position.x = xCenter;
  parent.add(mesh, wire);
  return { mesh, wire };
}

export function addFlangeRing(parent, x, radius, tube = 0.032, color = 0x9b88e8) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, tube, 10, 32),
    makeMetalMaterial(color)
  );
  ring.rotation.y = Math.PI / 2;
  ring.position.x = x;
  parent.add(ring);
  return ring;
}
