// Gentle first-time hints: one small pill at a time, each shown once (remembered in the save),
// only when the player hasn't already discovered the thing on their own.
import { el } from './ui.js';

const touch = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return false; } };

const HINTS = [
  { id: 'pet', after: 7, icon: '💗', text: () => `${touch() ? 'Tap' : 'Click'} a witch to give her a pat`, done: (g) => g.save.data.stats.pets > 0 },
  { id: 'chat', after: 5, icon: '✍️', text: () => 'Say hello in the box below — she understands more than you think', done: (g) => g.save.data.stats.messages > 0, needs: ['pet'] },
  { id: 'spawn', after: 6, icon: '✨', text: () => 'Try /spawn apple — or anything you can imagine', done: (g) => g.save.data.stats.itemsSpawned > 0, needs: ['chat'] },
  { id: 'drag', after: 8, icon: '🎈', text: () => `${touch() ? 'Press and drag' : 'Drag'} things to pick them up and throw them`, done: (g) => !!g.save.data.flags?.dragged, needs: ['spawn'] },
  { id: 'orbit', after: 25, icon: '🌙', text: () => touch() ? 'Drag the sky to look around · pinch to zoom' : 'Drag the sky (or press Q / E) to look around', done: (g) => Math.abs(g.renderer.orbit.yaw) > 20, needs: ['chat'] },
  { id: 'adopt', after: 60, icon: '🫖', text: () => 'The hollow has room for friends: open the 👭 Friends tab to see who might come', done: (g) => g.world.characters.length > 1, needs: ['spawn'] },
  { id: 'help', after: 40, icon: '📖', text: () => '/help lists every command · /memories opens her diary', done: () => false, needs: ['adopt'] },
];

export class Hints {
  constructor(game) {
    this.g = game; this.t = 0; this.cur = null; this.el = null;
  }
  get seen() { const f = (this.g.save.data.flags ||= {}); return (f.hints ||= {}); }
  update(dt) {
    const g = this.g;
    if (g.scene !== 'game' || g.settings.hints === false || g.tutorial?.on) { this.hide(); return; }
    if (this.cur) {
      this.cur.t += dt;
      if (this.cur.h.done(g) || this.cur.t > 14) { this.seen[this.cur.h.id] = true; this.hide(); this.t = 0; }
      return;
    }
    this.t += dt;
    if (g.chatFocused || document.querySelector('.modal-card')) return;
    for (const h of HINTS) {
      if (this.seen[h.id]) continue;
      if (h.done(g)) { this.seen[h.id] = true; continue; }
      if ((h.needs || []).some((n) => !this.seen[n])) continue;
      if (this.t >= h.after) this.show(h);
      return;
    }
  }
  show(h) {
    this.cur = { h, t: 0 };
    const close = el('button', { class: 'hint-x', 'aria-label': 'Dismiss hint', onclick: () => { this.seen[h.id] = true; this.hide(); this.t = 0; } }, '✕');
    this.el = el('div', { class: 'hint', role: 'status' }, el('span', { class: 'hint-icon', 'aria-hidden': 'true' }, h.icon), el('span', {}, h.text()), close);
    this.g.ui.root.append(this.el);
    this.g.ui.announce('Hint: ' + h.text());
  }
  hide() {
    if (!this.el) { this.cur = null; return; }
    const e = this.el; this.el = null; this.cur = null;
    e.classList.add('out'); setTimeout(() => e.remove(), 400);
  }
}
