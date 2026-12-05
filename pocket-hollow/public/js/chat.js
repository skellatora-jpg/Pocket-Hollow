// Chat: the chat bar, slash commands, getReply (AI when available, offline engine otherwise),
// reply side-effects (actions, stats, memory) and the dialogue debug panel (toggle with `).
import { el } from './ui.js';
import { detect } from './intents.js';
import { offlineReply, lineFor, factClause, ensureDialogueData, PACKS } from './dialogue.js';
import { remember, pickCallback, markCallbackUsed, lastActivity, addPlayerFact, memoryDigest, favouriteItem, diaryLines, memoryClauses } from './memory.js';
import { traitTags, driftTrait } from './brain.js';
import { season } from './menu.js';
import { rand, chance, pick, clamp, timeAgoText } from './util.js';

export function timeBucket(dayT) {
  if (dayT >= 0.22 && dayT < 0.45) return 'morning';
  if (dayT >= 0.45 && dayT < 0.72) return 'day';
  if (dayT >= 0.72 && dayT < 0.86) return 'evening';
  return 'night';
}

// stat nudges per intent: [mood, trust, bond]
const TRAIT_DRIFT = {
  compliment: [['boldness', 0.012]], love: [['boldness', 0.01]], thanks: [['boldness', 0.006]], item_praise: [['boldness', 0.006]],
  insult: [['boldness', -0.02]], tease: [['playfulness', 0.008]], play: [['playfulness', 0.012]], dance: [['playfulness', 0.01]], joke: [['playfulness', 0.01]], riddle: [['playfulness', 0.006]],
  philosophy: [['playfulness', -0.01]], question: [['playfulness', -0.004]], story: [['playfulness', -0.004]], feel_sad: [['playfulness', -0.004]],
  command: [['boldness', 0.004]], secret: [['boldness', 0.006]],
};
const INTENT_EFFECT = {
  compliment: [4, 1, 0.8], love: [5, 1.2, 1.4], thanks: [2, 0.6, 0.5], greeting: [1.5, 0.5, 0.4], insult: [-9, -3, -1.2], tease: [1, 0.3, 0.2],
  apology: [4, 2, 0.4], play: [2, 0.4, 0.4], feel_sad: [-1, 1, 0.8], feel_lonely: [-1, 1, 1], tell_name: [2, 1.5, 1], share_fact: [1, 0.8, 0.6],
  secret: [1, 1.5, 0.8], imback: [3, 0.6, 0.5], goodnight: [1, 0.4, 0.3], howareyou: [2, 0.6, 0.5], joke: [2, 0.2, 0.2], story: [2, 0.4, 0.4],
};
// memory clauses for meaningful moments
const MEMORY_CLAUSE = {
  compliment: (t) => /hat/.test(t) ? 'you said you liked my hat' : pick(['you said something really kind to me', 'you called me cute', 'you were sweet to me']),
  love: () => pick(['you said you loved me', 'you told me you love me']),
  insult: () => 'you said something mean to me',
  apology: () => 'you said sorry to me',
  feel_sad: () => 'you were feeling sad', feel_lonely: () => 'you felt lonely and came to see me', feel_happy: () => 'you came here all happy',
  feel_excited: () => 'you were so excited about something', feel_anxious: () => 'you were worried and we breathed together',
  joke: () => 'i told you a joke', story: () => 'i told you a story', riddle: () => 'i gave you a riddle', secret: () => 'we shared a secret',
  dance: () => 'we danced together', sing: () => 'i sang you a song', play: () => 'we played together',
};
const ACTIVITY = { dance: 'our little dance', sing: 'that song i sang you', play: 'that game we played', story: 'that story i told you', joke: 'my silly joke', riddle: 'that riddle', secret: 'our secret' };

export class ChatSystem {
  constructor(game) {
    this.g = game;
    this.log = [];                  // {who, text}
    this.lastMsgAt = 0;
    this.pending = null;
    this.debugOn = !!game.settings.debug;
    this.build();
  }

