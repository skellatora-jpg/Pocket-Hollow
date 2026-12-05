// The Guide Witch, drawn as a flat 2D chibi (inline SVG) so she always looks like she lives *on* the screen rather
// than in the 3D hollow. Silver hair, violet eyes, a huge black hat with a violet bow, a black dress with violet
// trim and a little star wand.
//
// Every part that changes is its own group, so expressions and poses are just "show this eye set / that mouth /
// rotate this arm". Nothing here knows about the game: guide.js drives it through the WitchArt class.

const NS = 'http://www.w3.org/2000/svg';
const INK = '#2a1838', HAIR = '#ece9f4', HAIR_D = '#b9b2cc', SKIN = '#ffeade', BLACK = '#2b2433', VIO = '#7d55a8', VIO_L = '#a27fd0', GOLD = '#f6c95a';

const star5 = (cx, cy, r, ri = r * 0.45) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rr).toFixed(1) + ' ' + (cy + Math.sin(a) * rr).toFixed(1); } return d + 'Z'; };
const star4 = (cx, cy, r) => `M${cx} ${cy - r} Q${cx + r * 0.18} ${cy - r * 0.18} ${cx + r} ${cy} Q${cx + r * 0.18} ${cy + r * 0.18} ${cx} ${cy + r} Q${cx - r * 0.18} ${cy + r * 0.18} ${cx - r} ${cy} Q${cx - r * 0.18} ${cy - r * 0.18} ${cx} ${cy - r}Z`;

// one open anime eye; dx/dy shift the iris (looking somewhere), hl = highlight kind
const eye = (cx, cy, { dx = 0, dy = 0, hl = 'dot', big = 1 } = {}) => `
  <ellipse cx="${cx}" cy="${cy}" rx="${8.6 * big}" ry="${11 * big}" fill="${INK}"/>
  <ellipse cx="${cx + dx}" cy="${cy + 2 + dy}" rx="${6.6 * big}" ry="${8.4 * big}" fill="url(#gwIris)"/>
  <ellipse cx="${cx + dx}" cy="${cy + 3 + dy}" rx="${3 * big}" ry="${3.8 * big}" fill="#3a1d5c"/>
  ${hl === 'star' ? `<path d="${star4(cx - 2.5 + dx, cy - 3 + dy, 4.6)}" fill="#fff"/><path d="${star4(cx + 3 + dx, cy + 5 + dy, 2.4)}" fill="#fff"/>`
    : `<circle cx="${cx - 3 + dx}" cy="${cy - 4 + dy}" r="${3.1 * big}" fill="#fff"/><circle cx="${cx + 3 + dx}" cy="${cy + 5 + dy}" r="1.5" fill="#fff" opacity="0.9"/>`}
  <path d="M${cx - 10} ${cy - 7} Q${cx} ${cy - 15} ${cx + 10} ${cy - 7}" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>`;
const L = 82, R = 118, EY = 112;   // eye centres
const arcUp = (cx) => `M${cx - 9} ${EY + 3} Q${cx} ${EY - 8} ${cx + 9} ${EY + 3}`;      // ^ (happy)
const arcDown = (cx) => `M${cx - 9} ${EY} Q${cx} ${EY + 7} ${cx + 9} ${EY}`;           // ‿ (closed, calm)
const stroke = (d, w = 3.4) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

