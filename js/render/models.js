import * as THREE from 'three';

function makeWingShape(points) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false });
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, -0.11, 0);
  return geom;
}

/**
 * Builds a PS2-era low-poly 3D aircraft mesh tailored to the aircraft's shape profile.
 * Local forward is -Z, up is +Y, right is +X.
 */
export function buildAircraftMesh(aircraftConfig) {
  const { shape = {} } = aircraftConfig;
  const wingType = shape.wing || 'swept';
  const tailType = shape.tail || 'twin';
  const mainColor = shape.color ?? 0x8fa1b3;
  const accentColor = shape.accent ?? 0x3b4d60;

  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    roughness: 0.55,
    metalness: 0.35,
    flatShading: true,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.65,
    metalness: 0.25,
    flatShading: true,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x1a384c,
    emissive: 0x0b2433,
    roughness: 0.15,
    metalness: 0.85,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x22262b,
    roughness: 0.5,
    metalness: 0.7,
  });
  const burnerMat = new THREE.MeshBasicMaterial({
    color: 0xff8c2b,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  if (wingType === 'flyingWing') {
    // B-2 Spirit Stealth Bomber silhouette
    const wingGeom = makeWingShape([
      [0, 5.5],
      [14.5, -2.5],
      [11.8, -5.0],
      [6.5, -2.4],
      [3.5, -4.4],
      [0, -2.6],
      [-3.5, -4.4],
      [-6.5, -2.4],
      [-11.8, -5.0],
      [-14.5, -2.5],
    ]);
    const wingMesh = new THREE.Mesh(wingGeom, bodyMat);
    wingMesh.scale.y = 3.2;
    group.add(wingMesh);

    const ridge = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.2, 4), accentMat);
    ridge.rotation.x = -Math.PI / 2;
    ridge.scale.set(1.1, 1.0, 0.36);
    ridge.position.set(0, 0.48, -0.8);
    group.add(ridge);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.6), canopyMat);
    canopy.position.set(0, 0.75, -2.4);
    group.add(canopy);
  } else {
    // Standard Fighter / Attacker Fuselage
    const fuselageLen = wingType === 'straight' ? 11.2 : 12.6;
    const fuselage = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 1.15, fuselageLen),
      bodyMat
    );
    fuselage.position.set(0, 0, 0.5);
    group.add(fuselage);

    // Nose cone
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.92, 4.4, 6), accentMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, -0.05, -fuselageLen * 0.5 - 1.65);
    group.add(nose);

    // Cockpit canopy
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.76, 8, 6), canopyMat);
    canopy.scale.set(0.85, 0.75, 2.7);
    canopy.position.set(0, 0.72, -3.0);
    group.add(canopy);

    // Main wings by wingType
    let wingPts;
    if (wingType === 'delta') {
      wingPts = [
        [0, 3.6], [6.6, -3.4], [6.2, -4.5], [0, -4.2], [-6.2, -4.5], [-6.6, -3.4],
      ];
    } else if (wingType === 'forwardSwept') {
      wingPts = [
        [0, 1.2], [7.6, 3.6], [8.2, 2.2], [1.4, -2.6], [-1.4, -2.6], [-8.2, 2.2], [-7.6, 3.6],
      ];
    } else if (wingType === 'stealthDiamond') {
      wingPts = [
        [0, 3.2], [7.2, -1.6], [6.0, -3.6], [0, -2.4], [-6.0, -3.6], [-7.2, -1.6],
      ];
    } else if (wingType === 'straight') {
      // A-10C wide straight wings
      wingPts = [
        [0, 1.8], [9.2, 1.4], [9.2, -1.1], [0, -1.2], [-9.2, -1.1], [-9.2, 1.4],
      ];
    } else if (wingType === 'swing') {
      wingPts = [
        [0, 2.8], [8.5, -1.2], [8.0, -2.7], [1.4, -1.4], [-1.4, -1.4], [-8.0, -2.7], [-8.5, -1.2],
      ];
    } else if (wingType === 'flanker') {
      wingPts = [
        [0, 3.8], [7.8, -1.5], [7.5, -3.0], [1.6, -2.2], [-1.6, -2.2], [-7.5, -3.0], [-7.8, -1.5],
      ];
    } else {
      wingPts = [
        [0, 2.6], [7.2, -1.8], [6.8, -3.2], [0, -2.2], [-6.8, -3.2], [-7.2, -1.8],
      ];
    }
    const mainWing = new THREE.Mesh(makeWingShape(wingPts), bodyMat);
    mainWing.position.set(0, 0.05, 0.4);
    group.add(mainWing);

    // Optional Canards
    if (shape.canards) {
      const canardPts = [
        [0, 0.9], [2.8, -0.3], [2.5, -1.0], [0, -0.6], [-2.5, -1.0], [-2.8, -0.3],
      ];
      const canard = new THREE.Mesh(makeWingShape(canardPts), accentMat);
      canard.position.set(0, 0.12, -3.3);
      group.add(canard);
    }

    // Horizontal stabilizers (except pure delta)
    if (wingType !== 'delta') {
      const stabPts = [
        [0, 1.0], [4.1, -0.8], [3.8, -1.8], [0, -1.3], [-3.8, -1.8], [-4.1, -0.8],
      ];
      const stab = new THREE.Mesh(makeWingShape(stabPts), accentMat);
      stab.position.set(0, 0.02, 5.4);
      group.add(stab);
    }

    // Vertical tails
    const finGeom = new THREE.BoxGeometry(0.18, 2.5, 2.6);
    if (tailType === 'single') {
      const fin = new THREE.Mesh(finGeom, accentMat);
      fin.position.set(0, 1.5, 5.2);
      fin.rotation.x = 0.25;
      group.add(fin);
    } else if (tailType === 'twin' || tailType === 'twinCant') {
      const cant = tailType === 'twinCant' ? 0.34 : 0.08;
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeom, accentMat);
        fin.position.set(side * 1.45, 1.4, 5.1);
        fin.rotation.z = -side * cant;
        fin.rotation.x = 0.22;
        group.add(fin);
      }
    } else if (tailType === 'twinH') {
      // A-10C H-tail + rear nacelles
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.1, 2.0), accentMat);
        fin.position.set(side * 3.6, 0.9, 5.6);
        group.add(fin);

        const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 3.2, 8), accentMat);
        nacelle.rotation.x = Math.PI / 2;
        nacelle.position.set(side * 1.55, 1.05, 3.0);
        group.add(nacelle);
      }
    }
  }

  // Engine nozzles + afterburner cones
  const burnerCones = [];
  const nozzleOffsets = shape.twinEngine ? [-0.65, 0.65] : [0];
  for (const nx of nozzleOffsets) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.1, 8), nozzleMat);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(nx, 0, wingType === 'flyingWing' ? 3.8 : 7.0);
    group.add(nozzle);

    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 4.2, 8), burnerMat.clone());
    cone.rotation.x = Math.PI / 2;
    cone.position.set(nx, 0, (wingType === 'flyingWing' ? 3.8 : 7.0) + 2.5);
    group.add(cone);
    burnerCones.push(cone);
  }

  // Subtle wingtip navigation lights
  const leftLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xff3333 })
  );
  leftLight.position.set(-6.5, 0.1, 1.5);
  const rightLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x33ff66 })
  );
  rightLight.position.set(6.5, 0.1, 1.5);
  group.add(leftLight, rightLight);

  group.userData.burnerCones = burnerCones;
  return group;
}

