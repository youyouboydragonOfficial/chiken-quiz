const PATHS = {
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  bug: '<path d="M8 9a4 4 0 0 1 8 0v4a4 4 0 0 1-8 0V9Z"/><path d="M9 5a3 3 0 0 1 6 0M3 12h5M16 12h5M4.5 7.5 8 9.5M19.5 7.5 16 9.5M4.5 16.5 8 14.5M19.5 16.5 16 14.5M12 9v8"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z"/><path d="m9.5 12 1.8 1.8 3.4-3.6"/>',
  code: '<path d="m8 7-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  chip: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 10h8M8 14h5"/>',
  flask: '<path d="M10 3v5l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M8.5 3h7M7 15h10"/>',
  orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-25 12 12)"/><circle cx="19" cy="8.5" r="1.2"/>',
  dna: '<path d="M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9M8 7h8M8 17h8"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 3.8 3.8 0 0 0 7 18Z"/>',
  scroll: '<path d="M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a3 3 0 0 1-3-3V6a2 2 0 0 1 2-2Z"/><path d="M8 9h7M8 13h7M8 17h4"/>',
  landmark: '<path d="M3 10h18M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18M12 3 3 8h18l-9-5Z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.5 7.5h15M4.5 16.5h15"/>',
  scale: '<path d="M12 3v18M7 21h10M4 7h16"/><path d="m4 7-2.5 6h5L4 7ZM20 7l-2.5 6h5L20 7Z"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22.5v-17ZM20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5a2.5 2.5 0 0 1 2.5 2.5v-17Z"/>',
  home: '<path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9.5 20v-6h5v6"/>',
  utensils: '<path d="M6 3v7a2 2 0 0 0 4 0V3M8 10v11M16 3v18M16 3c2 0 3 2.5 3 5.5S18 13 16 13"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.2 2.2 0 0 0 0-4.4h-.8a1.7 1.7 0 0 1 0-3.4H16a5 5 0 0 0 5-5C21 5.2 17 3 12 3Z"/><circle cx="8" cy="10" r="1"/><circle cx="11.5" cy="7.5" r="1"/><circle cx="15.5" cy="9" r="1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 5.3-5.3 2.2 2.2-5.3 5.3-2.2Z"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1.3 1.5 1.5 2.4h4.6c.2-.9.8-1.8 1.5-2.4A6 6 0 0 0 12 3Z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 1 1 8 0v3"/>',
  unlock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/>',
  play: '<path d="M7 5v14l11-7-11-7Z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  arrowLeft: '<path d="m15 18-6-6 6-6"/>',
  arrowRight: '<path d="m9 18 6-6-6-6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  award: '<circle cx="12" cy="9" r="5.5"/><path d="m9 13.8-1 7.2 4-2.2 4 2.2-1-7.2"/>',
  chart: '<path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/>',
  share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.6M8.2 13.2l7.6 4.6"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 19h16"/>',
  flame: '<path d="M12 3c.5 3.5-2 5.2-2 8.2a3.5 3.5 0 0 0 7 0c0-2-1-3.5-2-4.7 0 2-1.5 2.5-1.5 1 0-1.6-.6-3.1-1.5-4.5Z"/><path d="M9.5 11.2A4.5 4.5 0 0 0 12 20a5.5 5.5 0 0 0 5.5-5.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v9M9.5 10.5h5M9.5 13.5h5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  volumeOn: '<path d="M11 5 6 9H3v6h3l5 4V5ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  volumeOff: '<path d="M11 5 6 9H3v6h3l5 4V5ZM16 9l5 6M21 9l-5 6"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  xLogo: '<path d="M17.5 3h3l-6.6 7.5L21.5 21h-6l-4.7-6.2L5.4 21h-3l7-8L2.2 3h6.2l4.2 5.6L17.5 3Zm-1.1 16.2h1.7L7.6 4.7H5.8l10.6 14.5Z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10"/>',
  brain: '<path d="M12 5a3 3 0 0 0-5.8-.9A3.5 3.5 0 0 0 4 9.5a3.5 3.5 0 0 0 .8 5.2A3 3 0 0 0 10 19h2V5Zm0 0a3 3 0 0 1 5.8-.9A3.5 3.5 0 0 1 20 9.5a3.5 3.5 0 0 1-.8 5.2A3 3 0 0 1 14 19h-2V5Z"/>',
  external: '<path d="M14 5h5v5M10 14 19 5M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4M9 4h6M8 13h.01M16 13h.01M9.5 17h5"/>',
  train: '<rect x="5" y="3" width="14" height="14" rx="2"/><path d="M5 11h14M9 21l2-4M15 21l-2-4M8.5 14.5h.01M15.5 14.5h.01"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z"/>',
  paw: '<circle cx="8" cy="8" r="1.8"/><circle cx="16" cy="8" r="1.8"/><circle cx="5.5" cy="12.5" r="1.6"/><circle cx="18.5" cy="12.5" r="1.6"/><path d="M12 11c-2.6 0-4.5 2-4.5 4.2 0 1.8 1.4 3 3 3 .8 0 1.2-.3 1.5-.3s.7.3 1.5.3c1.6 0 3-1.2 3-3 0-2.2-1.9-4.2-4.5-4.2Z"/>',
  bone: '<path d="M17 10a2.5 2.5 0 1 0-2.4-3.1l-7.7 7.7A2.5 2.5 0 1 0 10 17.7a2.5 2.5 0 1 0-3.1-2.4l7.7-7.7A2.5 2.5 0 0 0 17 10Z"/>',
  sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8"/>',
  feather: '<path d="M20 4c-5 0-11 4-13 10l-3 6 6-3c6-2 10-8 10-13Z"/><path d="m16 8-9 9"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r=".9"/><circle cx="15" cy="9" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="9" cy="15" r=".9"/><circle cx="15" cy="15" r=".9"/>',
  music: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  ruler: '<path d="M4 20 20 4l-3-3L1 17l3 3ZM14 6l2 2M11 9l2 2M8 12l2 2"/>',
  mapPin: '<path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10Z"/><circle cx="12" cy="11" r="2.2"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9.5v4.5M12 17h.01"/>',
  server: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="2.8"/><path d="M4 5.5v13c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8v-13M4 12c0 1.5 3.6 2.8 8 2.8s8-1.3 8-2.8"/>',
  atom: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.8" transform="rotate(-30 12 12)"/>',
  pill: '<path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7"/>',
  leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.8-5.4 5-6 3-.6 4.5-1.5 6-3"/>',
  castle: '<path d="M4 21V9l4-2v4h8V7l4 2v12M9 21v-5a3 3 0 0 1 6 0v5M3 21h18M8 5V3M16 5V3M12 5V3"/>',
  trending: '<path d="m3 17 6-6 4 4 8-8"/><path d="M16 7h5v5"/>',
  gavel: '<path d="m14 13-7.5 7.5a2 2 0 0 1-2.8-2.8L11.2 10M16 16l6-6M8 8l6-6M9 7l8 8M21 11l-8-8"/>',
  languages: '<path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  lamp: '<path d="M8 2h8l3 9H5l3-9ZM12 11v9M8 20h8"/>',
  handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2 0l4-4a3 3 0 0 0 0-4l-2-2M3 12l5-5a3 3 0 0 1 4 0l1 1M7 13l4 4M2 16l4-4"/>',
  bookmark: '<path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4V4Z"/>',
  bookmarkFilled: '<path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4V4Z" fill="currentColor"/>',
};

export function icon(name, className = 'ico') {
  const body = PATHS[name] || PATHS.info;
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

// 完全オリジナルの「知験 CHIKEN」幾何学エンブレム（開いた書物＋羅針盤の針＋八角印）
export function brandEmblem(className = 'brand-emblem-svg') {
  return `<svg class="${className}" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <polygon points="20,2.5 32.4,7.6 37.5,20 32.4,32.4 20,37.5 7.6,32.4 2.5,20 7.6,7.6" stroke-width="1.5"/>
    <polygon points="20,6 29.9,10.1 34,20 29.9,29.9 20,34 10.1,29.9 6,20 10.1,10.1" stroke-width="0.9" opacity="0.6"/>
    <path d="M12.5 23.5c2.6-1.4 5.2-1.4 7.5 0 2.3-1.4 4.9-1.4 7.5 0v-9c-2.6-1.2-5.2-1.2-7.5 0-2.3-1.2-4.9-1.2-7.5 0v9Z"/>
    <path d="M20 14.5v9"/>
    <path d="M20 9.5v2.4M17.2 26.8h5.6"/>
  </svg>`;
}