const EYES = {
  open: eye(L, EY) + eye(R, EY),
  side: eye(L, EY, { dx: 2.6 }) + eye(R, EY, { dx: 2.6 }),
  up: eye(L, EY, { dx: -1.5, dy: -3 }) + eye(R, EY, { dx: -1.5, dy: -3 }),
  sparkle: eye(L, EY, { hl: 'star' }) + eye(R, EY, { hl: 'star' }),
  wide: `<circle cx="${L}" cy="${EY}" r="9.5" fill="${INK}"/><circle cx="${R}" cy="${EY}" r="9.5" fill="${INK}"/><circle cx="${L}" cy="${EY + 1}" r="5.2" fill="url(#gwIris)"/><circle cx="${R}" cy="${EY + 1}" r="5.2" fill="url(#gwIris)"/><circle cx="${L - 3}" cy="${EY - 3}" r="2.4" fill="#fff"/><circle cx="${R - 3}" cy="${EY - 3}" r="2.4" fill="#fff"/>`,
  happy: stroke(arcUp(L), 3.8) + stroke(arcUp(R), 3.8),
  closed: stroke(arcDown(L), 3.6) + stroke(arcDown(R), 3.6),
  half: [L, R].map((cx) => `<path d="M${cx - 9} ${EY} L${cx + 9} ${EY} Q${cx + 8} ${EY + 10} ${cx} ${EY + 10} Q${cx - 8} ${EY + 10} ${cx - 9} ${EY}Z" fill="url(#gwIris)" stroke="${INK}" stroke-width="2"/>${stroke(`M${cx - 10} ${EY} L${cx + 10} ${EY}`, 3.6)}`).join(''),
  wink: eye(L, EY) + stroke(arcUp(R), 3.8),
  uneven: eye(L, EY) + stroke(`M${R - 9} ${EY - 4} L${R + 7} ${EY + 1} L${R - 9} ${EY + 6}`, 3.4),
  narrow: eye(L, EY) + eye(R, EY) + `<path d="M${L - 12} ${EY - 16} L${L + 12} ${EY - 16} L${L + 12} ${EY - 2} L${L - 12} ${EY - 6}Z M${R - 12} ${EY - 16} L${R + 12} ${EY - 16} L${R + 12} ${EY - 6} L${R - 12} ${EY - 2}Z" fill="${SKIN}"/>` + stroke(`M${L - 11} ${EY - 6} L${L + 11} ${EY - 2} M${R - 11} ${EY - 2} L${R + 11} ${EY - 6}`, 3.4),
};
const BROWS = {
  neutral: 'M76 97 Q82 95 88 97 M112 97 Q118 95 124 97',
  up: 'M75 92 Q82 88 89 92 M111 92 Q118 88 125 92',
  worried: 'M76 98 L88 93 M112 93 L124 98',
  cross: 'M76 93 L88 98 M112 98 L124 93',
  quirk: 'M76 97 Q82 95 88 97 M111 91 Q118 86 125 91',
};
const MOUTHS = {
  smile: stroke('M94 127 Q100 132 106 127', 2.8),
  grin: `<path d="M91 124 Q100 123 109 124 Q107 137 100 137 Q93 137 91 124Z" fill="#c2566e" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="100" cy="133" rx="4.5" ry="2.6" fill="#ff93a8"/><path d="M95 124.5 L97 129 L99 124.5Z" fill="#fff"/>`,
  open: `<path d="M94 125 Q100 124 106 125 Q105 134 100 134 Q95 134 94 125Z" fill="#c2566e" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`,
  small: `<ellipse cx="100" cy="128" rx="3.8" ry="2.6" fill="#c2566e" stroke="${INK}" stroke-width="2.2"/>`,
  o: `<ellipse cx="100" cy="128.5" rx="3.6" ry="4.6" fill="#c2566e" stroke="${INK}" stroke-width="2.2"/>`,
  flat: stroke('M95 128 L105 128', 2.8),
  wobble: stroke('M91 129 Q94 126 97 129 Q100 132 103 129 Q106 126 109 129', 2.6),
  cat: stroke('M92 126 Q96 131 100 127 Q104 131 108 126', 2.6),
  frown: stroke('M95 130 Q100 126 105 130', 2.8),
  hmph: stroke('M95 129 Q101 126 106 128', 2.8),
};
const EXTRAS = {
  sweat: `<path d="M148 92 Q154 102 150 107 Q144 109 143 103 Q144 98 148 92Z" fill="#bfe6ff" stroke="${INK}" stroke-width="2"/>`,
  question: `<text x="150" y="80" font-size="30" font-weight="800" fill="${VIO_L}" stroke="${INK}" stroke-width="1.5" font-family="Fredoka, Nunito, system-ui">?</text>`,
  exclaim: `<text x="152" y="80" font-size="32" font-weight="800" fill="${GOLD}" stroke="${INK}" stroke-width="1.5" font-family="Fredoka, Nunito, system-ui">!</text>`,
  zzz: `<text x="146" y="82" font-size="16" font-weight="800" fill="${VIO_L}" font-family="Fredoka, Nunito, system-ui">z</text><text x="156" y="68" font-size="22" font-weight="800" fill="${VIO_L}" font-family="Fredoka, Nunito, system-ui">Z</text>`,
  sparkles: `<path d="${star4(38, 86, 9)}" fill="${GOLD}"/><path d="${star4(162, 96, 7)}" fill="#fff6c8"/><path d="${star4(156, 70, 5)}" fill="${GOLD}"/>`,
  dots: `<circle cx="150" cy="86" r="3" fill="${VIO_L}"/><circle cx="158" cy="77" r="4" fill="${VIO_L}"/><circle cx="168" cy="66" r="5" fill="${VIO_L}"/>`,
  heart: `<path d="M156 92 C150 84 140 90 148 98 L156 105 L164 98 C172 90 162 84 156 92Z" fill="#ff8fb1" stroke="${INK}" stroke-width="2"/>`,
  blush: `<g stroke="#e0607e" stroke-width="1.6" stroke-linecap="round"><path d="M68 121 L66 127 M73 121 L71 127 M78 121 L76 127 M124 121 L122 127 M129 121 L127 127 M134 121 L132 127"/></g>`,
  note: `<text x="150" y="80" font-size="26" fill="${VIO_L}" font-family="system-ui">♪</text>`,
};

