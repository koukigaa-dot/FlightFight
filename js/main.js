import { storage } from './core/storage.js';
import { InputManager } from './core/input.js';
import { SoundEngine } from './core/audio.js';
import { SceneManager } from './render/scene.js';
import { SimulationEngine } from './sim/engine.js';
import { HudRenderer } from './ui/hud.js';
import { ScreenManager } from './ui/screens.js';

const glCanvas = document.getElementById('gl-canvas');
const hudCanvas = document.getElementById('hud-canvas');

const getSettings = () => storage.settings;

const sound = new SoundEngine(getSettings);
const input = new InputManager(glCanvas, getSettings);
const sceneMgr = new SceneManager(glCanvas, getSettings);
const engine = new SimulationEngine(sceneMgr, input, sound, getSettings);
const hud = new HudRenderer(hudCanvas);

const screens = new ScreenManager({
  storage,
  sceneMgr,
  sound,
  engine,
  hud,
  input,
});

screens.showScreen('title');

// Main RAF Loop
let lastTime = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (sceneMgr.mode === 'hangar') {
    sceneMgr.updateHangar(dt);
  } else {
    engine.update(dt);
  }

  sceneMgr.render();

  if (screens.currentScreen === 'game' || screens.currentScreen === 'pause') {
    hud.render(engine.getHudSnapshot(), sceneMgr.camera);
  }
}

requestAnimationFrame(loop);
