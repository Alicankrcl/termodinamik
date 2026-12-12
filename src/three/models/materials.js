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

export function makeCopperMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xe59c52,
    roughness: 0.32,
    metalness: 0.72,
  });
}

export function makeDarkSteelMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0x5b5280,
    roughness: 0.36,
    metalness: 0.78,
  });
}

export function makeCeramicMaterial() {
  return new THREE.MeshStandardMaterial({
    color: 0xc7bdf0,
    roughness: 0.88,
    metalness: 0.08,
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

/**
 * Cıvatalı endüstriyel boru flanşı ekler.
 * axis: 'x' | 'y' | 'z'
 */
export function addBoltedFlange(parent, pos, innerR, outerR, boltCount = 8, axis = 'x') {
  const group = new THREE.Group();
  group.position.set(pos[0], pos[1], pos[2]);

  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const discGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false, curveSegments: 28 });
  discGeo.translate(0, 0, -0.03);
  const steel = makeDarkSteelMaterial();
  const disc = new THREE.Mesh(discGeo, steel);
  group.add(disc);

  const boltR = (innerR + outerR) * 0.52;
  const boltGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.1, 6);
  boltGeo.rotateX(Math.PI / 2);
  const boltMat = makeMetalMaterial(0xc7bdf0);

  for (let i = 0; i < boltCount; i++) {
    const a = (i / boltCount) * Math.PI * 2;
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    bolt.position.set(Math.cos(a) * boltR, Math.sin(a) * boltR, 0);
    group.add(bolt);
  }

  if (axis === 'x') group.rotation.y = Math.PI / 2;
  else if (axis === 'y') group.rotation.x = Math.PI / 2;

  parent.add(group);
  return group;
}