/** expression → which eye set, brows, mouth and little extras */
export const EXPRESSIONS = {
  neutral: { eyes: 'open', brows: 'neutral', mouth: 'smile' },
  happy: { eyes: 'happy', brows: 'neutral', mouth: 'grin' },
  excited: { eyes: 'sparkle', brows: 'up', mouth: 'grin', x: ['sparkles'] },
  curious: { eyes: 'side', brows: 'quirk', mouth: 'small', x: ['question'] },
  thinking: { eyes: 'up', brows: 'quirk', mouth: 'hmph', x: ['dots'] },
  proud: { eyes: 'happy', brows: 'up', mouth: 'smile', x: ['sparkles'] },
  mischievous: { eyes: 'wink', brows: 'cross', mouth: 'cat' },
  confused: { eyes: 'uneven', brows: 'worried', mouth: 'wobble', x: ['question', 'sweat'] },
  embarrassed: { eyes: 'happy', brows: 'worried', mouth: 'wobble', x: ['blush', 'sweat'] },
  surprised: { eyes: 'wide', brows: 'up', mouth: 'o', x: ['exclaim'] },
  concerned: { eyes: 'open', brows: 'worried', mouth: 'frown' },
  sleepy: { eyes: 'half', brows: 'neutral', mouth: 'small', x: ['zzz'] },
  celebrating: { eyes: 'happy', brows: 'up', mouth: 'grin', x: ['sparkles'] },
  encouraging: { eyes: 'open', brows: 'up', mouth: 'smile', x: ['heart'] },
  determined: { eyes: 'narrow', brows: 'cross', mouth: 'hmph' },
  story: { eyes: 'closed', brows: 'neutral', mouth: 'smile', x: ['note'] },
};
const TALK = ['open', 'small', 'o', 'open', 'smile'];   // mouth positions while she talks

