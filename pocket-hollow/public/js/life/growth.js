import { isHe } from '../character-art.js';
// Phase 18: progression and polish.
// - Witch levels: XP from spells, portal fights and games. Each level gives a talent point and a little more mana.
// - A gentle talent tree: three branches per witch, picked by her personality (bold/shy, tidy/messy, playful/serious).
// - The Grimoire of Achievements: every award, grouped, with hidden ones shown as silhouettes with a hint.
// - Daily and weekly cozy challenges with shard rewards. No timers: unfinished ones just quietly change.
// - Spectator mode for portal fights (friends use boosts on their own) with Nutmeg commentating, and commentary
//   while you watch board games. A battle speed toggle and a one-button "Help!" control.
// - Highlights: the best moment of the last fight is snapped automatically and can be kept in the photo gallery.
// - Main-menu shortcuts (Games, Spellbook, Market, Portal, Grimoire) and menu friends who cast tiny spells and play.
import { el } from '../ui.js';
import { kv } from '../save.js';
import { ACHIEVEMENTS } from '../goals.js';
import { traitTags } from '../brain.js';
import { isHumanoid } from '../character-art.js';
import { BOOSTS } from '../battle/gloomlings.js';
import { rand, pick, chance, clamp, hashStr } from '../util.js';

const MAX_LV = 20;
export const xpFor = (lv) => 30 + lv * 20;          // xp needed to go from lv to lv+1
// ---------- the talent branches (each witch gets the three that match her personality) ----------
export const BRANCHES = {
  bold: { name: 'Brave Heart', icon: '🦁', stat: 'hp', per: 0.1, tiers: ['Sturdy boots', 'Chin up', 'Big breath', 'Second wind'], ability: 'secondwind', abilityDesc: 'Once a fight, pops back up by herself after getting dizzy.', statDesc: '+10% hearts per step' },
  shy: { name: 'Gentle Glow', icon: '🕯️', stat: 'heal', per: 0.15, tiers: ['Soft hands', 'Warm tea', 'Kind words', 'Bubble blanket'], ability: 'teamshield', abilityDesc: 'Wraps everyone in a shield bubble when a fight starts.', statDesc: '+15% healing per step' },
  playful: { name: 'Trickster', icon: '🃏', stat: 'dmg', per: 0.06, tiers: ['Quick wrist', 'Sneaky spin', 'Giggle burst', 'Star burst'], ability: 'starburst', abilityDesc: 'Her big spells, traps and gadgets come back much faster.', statDesc: '+6% spell power per step' },
  serious: { name: 'Scholar', icon: '📚', stat: 'mana', per: 0.08, tiers: ['Neat notes', 'Long study', 'Clever eyes', 'Insight'], ability: 'insight', abilityDesc: 'Learns a Gloomling\'s weakness the moment she sees it.', statDesc: '+8% mana per step' },
  tidy: { name: 'Steady Hands', icon: '🧹', stat: 'guard', per: -0.08, tiers: ['Tidy stance', 'Calm breath', 'Neat dodge', 'Lucky shards'], ability: 'luckyshards', abilityDesc: 'Gloomlings she poofs drop a few more shards.', statDesc: '8% fewer bumps per step' },
  messy: { name: 'Wildcraft', icon: '🌪️', stat: 'dmg', per: 0.08, tiers: ['Wild sparks', 'Muddy boots', 'Tumble spell', 'Confetti splash'], ability: 'splash', abilityDesc: 'When she poofs a Gloomling, the confetti bops the ones nearby.', statDesc: '+8% spell power per step' },
};
const MILESTONES = { 5: 'Apprentice', 10: 'Adept', 15: 'Wise witch', 20: 'Star witch' };