export function buildEnemyMesh(kind) {
  if (kind === 'fighter') {
    return buildAircraftMesh({
      shape: { wing: 'flanker', tail: 'twin', twinEngine: true, color: 0x5c3e44, accent: 0x992e2e },
    });
  }

  if (kind === 'transport') {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x7a8a7e, roughness: 0.65, flatShading: true });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.8, 22, 8), mat);
    body.rotation.x = Math.PI / 2;
    group.add(body);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(28, 0.6, 4.2), mat);
    wing.position.set(0, 1.2, -1);
    group.add(wing);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.5, 4.2), mat);
    tail.position.set(0, 3.2, 9.5);
    group.add(tail);
    const hstab = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 2.5), mat);
    hstab.position.set(0, 1.0, 9.6);
    group.add(hstab);
    return group;
  }

  if (kind === 'destroyer') {
    const group = new THREE.Group();
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x4b5966, roughness: 0.7, flatShading: true });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x2e3942, roughness: 0.8, flatShading: true });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(18, 10, 110), hullMat);
    hull.position.y = 4;
    group.add(hull);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(9.5, 22, 4), hullMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 4, -65);
    group.add(bow);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(12, 14, 26), deckMat);
    bridge.position.set(0, 15, -8);
    group.add(bridge);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 16, 6), deckMat);
    mast.position.set(0, 28, -4);
    group.add(mast);
    return group;
  }

  // SAM / AA Ground site
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x5d614d, roughness: 0.85, flatShading: true });
  const radarMat = new THREE.MeshStandardMaterial({ color: 0x8e4038, roughness: 0.6, flatShading: true });
  const base = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 16), baseMat);
  base.position.y = 3;
  group.add(base);
  const launcher = new THREE.Mesh(new THREE.BoxGeometry(6, 5, 11), radarMat);
  launcher.position.set(0, 8, 0);
  launcher.rotation.x = 0.45;
  group.add(launcher);
  return group;
}

export function buildMissileMesh(color = 0xfff2cc) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 3.6, 6),
    new THREE.MeshBasicMaterial({ color })
  );
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xffaa33 })
  );
  glow.position.z = -2.0;
  group.add(glow);
  return group;
}