/** pose → arm angles (deg, clockwise) and flags. wand arm rests pointing down-left; free arm down-right. */
export const POSES = {
  idle: { wand: -40, free: 50 },
  wave: { wand: -40, free: -70, anim: 'wave' },
  point: { wand: 0, free: 50, aim: true },
  pointLeft: { wand: 0, free: 50 },
  pointRight: { wand: -40, free: -5 },
  pointUp: { wand: 70, free: 50 },
  pointDown: { wand: -80, free: 50 },
  wandUp: { wand: 60, free: 40 },
  cast: { wand: 40, free: -20, anim: 'cast' },
  explain: { wand: -35, free: -12, anim: 'explain' },
  think: { wand: -40, free: -140 },
  read: { wand: -60, free: 40, book: true },
  look: { wand: -40, free: 50, tilt: 9 },
  celebrate: { wand: 70, free: -75, anim: 'cheer' },
  float: { wand: -20, free: 30, legs: 'dangle' },
  sit: { wand: -55, free: 60, legs: 'sit' },
  lean: { wand: -40, free: 20, tilt: -8, lean: true },
  peek: { wand: -50, free: -40, legs: 'hide' },
  confused: { wand: -30, free: -150, tilt: 10 },
  proud: { wand: -70, free: 60, tilt: -6 },
  story: { wand: -60, free: 40, book: true, legs: 'sit' },
  shrug: { wand: -10, free: -25 },
};

