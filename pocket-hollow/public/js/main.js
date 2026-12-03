// Pocket Hollow — entry point (phase 1: arena, ambience, audio, one wandering friend)
import { Renderer } from './render.js';
import { Particles } from './particles.js';
import { AudioEngine } from './audio.js';
import { World, makeCharacterData } from './world.js';

const canvas = document.getElementById('game');
const renderer = new Renderer(canvas);
const particles = new Particles(renderer);
const audio = new AudioEngine();
const world = new World({ renderer, particles, audio });
world.addCharacter(makeCharacterData({ species: 'puff', color: '#9fe3c8', name: 'Mochi' }));

const params = new URLSearchParams(location.search);
let dayT = params.has('t') ? Number(params.get('t')) : (new Date().getHours() + new Date().getMinutes() / 60) / 24;
const weather = params.get('weather') || 'clear';

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('pointerdown', () => {
  if (audio.unlock()) { audio.playMusic('menu'); audio.setAmbience({ crickets: 1, birds: 0.3 }); }
}, { once: true });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  try {
    renderer.time += dt;
    renderer.updateCamera(dt);
    renderer.updateFireflies(dt);
    world.update(dt);
    particles.update(dt);
    renderer.begin();
    renderer.drawSky(dayT, weather);
    renderer.drawArena(dayT);
    world.draw(renderer.ctx);
    particles.draw();
    renderer.drawTint(dayT);
    renderer.drawFireflies(dayT);
    renderer.drawWeather(dt, weather);
    renderer.drawVignette();
  } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}
window.__phBooted = true;
requestAnimationFrame(frame);