  // ---------- DOM ----------
  build() {
    const g = this.g;
    this.input = el('input', { class: 'chat-input', type: 'text', maxlength: '200', autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send', 'aria-label': 'Say something', placeholder: 'Say something… (try /help)' });
    this.sendBtn = el('button', { class: 'chat-send', type: 'submit', 'aria-label': 'Send' }, '➤');
    this.form = el('form', { class: 'chat-bar', onsubmit: (e) => { e.preventDefault(); this.submit(); } }, this.input, this.sendBtn);
    this.logEl = el('div', { class: 'chat-log', 'aria-live': 'off' });
    this.wrap = el('div', { class: 'chat-wrap hidden' }, this.logEl, this.form);
    this.debugEl = el('div', { class: 'dlg-debug hidden', 'aria-hidden': 'true' });
    g.ui.root.append(this.wrap, this.debugEl);
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'ArrowUp' && this.history?.length) { this.hIdx = Math.max(0, (this.hIdx ?? this.history.length) - 1); this.input.value = this.history[this.hIdx]; e.preventDefault(); }
      if (e.key === 'Escape') this.input.blur();
    });
    this.input.addEventListener('focus', () => { g.chatFocused = true; this.wrap.classList.add('focused'); });
    this.input.addEventListener('blur', () => { g.chatFocused = false; this.wrap.classList.remove('focused'); });
    document.addEventListener('keydown', (e) => {
      if (document.activeElement === this.input) return;
      if (e.key === '`' || e.key === '~') { e.preventDefault(); this.toggleDebug(); }
      else if (g.scene === 'game' && !g.ui.modalOpen && (e.key === 'Enter' || e.key === '/' || e.key === 't')) { e.preventDefault(); this.input.focus(); if (e.key === '/') this.input.value = '/'; }
    });
    // keep the bar above the on-screen keyboard
    const vv = window.visualViewport;
    if (vv) {
      const fit = () => { const off = Math.max(0, window.innerHeight - vv.height - vv.offsetTop); this.wrap.style.transform = off > 40 ? `translateY(${-off}px)` : ''; };
      vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit);
    }
    this.history = [];
  }
  show(on) { this.wrap.classList.toggle('hidden', !on); if (!on) this.input.blur(); }
  toggleDebug() { this.debugOn = !this.debugOn; this.g.setSetting('debug', this.debugOn); this.debugEl.classList.toggle('hidden', !this.debugOn); this.g.ui.toast(this.debugOn ? '🔧 Dialogue debug on' : 'Debug off'); }
  pushLog(who, text) {
    this.log.push({ who, text });
    if (this.log.length > 4) this.log.shift();
    this.logEl.replaceChildren(...this.log.map((l, i) => el('div', { class: `chat-line ${l.who === 'you' ? 'me' : 'them'}`, style: { opacity: 0.35 + 0.65 * ((i + 1) / this.log.length) } }, el('b', {}, l.who === 'you' ? 'you' : l.who), ' ', l.text)));
    clearTimeout(this.fadeT);
    this.logEl.classList.remove('faded');
    this.fadeT = setTimeout(() => this.logEl.classList.add('faded'), 14000);
  }

  // ---------- input ----------
  submit() {
    const text = this.input.value.trim().slice(0, 200);
    if (!text) return;
    this.input.value = '';
    this.history.push(text); if (this.history.length > 30) this.history.shift(); this.hIdx = undefined;
    this.g.audio.sfx('tap');
    try {
      if (text.startsWith('/')) this.command(text);
      else this.talk(text);
    } catch (e) { console.error(e); this.g.ui.toast('Oops, that got tangled. Try again?'); }
    if (matchMedia('(pointer: coarse)').matches) this.input.blur();
  }

  target() {
    const g = this.g, list = g.world.characters;
    if (!list.length) return null;
    return list.find((c) => c.id === g.focusId) || list[0];
  }

  // ---------- slash commands ----------
  command(text) {
    const g = this.g;
    const [cmd, ...rest] = text.slice(1).split(/\s+/);
    const arg = rest.join(' ').trim();
    const c = this.target();
    const handlers = {
      help: () => g.ui.modal('Things to try', el('div', { class: 'help-list' },
        ...[['🎁 ✨ 🧪 📖 buttons', 'spawn things, do things, mix things and read the book, no typing needed'], ['just type', 'chat with your friend — they remember things'], ['/name <name>', 'tell them your name'], ['/mood', 'how are they feeling?'], ['/memories', 'peek at what they remember'], ['/guide · /notebook', 'call the guide witch over · read everything she has told you'],
          ['/dance', 'a little dance'], ['/sing', 'a song'], ['/hug', 'a big hug'], ['/sleep', 'tuck them in'], ['/party', 'dance party!'],
          ['/spawn <thing>', 'conjure anything: /spawn 3 red balloons'], ['/remove [thing]', 'tidy away the newest (or every apple)'], ['/clear', 'tidy everything (treasures stay)'], ['drag an item', 'pick it up and throw it'], ['/weather <kind>', 'rain, snow, petals, leaves, mist, clear or auto'],
          ['/combine a + b', 'mix two things: /combine snowball + carrot'], ['/recipes', 'your recipe book'], ['/give <thing>', 'a present (it goes in the nest)'], ['/nest', 'peek at the treasures'], ['/teach spin', 'teach a trick (spin, bow, flip, twirl, wave…), or /teach word wibble'], ['/trick [name]', 'show off a trick they know'], ['/use <thing>', 'they use it: wear the crown, sit on the chair, play the drum… (or just ask, or drop it on them)'],
          ['/adopt [hedgewitch | alchemist | starseer | wizard]', 'welcome a friend you have unlocked'],
          ['/friends', 'who might come to the hollow, and how to unlock them'],
          ['/islands · /visit <island>', 'the island map: open new islands, visit them, journals'],
          ['/fish · /boat · /stargaze [new name]', 'fishing, paper boats and naming stars on the islands'],
          ['/paint · /bake · /sew · /write · /practise · /kite [name]', 'ask a friend to do a hobby (needs the object: 🛍️ Shop → 🎨 Hobbies)'],
          ['/hobbies · /gallery · /writings · /concert', 'paintings, writings, hobby levels and residents'],
          ['/mail · /scrapbook', 'letters in the mailbox and everyone\'s collections'],
          ['/cozy · /stories · /seasons', 'hollow cosiness level, friend storylines and seasonal things'],
          ['/visitors', 'the airship dock, the star portal and everyone who visits'],
          ['/portal', 'open a star portal: Gloomling battles (Portal Mode, Story Trials, the Gloomling guide)'],
          ['/portal story 3', 'jump into a Story Trial · /portal close · /boost shield|rain|glow|freeze'],
          ['/picnic · /campfire · /conga · /nappile · /tea · /story', 'start a group activity or routine'],
          ['/sendhome [thing] · /bringback [thing]', 'carry spawned things between the islands'],
          ['/movedecor', 'pick up furniture or decor and put it down anywhere, on either island'],
          ['drag the moss or sky', 'turn the camera around the island'], ['scroll / pinch', 'zoom in and out'], ['touch: drag · twist · pinch', 'one finger moves around, two fingers twist to turn and pinch to zoom'], ['Q / E, arrows', 'rotate and tilt (R or double-click resets)'], ['W A S D', 'slide the camera around'], ['/cast <anything>', 'ask for a spell: /cast make it snow, /cast tiny hat on Pip'], ['/spellbook', 'the spellbook: spells, treasures, wands and hats'], ['🔊 corner button', 'music and sound volume'],
          ['`', 'toggle the dialogue debug panel']].map(([a, b]) => el('div', { class: 'help-row' }, el('code', {}, a), el('span', {}, b)))), { icon: '💬' }),
      memories: () => {
        if (!c) return;
        const lines = diaryLines(c, g.save.data);
        for (const o of g.world.characters) if (o !== c && c.data.friends?.[o.id]) { const r = c.data.friends[o.id]; lines.unshift({ icon: '💞', text: `${o.name} and i are ${g.friendLabel(r.score)}${r.games ? ` · we've played tag ${r.games}×` : ''}.` }); }
        for (const q of (c.data.caughtFrom || []).slice(-2)) lines.push({ icon: '💬', text: `i say "${q.text}" now. ${q.from} says it.` });
        const traits = traitTags(c.data.traits || {}).join(', ');
        g.ui.modal(`${c.name}'s little book of memories`, el('div', { class: 'memory-list' },
          el('p', { class: 'memory-sub' }, `${c.name} is ${traits} · you two: ${c.brain?.bond?.label || 'friends'}`),
          ...(lines.length ? lines.map((l) => el('div', { class: 'memory-row' }, el('span', { class: 'memory-icon' }, l.icon), el('span', {}, l.text), l.when ? el('small', {}, l.when) : null))
            : [el('p', {}, "nothing written yet. talk to me, give me things, play with me…")])), { icon: '📖' });
      },
      name: () => { if (!arg) { g.ui.toast('Try /name Rosa'); return; } this.talk(`my name is ${arg.split(' ')[0]}`); },
      mood: () => { if (!c) return; const b = c.brain; g.ui.toast(`${c.name} feels ${b.mood} · ${b.bond.label}`); this.say(c, lineFor(c, 'howareyou', this.env(c))); },
      dance: () => this.doRequest('dance', c), sing: () => this.doRequest('sing', c), sleep: () => this.doRequest('sleep', c),
      hug: () => { if (!c) return; this.act(c, 'hearts'); c.brain?.add('bond', 1); c.brain?.add('mood', 3); remember(c, { what: 'hug', clause: 'you gave me a big hug', kind: 'care', valence: 0.8 }); this.say(c, lineFor(c, 'love', this.env(c))); },
      party: () => { g.danceParty(6); g.particles.burst('confetti', 0, 0, 0.3, 30); g.audio.sfx('chime'); for (const ch of g.world.characters) remember(ch, { what: 'party', clause: 'we had a dance party', kind: 'activity', valence: 0.7, activity: 'the dance party' }); },
      adopt: () => g.onAdopt ? g.onAdopt(arg) : g.ui.toast('A new friend will arrive later in the build 🥚'),
    };
    const fn = handlers[(cmd || '').toLowerCase()] || (g.onCommand && ((...a) => g.onCommand(cmd.toLowerCase(), arg, ...a)));
    if (!fn) { g.ui.toast(`I don't know /${cmd}. Try /help`); return; }
    const r = fn();
    if (r === false) g.ui.toast(`I don't know /${cmd}. Try /help`);
  }
  doRequest(intent, c) { if (!c) return; const r = lineFor(c, intent, this.env(c)); this.say(c, r.text, r.emotion); if (!r.refuse) this.act(c, r.action || { dance: 'dance', sing: 'sing', sleep: 'sleep' }[intent]); }

  // ---------- environment for the dialogue engine ----------
  env(c, extra = {}) {
    const g = this.g, b = c.brain;
    const others = g.world.characters.filter((o) => o !== c);
    const memFact = pickCallback(c, g.save.data.player.facts);
    const nearItem = g.world.items?.length ? (c.brain?.target?.kind === 'item' ? c.brain.target : g.world.items[g.world.items.length - 1]) : null;
    const gap = this.lastMsgAt ? Date.now() - this.lastMsgAt : 0;
    return {
      mood: b ? b.mood : 'calm', traits: traitTags(c.data.traits || { boldness: 0, messiness: 0, playfulness: 0 }), bond: b ? b.bond.key : 'stranger',
      time: timeBucket(g.dayT), weather: g.weather, energyValue: c.data.stats?.energy ?? 70,
      playerName: g.save.data.player.name, memoryFact: memFact, lastThingWeDid: lastActivity(c), favouriteItem: favouriteItem(c) || c.data.favouriteItem || null,
      otherCharacter: others[0]?.name || null, season: season().key, itemName: nearItem?.name || null, itemNames: (g.world.items || []).map((i) => i.name),
      timeAgo: gap > 20 * 60 * 1000 ? timeAgoText(gap) : null,
      ...extra,
    };
  }

  // ---------- talking ----------
  async talk(text) {
    const g = this.g, c = this.target();
    this.pushLog('you', text);
    g.save.data.stats.messages = (g.save.data.stats.messages || 0) + 1;
    if (!c) { g.ui.toast(g.world.egg ? 'The egg wiggles… someone is listening 🥚' : 'Nobody is here yet'); if (g.world.egg) g.world.egg.wobble = 1.2; return; }
    ensureDialogueData(c);
    const b = c.brain;
    // wake a sleeper (gently)
    if (c.anim.sleeping) { b?.wake(); c.setEmotion('sleepy', 2); }
    if (b && b.state !== 'flee') { b.set('idle', 6); c.stop(); }
    c.lookAt(...this.cameraSpot(c), 6);
    g.renderer.setFocus(c.x, c.y, true);
    this.focusUntil = g.time + 7;
    // "thinking" dots while the reply forms
    const think = g.speech.say(c, '…', 'thinking', { thought: true, hold: 0.4, speed: 6 });
    const det = detect(text, { items: (g.world.items || []).map((i) => i.name) });
    g.smart?.feedback(c, /\b(ha(ha)+|lol|hehe+|lmao)\b/i.test(text) ? 'laugh' : det.primary);
    const env = this.env(c, { detected: det });
    let reply;
    try { reply = await this.getReply({ character: c, memories: memoryDigest(c, g.save.data), mood: env.mood, playerText: text, env, det }); }
    catch (e) { console.warn('reply failed, using offline', e); reply = offlineReply(c, text, env); }
    if (think) think.closing = true;
    this.applyReply(c, text, det, reply, env);
    this.lastMsgAt = Date.now();
  }
  cameraSpot(c) { const cam = this.g.renderer.camera; if (!cam) return [c.x, c.y + 1]; const W = 10; return [cam.position.x / W, cam.position.z / W]; }

  /**
   * The swappable reply interface: getReply({character, memories, mood, playerText}) -> {text, emotion, action, source}.
   * Provider chain: Smart Mode's local model → Claude proxy (server key + setting) → the scripted engine.
   */
  async getReply({ character, memories, mood, playerText, env, det }) {
    const g = this.g;
    env ||= this.env(character, { detected: det });
    const offline = () => offlineReply(character, playerText, env);
    const claude = g.settings.ai && g.aiAvailable ? () => this.claudeReply({ character, memories, mood, playerText, env, det, offline }) : null;
    if (g.smart?.ready) {
      return g.smart.reply({ c: character, playerText, env, det, offline, claude, log: this.log.slice(-8), memories: memories || [], memoryClauses: memoryClauses(character, g.save.data),
        onStream: (t, b) => this.stream(character, t, b) });
    }
    if (claude) { const r = await claude(); if (r) return { ...r, source: 'claude' }; }
    await wait(rand(350, 700));
    const mine = g.smart?.personalLine(character, det?.primary || 'catchall');
    return mine || { ...offline(), source: 'scripted' };
  }
  /** Claude via the local proxy (the key stays on the server). Resolves to null on any failure. */
  async claudeReply({ character, memories, mood, playerText, env, det, offline }) {
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), 9000);
      const s = character.data;
      const body = {
        character: { name: character.name, species: s.species, traits: env.traits, mood, bond: env.bond, favourites: s.favs, quirks: (s.speech?.slang || []).slice(0, 2) },
        memories, playerName: this.g.save.data.player.name, playerText, recent: this.log.slice(-6),
        world: { time: env.time, weather: env.weather, otherCharacter: env.otherCharacter, items: env.itemNames.slice(-8) },
        intent: det.primary,
      };
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal });
      clearTimeout(to);
      if (!res.ok) throw new Error('ai ' + res.status);
      const j = await res.json();
      if (!j || !j.text) throw new Error('empty');
      const off = offline(); // still run offline to keep emotion/action/anti-repetition state coherent
      return { text: String(j.text).slice(0, 240), emotion: j.emotion || off.emotion, action: j.action === undefined ? off.action : j.action, intent: det.primary, debug: { ...off.debug, ai: true, chosen: { id: 'AI' } } };
    } catch (e) {
      if (!this.aiWarned) { this.aiWarned = true; console.info('AI unavailable, using the offline engine', e?.message); }
      return null;
    }
  }
  /** Smart Mode streams tokens into one bubble: create it on the first words, then grow its text. */
  stream(c, text, bubble) {
    const g = this.g;
    if (!bubble || bubble.done) return g.speech.say(c, text, 'content', { hold: 30, speed: 60, quiet: true });
    bubble.text = text;
    return bubble;
  }

  applyReply(c, playerText, det, reply, env) {
    const g = this.g, b = c.brain;
    this.say(c, reply.text, reply.emotion, reply.bubble);
    if (reply.action) this.act(c, reply.action);
    // stats
    const eff = INTENT_EFFECT[det.primary];
    if (b && eff) { b.add('mood', eff[0]); b.add('trust', eff[1]); b.add('bond', eff[2]); }
    if (b) { b.add('bond', 0.15); b.c.data.counters.chats = (b.c.data.counters.chats || 0) + 1; }
    // personality drifts with how the player treats them
    const drift = TRAIT_DRIFT[det.primary];
    if (drift) for (const [t, v] of drift) driftTrait(c, t, v, g);
    // memory: player name, facts, meaningful moments
    const ent = det.entities;
    if (ent.names[0] && det.primary === 'tell_name') {
      const first = !g.save.data.player.name;
      g.save.data.player.name = ent.names[0];
      remember(c, { what: 'name:' + ent.names[0], clause: 'you told me your name', kind: 'name', valence: 0.6 });
      if (first) g.ui.toast(`${c.name} will remember you, ${ent.names[0]} 💛`);
    }
    for (const f of ent.facts) { const cl = factClause(f); if (cl && addPlayerFact(g.save.data, f, cl)) remember(c, { what: 'fact:' + f.type + ':' + f.value, kind: 'fact', valence: 0.3 }); }
    const mc = MEMORY_CLAUSE[det.primary];
    if (mc) remember(c, { what: det.primary, clause: mc(det.norm), kind: det.primary === 'insult' ? 'hurt' : 'chat', valence: det.primary === 'insult' ? -0.8 : det.primary.startsWith('feel_') ? 0.4 : 0.6, activity: ACTIVITY[det.primary] });
    if (reply.debug?.extras?.includes('callback')) markCallbackUsed(c, env.memoryFact);
    g.save.dirty = true;
    this.renderDebug(c, det, reply);
  }

  say(c, text, emotion, bubble = null) {
    if (typeof text === 'object' && text) { emotion = text.emotion; text = text.text; }
    const g = this.g;
    if (bubble && !bubble.done && !bubble.closing && g.speech.bubbles.includes(bubble)) {
      // finish a streamed bubble in place (no re-typing)
      bubble.text = text; bubble.emotion = emotion || 'content'; bubble.hold = 1.8 + text.length * 0.055; g.ui?.announce?.(`${c.name}: ${text}`);
    } else g.speech.say(c, text, emotion || 'content');
    if (emotion) c.setEmotion(emotion === 'thinking' ? 'thinking' : emotion, 2.4);
    this.pushLog(c.name, text);
    if (g.scene === 'game' && !c.anim.sleeping && Math.hypot(c.vx, c.vy) < 0.05) c.lookAt(...this.cameraSpot(c), 2.5);
    g.renderer.setFocus(c.x, c.y, true);
    this.focusUntil = g.time + Math.min(9, 2.5 + text.length * 0.07);
  }

  /** Reply actions become visible behaviour. */
  act(c, a) {
    const g = this.g, P = g.particles;
    const hearts = (n = 4) => { for (let i = 0; i < n; i++) P.spawn('heart', c.x + rand(-0.05, 0.05), c.y, c.headHeight * 0.9, { vz: rand(0.18, 0.3), life: 1.5, size: 0.03 }); };
    switch (a) {
      case 'dance': c.dance(4.5); remember(c, { what: 'dance', clause: 'we danced together', kind: 'activity', valence: 0.6, activity: 'our little dance' }); break;
      case 'sing': c.setEmotion('sing', 3); for (let i = 0; i < 4; i++) g.after(i * 0.5, () => c.emote(pick(['♪', '♫', '♬']), '#fff1dc')); g.audio.sfx('chime', { pitch: c.look.voice }); break;
      case 'play': c.brain?.set('play', 6); c.jump(0.5); break;
      case 'sleep': c.yawn(); g.after(1.6, () => { c.forcedSleep = true; c.brain?.set('sleep', 25); }); break;
      case 'yawn': c.yawn(); break;
      case 'hearts': case 'comfort': hearts(a === 'comfort' ? 3 : 5); g.audio.sfx('heart'); if (a === 'comfort') c.moveTo(c.x * 0.8, Math.min(0.5, c.y + 0.12), 0.16); break;
      case 'blush': c.setEmotion('shy', 2.2); hearts(2); break;
      case 'sulk': c.setEmotion('sad', 3); c.kick(0.85); g.audio.sfx('sad', { pitch: c.look.voice }); break;
      case 'giggle': c.setEmotion('joy', 1.8); g.audio.sfx('giggle', { pitch: c.look.voice }); c.kick(0.88); break;
      case 'wave': c.setEmotion('happy', 1.8); break;
      case 'jump': c.jump(0.6); break;
      case 'come': { const [x, y] = this.cameraSpot(c); const d = Math.hypot(x, y) || 1; c.moveTo((x / d) * 0.45, (y / d) * 0.45, 0.26); break; }
      case 'follow': c.brain?.follow(15); c.emote('♥', '#ffb3c7'); break;
      case 'spin': c.action = { type: 'dance', t: 0, dur: 1.2, beat: 0 }; c.jump(0.4); break;
      case 'magic': P.burst('sparkle', c.x, c.y, c.headHeight + 0.06, 14, { color: '#ffe9a8' }); g.audio.sfx('sparkle'); c.setEmotion('proud', 2); break;
      case 'sit': c.stop(); c.brain?.set('idle', 8); c.anim.sitting = true; g.after?.(8, () => { c.anim.sitting = false; }); break;
      case 'bow': c.kick(0.75); c.setEmotion('proud', 1.5); break;
      case 'look': c.lookAt(...this.cameraSpot(c), 4); break;
      default: break;
    }
  }

  update(dt) {
    const g = this.g;
    if (this.focusUntil && g.time > this.focusUntil && !g.speech.bubbles.some((b) => !b.done && !b.thought)) { g.renderer.setFocus(0, 0, false); this.focusUntil = 0; }
    if (this.focusUntil) { const c = this.target(); if (c) g.renderer.setFocus(c.x, c.y, true); }
  }

  // ---------- debug panel ----------
  renderDebug(c, det, reply) {
    if (!this.debugOn) return;
    const g = this.g;
    const d = reply.debug || {};
    const sp = c.data.speech || {};
    const row = (k, v) => el('div', { class: 'dbg-row' }, el('b', {}, k), el('span', {}, v));
    this.debugEl.replaceChildren(
      el('div', { class: 'dbg-title' }, '🔧 dialogue debug  (` to close)'),
      row('intents', det.ranked.map((r) => `${r.intent} ${r.weighted}`).join(' · ')),
      row('secondary', d.secondary || '–'),
      row('fixes / neg', [det.fixes.join(', '), det.negations.join(', ')].filter(Boolean).join(' | ') || '–'),
      row('entities', JSON.stringify({ names: det.entities.names, foods: det.entities.foods, places: det.entities.places, facts: det.entities.facts.map((f) => f.type + ':' + f.value) })),
      row('context', d.ctx ? `${d.ctx.mood} · ${d.ctx.traits.join('/')} · ${d.ctx.bond} · ${d.ctx.time} · ${d.ctx.weather} · ${d.ctx.energy || '–'}` : '–'),
      row('voice / pool', `${d.voice || '–'} · ${d.pool || '–'}`),
      row('pack · line', d.chosen ? `${d.chosen.pack || 'core'} · ${d.chosen.id}` : '–'),
      row('chosen', d.chosen ? `${d.chosen.score ?? ''}  ${d.chosen.why || ''}` : '–'),
      row('last idle', g.lastIdlePick ? `${g.lastIdlePick.who}: ${g.lastIdlePick.intent} → ${g.lastIdlePick.pack || 'core'} · ${g.lastIdlePick.id || '–'}` : '–'),
      row('source', (reply.source || 'scripted') + (reply.debug?.smart ? ` · ${reply.debug.smart.ms}ms${reply.debug.smart.attempt ? ' (retry)' : ''}${reply.debug.smart.repaired?.length ? ' · fixed ' + reply.debug.smart.repaired.join(',') : ''}` : '')),
      row('smart mode', g.smart ? g.smart.debugRow() : '–'),
      row('packs', Object.entries(PACKS).map(([k, v]) => `${k} ${v.count}`).join(' · ') || 'loading…'),
      row('extras', (d.extras || []).join(', ') || '–'),
      row('filtered', d.filtered ? `recent ${d.filtered.recent} · tags ${d.filtered.tags} · slots ${d.filtered.slots}` : '–'),
      row('recent', `templates ${sp.recentT?.length || 0}/100 · openers ${sp.recentO?.length || 0}/15 · closers ${sp.recentC?.length || 0}/15`),
      el('div', { class: 'dbg-cands' }, ...(d.candidates || []).slice(0, 8).map((x) => el('div', {}, `${String(x.score).padStart(5)}  ${x.id}  ${x.why}  — ${x.text}`))),
    );
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
