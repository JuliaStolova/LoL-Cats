/* LoL Cats – procedural SVG kitties. Every champion becomes a unique cat:
 *  • fur & pattern are seeded from the champion id
 *  • eye colour follows damage type / class
 *  • the hat/accessory follows the champion's class
 *  • the champion's portrait hangs on the collar as a name tag
 */
(function () {
  const LC = window.LC;
  const { createElement: h, useId } = React;
  const html = htm.bind(h);
  LC.html = html;

  const hash = (s) => { let x = 2166136261; for (const ch of s) { x ^= ch.charCodeAt(0); x = Math.imul(x, 16777619); } return x >>> 0; };
  LC.hash = hash;

  const FURS = [
    { fur: '#f6a65a', dark: '#d97c2e', light: '#fde7cf', name: 'ginger' },
    { fur: '#a3a8bf', dark: '#6f7591', light: '#e6e8f2', name: 'grey' },
    { fur: '#3d3249', dark: '#241c2d', light: '#f4eef7', name: 'void' },
    { fur: '#f2e1c0', dark: '#c9a66b', light: '#fff8ea', name: 'cream' },
    { fur: '#fbf7f5', dark: '#d8ccd0', light: '#ffffff', name: 'snow' },
    { fur: '#93623f', dark: '#6a432a', light: '#ecd7c3', name: 'cocoa' },
    { fur: '#c8b4e6', dark: '#9b82c9', light: '#f3edfb', name: 'lilac' },
    { fur: '#e9b9c8', dark: '#c47f97', light: '#fdf0f4', name: 'rose' },
  ];
  const PATTERNS = ['plain', 'tabby', 'siamese', 'tuxedo', 'calico', 'tabby', 'socks'];
  const EYES = { AD: '#f59e0b', AP: '#8b5cf6', tank: '#10b981', support: '#38bdf8' };
  const ROLE_COLLAR = { top: '#e0628f', jungle: '#22c55e', mid: '#8b5cf6', adc: '#f59e0b', support: '#38bdf8' };

  // a few hand-picked looks so famous champions feel right
  const SPECIAL = {
    Yuumi: { fur: 4, pattern: 'plain', eyes: '#38bdf8' }, Rengar: { fur: 3, pattern: 'tabby' }, Ahri: { fur: 4, pattern: 'plain' },
    Annie: { fur: 0, pattern: 'plain' }, Gnar: { fur: 0, pattern: 'tabby' }, Teemo: { fur: 5, pattern: 'socks' },
    Nasus: { fur: 5, pattern: 'siamese' }, Warwick: { fur: 1, pattern: 'tabby' }, Kindred: { fur: 4, pattern: 'tuxedo' },
    Evelynn: { fur: 2, pattern: 'plain', eyes: '#e0628f' }, Neeko: { fur: 6, pattern: 'calico' }, Jinx: { fur: 2, pattern: 'plain', eyes: '#e0628f' },
    Lux: { fur: 3, pattern: 'plain' }, Zed: { fur: 2, pattern: 'tuxedo', eyes: '#ef4444' }, Thresh: { fur: 2, pattern: 'plain', eyes: '#22c55e' },
    Garen: { fur: 3, pattern: 'tabby' }, Darius: { fur: 2, pattern: 'tuxedo', eyes: '#ef4444' }, Seraphine: { fur: 7, pattern: 'plain' },
  };

  LC.catLook = function (champ) {
    const id = champ?.id || 'Mystery';
    const x = hash(id);
    const sp = SPECIAL[id] || {};
    const furs = FURS[sp.fur ?? x % FURS.length];
    const pattern = sp.pattern || PATTERNS[(x >>> 4) % PATTERNS.length];
    const arch = champ?.arch;
    const eyes = sp.eyes || (arch === 'tank' || arch === 'engagesupport' ? EYES.tank : arch === 'enchanter' ? EYES.support : EYES[champ?.dmg] || EYES.AP);
    const hat = id === 'Yuumi' ? 'book' : { Mage: 'wizard', Tank: 'helmet', Fighter: 'headband', Assassin: 'mask', Marksman: 'cap', Support: 'flowers' }[champ?.tags?.[0]] || 'none';
    return { ...furs, pattern, eyes, hat, collar: ROLE_COLLAR[champ?.roles?.[0]] || '#a855f7', sleepy: (x >>> 9) % 5 === 0 };
  };

  function Hat({ kind, L }) {
    switch (kind) {
      case 'wizard':
        return html`<g>
          <ellipse cx="60" cy="33" rx="30" ry="7" fill="#6d28d9"/>
          <path d="M40 32 Q52 6 70 -8 Q72 10 80 32 Z" fill="#7c3aed"/>
          <path d="M70 -8 Q78 -6 84 2" stroke="#7c3aed" strokeWidth="5" fill="none" strokeLinecap="round"/>
          <path d="M44 26 Q60 20 77 26" stroke="#fbbf24" strokeWidth="4" fill="none"/>
          <path d="M60 6 l2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.9 2.7 1.1-5.3-4-3.7 5.4-.6z" fill="#fde68a"/>
        </g>`;
      case 'helmet':
        return html`<g>
          <path d="M24 50 Q24 18 60 17 Q96 18 96 50 Q78 42 60 42 Q42 42 24 50Z" fill="#b8bfd6" stroke="#7d86a6" strokeWidth="2"/>
          <path d="M60 17 L60 42" stroke="#7d86a6" strokeWidth="3"/>
          <path d="M60 18 Q52 0 64 -6 Q62 6 70 14 Z" fill="#e0628f"/>
          <circle cx="40" cy="38" r="2" fill="#7d86a6"/><circle cx="80" cy="38" r="2" fill="#7d86a6"/>
        </g>`;
      case 'headband':
        return html`<g>
          <path d="M21 46 Q60 30 99 46" stroke="#dc2626" strokeWidth="8" fill="none" strokeLinecap="round"/>
          <path d="M96 44 Q108 42 112 52 M96 46 Q104 54 104 62" stroke="#dc2626" strokeWidth="5" fill="none" strokeLinecap="round"/>
          <circle cx="60" cy="38" r="4" fill="#fbbf24"/>
        </g>`;
      case 'cap':
        return html`<g>
          <path d="M36 36 Q58 8 84 30 Q88 36 80 38 L40 40 Q32 40 36 36Z" fill="#7c2d12"/>
          <path d="M32 38 Q60 32 92 38" stroke="#5b1f0b" strokeWidth="4" fill="none" strokeLinecap="round"/>
          <path d="M74 26 Q92 0 104 2 Q98 18 80 32 Z" fill="#f59e0b"/>
          <path d="M78 28 Q92 12 102 4" stroke="#b45309" strokeWidth="1.5" fill="none"/>
        </g>`;
      case 'flowers':
        return html`<g>${[[30, 40, '#f9a8d4'], [44, 31, '#c4b5fd'], [60, 28, '#fda4af'], [76, 31, '#c4b5fd'], [90, 40, '#f9a8d4']].map(([cx, cy, c], i) => html`
          <g key=${i}>${[0, 72, 144, 216, 288].map((a) => html`<circle key=${a} cx=${cx + 4.2 * Math.cos((a * Math.PI) / 180)} cy=${cy + 4.2 * Math.sin((a * Math.PI) / 180)} r="3.4" fill=${c}/>`)}
            <circle cx=${cx} cy=${cy} r="2.6" fill="#fde68a"/></g>`)}</g>`;
      case 'book':
        return html`<g transform="translate(78 92) rotate(-12)">
          <rect x="0" y="0" width="30" height="24" rx="3" fill="#7c3aed"/><rect x="3" y="3" width="24" height="18" rx="2" fill="#fef3c7"/>
          <path d="M15 3 V21" stroke="#c4b5fd" strokeWidth="2"/><circle cx="9" cy="10" r="2" fill="#7c3aed"/><circle cx="21" cy="10" r="2" fill="#7c3aed"/>
          <path d="M8 15 Q9 17 10 15 M20 15 Q21 17 22 15" stroke="#7c3aed" strokeWidth="1.2" fill="none"/>
        </g>`;
      default:
        return null;
    }
  }

  /** <CatAvatar champ size animated showBadge mood /> */
  LC.CatAvatar = function CatAvatar({ champ, size = 96, animated = false, showBadge = true, mood = 'happy', className = '' }) {
    const uid = useId().replace(/:/g, '');
    const L = LC.catLook(champ);
    const stripe = L.dark;
    const happy = mood === 'happy';
    const mask = L.hat === 'mask';
    return html`<svg viewBox="0 -12 120 144" width=${size} height=${size * 1.2} className=${'cat-svg ' + (animated ? 'cat-anim ' : '') + className}
        role="img" aria-label=${(champ?.name || 'Mystery') + ' cat'}>
      <defs><clipPath id=${'c' + uid}><circle cx="60" cy="106" r="11"/></clipPath></defs>
      <path className="cat-tail" d="M86 116 Q112 112 108 84 Q106 70 114 62" stroke=${L.fur} strokeWidth="11" fill="none" strokeLinecap="round"/>
      ${L.pattern === 'tabby' && html`<path className="cat-tail" d="M106 92 l8 -2 M108 78 l7 1" stroke=${stripe} strokeWidth="3" strokeLinecap="round"/>`}
      <ellipse cx="60" cy="110" rx="32" ry="20" fill=${L.fur}/>
      ${(L.pattern === 'tuxedo' || L.pattern === 'calico' || L.pattern === 'socks') && html`<ellipse cx="60" cy="113" rx="17" ry="14" fill=${L.light}/>`}
      <ellipse cx="46" cy="127" rx="9" ry="6" fill=${L.pattern === 'socks' || L.pattern === 'tuxedo' ? L.light : L.fur}/>
      <ellipse cx="74" cy="127" rx="9" ry="6" fill=${L.pattern === 'socks' || L.pattern === 'tuxedo' ? L.light : L.fur}/>
      <path d="M43 128 v-3 M47 129 v-3 M71 129 v-3 M75 128 v-3" stroke=${L.dark} strokeWidth="1.2" strokeLinecap="round" opacity=".5"/>
      <g className="cat-head">
        <path d="M24 50 L28 12 Q30 8 34 11 L54 32 Z" fill=${L.pattern === 'siamese' ? L.dark : L.fur} strokeLinejoin="round"/>
        <path d="M96 50 L92 12 Q90 8 86 11 L66 32 Z" fill=${L.pattern === 'siamese' || L.pattern === 'calico' ? L.dark : L.fur} strokeLinejoin="round"/>
        <path d="M31 40 L32 20 L46 33 Z" fill="#f9a8c9"/><path d="M89 40 L88 20 L74 33 Z" fill="#f9a8c9"/>
        <ellipse cx="60" cy="62" rx="42" ry="35" fill=${L.fur}/>
        ${L.pattern === 'calico' && html`<path d="M22 58 Q24 32 48 30 Q46 50 30 70 Q22 68 22 58Z" fill="#f6a65a"/><path d="M78 30 Q98 34 100 56 Q90 50 82 46Z" fill="#3d3249"/>`}
        ${L.pattern === 'tabby' && html`<g stroke=${stripe} strokeWidth="4" strokeLinecap="round"><path d="M60 29 v10"/><path d="M50 31 l2 8"/><path d="M70 31 l-2 8"/><path d="M19 60 h8 M19 68 h7 M101 60 h-8 M101 68 h-7"/></g>`}
        ${L.pattern === 'siamese' && html`<ellipse cx="60" cy="74" rx="22" ry="16" fill=${L.dark} opacity=".55"/>`}
        ${L.hat === 'helmet' && html`<${Hat} kind="helmet" L=${L}/>`}
        ${(L.pattern === 'tuxedo' || L.pattern === 'socks') && html`<path d="M60 52 Q44 66 44 80 Q60 92 76 80 Q76 66 60 52Z" fill=${L.light}/>`}
        <ellipse cx="60" cy="78" rx="15" ry="10" fill=${L.light} opacity=${L.pattern === 'plain' || L.pattern === 'tabby' ? 0.75 : 0}/>
        ${mask && html`<path d="M18 54 Q60 44 102 54 L101 68 Q60 60 19 68Z" fill="#2a1f33"/><path d="M100 56 Q112 54 116 62 M100 60 Q110 66 108 74" stroke="#2a1f33" strokeWidth="5" fill="none" strokeLinecap="round"/>`}
        <g className="cat-eyes">
          ${L.sleepy && !animated
            ? html`<path d="M36 62 Q44 68 52 62 M68 62 Q76 68 84 62" stroke="#2a1f33" strokeWidth="3.5" fill="none" strokeLinecap="round"/>`
            : html`<g>
              <ellipse cx="44" cy="61" rx="8.5" ry="9.5" fill=${L.eyes}/><ellipse cx="76" cy="61" rx="8.5" ry="9.5" fill=${L.eyes}/>
              <ellipse cx="44" cy="62" rx="4" ry="7" fill="#1b1022"/><ellipse cx="76" cy="62" rx="4" ry="7" fill="#1b1022"/>
              <circle cx="46.5" cy="57.5" r="2.8" fill="#fff"/><circle cx="78.5" cy="57.5" r="2.8" fill="#fff"/>
              <circle cx="41.5" cy="65" r="1.3" fill="#fff" opacity=".8"/><circle cx="73.5" cy="65" r="1.3" fill="#fff" opacity=".8"/>
            </g>`}
        </g>
        <path d="M56 73 Q60 71 64 73 L60 77.5 Z" fill="#f472b6"/>
        ${happy
          ? html`<path d="M60 77.5 Q57 83 52.5 80 M60 77.5 Q63 83 67.5 80" stroke="#2a1f33" strokeWidth="2" fill="none" strokeLinecap="round"/>`
          : html`<path d="M53 83 Q60 78 67 83" stroke="#2a1f33" strokeWidth="2" fill="none" strokeLinecap="round"/>`}
        <ellipse cx="32" cy="75" rx="7" ry="4" fill="#fb7185" opacity=".35"/><ellipse cx="88" cy="75" rx="7" ry="4" fill="#fb7185" opacity=".35"/>
        <g stroke=${L.name === 'void' ? '#bfb4c9' : '#6b5876'} strokeWidth="1.2" strokeLinecap="round" opacity=".7">
          <path d="M40 76 L16 72 M40 79 L17 82 M80 76 L104 72 M80 79 L103 82"/>
        </g>
        ${['wizard', 'headband', 'cap', 'flowers'].includes(L.hat) && html`<${Hat} kind=${L.hat} L=${L}/>`}
      </g>
      <path d="M30 94 Q60 104 90 94" stroke=${L.collar} strokeWidth="6" fill="none" strokeLinecap="round"/>
      ${showBadge && html`<g className="cat-badge">
        <circle cx="60" cy="106" r="13" fill="#fbbf24"/>
        ${champ?.img ? html`<image href=${champ.img} x="49" y="95" width="22" height="22" clipPath=${`url(#c${uid})`} preserveAspectRatio="xMidYMid slice"/>`
          : html`<text x="60" y="110" textAnchor="middle" fontSize="11" fontWeight="700" fill="#6d28d9">${(champ?.name || '?')[0]}</text>`}
      </g>`}
      ${L.hat === 'book' && html`<${Hat} kind="book" L=${L}/>`}
    </svg>`;
  };

  /** Cute cat-head nav icon with a little glyph. */
  LC.NavCatIcon = function NavCatIcon({ glyph, color = '#a855f7', size = 26 }) {
    const glyphs = {
      draft: html`<g><rect x="34" y="30" width="16" height="20" rx="2" fill="#fff" stroke=${color} strokeWidth="2"/><path d="M38 37 h8 M38 42 h8 M38 47 h5" stroke=${color} strokeWidth="1.8"/></g>`,
      wiki: html`<g><rect x="32" y="31" width="20" height="16" rx="2" fill="#fff" stroke=${color} strokeWidth="2"/><path d="M42 31 v16" stroke=${color} strokeWidth="1.8"/></g>`,
      oracle: html`<g><circle cx="42" cy="40" r="10" fill="#2a1f33" stroke=${color} strokeWidth="2"/><text x="42" y="44" textAnchor="middle" fontSize="11" fontWeight="800" fill="#fff">8</text></g>`,
    };
    return html`<svg viewBox="0 0 56 52" width=${size} height=${size} aria-hidden="true">
      <path d="M8 22 L10 4 L22 14Z M40 22 L38 4 L26 14Z" fill=${color}/>
      <ellipse cx="24" cy="27" rx="18" ry="15" fill=${color}/>
      <circle cx="17.5" cy="26" r="2.6" fill="#fff"/><circle cx="30.5" cy="26" r="2.6" fill="#fff"/>
      <path d="M22 32 Q24 34 26 32" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      ${glyphs[glyph]}
    </svg>`;
  };

  LC.PawPrint = ({ className = '', size = 16 }) => html`<svg viewBox="0 0 24 24" width=${size} height=${size} className=${className} fill="currentColor" aria-hidden="true">
    <ellipse cx="12" cy="16" rx="5.5" ry="4.5"/><circle cx="5.5" cy="10" r="2.3"/><circle cx="9.5" cy="6" r="2.3"/><circle cx="14.5" cy="6" r="2.3"/><circle cx="18.5" cy="10" r="2.3"/></svg>`;
})();
