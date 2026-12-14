import * as THREE from 'three';
import { QUALITY_PRESETS } from '../config/defaults.js';
import { buildAircraftMesh } from './models.js';

/**
 * Manages the Three.js WebGLRenderer, Sky/Ocean/Islands world, and Hangar showcase mode.
 */
export class SceneManager {
  constructor(canvas, getSettings) {
    this.canvas = canvas;
    this.getSettings = getSettings;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x5288b5);
    this.scene.fog = new THREE.FogExp2(0x6da1c9, 0.00011);

    this.camera = new THREE.PerspectiveCamera(
      64,
      window.innerWidth / window.innerHeight,
      0.5,
      16000
    );

    this.worldGroup = new THREE.Group();
    this.hangarGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.scene.add(this.hangarGroup);

    this.hangarAircraft = null;
    this.hangarAngle = 0;
    this.mode = 'hangar'; // 'hangar' | 'flight'

    this._setupLights();
    this._buildEnvironment();
    this._buildHangarStage();
    this.applyQuality();

    window.addEventListener('resize', () => this.onResize());
  }

  _setupLights() {
    this.hemiLight = new THREE.HemisphereLight(0xc9e8ff, 0x203a4f, 0.95);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4df, 1.35);
    this.sunLight.position.set(1600, 2600, 1200);
    this.scene.add(this.sunLight);
  }

  _buildEnvironment() {
    // Ocean plane
    const oceanGeom = new THREE.PlaneGeometry(42000, 42000, 40, 40);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x114568,
      roughness: 0.42,
      metalness: 0.25,
      flatShading: true,
    });
    this.ocean = new THREE.Mesh(oceanGeom, oceanMat);
    this.ocean.position.y = 0;
    this.worldGroup.add(this.ocean);

    // Subtle ocean tactical grid reference so altitude & speed feel crisp
    const grid = new THREE.GridHelper(32000, 64, 0x2c789e, 0x1b5778);
    grid.position.y = 0.6;
    grid.material.transparent = true;
    grid.material.opacity = 0.22;
    this.worldGroup.add(grid);

    // Coastal Islands for visual landmarks & ground targets
    const islandMat = new THREE.MeshStandardMaterial({
      color: 0x456348,
      roughness: 0.9,
      flatShading: true,
    });
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x5c605a,
      roughness: 0.92,
      flatShading: true,
    });

    const islandSpecs = [
      { x: -1100, z: -1950, r: 340, h: 24 },
      { x: 1050, z: -2100, r: 310, h: 24 },
      { x: -2400, z: -3600, r: 620, h: 210 },
      { x: 2600, z: -4100, r: 720, h: 280 },
      { x: 0, z: -5800, r: 950, h: 360 },
      { x: -3400, z: 600, r: 680, h: 240 },
      { x: 3200, z: 900, r: 580, h: 190 },
    ];
    for (const isl of islandSpecs) {
      const mound = new THREE.Mesh(
        new THREE.CylinderGeometry(isl.r * 0.55, isl.r, isl.h, 8),
        isl.h > 100 ? rockMat : islandMat
      );
      mound.position.set(isl.x, isl.h * 0.5 - 2, isl.z);
      this.worldGroup.add(mound);
    }

    // Cloud layer
    this.cloudGroup = new THREE.Group();
    this.worldGroup.add(this.cloudGroup);
    this._rebuildClouds(36);
  }

  _rebuildClouds(count) {
    while (this.cloudGroup.children.length > 0) {
      const c = this.cloudGroup.children.pop();
      c.geometry?.dispose();
    }
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xeef7ff,
      transparent: true,
      opacity: 0.55,
    });
    const puffGeom = new THREE.BoxGeometry(1, 1, 1);

    for (let i = 0; i < count; i++) {
      const cloud = new THREE.Group();
      const puffs = 3 + (i % 3);
      for (let j = 0; j < puffs; j++) {
        const m = new THREE.Mesh(puffGeom, cloudMat);
        m.scale.set(
          160 + Math.random() * 240,
          35 + Math.random() * 45,
          140 + Math.random() * 220
        );
        m.position.set((j - 1) * 110, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 70);
        cloud.add(m);
      }
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 1200 + Math.random() * 7500;
      cloud.position.set(Math.cos(angle) * dist, 1500 + Math.random() * 1400, Math.sin(angle) * dist);
      this.cloudGroup.add(cloud);
    }
  }

  _buildHangarStage() {
    // Sleek dark tactical turntable for Title / Sortie Prep background
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 12.2, 48),
      new THREE.MeshBasicMaterial({ color: 0x38f29c, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -2.2;
    this.hangarGroup.add(ring);

    const grid = new THREE.GridHelper(90, 30, 0x2689a8, 0x0e334a);
    grid.position.y = -2.3;
    this.hangarGroup.add(grid);
  }

  setHangarAircraft(aircraftConfig) {
    if (this.hangarAircraft) {
      this.hangarGroup.remove(this.hangarAircraft);
      this.hangarAircraft = null;
    }
    this.hangarAircraft = buildAircraftMesh(aircraftConfig);
    this.hangarAircraft.position.set(0, 0.4, 0);
    // Slight fighter banking showcase pose
    this.hangarAircraft.rotation.z = 0.08;
    this.hangarGroup.add(this.hangarAircraft);
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'hangar') {
      this.worldGroup.visible = false;
      this.hangarGroup.visible = true;
      this.scene.background = new THREE.Color(0x05101b);
      this.scene.fog = new THREE.FogExp2(0x05101b, 0.012);
    } else {
      this.worldGroup.visible = true;
      this.hangarGroup.visible = false;
      this.scene.background = new THREE.Color(0x5288b5);
      this.scene.fog = new THREE.FogExp2(0x6da1c9, 0.0001);
    }
  }

  applyQuality() {
    const q = QUALITY_PRESETS[this.getSettings().quality] || QUALITY_PRESETS.Medium;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pixelRatio));
    this.camera.far = q.drawDistance;
    this.camera.updateProjectionMatrix();
    this._rebuildClouds(q.cloudCount);
  }

  updateHangar(dt) {
    this.hangarAngle += dt * 0.28;
    const radius = 21;
    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      Math.cos(this.hangarAngle) * radius,
      5.8,
      Math.sin(this.hangarAngle) * radius
    );
    this.camera.lookAt(0, 0.3, 0);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
