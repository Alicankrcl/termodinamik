import * as THREE from 'three';

const COLD_COLOR = new THREE.Color(0x5fd4c4);
const MID_COLOR = new THREE.Color(0xb9a6ff);
const HOT_COLOR = new THREE.Color(0xf0b45a);

/**
 * Sıcaklığı soğuk turkuaz -> mor -> sıcak kehribar skalasında renge çevirir.
 */
export function tempToColor(tempK, minK = 270, maxK = 650, target = new THREE.Color()) {
  const t = THREE.MathUtils.clamp((tempK - minK) / Math.max(maxK - minK, 1), 0, 1);
  if (t < 0.5) {
    target.lerpColors(COLD_COLOR, MID_COLOR, t * 2);
  } else {
    target.lerpColors(MID_COLOR, HOT_COLOR, (t - 0.5) * 2);
  }
  return target;
}

/**
 * Eğri boyunca akan düşük-poligonlu akış parçacıkları (InstancedMesh).
 */
export function createParticleStream({
  curve,
  count = 44,
  speed = 0.42,
  radius = 0.055,
  colorStart = new THREE.Color(0x5fd4c4),
  colorEnd = new THREE.Color(0xf0b45a),
  radialSpread = 0.14,
}) {
  const geom = new THREE.SphereGeometry(radius, 8, 6);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geom, mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  const offsets = [];
  for (let i = 0; i < count; i++) {
    const angle = (i * 2.39996) % (Math.PI * 2);
    const r = ((i * 7) % 11) / 11;
    offsets.push({
      t: i / count,
      ox: Math.cos(angle) * r * radialSpread,
      oy: Math.sin(angle) * r * radialSpread,
    });
  }

  let currentCurve = curve;
  let currentSpeed = speed;
  let activeCount = count;
  let cStart = colorStart.clone();
  let cEnd = colorEnd.clone();

  const dummy = new THREE.Object3D();
  const pos = new THREE.Vector3();
  const cTmp = new THREE.Color();

  function stepPositions(dt) {
    for (let i = 0; i < count; i++) {
      const o = offsets[i];
      o.t = (o.t + dt * currentSpeed) % 1;
      if (o.t < 0) o.t += 1;

      if (i >= activeCount) {
        dummy.scale.setScalar(0.0001);
        dummy.position.set(0, -100, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      currentCurve.getPointAt(o.t, pos);
      dummy.position.set(pos.x, pos.y + o.oy, pos.z + o.ox);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      cTmp.lerpColors(cStart, cEnd, o.t);
      mesh.setColorAt(i, cTmp);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  stepPositions(0);

  return {
    mesh,
    setSpeed(s) {
      currentSpeed = s;
    },
    setCurve(nextCurve) {
      currentCurve = nextCurve;
    },
    setColors(startHexOrColor, endHexOrColor) {
      cStart = startHexOrColor instanceof THREE.Color ? startHexOrColor.clone() : new THREE.Color(startHexOrColor);
      cEnd = endHexOrColor instanceof THREE.Color ? endHexOrColor.clone() : new THREE.Color(endHexOrColor);
    },
    setActiveRatio(ratio) {
      activeCount = Math.max(4, Math.round(count * THREE.MathUtils.clamp(ratio, 0.1, 1)));
    },
    update(dt) {
      stepPositions(dt);
    },
    dispose() {
      geom.dispose();
      mat.dispose();
    },
  };
}