const MARKUP = `
<svg class="gw-svg" viewBox="0 0 200 262" xmlns="${NS}" aria-hidden="true">
  <defs>
    <linearGradient id="gwIris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b1f62"/><stop offset="0.55" stop-color="#7d55b8"/><stop offset="1" stop-color="#c9a6f0"/></linearGradient>
    <radialGradient id="gwStarGlow" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff6c8"/><stop offset="0.5" stop-color="#ffe39b" stop-opacity="0.55"/><stop offset="1" stop-color="#ffe39b" stop-opacity="0"/></radialGradient>
    <radialGradient id="gwBook" cx="50%" cy="30%" r="70%"><stop offset="0" stop-color="#fff6c8" stop-opacity="0.9"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="gw-all">
    <g class="gw-tilt gw-hairback">
      <path d="M50 84 Q28 126 40 170 Q46 190 34 206 Q58 204 68 184 L132 184 Q142 204 166 206 Q154 190 160 170 Q172 126 150 84Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M48 140 Q56 160 50 182 M152 140 Q144 160 150 182" fill="none" stroke="${HAIR_D}" stroke-width="2"/>
    </g>
    <g class="gw-legs">
      <g class="gw-leg gw-leg-l"><rect x="86" y="214" width="9" height="26" rx="4" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
        <path d="M81 234 L97 234 L98 251 Q90 256 79 254 Q77 249 81 245Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M79 252 Q90 256 98 251" fill="none" stroke="${VIO}" stroke-width="3"/></g>
      <g class="gw-leg gw-leg-r"><rect x="105" y="214" width="9" height="26" rx="4" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
        <path d="M103 234 L119 234 L121 245 Q123 249 121 254 Q110 256 102 251Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/><path d="M102 251 Q110 256 121 252" fill="none" stroke="${VIO}" stroke-width="3"/></g>
    </g>
    <g class="gw-body">
      <rect x="95" y="138" width="10" height="12" fill="${SKIN}"/>
      <path d="M72 176 Q100 183 128 176 L144 214 Q100 226 56 214Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M56 214 Q100 226 144 214 L146 220 Q100 233 54 220Z" fill="${VIO}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M80 146 Q100 141 120 146 L128 180 Q100 186 72 180Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M93 146 L100 160 L107 146Z" fill="${VIO}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M74 170 Q100 176 126 170 L127 179 Q100 185 73 179Z" fill="${VIO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M124 172 Q138 164 140 176 Q132 180 124 176Z M124 176 Q136 184 132 192 Q126 186 122 178Z" fill="${VIO_L}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>
    <g class="gw-book">
      <ellipse cx="100" cy="172" rx="40" ry="20" fill="url(#gwBook)"/>
      <path d="M74 164 Q87 158 100 166 Q113 158 126 164 L126 186 Q113 180 100 188 Q87 180 74 186Z" fill="#fff6ea" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M100 166 L100 188" stroke="${INK}" stroke-width="2"/>
      <path d="M80 170 L94 168 M80 175 L94 173 M106 168 L120 170 M106 173 L120 175" stroke="${VIO_L}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M72 186 Q87 180 100 190 Q113 180 128 186 L128 190 Q113 184 100 194 Q87 184 72 190Z" fill="${VIO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
    </g>
    <g class="gw-arm gw-arm-wand">
      <path d="M86 146 L62 141 Q50 137 43 146 Q46 159 58 159 L86 157Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M58 140 Q48 137 42 146 Q45 160 56 160 Q51 150 58 140Z" fill="${VIO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <line x1="44" y1="150" x2="20" y2="126" stroke="#6b4a3a" stroke-width="3.6" stroke-linecap="round"/>
      <circle class="gw-glow" cx="17" cy="121" r="18" fill="url(#gwStarGlow)"/>
      <path class="gw-star" d="${star5(17, 121, 10)}" fill="${GOLD}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="44" cy="151" r="5.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
    </g>
    <g class="gw-arm gw-arm-free">
      <path d="M114 146 L138 141 Q150 137 157 146 Q154 159 142 159 L114 157Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M142 140 Q152 137 158 146 Q155 160 144 160 Q149 150 142 140Z" fill="${VIO}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="160" cy="151" r="5.5" fill="${SKIN}" stroke="${INK}" stroke-width="2"/>
      <path d="M163 147 L168 143 M164 151 L170 150" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="gw-tilt gw-head">
      <ellipse cx="100" cy="106" rx="43" ry="38" fill="${SKIN}" stroke="${INK}" stroke-width="2.6"/>
      <ellipse class="gw-blush" cx="71" cy="124" rx="7.5" ry="3.8" fill="#ffadc4" opacity="0.75"/><ellipse class="gw-blush" cx="129" cy="124" rx="7.5" ry="3.8" fill="#ffadc4" opacity="0.75"/>
      ${Object.entries(EYES).map(([k, v]) => `<g data-eyes="${k}">${v}</g>`).join('')}
      ${Object.entries(MOUTHS).map(([k, v]) => `<g data-mouth="${k}">${v}</g>`).join('')}
      <path d="M58 86 Q46 112 52 142 Q54 158 46 170 Q62 164 66 148 Q70 122 66 100Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M142 86 Q154 112 148 142 Q146 158 154 170 Q138 164 134 148 Q130 122 134 100Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M57 88 Q60 66 100 63 Q140 66 143 88 Q141 100 135 108 Q131 95 124 92 Q122 104 113 109 Q112 95 104 90 Q98 104 87 109 Q88 96 80 94 Q74 104 65 108 Q59 99 57 88Z" fill="${HAIR}" stroke="${HAIR_D}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M84 72 Q92 70 98 74 M108 72 Q116 70 122 76" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>
      ${Object.entries(BROWS).map(([k, d]) => `<g data-brows="${k}"><path d="${d}" fill="none" stroke="#8d84a6" stroke-width="2.6" stroke-linecap="round"/></g>`).join('')}
      <g class="gw-hat">
        <path d="M24 70 Q100 46 176 58 Q182 70 168 76 Q100 86 32 84 Q18 80 24 70Z" fill="${VIO}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M26 68 Q100 44 174 56 Q172 64 160 66 Q100 58 40 76 Q26 76 26 68Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M62 66 Q66 36 88 18 Q110 0 140 2 Q158 3 168 18 Q152 12 140 16 Q126 24 128 40 L138 60 Q100 54 62 66Z" fill="${BLACK}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M63 62 Q100 50 137 56 L134 45 Q100 40 67 51Z" fill="${VIO}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M122 50 Q112 34 104 44 Q110 54 122 50Z M122 50 Q136 34 144 46 Q136 56 122 50Z" fill="${VIO_L}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <path d="M120 52 L114 70 L120 66 L124 72 L124 52Z" fill="${VIO}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="122" cy="50" r="4.5" fill="${VIO}" stroke="${INK}" stroke-width="2"/>
      </g>
      ${Object.entries(EXTRAS).map(([k, v]) => `<g data-x="${k}">${v}</g>`).join('')}
    </g>
  </g>
</svg>`;

