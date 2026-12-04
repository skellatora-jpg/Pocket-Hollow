// DOM UI helpers: elements, modals, toasts, sparkle bursts, keyboard + gamepad focus navigation.

export const $ = (sel, root = document) => root.querySelector(sel);
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'text') e.textContent = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return e;
}

export class UI {
  constructor(game) {
    this.game = game;
    this.root = $('#ui-root');
    this.live = $('#sr-live');
    this.modals = [];
    this.toastBox = el('div', { class: 'toasts', 'aria-live': 'polite' });
    this.root.append(this.toastBox);
    this.padState = {};
    this.lastPadMove = 0;
    document.addEventListener('keydown', (e) => this.onKey(e));
  }

  announce(text) { if (this.live) { this.live.textContent = ''; setTimeout(() => { this.live.textContent = text; }, 30); } }

  toast(text, { icon = '✨', ms = 2600 } = {}) {
    const t = el('div', { class: 'toast' }, el('span', { class: 'toast-ico', 'aria-hidden': 'true' }, icon), el('span', {}, text));
    this.toastBox.append(t);
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 500);
  }

  /** Sparkle burst at a DOM element or point (DOM particles, auto-removed). */
  sparkles(target, n = 12, colors = ['#ffe39b', '#ffb3c7', '#9fe3c8', '#fff1dc', '#c9b0f0']) {
    if (this.game.settings?.reducedMotion) n = Math.ceil(n / 3);
    let x, y;
    if (target && target.getBoundingClientRect) { const r = target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    else ({ x, y } = target || { x: innerWidth / 2, y: innerHeight / 2 });
    for (let i = 0; i < n; i++) {
      const s = el('span', { class: 'spark', 'aria-hidden': 'true' });
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 60;
      s.style.left = x + 'px'; s.style.top = y + 'px';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 20 + 'px');
      s.style.setProperty('--c', colors[i % colors.length]);
      s.style.setProperty('--s', (0.6 + Math.random() * 0.8).toFixed(2));
      s.textContent = Math.random() < 0.3 ? '✦' : '✧';
      document.body.append(s);
      setTimeout(() => s.remove(), 900);
    }
  }

  /** Open a modal dialog. content: Node. Returns {close, el}. */
  modal(title, content, { onClose, wide = false, icon = '🌙', actions = null } = {}) {
    const prevFocus = document.activeElement;
    const close = () => {
      if (!wrap.isConnected) return;
      wrap.classList.add('closing');
      this.game.audio?.sfx('close');
      setTimeout(() => wrap.remove(), 260);
      this.modals = this.modals.filter((m) => m !== api);
      onClose && onClose();
      if (prevFocus && prevFocus.focus) setTimeout(() => prevFocus.focus({ preventScroll: true }), 30);
    };
    const closeBtn = el('button', { class: 'icon-btn modal-x', 'aria-label': 'Close', onclick: close }, '✕');
    const card = el('div', { class: 'modal-card' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      el('div', { class: 'modal-head' }, el('span', { class: 'modal-ico', 'aria-hidden': 'true' }, icon), el('h2', {}, title), closeBtn),
      el('div', { class: 'modal-body' }, content),
      actions ? el('div', { class: 'modal-actions' }, actions) : null);
    const wrap = el('div', { class: 'modal-wrap', onclick: (e) => { if (e.target === wrap) close(); } }, card);
    this.root.append(wrap);
    this.game.audio?.sfx('open');
    const api = { close, el: card, wrap };
    this.modals.push(api);
    setTimeout(() => { const f = card.querySelector('.modal-body button, .modal-body input, .modal-actions button') || closeBtn; f.focus({ preventScroll: true }); }, 60);
    return api;
  }
  closeTopModal() { const m = this.modals[this.modals.length - 1]; if (m) { m.close(); return true; } return false; }
  get modalOpen() { return this.modals.length > 0; }

  confirm(title, message, buttons, icon = '🥺') {
    return new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (done) return; done = true; m.close(); resolve(v); };
      const acts = buttons.map((b) => el('button', { class: 'pill ' + (b.cls || 'pill-cream'), onclick: () => finish(b.value) }, b.label));
      const m = this.modal(title, el('p', { class: 'confirm-msg' }, message), { icon, actions: acts, onClose: () => { if (!done) { done = true; resolve(null); } } });
    });
  }

  // ---------- focus navigation (arrows + gamepad) ----------
  focusables() {
    const scope = this.modals.length ? this.modals[this.modals.length - 1].wrap : document;
    return [...scope.querySelectorAll('button:not([disabled]), input, select, [tabindex="0"]')].filter((e) => e.offsetParent !== null && !e.closest('.hidden, [aria-hidden="true"]'));
  }
  moveFocus(dx, dy) {
    const list = this.focusables(); if (!list.length) return;
    const cur = document.activeElement;
    if (!list.includes(cur)) { list[0].focus(); return; }
    const r0 = cur.getBoundingClientRect(), cx = r0.left + r0.width / 2, cy = r0.top + r0.height / 2;
    let best = null, bestScore = Infinity;
    for (const e of list) {
      if (e === cur) continue;
      const r = e.getBoundingClientRect(), ex = r.left + r.width / 2, ey = r.top + r.height / 2;
      const vx = ex - cx, vy = ey - cy;
      const along = vx * dx + vy * dy; if (along <= 4) continue;
      const across = Math.abs(vx * dy - vy * dx);
      const score = along + across * 2.5;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    if (best) { best.focus(); this.game.audio?.sfx('hover'); }
  }
  onKey(e) {
    if (e.key === 'Escape') { if (this.closeTopModal()) { e.preventDefault(); return; } }
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (dirs[e.key] && (this.modals.length || this.game.scene === 'menu')) { e.preventDefault(); this.moveFocus(...dirs[e.key]); }
  }
  pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && [...pads].find((g) => g && g.connected);
    if (!p) return;
    const now = performance.now();
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    let dx = 0, dy = 0;
    if (b(12) || ay < -0.5) dy = -1; else if (b(13) || ay > 0.5) dy = 1;
    if (b(14) || ax < -0.5) dx = -1; else if (b(15) || ax > 0.5) dx = 1;
    if ((dx || dy) && now - this.lastPadMove > 220) { this.moveFocus(dx, dy); this.lastPadMove = now; }
    const pressed = (i) => { const was = this.padState[i]; this.padState[i] = b(i); return b(i) && !was; };
    if (pressed(0)) { const a = document.activeElement; if (a && a.click && a !== document.body) a.click(); else this.moveFocus(0, 1); }
    if (pressed(1)) this.closeTopModal();
    if (pressed(9)) this.game.onPauseButton?.();
  }
}
