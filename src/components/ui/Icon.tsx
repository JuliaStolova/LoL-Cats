/**
 * The site's SVG icon set (no emoji). Icons are drawn on a 24×24 grid in `currentColor`,
 * so they follow the text color and the light/dark theme.
 *
 *   <Icon name="dragon" className="h-4 w-4" />
 *
 * To add an icon: add an entry to ICON_SVG with the inner SVG markup.
 */
import type { CSSProperties } from 'react';

const F = 'fill="currentColor" stroke="none"';

const ICON_SVG = {
  // --- interface ---
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  arrowLeft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  heart: `<path ${F} d="M12 21s-8-4.9-8-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 2.8C20 16.1 12 21 12 21z"/>`,
  hearts: `<path ${F} d="M9 19s-6-3.7-6-8.4A3.4 3.4 0 0 1 9 8.5a3.4 3.4 0 0 1 6 2.1C15 15.3 9 19 9 19z"/><path ${F} opacity=".55" d="M17 13.5s-4-2.4-4-5.6A2.3 2.3 0 0 1 17 6.5a2.3 2.3 0 0 1 4 1.4c0 3.2-4 5.6-4 5.6z"/>`,
  brokenHeart: `<path ${F} d="M11.3 20.4C8.4 18.4 4 14.6 4 9.8A4.6 4.6 0 0 1 12 7l-1.5 4 2.5 2-2 3.5z"/><path ${F} d="M13 21.3l1.8-4.6-2.4-2.2 1.7-3.7-1.3-2.6A4.6 4.6 0 0 1 20 9.8c0 5.1-4.6 9-7 11.5z"/>`,
  paw: `<g ${F}><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.5" cy="10.5" r="2.2"/><circle cx="9.2" cy="6.3" r="2.3"/><circle cx="14.8" cy="6.3" r="2.3"/><circle cx="18.5" cy="10.5" r="2.2"/></g>`,
  dice: `<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><g ${F}><circle cx="8.3" cy="8.3" r="1.5"/><circle cx="15.7" cy="8.3" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="8.3" cy="15.7" r="1.5"/><circle cx="15.7" cy="15.7" r="1.5"/></g>`,
  shuffle:
    '<path d="M3 7h3c4.5 0 5.5 10 10 10h5M3 17h3c1.8 0 3-1.6 4-3.3M14 10.3C15 8.6 16.2 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6M4 4v4.6h4.6"/>',
  pencil: '<path d="M4 20l1.2-4.5L16 4.7a2 2 0 0 1 2.8 0l.5.5a2 2 0 0 1 0 2.8L8.5 18.8zM14 6.7l3.3 3.3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3M12 15v2"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
  warning: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.3v.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2.5"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14.5 3v4.5H19M9 12h7M9 16h7"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="M11.2 11.8L20 3M16.5 6.5l2.5 2.5M14 9l2 2"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-3.8 3.2-6 6.5-6s6 2.2 6.5 6"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14c2.6.1 4.5 2 5 5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  gamepad:
    '<path d="M7 7h10a5 5 0 0 1 4.8 6.3l-.9 3.4a2.3 2.3 0 0 1-4 .8L14.8 15H9.2l-2.1 2.5a2.3 2.3 0 0 1-4-.8l-.9-3.4A5 5 0 0 1 7 7z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="16" cy="10.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="12.5" r=".6" fill="currentColor"/>',
  chart:
    '<path d="M4 20h16"/><rect x="5.5" y="11" width="3" height="6" rx="1"/><rect x="10.5" y="6" width="3" height="11" rx="1"/><rect x="15.5" y="9" width="3" height="8" rx="1"/>',
  trendUp: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
  trendDown: '<path d="M3 7l6 6 4-4 8 8M15 17h6v-6"/>',
  party:
    '<path d="M4 20l4.5-12 7.5 7.5z"/><path d="M13 6.5c.8-1.3 2-2 3.5-2M17 11c1.3-.8 2.6-.8 3.5 0M14.5 3.5v.2M20.5 7.5v.2M19 3l.3.8"/>',
  // --- game ---
  orb: '<circle cx="12" cy="10" r="7"/><path d="M7.5 21h9l-1.3-3.3H8.8z"/><path d="M9 8.5a3.5 3.5 0 0 1 3-2.5"/>',
  sparkles: `<path ${F} d="M10 3l1.9 5.6L17.5 10.5l-5.6 1.9L10 18l-1.9-5.6L2.5 10.5l5.6-1.9z"/><path ${F} d="M18 14l.9 2.4 2.4.9-2.4.9L18 20.6l-.9-2.4-2.4-.9 2.4-.9z"/>`,
  flask: '<path d="M9 3h6M10 3v6.2L4.6 18.5A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.5L14 9.2V3M6.8 15h10.4"/>',
  swords:
    '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
  sword: '<path d="M20 4v4L9.5 18.5l-4-4L16 4zM6 13l5 5M4.5 19.5l2.5-2.5M3 21l1.5-1.5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6z"/>',
  burst: `<path ${F} d="M12 2l2 6 5.5-3-3 5.5 6 2-6 2 3 5.5-5.5-3-2 6-2-6-5.5 3 3-5.5-6-2 6-2-3-5.5L10 8z"/>`,
  target:
    '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  star: `<path ${F} d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z"/>`,
  yarn: '<circle cx="12" cy="12" r="8"/><path d="M5 9.5c4.5-1 9.5.5 13 4M6.5 16.5c3.5-4.5 8-6.5 12.5-5.5M9 4.6C12 8 13 13.5 11.5 20"/>',
  bag: '<path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5v5"/>',
  swirl:
    '<path d="M12 12a1.8 1.8 0 1 1 1.8-1.8A3.6 3.6 0 0 1 10.2 14 5.4 5.4 0 0 1 4.8 8.6 7.2 7.2 0 0 1 12 1.4"/><path d="M12 12a7.2 7.2 0 0 0 7.2 7.2M8 19.5a8.5 8.5 0 0 0 12.5-7.5"/>',
  wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  sprout: '<path d="M12 21v-9M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5zM12 14.5c0-3.5 2.7-6 6.5-6 0 3.6-2.7 6-6.5 6z"/>',
  crown: `<path d="M3.5 18h17M4 8l4 4 4-7 4 7 4-4-1.5 10h-13z"/>`,
  map: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  bulb: '<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  wand: '<path d="M4 20L15 9M13.5 7.5l3 3"/><path d="M18 2.5v3M16.5 4h3M20.5 9v2.5M19.2 10.2h2.6M9 3v2.5M7.8 4.2h2.4"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  scroll:
    '<path d="M7 4h11a2 2 0 0 1 2 2v1h-4M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7M7 4a2 2 0 0 1 2 2v.5M9.5 11h5M9.5 15h5"/>',
  puzzle: '<path d="M5 7h3.5a2 2 0 1 1 4 0H16v3.5a2 2 0 1 1 0 4V19h-3.5a2 2 0 1 0-4 0H5v-4.5a2 2 0 1 0 0-4z"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5v1.5A3.5 3.5 0 0 0 8 11M16 6h3.5v1.5A3.5 3.5 0 0 1 16 11M12 13v4M8 20.5h8M9.5 20.5c0-2 1-3.5 2.5-3.5s2.5 1.5 2.5 3.5"/>',
  skull:
    '<path d="M12 3a8 8 0 0 0-8 8c0 2.6 1.3 4.6 3 5.8V20h10v-3.2c1.7-1.2 3-3.2 3-5.8a8 8 0 0 0-8-8z"/><circle cx="8.8" cy="11.5" r="1.8" fill="currentColor"/><circle cx="15.2" cy="11.5" r="1.8" fill="currentColor"/><path d="M10.5 20v-2M13.5 20v-2"/>',
  clown:
    '<circle cx="12" cy="13" r="7.5"/><circle cx="12" cy="13.5" r="2" fill="currentColor"/><path d="M8 11h.2M15.8 11h.2M8.5 16.5c1 1.3 2.2 1.8 3.5 1.8s2.5-.5 3.5-1.8M5 8.5C3.5 7.5 3 5.5 4 4c1.2 1 2.5 1.2 3.5 1M19 8.5c1.5-1 2-3 1-4.5-1.2 1-2.5 1.2-3.5 1"/>',
  drumstick:
    '<path d="M14.5 3.5a6 6 0 0 1 6 6c0 4.5-5 6.5-8 5.5l-3.8 3.8a1.8 1.8 0 1 1-2.5 2.5 1.8 1.8 0 1 1-2.5-2.5 1.8 1.8 0 1 1 2.5-2.5L10 12.5c-1-3 1-9 4.5-9z"/>',
  flame:
    '<path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.6 2.7-5.3 3.5-8.8 1.8 1.2 2.6 3 2.5 4.8 1.4-.8 2.4-2.6 2.3-5.3 3 2 5.7 5.3 5.7 9.3 0 3.5-3 6.2-7.5 6.2z"/>',
  snail:
    '<path d="M3 18h14.5a3.5 3.5 0 0 0 3.5-3.5V9"/><path d="M19 9.2l-1-3M21.5 9l1-3"/><circle cx="10" cy="12" r="6"/><path d="M10 12a2 2 0 1 0 2-2 4 4 0 0 0-4 4"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  wheat:
    '<path d="M12 21V8M12 8c-2-1-2.5-3-2-5 2 1 2.5 3 2 5zM12 8c2-1 2.5-3 2-5-2 1-2.5 3-2 5zM12 12.5c-2.5-.5-3.5-2.5-3.5-4.5 2.3.5 3.5 2.3 3.5 4.5zM12 12.5c2.5-.5 3.5-2.5 3.5-4.5-2.3.5-3.5 2.3-3.5 4.5zM12 17c-2.5-.5-3.5-2.5-3.5-4.5 2.3.5 3.5 2.3 3.5 4.5zM12 17c2.5-.5 3.5-2.5 3.5-4.5-2.3.5-3.5 2.3-3.5 4.5z"/>',
  ghost:
    '<path d="M5 20V10a7 7 0 0 1 14 0v10l-2.3-1.8L14.3 20 12 18.2 9.7 20l-2.4-1.8z"/><circle cx="9.5" cy="10.5" r="1.1" fill="currentColor"/><circle cx="14.5" cy="10.5" r="1.1" fill="currentColor"/>',
  hand: '<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11M10 10.5V4.5a1.5 1.5 0 0 1 3 0v6M13 10.5V5.5a1.5 1.5 0 0 1 3 0V12M16 11V8a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-.5a6.5 6.5 0 0 1-5.3-2.8L3.5 14.3a1.5 1.5 0 0 1 2.3-1.9L7 13.5"/>',
  medal:
    '<path d="M8 3h8l-2 6h-4z"/><circle cx="12" cy="15" r="5.5"/><path d="M12 12.5l.8 1.6 1.7.3-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.3z" fill="currentColor"/>',
  bolt: `<path ${F} d="M13.5 2L4.5 13.5h6L9.5 22l9-11.5h-6z"/>`,
  scale: '<path d="M12 4v16M7 20h10M4 7h16M6.5 7L3.5 14a3 3 0 0 0 6 0zM17.5 7l-3 7a3 3 0 0 0 6 0z"/>',
  // --- cats ---
  cat: '<path d="M4.5 4l4 3.6h7L19.5 4v9.2a7.5 7.5 0 0 1-15 0z"/><circle cx="9.3" cy="12.3" r="1.1" fill="currentColor"/><circle cx="14.7" cy="12.3" r="1.1" fill="currentColor"/><path d="M11 15.5l1 .8 1-.8"/>',
  catSad:
    '<path d="M4.5 4l4 3.6h7L19.5 4v9.2a7.5 7.5 0 0 1-15 0z"/><path d="M8 12.6c.5-.7 1.5-.9 2.3-.3M16 12.6c-.5-.7-1.5-.9-2.3-.3M10 17.5c1.2-1.2 2.8-1.2 4 0"/><path d="M8.7 14.5v1.8" stroke-width="1.6"/>',
  catSmirk:
    '<path d="M4.5 4l4 3.6h7L19.5 4v9.2a7.5 7.5 0 0 1-15 0z"/><path d="M8 12.3h2.5M13.5 12.3H16M10 16c1.3.8 3 .7 4.5-.8"/>',
  catAngry:
    '<path d="M4.5 4l4 3.6h7L19.5 4v9.2a7.5 7.5 0 0 1-15 0z"/><path d="M7.8 10.6l2.6 1.4M16.2 10.6l-2.6 1.4M10 17c1.2-1 2.8-1 4 0"/><circle cx="9.5" cy="13.2" r=".9" fill="currentColor"/><circle cx="14.5" cy="13.2" r=".9" fill="currentColor"/>',
  // --- roles (original designs) ---
  roleTop: `<path ${F} d="M3 3h15l-4 4H7v7l-4 4z"/><rect x="11" y="11" width="10" height="10" rx="1.5" opacity=".4"/>`,
  roleJungle: `<path ${F} d="M7 2c-.5 5 .8 8 4 10.5-1-3.5-.7-6.6 1.2-9.5C13.5 7.5 14 11 12.5 15c2.6-1.6 4-4.3 4.3-8 2.5 4.6 2 9.6-1.3 13-2 2-4.6 2.5-6.8 1.7-3.6-1.4-5-5.5-3.2-9.8 1-2.6 1.6-5.5 1.5-9.9z"/>`,
  roleMid: `<path ${F} d="M17 3h4v4L7 21H3v-4z"/><path ${F} opacity=".4" d="M3 3h8l-3 3H6v2l-3 3zM21 21h-8l3-3h2v-2l3-3z"/>`,
  roleBot: `<path ${F} d="M21 21H6l4-4h7v-7l4-4z"/><rect x="3" y="3" width="10" height="10" rx="1.5" opacity=".4"/>`,
  roleSupport: `<path ${F} d="M12 6.5l3 4.5-3 9.5-3-9.5zM2 7h7l1.5 2.5L8 12.5H5zM22 7h-7l-1.5 2.5 2.5 3h3zM10 2.5h4L12 5z"/>`,
  roleFill: `<g ${F}><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/><circle cx="12" cy="12" r="2.5"/></g>`,
  // --- objectives (filled, readable at 14–20px) ---
  dragon: `<path ${F} d="M3 13.5c1.2-4.8 5-8.2 10.2-8.6L11.5 2.5l4.8 2.2 2.2-2.4.7 3.8c2 1.4 3 3.4 2.8 5.7l-4 .6 2.5 2.6c-1.5 1.8-3.8 2.6-6.3 2.3l-1.6 4.2-1.8-3.6-3.2 2 .7-3.7c-1.8-.6-3.3-1.4-4.3-2.6zm11-4.6a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6z"/>`,
  baron: `<path ${F} d="M12 3c4.8 0 8.5 3.8 8.5 8.6 0 2.4-.9 4.4-2.4 6l1.4 3.4-3.8-1.6c-1.1.4-2.4.6-3.7.6s-2.6-.2-3.7-.6l-3.8 1.6 1.4-3.4c-1.5-1.6-2.4-3.6-2.4-6C3.5 6.8 7.2 3 12 3zm0 5.2c-2.6 0-4.6 1.5-5.6 3.3 1 1.8 3 3.3 5.6 3.3s4.6-1.5 5.6-3.3c-1-1.8-3-3.3-5.6-3.3zm0 1.3c.7 0 1.2.9 1.2 2s-.5 2-1.2 2-1.2-.9-1.2-2 .5-2 1.2-2z"/><path ${F} d="M7 3.5L5 1l.3 3.6zM17 3.5L19 1l-.3 3.6zM12 2.2L11 0h2z"/>`,
  herald: `<path ${F} d="M12 4c5 0 9 4 10 8-1 4-5 8-10 8S3 16 2 12c1-4 5-8 10-8zm0 3.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 2.2c.9 0 1.5 1.1 1.5 2.5s-.6 2.5-1.5 2.5-1.5-1.1-1.5-2.5.6-2.5 1.5-2.5z"/><path ${F} d="M6 4.5L4.5 1.5l3.3 2zM18 4.5l1.5-3-3.3 2zM12 3.2L11 .5h2z"/>`,
  grubs: `<g ${F}><circle cx="7" cy="14" r="3.6"/><circle cx="12.5" cy="12.5" r="3.9"/><circle cx="17.5" cy="10" r="3.4"/></g><path d="M5 18.5l-1 2.5M9 18l.3 2.6M13 17l.8 2.4M17.5 14l1.5 2M19 6.5l1.5-3M16.5 6.5l-.5-3" stroke-width="1.6"/>`,
  tower: `<path ${F} d="M6 2.5h3v2h2v-2h2v2h2v-2h3V8l-2 2v8.5l2 3H5l2-3V10L5 8z"/><path d="M10.5 14h3" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>`,
  inhibitor: `<path ${F} d="M12 2l6 9-6 11-6-11z"/><path d="M12 2v20M6 11h12" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><ellipse cx="12" cy="18" rx="9" ry="3" stroke-width="1.6"/>`,
  voidgator: `<path ${F} d="M2 12.5c2.5-3.5 7-5.5 12-5.5h6.5L22 9.5l-4 2 4 1.5-2 2.5h-6.5c-4.8 0-9.4-.8-11.5-3zm12-3.2a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/><path d="M9 12l1 1.6 1-1.6 1 1.6 1-1.6" stroke="#fff" stroke-opacity=".7" stroke-width="1.1"/>`,
  kill: `<path d="M5 19L19 5M19 5v4.5M19 5h-4.5M8.5 14L10 15.5M3.5 20.5L5 19"/><circle cx="7" cy="7" r="2.5" ${F}/>`,
  gold: `<g ${F}><ellipse cx="9" cy="16" rx="6" ry="3"/><ellipse cx="15" cy="10" rx="6" ry="3" opacity=".6"/></g><path d="M3 13v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-3"/>`,
} as const;