/** A live instance of the witch's art: expressions, poses, blinking, talking. */
export class WitchArt {
  constructor() {
    const t = document.createElement('template'); t.innerHTML = MARKUP.trim();
    this.svg = t.content.firstChild;
    this.groups = { eyes: [...this.svg.querySelectorAll('[data-eyes]')], mouth: [...this.svg.querySelectorAll('[data-mouth]')], brows: [...this.svg.querySelectorAll('[data-brows]')], x: [...this.svg.querySelectorAll('[data-x]')] };
    this.wand = this.svg.querySelector('.gw-arm-wand'); this.free = this.svg.querySelector('.gw-arm-free');
    this.expr = 'neutral'; this.pose = 'idle'; this.aim = null;
    this.blinkT = 2 + Math.random() * 3; this.blink = 0; this.talking = false; this.talkT = 0; this.mouthI = 0;
    this.setExpression('neutral'); this.setPose('idle');
  }
  show(kind, key) { for (const n of this.groups[kind]) n.style.display = n.dataset[kind === 'x' ? 'x' : kind] === key ? '' : 'none'; }
  showSet(kind, keys) { for (const n of this.groups[kind]) n.style.display = keys.includes(n.dataset.x) ? '' : 'none'; }
  setExpression(e) {
    const E = EXPRESSIONS[e] || EXPRESSIONS.neutral; this.expr = EXPRESSIONS[e] ? e : 'neutral';
    this.show('eyes', E.eyes); this.show('brows', E.brows); this.show('mouth', E.mouth); this.showSet('x', E.x || []);
    this.svg.dataset.expr = this.expr;
  }
  setPose(p) {
    const P = POSES[p] || POSES.idle; this.pose = POSES[p] ? p : 'idle';
    this.svg.dataset.pose = this.pose; this.svg.dataset.legs = P.legs || ''; this.svg.dataset.anim = P.anim || '';
    this.svg.classList.toggle('book', !!P.book);
    this.svg.style.setProperty('--tilt', `${P.tilt || 0}deg`);
    this.setArms(P.wand, P.free);
  }
  setArms(wand, free) { this.wand.style.setProperty('--a', `${wand}deg`); this.free.style.setProperty('--a', `${free}deg`); }
  /** Point the wand at a screen angle (deg, 0 = right, 90 = down). Returns true if she should face the other way. */
  aimAt(angle) {
    // the wand arm is drawn pointing left (180°); flipping her mirrors that to point right
    let a = ((angle % 360) + 360) % 360, flip = false;
    if (a < 90 || a > 270) { flip = true; a = (180 - a + 360) % 360; }
    const rot = Math.max(-85, Math.min(85, a - 180));
    this.wand.style.setProperty('--a', `${rot}deg`);
    return flip;
  }
  talk(on) { this.talking = on; if (!on) this.setExpression(this.expr); }
  update(dt) {
    // blink: half-closed → closed → half → open (about 0.16 s), every few seconds; never while eyes are already shut
    const E = EXPRESSIONS[this.expr];
    if (!['happy', 'closed', 'half'].includes(E.eyes)) {
      this.blinkT -= dt;
      if (this.blinkT <= 0 && !this.blink) { this.blink = 0.16; this.blinkT = 2.2 + Math.random() * 3.6; if (Math.random() < 0.18) this.blinkT = 0.25; }   // sometimes a double blink
      if (this.blink) {
        this.blink = Math.max(0, this.blink - dt);
        const ph = this.blink > 0.11 ? 'half' : this.blink > 0.05 ? 'closed' : this.blink > 0 ? 'half' : E.eyes;
        this.show('eyes', ph);
      }
    }
    if (this.talking) {
      this.talkT -= dt;
      if (this.talkT <= 0) { this.talkT = 0.09 + Math.random() * 0.06; this.mouthI = (this.mouthI + 1 + (Math.random() < 0.3 ? 1 : 0)) % TALK.length; this.show('mouth', TALK[this.mouthI]); }
    }
  }
}