// ---------- challenges ----------
const DAILY = [
  { id: 'poof', n: 15, text: 'Poof {n} Gloomlings', icon: '🎊', r: 15 },
  { id: 'cast', n: 8, text: 'Cast {n} spells', icon: '✨', r: 12 },
  { id: 'gamewin', n: 1, text: 'Win a game against a friend', icon: '🏆', r: 15 },
  { id: 'game', n: 2, text: 'Play {n} games', icon: '🎲', r: 12 },
  { id: 'pets', n: 10, text: 'Give {n} head pats', icon: '🤲', r: 10 },
  { id: 'gift', n: 1, text: 'Give a friend a present', icon: '🎁', r: 15 },
  { id: 'spawn', n: 5, text: 'Spawn {n} things', icon: '🎈', r: 10 },
  { id: 'msg', n: 10, text: 'Chat {n} times', icon: '💬', r: 10 },
  { id: 'trial', n: 1, text: 'Clear a Story Trial', icon: '📜', r: 20 },
  { id: 'buy', n: 1, text: 'Buy something at the Star Market', icon: '🐿️', r: 10 },
];
const WEEKLY = [
  { id: 'poof', n: 120, text: 'Poof {n} Gloomlings', icon: '🎊', r: 80 },
  { id: 'cast', n: 60, text: 'Cast {n} spells', icon: '✨', r: 70 },
  { id: 'gamewin', n: 5, text: 'Win {n} games', icon: '🏆', r: 70 },
  { id: 'trial', n: 3, text: 'Clear {n} Story Trials', icon: '📜', r: 90 },
  { id: 'boss', n: 1, text: 'Calm down a boss', icon: '👑', r: 90 },
  { id: 'gift', n: 4, text: 'Give {n} presents', icon: '🎁', r: 60 },
  { id: 'levels', n: 3, text: 'Friends gain {n} levels', icon: '🌱', r: 80 },
];
const dayKey = () => new Date().toISOString().slice(0, 10);
const weekKey = () => { const d = new Date(); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-w${Math.ceil(((t - y) / 86400000 + 1) / 7)}`; };

// ---------- the Grimoire's awards ----------
const GR = (g) => g.save.data.growth;
const AWARDS = [
  { id: 'm_prank', icon: '🎭', name: 'First prank', desc: 'A friend plays her first harmless prank', test: (g) => (g.save.data.magic?.pranks || 0) >= 1 },
  { id: 'm_cast100', icon: '🪄', name: 'Hundred sparkles', desc: 'Your friends cast 100 spells', test: (g) => (g.save.data.magic?.casts || 0) >= 100 },
  { id: 'g_c4', icon: '🟡', name: 'Four in a row (×10)', desc: 'Win 10 games of Connect 4', test: (g) => (GR(g).count.c4win || 0) >= 10 },
  { id: 'g_win25', icon: '🎲', name: 'Game night regular', desc: 'Win 25 games against your friends', test: (g) => (GR(g).count.gamewin || 0) >= 25 },
  { id: 'k_shop10', icon: '🛍️', name: 'Good customer', desc: 'Buy 10 things at the Star Market', test: (g) => Object.values(g.save.data.market?.bought || {}).reduce((a, b) => a + b, 0) >= 10 },
  { id: 'k_legend', icon: '🌠', name: 'Saved up', desc: 'Buy something legendary', test: (g) => Object.keys(g.save.data.market?.bought || {}).some((k) => /wishstar|golden|theme:golden/.test(k)) || (g.save.data.market?.recent || []).some((r) => r.rarity === 'legendary') },
  { id: 'l_lv5', icon: '🌱', name: 'Apprentice', desc: 'A friend reaches level 5', test: (g) => g.world.characters.some((c) => (c.data.growth?.lv || 1) >= 5) },
  { id: 'l_lv10', icon: '🌳', name: 'Adept', desc: 'A friend reaches level 10', test: (g) => g.world.characters.some((c) => (c.data.growth?.lv || 1) >= 10) },
  { id: 'l_branch', icon: '🌸', name: 'In full bloom', desc: 'Grow a talent branch all the way', test: (g) => g.world.characters.some((c) => Object.values(c.data.growth?.tal || {}).some((t) => t >= 4)) },
  { id: 'd_daily10', icon: '📅', name: 'Cozy routine', desc: 'Finish 10 daily challenges', test: (g) => (GR(g).done.daily || 0) >= 10 },
  { id: 'd_weekly', icon: '🗓️', name: 'Week well spent', desc: 'Finish a weekly challenge', test: (g) => (GR(g).done.weekly || 0) >= 1 },
  { id: 's_watch', icon: '🍿', name: 'Armchair critic', desc: 'Watch a whole portal fight', test: (g) => (GR(g).count.watched || 0) >= 1 },
  { id: 'r_reel', icon: '🎞️', name: 'Highlight reel', desc: 'Keep a battle highlight in the gallery', test: (g) => (GR(g).count.reels || 0) >= 1 },
];
for (const a of AWARDS) if (!ACHIEVEMENTS.some((x) => x.id === a.id)) ACHIEVEMENTS.push(a);
const GAMES_AW = ['firstgame', 'champ', 'stargazer', 'rivals'];
const CATS = [
  ['portal', '🌀 Portal', (id) => id.startsWith('b_') || id === 's_watch' || id === 'r_reel'],
  ['magic', '✨ Magic', (id) => id.startsWith('m_') || /^(trick|chef)/.test(id)],
  ['games', '🎲 Games', (id) => id.startsWith('g_') || GAMES_AW.includes(id)],
  ['growth', '🌱 Growing', (id) => id.startsWith('l_') || id.startsWith('d_')],
  ['market', '🐿️ Market & home', (id) => id.startsWith('k_') || /bridge|decorator|gardener/.test(id)],
  ['secret', '🔮 Secrets', (id) => id.startsWith('h_')],
  ['hollow', '🌿 The hollow', () => true],
];

// ---------- Nutmeg's commentary ----------
const CALL = {
  start: ['and the portal is open! {a} looks ready for anything.', 'here we go, folks! wands up, hats on.', 'what a lovely evening for a bit of gloomling shooing.', 'i\'ve brought snacks. this is going to be good.'],
  wave: ['wave {n}! they keep on coming, bless them.', 'here comes wave {n}. a bit bigger, a bit sillier.', 'wave {n}, and the crowd goes… well, it\'s just me. but i\'m cheering!'],
  combo: ['{n} in a row! that\'s teamwork, that is.', 'ooh, a {n}-hit combo! my tail is fluffed.', 'look at them go! {n} hits!'],
  ko: ['oh dear, {a} is seeing stars. someone help her up!', '{a} is having a little dizzy sit-down.', 'wobble wobble, down goes {a}. she\'s fine, just sleepy.'],
  revive: ['and {a} is back on her feet!', 'up she gets! well done, {a}.'],
  boss: ['oh my whiskers, it\'s {f}! this is the big one!', 'here comes {f}! everybody stay cozy.'],
  big: ['{a} with a BIG spell! confetti everywhere!', 'did you see that? {a} poofed a whole bunch!'],
  boost: ['a {b}! lovely bit of support there.', 'the star keeper sends a {b}. classy.'],
  quiet: ['{a} is doing ever so well.', 'nice footwork from {a}.', 'i\'d give that last spell a nine out of ten. maybe ten.', 'the gloomlings look a bit sleepy now.', 'i love how {a} always says sorry to them.', 'note to self: sell more wands after this.'],
  win: ['and that\'s the round! every gloomling gone home happy!', 'what a show! give them a round of applause!'],
  sleepy: ['and they\'re all having a nap. honestly, fair.', 'the gloomlings got sleepy. a draw, i say!'],
  game: ['{a} is thinking very hard. you can see the little gears.', 'ooh, bold move from {a}!', '{a} and {b}, what a match-up.', 'i\'ve got two acorns on {a}. don\'t tell anyone.', 'this one\'s close!', 'careful now, {b}…', 'a lovely, tidy move.', 'the tension! my tail can\'t take it.'],
};

export class Growth {
  constructor(game) {
    this.g = game; game.growth = this;
    const d = game.save.data;
    const G = (d.growth ||= {});
    G.v ||= 1; G.count ||= {}; G.done ||= {}; G.ch ||= {}; G.highlight ??= null;
    this.G = G;
    this.t = 0; this.menuT = rand(8, 14); this.talkT = 0; this.watchT = 6;
    this.refreshChallenges();
    // XP from spells (magic.cast) and mana from levels (magic.maxMana)
    const mg = game.magic;
    if (mg) {
      const cast = mg.cast.bind(mg);
      mg.cast = (c, s, o = {}) => { const r = cast(c, s, o); try { if (r !== false && c) { this.xp(c, 3, 'spell'); this.count('cast'); } } catch (e) { console.warn('growth', e); } return r; };
      const mm = mg.maxMana.bind(mg);
      mg.maxMana = (c) => Math.round(mm(c) * this.mod(c, 'mana') + ((c?.data?.growth?.lv || 1) - 1) * 2);
    }
    // games: XP for friends who played, wins counted for challenges and awards
    const sh = game.games;
    if (sh?.finish) {
      const fin = sh.finish.bind(sh);
      sh.finish = (o) => {
        try {
          const { def, players = [], winner = null, draw = false, records = true } = o;
          if (records && def) {
            this.count('game');
            const you = players.findIndex((p) => p.kind === 'you');
            if (you >= 0 && winner === you && !draw) { this.count('gamewin'); if (def.id === 'connect4') this.count('c4win'); }
            players.forEach((p, i) => { if (p.kind === 'char' && !p.shadow && p.c) this.xp(p.c, winner === i ? 10 : 5, 'game'); });
          }
        } catch (e) { console.warn('growth', e); }
        return fin(o);
      };
    }
    // presents and market buys count towards challenges
    const mk = game.market;
    if (mk) {
      const gift = mk.gift.bind(mk); mk.gift = (c, o) => { const r = gift(c, o); this.count('gift'); return r; };
      const cb = mk.confirmBuy.bind(mk); mk.confirmBuy = async (o) => { const n = mk.M.spent; const r = await cb(o); if (mk.M.spent > n) this.count('buy'); return r; };
    }
    // commands
    const prev = game.onCommand;
    game.onCommand = (cmd, arg = '', ...a) => {
      if (['awards', 'achievements', 'trophies'].includes(cmd)) { this.open('awards'); return true; }
      if (['levels', 'level', 'talents', 'talent', 'growth'].includes(cmd)) { this.open('levels', arg.trim()); return true; }
      if (['challenges', 'challenge', 'daily', 'weekly'].includes(cmd)) { this.open('challenges'); return true; }
      if (['highlight', 'highlights', 'replay'].includes(cmd)) { this.open('highlights'); return true; }
      return prev ? prev(cmd, arg, ...a) : false;
    };
    // the Book tab gets a Grimoire card
    const pm = game.pocketMenu;
    if (pm?.bookPanel) { const bp = pm.bookPanel.bind(pm); pm.bookPanel = () => { const b = bp(); try { b?.prepend?.(this.bookCard(pm)); } catch (e) { console.warn('grimoire card', e); } return b; }; }
    this.buildMenuShortcuts();
    this.keys();
  }
  toast(t, icon = '🌱') { this.g.ui.toast(t, { icon }); }

  // ================================================================= levels and talents
  gd(c) {
    const D = (c.data.growth ||= {});
    D.lv ||= 1; D.xp ||= 0; D.pts ??= 0; D.tal ||= {};
    return D;
  }
  branches(c) { return traitTags(c.data.traits || {}).filter((t) => BRANCHES[t]); }
  /** Multiplier for a stat from the talents she's grown: hp, heal, dmg, mana, guard. */
  mod(c, stat) {
    if (!c?.data) return 1;
    const D = c.data.growth; if (!D?.tal) return 1;
    let m = 1;
    for (const [b, n] of Object.entries(D.tal)) { const B = BRANCHES[b]; if (B && B.stat === stat && n > 0) m *= 1 + B.per * Math.min(n, 4); }
    return m;
  }
  has(c, ability) { const D = c?.data?.growth; if (!D?.tal) return false; return Object.entries(D.tal).some(([b, n]) => n >= 4 && BRANCHES[b]?.ability === ability); }
  xp(c, n, why) {
    if (!c?.data || !isHumanoid(c.look?.species)) return;
    const D = this.gd(c); if (D.lv >= MAX_LV) return;
    D.xp += n;
    const from = D.lv;
    while (D.lv < MAX_LV && D.xp >= xpFor(D.lv)) { D.xp -= xpFor(D.lv); D.lv++; D.pts++; this.count('levels'); }
    if (D.lv > from) {
      // one cheer per witch, however many levels at once
      const g = this.g, lv = D.lv, title = [...Array(lv - from)].map((_, i) => MILESTONES[from + 1 + i]).filter(Boolean).pop(), k = lv - from;
      clearTimeout(this.lvTimer?.[c.id]); (this.lvTimer ||= {})[c.id] = setTimeout(() => {
        this.toast(`${c.name} reached level ${lv}${title ? ` · ${title}` : ''}! ${k > 1 ? k + ' talent points' : 'A talent point'} to grow 🌱`, '🌟');
        g.particles.burst('star', c.x, c.y, c.headHeight, 14, { color: '#ffe39b' }); c.cheer?.(); g.audio.sfx('hatch');
      }, 400);
    }
    this.g.save.markDirty?.();
  }
  grow(c, b) {
    const D = this.gd(c), B = BRANCHES[b]; if (!B || !this.branches(c).includes(b)) return false;
    const n = D.tal[b] || 0;
    if (n >= 4 || D.pts < 1) return false;
    if (D.lv < 2 + n * 3) { this.toast(`${B.tiers[n]} needs level ${2 + n * 3}`); return false; }
    D.tal[b] = n + 1; D.pts--;
    this.g.particles.burst('sparkle', c.x, c.y, c.headHeight, 12, { color: '#9fe3c8' }); this.g.audio.sfx('chime', { pitch: 1.2 });
    if (n + 1 === 4) this.toast(`${c.name} learned ${B.tiers[3]}! ${B.abilityDesc}`, B.icon);
    this.g.save.markDirty?.();
    return true;
  }

  // ================================================================= challenges
  stat(k) { const s = this.g.save.data.stats || {}; return k === 'pets' ? s.pets || 0 : k === 'msg' ? s.messages || 0 : k === 'spawn' ? s.itemsSpawned || 0 : this.G.count[k] || 0; }
  count(k, n = 1) { this.G.count[k] = (this.G.count[k] || 0) + n; }
  refreshChallenges() {
    const G = this.G, dk = dayKey(), wk = weekKey();
    const make = (pool, seed, k) => [...pool].sort((a, b) => hashStr(a.id + seed) - hashStr(b.id + seed)).slice(0, k).map((c) => ({ id: c.id, n: c.n, base: this.stat(c.id), r: c.r, claimed: false }));
    if (G.ch.day !== dk) { G.ch.day = dk; G.ch.daily = make(DAILY, dk, 3); }
    if (G.ch.week !== wk) { G.ch.week = wk; G.ch.weekly = make(WEEKLY, wk, 2); }
  }
  progress(ch) { return clamp(this.stat(ch.id) - ch.base, 0, ch.n); }
  claim(ch, kind) {
    if (ch.claimed || this.progress(ch) < ch.n) return;
    ch.claimed = true; this.G.done[kind] = (this.G.done[kind] || 0) + 1;
    this.g.shards?.add(ch.r, 'challenge'); this.g.audio.sfx('hatch'); this.g.particles.burst('confetti', 0, 0, 0.2, 20);
    this.g.save.markDirty?.();
  }
  readyCount() { const C = this.G.ch; return [...(C.daily || []), ...(C.weekly || [])].filter((c) => !c.claimed && this.progress(c) >= c.n).length; }

  // ================================================================= battle hooks (called from battle.js)
  onBattleStart(B) {
    const g = this.g, P = g.battle.d.pref;
    B.spectate = !!P.spectate; B.hl = { score: 0 }; B.ticker = []; B.seen = { wave: 0, combo: 0, kos: 0, boss: null, poofs: 0 };
    for (const w of B.ws.values()) {
      const c = w.c;
      w.max = Math.round(100 * this.mod(c, 'hp')); w.hp = w.max;
      if (this.has(c, 'teamshield')) for (const o of B.ws.values()) o.shield = Math.max(o.shield, 6);
      w.second = this.has(c, 'secondwind');
    }
    if (B.spectate) { this.count('watchStart'); this.call('start', { a: pick([...B.ws.values()]).c.name }); }
  }
  dmg(w) { return this.mod(w.c, 'dmg'); }
  guard(w) { return this.mod(w.c, 'guard'); }
  heal(w) { return this.mod(w.c, 'heal'); }
  bigCd(w) { return this.has(w.c, 'starburst') ? 0.55 : 1; }
  knows(c) { return this.has(c, 'insight'); }
  onKO(w) {
    const B = this.g.battle.B;
    if (w.second) { w.second = false; this.g.after(1.4, () => { if (this.g.battle.B === B && w.ko) { this.g.battle.revive(w, null); this.toast(`${w.c.name} found ${isHe(w.c) ? 'his' : 'her'} second wind!`, '🦁'); } }); }
  }
  onPoof(f, w) {
    const g = this.g, B = g.battle.B; if (!B) return 0;
    if (w) this.xp(w.c, f.def.boss ? 25 : f.def.mini ? 10 : 2, 'battle');
    this.count('poof');
    if (f.def.boss) this.count('boss');
    let extra = 0;
    if (w && this.has(w.c, 'luckyshards')) extra = f.def.boss ? 4 : 1;
    if (w && this.has(w.c, 'splash')) for (const o of B.foes) if (!o.dead && o !== f && Math.hypot(o.x - f.x, o.y - f.y) < 0.14) g.battle.damage(o, 6, 'mischief', null);
    // highlight: the best moment of this fight
    const score = f.def.boss ? 100 : f.def.mini ? 50 : B.combo >= 8 ? 20 + B.combo : 5;
    if (score > B.hl.score + 4) {
      const who = w?.c?.name || 'everyone';
      B.hl.score = score;
      B.hl.text = f.def.boss ? `${who} calmed down ${f.def.name}!` : f.def.mini ? `${who} poofed ${f.def.name}` : B.combo >= 8 ? `a ${B.combo}-hit combo` : `${who} poofed a ${f.def.name}`;
      this.snap(B);
    }
    return extra;
  }
  /** Grab this frame (3D + overlay) as a small JPEG for the highlight. */
  snap(B) {
    const st = this.g.styleSys;
    if (!st || st.snapNext || st.photo || this.snapT > this.t) return;
    this.snapT = this.t + 1.2;
    st.snapNext = () => {
      try {
        const r = this.g.renderer, a = r.canvas3d, b = r.canvas; if (!a || !b) return;
        const w = 480, h = Math.round(a.height * (w / a.width));
        const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
        x.drawImage(a, 0, 0, w, h); x.drawImage(b, 0, 0, w, h);
        B.hl.img = cv.toDataURL('image/jpeg', 0.78);
      } catch (e) { console.warn('highlight', e); }
    };
  }
  onBattleEnd(S, B) {
    const g = this.g;
    if (S.won) for (const w of B.ws.values()) this.xp(w.c, 15, 'battle');
    if (S.won && S.trial) this.count('trial');
    if (B.spectate && (S.won || S.why !== 'closed' || B.t > 40)) this.count('watched');
    if (B.hl.img) { this.G.highlight = { img: B.hl.img, text: B.hl.text, when: Date.now(), mode: S.trial ? `Trial ${S.trial.id}` : `Portal wave ${S.wave}` }; S.highlight = this.G.highlight; }
    if (B.spectate) this.call(S.won ? 'win' : 'sleepy', {}, true);
    g.save.markDirty?.();
  }
  endExtras(S) {
    const H = S.highlight;
    const lv = this.g.battle?.fighters?.().map((c) => `${c.name} Lv ${this.gd(c).lv}`).join(' · ');
    return el('div', { class: 'pm-col' },
      lv ? el('p', { class: 'pm-hint' }, `🌱 ${lv}`) : null,
      H ? el('figure', { class: 'gw-hl' }, el('img', { src: H.img, alt: `Highlight: ${H.text}` }), el('figcaption', {}, `🎞️ Best moment: ${H.text}`), el('button', { class: 'pm-chip', onclick: (e) => { this.keepHighlight(); e.currentTarget.disabled = true; e.currentTarget.textContent = '✓ in the gallery'; } }, '📷 Keep in the gallery')) : null);
  }
  keepHighlight() {
    const H = this.G.highlight; if (!H) return;
    const list = kv.getJSON('pockethollow.photos', []); list.push({ src: H.img, when: Date.now() }); while (list.length > 12) list.shift();
    while (!kv.setJSON('pockethollow.photos', list) && list.length > 1) list.shift();
    this.count('reels'); this.g.audio.sfx('chime', { pitch: 1.4 }); this.g.save.markDirty?.();
  }
  decorateHud(hud, battle) {
    const B = battle.B; if (!B || !hud) return;
    const speed = el('button', { class: 'pm-chip gw-speed', 'aria-label': 'Battle speed', onclick: () => { battle.speed = (battle.speed || 1) >= 3 ? 1 : (battle.speed || 1) + 1; speed.textContent = `⏩ ×${battle.speed}`; } }, `⏩ ×${battle.speed || 1}`);
    const help = el('button', { class: 'pill pill-mint gw-help', 'aria-label': 'Help! Uses the best star boost (space)', onclick: () => this.help() }, '✨ Help!');
    this.helpBtn = help;
    this.tickerEl = el('div', { class: 'gw-ticker' + (B.spectate ? '' : ' hidden'), role: 'status', 'aria-live': 'polite' });
    hud.querySelector('.bt-top')?.append(speed);
    hud.append(help, this.tickerEl);
    if (battle.d.pref.oneButton) hud.classList.add('one-button');
    if (B.spectate) hud.classList.add('spectating');
  }
  /** One button: picks whichever boost helps most right now. */
  bestBoost(B) {
    const ws = [...B.ws.values()], afford = (id) => B.meter >= BOOSTS.find((b) => b.id === id).cost;
    const kos = ws.filter((w) => w.ko).length, low = ws.filter((w) => !w.ko && w.hp < w.max * 0.45).length;
    const near = B.foes.filter((f) => !f.dead && ws.some((w) => Math.hypot(w.c.x - f.x, w.c.y - f.y) < 0.18)).length;
    if ((kos || low >= 2) && afford('rain')) return 'rain';
    if (near >= 4 && afford('freeze')) return 'freeze';
    if (near >= 2 && afford('shield')) return 'shield';
    if (B.bossFoe && !B.bossFoe.dead && afford('glow')) return 'glow';
    if (B.foes.length >= 6 && afford('glow')) return 'glow';
    return afford('shield') && (low || near) ? 'shield' : null;
  }
  help() {
    const bt = this.g.battle, B = bt?.B; if (!B) return;
    const id = this.bestBoost(B);
    if (!id) { this.toast('The Star Meter is still filling up ⭐', '⭐'); this.g.audio.sfx('error'); return; }
    bt.boost(id);
  }
  keys() {
    addEventListener('keydown', (e) => {
      if (e.key !== ' ' || !this.g.battle?.B || /input|textarea/i.test(e.target?.tagName || '')) return;
      e.preventDefault(); this.help();
    });
  }
  /** Nutmeg says something in the ticker. */
  call(kind, v = {}, force = false) {
    if (!this.tickerEl?.isConnected && !force && !this.watchEl) return;
    if (!force && this.t < this.talkT) return;
    this.talkT = this.t + 3.5;
    let line = pick(CALL[kind] || CALL.quiet).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
    if (v.he) line = line.replace(/\bshe's\b/g, "he's").replace(/\bshe\b/g, 'he').replace(/\bher (up|feet)\b/g, (m, w) => (w === 'up' ? 'him up' : 'his feet'));
    const target = this.tickerEl?.isConnected ? this.tickerEl : this.watchEl;
    if (!target) return;
    target.replaceChildren(el('span', { 'aria-hidden': 'true' }, '🐿️ '), el('b', {}, 'Nutmeg: '), line);
    target.classList.remove('pop'); void target.offsetWidth; target.classList.add('pop');
  }
  updateBattle(dt) {
    const bt = this.g.battle, B = bt?.B; if (!B || B.ended) return;
    if (this.helpBtn) { const ok = !!this.bestBoost(B) && B.phase === 'fight'; this.helpBtn.disabled = !ok; this.helpBtn.classList.toggle('ready', ok); }
    if (!B.spectate) return;
    const S = B.seen, ws = [...B.ws.values()];
    // friends spend the Star Meter themselves when you're just watching
    if ((this.autoT = (this.autoT || 0) - dt) <= 0 && B.phase === 'fight') { this.autoT = 2.5; const id = this.bestBoost(B); if (id && (B.meter > 70 || id === 'rain')) { bt.boost(id); this.call('boost', { b: BOOSTS.find((b) => b.id === id).name.toLowerCase() }, true); } }
    const a = () => (pick(ws.filter((w) => !w.ko)) || ws[0]).c.name;
    if (B.wave > S.wave) { S.wave = B.wave; if (B.wave > 1) this.call('wave', { n: B.wave }, true); }
    if (B.bossFoe && !B.bossFoe.dead && S.boss !== B.bossFoe) { S.boss = B.bossFoe; this.call('boss', { f: B.bossFoe.def.name }, true); }
    if (B.kos > S.kos) { S.kos = B.kos; const w = ws.find((x) => x.ko); if (w) this.call('ko', { a: w.c.name, he: isHe(w.c) }, true); }
    if (B.combo >= 10 && B.combo >= S.combo + 10) { S.combo = B.combo; this.call('combo', { n: B.combo }); }
    if (B.combo < 3) S.combo = 0;
    if (B.poofs - S.poofs >= 3) { S.poofs = B.poofs; if (chance(0.5)) this.call('big', { a: a() }); }
    if (chance(dt * 0.12)) this.call('quiet', { a: a() });
  }

  // ================================================================= the Grimoire window
  bookCard(menu) {
    const n = this.readyCount();
    return el('div', { class: 'pm-card mk-sign gw-sign' },
      el('span', { class: 'mk-nut', 'aria-hidden': 'true' }, '📕'),
      el('div', {}, el('b', {}, 'Grimoire of Achievements'), el('small', { class: 'pm-hint' }, n ? `${n} challenge reward${n > 1 ? 's' : ''} ready to collect!` : 'Awards, witch levels and talents, challenges, highlights')),
      el('button', { class: 'pill pill-mint pm-first', onclick: () => { menu.close(); this.open(n ? 'challenges' : 'awards'); } }, '📕 Open'));
  }
  open(tab = 'awards', who = '') {
    const g = this.g; this.refreshChallenges();
    this.tab = tab;
    if (who) { const c = g.world.characters.find((x) => x.name.toLowerCase() === who.toLowerCase()); if (c) this.who = c.id; }
    this.body = el('div', { class: 'gw' });
    this.modal = g.ui.modal('Grimoire of Achievements', this.body, { icon: '📕', wide: true });
    this.render(); g.audio.sfx('page');
  }
  render() {
    if (!this.body?.isConnected) return;
    const tabs = [['awards', '🏆 Awards'], ['levels', '🌱 Levels & talents'], ['challenges', `📅 Challenges${this.readyCount() ? ' •' : ''}`], ['highlights', '🎞️ Highlights']];
    const bar = el('div', { class: 'mk-tabs', role: 'tablist' }, ...tabs.map(([k, t]) => el('button', { class: 'pm-chip' + (this.tab === k ? ' on' : ''), role: 'tab', 'aria-selected': String(this.tab === k), onclick: () => { this.tab = k; this.render(); } }, t)));
    const main = this.tab === 'levels' ? this.levelsView() : this.tab === 'challenges' ? this.challengesView() : this.tab === 'highlights' ? this.highlightsView() : this.awardsView();
    this.body.replaceChildren(bar, main);
  }
  awardsView() {
    const got = this.g.save.data.achievements || {};
    const groups = new Map(CATS.map(([k, n]) => [k, { n, list: [] }]));
    for (const a of ACHIEVEMENTS) { const cat = CATS.find(([, , f]) => f(a.id))[0]; groups.get(cat).list.push(a); }
    const total = ACHIEVEMENTS.length, have = ACHIEVEMENTS.filter((a) => got[a.id]).length;
    return el('div', { class: 'pm-col' },
      el('div', { class: 'gw-progress' }, el('b', {}, `${have} / ${total}`), el('span', { class: 'bt-bar' }, el('i', { style: `width:${(have / total) * 100}%` }))),
      ...[...groups.values()].filter((G) => G.list.length).map((G) => el('div', { class: 'pm-sec' }, el('h4', {}, `${G.n} · ${G.list.filter((a) => got[a.id]).length}/${G.list.length}`),
        el('div', { class: 'gw-awards' }, ...G.list.map((a) => { const on = !!got[a.id], secret = !on && a.hint;
          return el('div', { class: 'gw-award' + (on ? ' got' : ''), title: on ? a.desc : secret ? a.hint : a.desc },
            el('span', { class: 'gw-ico', 'aria-hidden': 'true' }, on ? a.icon : secret ? '❔' : a.icon),
            el('b', {}, on || !secret ? a.name : '???'), el('small', {}, on ? a.desc : secret ? a.hint : a.desc),
            on ? el('small', { class: 'mk-own' }, '✓ ' + new Date(got[a.id]).toLocaleDateString()) : null); })))));
  }
  levelsView() {
    const g = this.g, cs = g.world.characters.filter((c) => isHumanoid(c.look.species));
    if (!cs.length) return el('p', { class: 'pm-hint' }, 'Your witch friends will grow here once they arrive.');
    const c = cs.find((x) => x.id === this.who) || cs[0]; this.who = c.id;
    const D = this.gd(c), need = xpFor(D.lv);
    const pickRow = el('div', { class: 'pm-chips' }, ...cs.map((x) => el('button', { class: 'pm-chip' + (x === c ? ' on' : ''), onclick: () => { this.who = x.id; this.render(); } }, `${x.name} · Lv ${this.gd(x).lv}${this.gd(x).pts ? ' •' : ''}`)));
    const head = el('div', { class: 'gw-lv' },
      el('div', { class: 'gw-lvnum', 'aria-label': `Level ${D.lv}` }, el('small', {}, 'Lv'), el('b', {}, String(D.lv))),
      el('div', { class: 'pm-col' }, el('b', {}, `${c.name}${MILESTONES[Object.keys(MILESTONES).filter((k) => D.lv >= k).pop()] ? ' · ' + MILESTONES[Object.keys(MILESTONES).filter((k) => D.lv >= k).pop()] : ''}`),
        D.lv >= MAX_LV ? el('small', {}, 'Highest level! ✦') : el('span', { class: 'bt-bar' }, el('i', { style: `width:${(D.xp / need) * 100}%` })),
        el('small', { class: 'pm-hint' }, D.lv >= MAX_LV ? '' : `${D.xp} / ${need} XP · from spells, portal fights and games · +2 mana per level`),
        el('small', {}, D.pts ? `🌱 ${D.pts} talent point${D.pts > 1 ? 's' : ''} to grow` : 'No talent points right now')));
    const tree = el('div', { class: 'gw-tree' }, ...this.branches(c).map((b) => {
      const B = BRANCHES[b], n = D.tal[b] || 0;
      return el('div', { class: 'gw-branch' }, el('h4', {}, `${B.icon} ${B.name}`), el('small', { class: 'pm-hint' }, B.statDesc),
        ...B.tiers.map((t, i) => { const owned = i < n, next = i === n, lvNeed = 2 + i * 3, can = next && D.pts > 0 && D.lv >= lvNeed;
          return el('button', { class: 'gw-node' + (owned ? ' on' : '') + (can ? ' can' : '') + (i === 3 ? ' ability' : ''), disabled: !can, 'aria-label': `${t}${owned ? ', grown' : `, needs level ${lvNeed}`}`, title: i === 3 ? B.abilityDesc : B.statDesc, onclick: () => { if (this.grow(c, b)) this.render(); } },
            el('span', {}, owned ? '✿' : i === 3 ? '★' : '○'), el('b', {}, t), el('small', {}, owned ? 'grown' : i === 3 ? B.abilityDesc : `Lv ${lvNeed}`)); }));
    }));
    return el('div', { class: 'pm-col' }, pickRow, head, el('p', { class: 'pm-hint' }, 'Three branches that suit her personality. Grow a branch step by step; the last step is a special ability.'), tree);
  }
  challengesView() {
    const C = this.G.ch;
    const row = (ch, kind) => { const def = (kind === 'daily' ? DAILY : WEEKLY).find((x) => x.id === ch.id); const p = this.progress(ch), done = p >= ch.n;
      return el('div', { class: 'gw-ch' + (ch.claimed ? ' claimed' : done ? ' done' : '') },
        el('span', { class: 'gw-ico', 'aria-hidden': 'true' }, def.icon),
        el('div', { class: 'pm-col' }, el('b', {}, def.text.replace('{n}', ch.n)), el('span', { class: 'bt-bar' }, el('i', { style: `width:${(p / ch.n) * 100}%` })), el('small', {}, `${p} / ${ch.n}`)),
        ch.claimed ? el('span', { class: 'mk-own' }, '✓') : el('button', { class: 'pm-chip ' + (done ? 'mint' : 'dim'), disabled: !done, onclick: () => { this.claim(ch, kind); this.render(); } }, `${ch.r} ✦`)); };
    return el('div', { class: 'pm-col' },
      el('p', { class: 'pm-hint' }, 'Little things to do whenever you feel like it. Nothing is lost if you don\'t: new ones simply turn up.'),
      el('h4', {}, '☀️ Today'), ...(C.daily || []).map((c) => row(c, 'daily')),
      el('h4', {}, '🗓️ This week'), ...(C.weekly || []).map((c) => row(c, 'weekly')),
      el('small', { class: 'pm-hint' }, `Finished so far: ${this.G.done.daily || 0} daily · ${this.G.done.weekly || 0} weekly`));
  }
  highlightsView() {
    const H = this.G.highlight;
    if (!H) return el('p', { class: 'pm-hint' }, 'The best moment of your last portal fight is kept here. Open a portal to make one! 🌀');
    return el('div', { class: 'pm-col' }, el('figure', { class: 'gw-hl big' }, el('img', { src: H.img, alt: `Highlight: ${H.text}` }), el('figcaption', {}, `${H.text} · ${H.mode} · ${new Date(H.when).toLocaleString()}`)),
      el('div', { class: 'pm-row' }, el('button', { class: 'pill pill-mint', onclick: (e) => { this.keepHighlight(); e.currentTarget.disabled = true; e.currentTarget.textContent = '✓ in the gallery'; } }, '📷 Keep in the gallery'),
        el('button', { class: 'pill pill-cream', onclick: () => { this.modal?.close(); this.g.chat.command('/photo'); } }, '🎨 Take a photo with effects')));
  }

  // ================================================================= main menu
  buildMenuShortcuts() {
    const g = this.g, m = g.menu; if (!m?.buttons) return;
    const go = (fn) => () => { g.audio.sfx('click'); this.afterPlay = fn; if (g.scene === 'menu') g.play(); };
    const chip = (label, icon, fn) => el('button', { class: 'pm-chip gw-menu-chip', onclick: go(fn), onpointerenter: (e) => m.hoverBtn?.(e.currentTarget) }, el('span', { 'aria-hidden': 'true' }, icon + ' '), label);
    this.menuRow = el('nav', { class: 'gw-menu', 'aria-label': 'Jump straight to' },
      chip('Games', '🎲', () => g.pocketMenu?.show('games')),
      chip('Spellbook', '📖', () => g.chat.command('/spellbook')),
      chip('Market', '🐿️', () => g.market?.open()),
      !g.battle?.locked && chip('Portal', '🌀', () => g.battle?.openSetup()),
      chip('Grimoire', '📕', () => this.open()));
    m.buttons.after(this.menuRow);
  }
  updateMenu(dt) {
    const g = this.g;
    // menu friends now and then cast a tiny spell or play a quick clapping game
    if ((this.menuT -= dt) > 0) return;
    this.menuT = rand(9, 16);
    const cs = g.world.characters.filter((c) => !c.anim.sleeping);
    if (!cs.length) return;
    if (cs.length >= 2 && chance(0.4)) {
      const [a, b] = [...cs].sort(() => Math.random() - 0.5);
      a.lookAt(b.x, b.y, 3); b.lookAt(a.x, a.y, 3);
      for (let i = 0; i < 3; i++) setTimeout(() => { if (g.scene !== 'menu') return; a.jump?.(); b.jump?.(); g.audio.sfx('tap', { pitch: 1 + i * 0.15, vol: 0.4 }); }, 500 + i * 450);
      setTimeout(() => { if (g.scene !== 'menu') return; const w = chance(0.5) ? a : b; w.cheer?.(); g.particles.burst('star', w.x, w.y, w.headHeight, 6, { color: '#ffe39b' }); }, 2000);
    } else {
      const c = pick(cs); c.armTarget = 1;
      setTimeout(() => { c.armTarget = 0; if (g.scene !== 'menu') return; g.particles.burst('sparkle', c.x, c.y, c.headHeight * 1.1, 12, { color: pick(['#ffe39b', '#9fe3c8', '#ffb3c7', '#c9b0f0']) }); g.audio.sfx('sparkle', { vol: 0.4 }); }, 700);
    }
  }

  // ================================================================= every frame
  update(dt) {
    const g = this.g; this.t += dt;
    if (g.scene === 'menu') { this.updateMenu(dt); return; }
    if (this.afterPlay && g.scene === 'game' && !g.busy && !g.hatch && !g.world.egg && g.world.characters.length) { const f = this.afterPlay; this.afterPlay = null; g.after(0.8, () => { try { f(); } catch (e) { console.warn('menu shortcut', e); } }); }
    try { this.updateBattle(dt); } catch (e) { console.warn('growth battle', e); }
    // commentary while you watch a board game
    const T = g.games?.table;
    if (T?.mode === 'watch' && T.L?.isConnected) {
      if (!this.watchEl?.isConnected) { this.watchEl = el('div', { class: 'gw-ticker gw-watch', role: 'status', 'aria-live': 'polite' }); (T.bar || T.L).append(this.watchEl); this.watchT = 2; }
      if ((this.watchT -= dt) <= 0) {
        this.watchT = rand(6, 10);
        const ps = (T.players || []).filter((p) => p.kind === 'char');
        this.call('game', { a: ps[0]?.c?.name || ps[0]?.name || 'she', b: ps[1]?.c?.name || ps[1]?.name || 'her friend' }, true);
      }
    } else if (this.watchEl) { this.watchEl.remove(); this.watchEl = null; }
    if ((this.chT = (this.chT || 0) - dt) <= 0) { this.chT = 30; this.refreshChallenges(); }
  }
}