export type IconName = keyof typeof ICON_SVG;
export const hasIcon = (name: string): name is IconName => name in ICON_SVG;

interface IconProps {
  name: IconName;
  /** Size and color via Tailwind classes (default: 1em square). */
  className?: string;
  /** Accessible label. Without it the icon is decorative (hidden from screen readers). */
  title?: string;
  style?: CSSProperties;
}

export function Icon({ name, className = 'h-[1em] w-[1em]', title, style }: IconProps) {
  const body = ICON_SVG[name];
  if (!body) return null;
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={'inline-block shrink-0 ' + className}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : 'true'}
      // The markup is our own static constant above, never user input.
      dangerouslySetInnerHTML={{ __html: (title ? `<title>${title}</title>` : '') + body }}
    />
  );
}

const ROLE_ICON: Record<string, IconName> = {
  top: 'roleTop',
  jungle: 'roleJungle',
  mid: 'roleMid',
  adc: 'roleBot',
  support: 'roleSupport',
  fill: 'roleFill',
  TOP: 'roleTop',
  JUNGLE: 'roleJungle',
  MIDDLE: 'roleMid',
  BOTTOM: 'roleBot',
  UTILITY: 'roleSupport',
};

/** Icon for a role id ('top', 'jungle', …, or 'fill'). */
export function RoleIcon({ role, className }: { role: string; className?: string }) {
  return <Icon name={ROLE_ICON[role] ?? 'roleFill'} className={className} />;
}

/** Dragon element colors and names (match-v5 `monsterSubType`). */
export const DRAGON_COLOR: Record<string, string> = {
  FIRE_DRAGON: '#f97316',
  WATER_DRAGON: '#38bdf8',
  EARTH_DRAGON: '#b45309',
  AIR_DRAGON: '#94a3b8',
  HEXTECH_DRAGON: '#06b6d4',
  CHEMTECH_DRAGON: '#65a30d',
  ELDER_DRAGON: '#a855f7',
};
export const DRAGON_NAME: Record<string, string> = {
  FIRE_DRAGON: 'Infernal',
  WATER_DRAGON: 'Ocean',
  EARTH_DRAGON: 'Mountain',
  AIR_DRAGON: 'Cloud',
  HEXTECH_DRAGON: 'Hextech',
  CHEMTECH_DRAGON: 'Chemtech',
  ELDER_DRAGON: 'Elder',
};
