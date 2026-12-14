/**
 * 16px toolbar glyphs in the SAP GUI style. One set for the system toolbar, application
 * toolbar, ALV toolbar, status bar and Easy Access tree – no emoji anywhere on SAP GUI screens.
 */
import type { ReactNode } from 'react';

const svg = (c: ReactNode) => <svg viewBox="0 0 16 16" aria-hidden="true">{c}</svg>;
const K = '#44586c'; // neutral stroke
const B = '#1f6fb5'; // blue accent
const N = '#0f4c81'; // dark blue of the Corbu symbols
const line = { fill: 'none', stroke: K, strokeWidth: 1.3 } as const;
const page = <path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke={K} strokeWidth="1.1" />;

export const G = {
  /* system toolbar */
  enter: svg(<><circle cx="8" cy="8" r="6.4" fill="#fff" stroke="#4aa02c" strokeWidth="2.2" /><path d="M4.8 8l2.3 2.4 4.2-4.8" stroke="#4aa02c" strokeWidth="2" fill="none" /></>),
  save: svg(<><path d="M2 2h10.5L14 3.5V14H2z" fill={B} /><rect x="4.5" y="2" width="6.5" height="4.5" fill="#fff" /><rect x="8.5" y="2.7" width="1.5" height="3" fill={B} /><rect x="4" y="9" width="8" height="5" fill="#d9e6f2" /></>),
  back: svg(<><circle cx="8" cy="8" r="6.9" fill="#3f9c35" stroke="rgba(0,0,0,.35)" strokeWidth=".8" /><path d="M8 4.9L5 8l3 3.1M11.6 4.9L8.6 8l3 3.1" stroke="#fff" strokeWidth="1.6" fill="none" /></>),
  exit: svg(<><circle cx="8" cy="8" r="6.9" fill="#f2930c" stroke="rgba(0,0,0,.35)" strokeWidth=".8" /><path d="M4.9 8L8 5l3.1 3M4.9 11.6L8 8.6l3.1 3" stroke="#fff" strokeWidth="1.6" fill="none" /></>),
  cancel: svg(<><circle cx="8" cy="8" r="6.9" fill="#cf3a1c" stroke="rgba(0,0,0,.35)" strokeWidth=".8" /><path d="M5.4 5.4l5.2 5.2M10.6 5.4l-5.2 5.2" stroke="#fff" strokeWidth="1.6" fill="none" /></>),
  print: svg(<><path d="M4.5 6.5V2h7v4.5" fill="#fff" stroke={N} strokeWidth="1.3" /><path d="M2 6.5h12v5H2z" fill="#fff" stroke={N} strokeWidth="1.3" /><path d="M2 9h12" stroke={N} strokeWidth="1.6" /><path d="M4.5 11.5h7V14h-7z" fill="#fff" stroke={N} strokeWidth="1.2" /></>),
  find: svg(<><path d="M3.2 2h2.6v2.2H3.2zM10.2 2h2.6v2.2h-2.6zM2.6 5h3.8v2h3.2V5h3.8l1 8.6H9.8V9.4H6.2v4.2H1.6z" fill={N} /><path d="M3.6 8v4.2M11 8v4.2" stroke="#9fc3de" strokeWidth="1" /></>),
  findNext: svg(<><path d="M3.2 2h2.6v2.2H3.2zM10.2 2h2.6v2.2h-2.6zM2.6 5h3.8v2h3.2V5h3.8l1 8.6H9.8V9.4H6.2v4.2H1.6z" fill={N} /><path d="M11 8.6v6.4M7.8 11.8h6.4" stroke="#fff" strokeWidth="4" /><path d="M11 8.8v6M8 11.8h6" stroke={N} strokeWidth="1.6" /></>),
  first: svg(<><path d="M6 1.8h5l3 3v9.4H6" fill="#fff" stroke={K} strokeWidth="1.1" /><path d="M1.5 5.2L4 2.6l2.5 2.6M4 3v10M1.5 10.6L4 8l2.5 2.6" stroke="#3f9c35" strokeWidth="1.7" fill="none" /></>),
  prev: svg(<><path d="M6 1.8h5l3 3v9.4H6" fill="#fff" stroke={K} strokeWidth="1.1" /><path d="M1.5 5.2L4 2.6l2.5 2.6M4 3v5.5" stroke="#3f9c35" strokeWidth="1.7" fill="none" /></>),
  next: svg(<><path d="M6 1.8h5l3 3v9.4H6" fill="#fff" stroke={K} strokeWidth="1.1" /><path d="M1.5 10.8L4 13.4l2.5-2.6M4 13V7.5" stroke="#3f9c35" strokeWidth="1.7" fill="none" /></>),
  last: svg(<><path d="M6 1.8h5l3 3v9.4H6" fill="#fff" stroke={K} strokeWidth="1.1" /><path d="M1.5 10.8L4 13.4l2.5-2.6M4 13V3M1.5 5.4L4 8l2.5-2.6" stroke="#3f9c35" strokeWidth="1.7" fill="none" /></>),
  session: svg(<><path d="M3 2.5h11.5v10H8" fill="#fff" stroke={N} strokeWidth="1.2" /><path d="M2.5 4h12" stroke={N} strokeWidth="2.4" /><path d="M4.5 7.2v7.4M.8 10.9h7.4M1.9 8.3l5.2 5.2M7.1 8.3l-5.2 5.2" stroke="#f2930c" strokeWidth="1.3" /></>),
  shortcut: svg(<><rect x="1.7" y="2.5" width="12.6" height="11" fill="#fff" stroke={N} strokeWidth="1.2" /><path d="M1.7 4h12.6" stroke={N} strokeWidth="2.4" /><path d="M5 12c0-3 1.4-4 4.4-4M7.8 6.2L10 8l-2.2 1.9" stroke={N} strokeWidth="1.3" fill="none" /></>),
  help: svg(<><circle cx="8" cy="8" r="6.5" fill="#fff" stroke={N} strokeWidth="1.5" /><path d="M6 6.4c0-2.5 4-2.4 4 0 0 1.4-2 1.5-2 3" stroke={N} strokeWidth="1.6" fill="none" /><rect x="7.2" y="10.8" width="1.6" height="1.6" fill={N} /></>),
  layout: svg(<><rect x="1.5" y="2" width="13" height="9" fill="#222" /><path d="M3 3.4h2.6v6.2H3z" fill="#d33" /><path d="M5.6 3.4h2.5v6.2H5.6z" fill="#3fbf35" /><path d="M8.1 3.4h2.5v6.2H8.1z" fill="#2f7fe0" /><path d="M10.6 3.4H13v6.2h-2.4z" fill="#f5c542" /><path d="M6.5 11h3v2h2v1.5h-7V13h2z" fill="#222" /></>),

  /* application toolbar */
  execute: svg(<><circle cx="7" cy="7" r="5.4" fill="#fff" stroke={K} strokeWidth="1.3" /><path d="M7 3.8V7h2.6" stroke={K} strokeWidth="1.2" fill="none" /><path d="M6.2 10.6l2.8 3 5.2-6.2" stroke="#4aa02c" strokeWidth="2.2" fill="none" /></>),
  check: svg(<path d="M2.5 8.6l3.6 3.6 7.4-8.4" stroke="#3f9c35" strokeWidth="2.2" fill="none" />),
  reject: svg(<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#cc1919" strokeWidth="2.2" />),
  create: svg(<path d="M3.5 1.5h6l3.5 3.5v9.5H3.5z M9.5 1.5V5H13" fill="#fff" stroke={K} strokeWidth="1.1" />),
  change: svg(<><circle cx="4" cy="6" r="2.3" fill="none" stroke={N} strokeWidth="1.2" /><circle cx="9" cy="4.6" r="2.3" fill="none" stroke={N} strokeWidth="1.2" /><path d="M6 14l.8-2.8 6-6 2 2-6 6z" fill="#ffd24d" stroke={K} /></>),
  display: svg(<><circle cx="4.7" cy="9" r="2.9" fill="#e6f1fa" stroke={K} strokeWidth="1.3" /><circle cx="11.3" cy="9" r="2.9" fill="#e6f1fa" stroke={K} strokeWidth="1.3" /><path d="M7.4 8.4h1.2M2.2 7.4l1-3M13.8 7.4l-1-3" stroke={K} strokeWidth="1.2" /></>),
  hold: svg(<>{page}<path d="M6.4 7v4.5M9.6 7v4.5" stroke={B} strokeWidth="1.7" /></>),
  overview: svg(<><rect x="1.8" y="2.5" width="12.4" height="11" fill="#fff" stroke={K} /><path d="M1.8 4h12.4" stroke={B} strokeWidth="2" /><path d="M6 5v8.5" stroke={K} /><path d="M7.6 7.3h5M7.6 9.3h5M7.6 11.3h3.4" stroke={K} strokeWidth=".9" /></>),
  simulate: svg(<><path d="M2 3.5h3v3H2zM6.5 3.5h3v3h-3zM11 3.5h3v3h-3zM2 9.5h3v3H2zM6.5 9.5h3v3h-3zM11 9.5h3v3h-3z" fill="#fff" stroke={N} /></>),
  messages: svg(<><path d="M2 3h12v8H7l-3 3v-3H2z" fill="#fff" stroke={K} /><path d="M8 4.6v3.2" stroke="#cc1919" strokeWidth="1.6" /><rect x="7.2" y="8.6" width="1.6" height="1.3" fill="#cc1919" /></>),
  document: svg(<>{page}<path d="M5.3 7h5.4M5.3 9h5.4M5.3 11h3.6" stroke={K} strokeWidth=".9" /></>),
  reverse: svg(<><path d="M4 6.5h6a3 3 0 010 6H6" {...line} strokeWidth={1.6} /><path d="M6.6 3.6L3.6 6.5l3 2.9" {...line} strokeWidth={1.6} /></>),
  transfer: svg(<path d="M1.5 6h8.5V3.2L14.5 8 10 12.8V10H1.5z" fill="#cfe0ef" stroke={B} />),
  truck: svg(<><rect x="1" y="4" width="8.5" height="6.8" fill="#cfe0ef" stroke={K} /><path d="M9.5 6.3h3l2.3 2.4v2.1H9.5z" fill="#fff" stroke={K} /><circle cx="4" cy="12" r="1.7" fill={K} /><circle cx="11.8" cy="12" r="1.7" fill={K} /></>),
  mail: svg(<><rect x="1.5" y="3.5" width="13" height="9" fill="#fff" stroke={K} /><path d="M1.5 3.8L8 9l6.5-5.2" {...line} /></>),
  settings: svg(<><path d="M2 3h8v10H2z" fill="#fff" stroke={K} /><circle cx="6" cy="6.2" r="1.7" fill="#7fb2d9" stroke={K} strokeWidth=".7" /><path d="M3 11c0-3.6 6-3.6 6 0z" fill="#7fb2d9" stroke={K} strokeWidth=".7" /><path d="M11.5 5h3M11.5 8h3M11.5 11h3" stroke={K} /></>),
  star: svg(<path d="M7.5 1.4l1.8 4.2 4.5.4-3.4 3 1 4.4-3.9-2.3-3.9 2.3 1-4.4-3.4-3 4.5-.4z" fill="#fff" stroke="#e08a00" strokeWidth="1.3" />),
  menu: svg(<><rect x="2" y="2.5" width="12" height="11" fill="#fff" stroke={K} /><path d="M4 5.5h1.5M4 8h1.5M4 10.5h1.5M7 5.5h5M7 8h5M7 10.5h5" stroke={B} strokeWidth="1.2" /></>),
  chart: svg(<><path d="M2 2v12h12" {...line} /><path d="M4.5 12V9M7.5 12V6M10.5 12V4" stroke={B} strokeWidth="2" /></>),

  /* ALV toolbar */
  detail: svg(<><path d="M1.5 1.5h9v11h-9z" fill="#fff" stroke={K} /><path d="M3 4h6M3 6.4h6M3 8.8h3" stroke={K} /><circle cx="9" cy="8" r="3.4" fill="#d8eaf7" stroke={N} strokeWidth="1.3" /><path d="M11.4 10.6l3.2 3.6" stroke="#3f9c35" strokeWidth="2" /></>),
  sortAsc: svg(<><path d="M5.6 2h4.8v2.4H5.6zM3.8 6h8.4v2.4H3.8zM2 10h12v2.6H2z" fill="#4aa02c" /><path d="M1.5 14.4h13" stroke={K} /></>),
  sortDesc: svg(<><path d="M1.5 1.6h13" stroke={K} /><path d="M2 3.2h12v2.6H2zM3.8 7.4h8.4v2.4H3.8zM5.6 11.4h4.8v2.4H5.6z" fill="#4aa02c" /></>),
  filter: svg(<path d="M1.5 2h13v2.6L10 9v5l-4-2V9L1.5 4.6z" fill="#7fb2d9" stroke={N} />),
  sum: svg(<path d="M12.6 5V2.6H3.6L8.4 8l-4.8 5.4h9V11" fill="none" stroke="#2f8a1f" strokeWidth="2.2" />),
  subtotal: svg(<><circle cx="4.6" cy="4.8" r="2.2" fill="none" stroke="#b36a3c" strokeWidth="1.5" /><circle cx="11.4" cy="11.2" r="2.2" fill="none" stroke="#b36a3c" strokeWidth="1.5" /><path d="M12.5 2.5l-9 11" stroke="#b36a3c" strokeWidth="1.5" /></>),
  export: svg(<><rect x="1.5" y="2" width="9" height="11" fill="#fff" stroke={K} /><path d="M1.5 5.5h9M1.5 9h9M5 2v11" stroke={K} strokeWidth=".9" /><path d="M8.5 11h5.5M11.8 8.6l2.4 2.4-2.4 2.4" stroke="#3f9c35" strokeWidth="1.5" fill="none" /></>),
  columns: svg(<><rect x="1.5" y="2.5" width="13" height="11" fill="#ffd24d" stroke={N} /><path d="M1.5 4.4h13" stroke={N} strokeWidth="2.6" /><path d="M5.8 5v8.5M10.2 5v8.5" stroke={N} /></>),

  /* status bar message types */
  msgS: svg(<><rect x="1" y="1" width="14" height="14" fill="#3f9c35" stroke="#23631c" /><path d="M4 8.2l2.8 3 5-6.4" stroke="#fff" strokeWidth="2.2" fill="none" /></>),
  msgW: svg(<><path d="M8 1.2l7 13H1z" fill="#f0ab00" /><path d="M8 5.6v4" stroke="#000" strokeWidth="1.6" /><rect x="7.2" y="10.8" width="1.6" height="1.6" /></>),
  msgE: svg(<><circle cx="8" cy="8" r="6.9" fill="#cc1919" /><path d="M8 4v4.8" stroke="#fff" strokeWidth="1.9" /><rect x="7" y="10.2" width="2" height="1.9" fill="#fff" /></>),
  msgI: svg(<><rect x="1.5" y="1.5" width="13" height="13" rx="2.5" fill={B} /><path d="M8 7v4.8" stroke="#fff" strokeWidth="1.9" /><rect x="7" y="3.9" width="2" height="1.9" fill="#fff" /></>),

  /* Easy Access tree */
  folder: svg(<path d="M1 3.5h5l1.2 1.6H15v8.4H1z" fill="#fdb813" stroke="#b34e12" strokeWidth="1" />),
  folderOpen: svg(<><path d="M1 3h5l1.2 1.6H13V7H4l-3 6.5z" fill="#fdb813" stroke="#b34e12" strokeWidth="1" /><path d="M3.8 7H15.4l-2.4 6.5H1.2z" fill="#ffd86b" stroke="#b34e12" strokeWidth="1" /></>),
  box: svg(<><path d="M8 1.8l5.6 2.9v6.6L8 14.2l-5.6-2.9V4.7z" fill="#fff" stroke={K} strokeWidth="1" /><path d="M2.4 4.7L8 7.6l5.6-2.9M8 7.6v6.6" fill="none" stroke={K} strokeWidth="1" /></>),

  /* Signature theme (Corbu) icons of the application and screen buttons */
  sysmenu: svg(<><path d="M9 2.5H2v10h7" fill="none" stroke={N} strokeWidth="1.5" /><path d="M6 7.5h8M11 4.6l3.2 2.9L11 10.4" fill="none" stroke={N} strokeWidth="1.5" /></>),
  gos: svg(<><path d="M1.5 1.5h7v9h-7z" fill="#f2930c" stroke="#8a4b00" /><path d="M9 4.5h5v8H9z" fill="#fff" stroke={N} strokeWidth="1.2" /><path d="M3 4h4M3 6.4h3" stroke="#fff" /><path d="M10.5 7h2M10.5 9.5h2" stroke={N} /></>),
  cart: <svg viewBox="0 0 20 16" aria-hidden="true"><path d="M1 2h3l2.4 8.4h9.2L18.6 4H5M6.6 10.4L5.8 12.6h10" fill="none" stroke="#111" strokeWidth="1.5" /><path d="M7.5 4.5v5.2M10 4.5v5.2M12.5 4.5v5.2M15 4.5v5M5.6 7h12" stroke="#111" strokeWidth=".9" /><circle cx="7.6" cy="14.2" r="1.3" /><circle cx="14.4" cy="14.2" r="1.3" /></svg>,
  sect: svg(<><path d="M4.5 5.5h9.7v8H4.5z" fill="#ffe98f" stroke={K} /><path d="M7 5.5v-2h4v2" fill="none" stroke={K} /><path d="M1.5 2v5.4L5 4.7z" fill="#4aa02c" /></>),
  multi: svg(<><path d="M2.5 8h7v6h-7z" fill="#dcefd2" stroke="#4d7a3a" /><path d="M6.5 5.4H10V2.6l4.8 4-4.8 4V7.8H6.5z" fill="#fdbc12" stroke="#9a6400" strokeWidth=".9" /></>),
  apply: svg(<><path d="M2.5 8h7v6h-7z" fill="#dcefd2" stroke="#4d7a3a" /><path d="M6.5 5.4H10V2.6l4.8 4-4.8 4V7.8H6.5z" fill="#fdbc12" stroke="#9a6400" strokeWidth=".9" /></>),
  variant: svg(<><path d="M1.5 2h7v7h-7z" fill="#ffe98f" stroke={N} strokeWidth="1.2" /><path d="M6 6.5h8.5V14H6z" fill="#fff" stroke={N} strokeWidth="1.2" /><path d="M8 9.2h4.6M8 11.4h4.6" stroke={N} /></>),
  listSet: svg(<><path d="M3 2h10M3 14h10" stroke={N} strokeWidth="1.4" /><path d="M5 4.5h6v2.2H5zM5 9.4h6v2.2H5z" fill="#4aa02c" /><path d="M2 2v12M14 2v12" stroke={N} strokeWidth="1.2" /></>),
  plusBox: svg(<><path d="M2.5 2.5h11v11h-11z" fill="#fff" stroke={N} strokeWidth="1.3" /><path d="M8 4.8v6.4M4.8 8h6.4" stroke={N} strokeWidth="1.5" /></>),
  info: svg(<><rect x="1.5" y="1.5" width="13" height="13" fill="#fff" stroke={B} strokeWidth="1.8" /><rect x="7" y="3.8" width="2.2" height="2" fill={B} /><path d="M6.4 7.4H8.6v4.4M6.2 12h4.2" stroke={B} strokeWidth="1.6" fill="none" /></>),
  copy: svg(<><path d="M2 2h7v9H2z" fill="#fff" stroke={K} /><path d="M6 5h7.5v9H6z" fill="#ffe98f" stroke="#b36a1c" strokeWidth="1.2" /></>),
  holdTree: svg(<><path d="M4 4.5h4v3M8 7.5h3.5" fill="none" stroke={K} /><path d="M1 3h4v3.4H1z" fill="#4aa02c" /><path d="M10.5 5.5h4V9h-4z" fill="#f2930c" /><path d="M1.5 10h5v4h-5z" fill="#fff" stroke={K} /></>),
  exchange: svg(<><path d="M2 6.2h7.4V3.4L14 7.4H4.6z" fill="#4aa02c" /><path d="M14 9.8H6.6v2.8L2 8.6h9.4z" fill="#7cba5e" stroke="#2f7a1a" strokeWidth=".5" /></>),
  trash: svg(<><path d="M3 5h10l-.8 9H3.8z" fill="#cfe2f0" stroke={N} strokeWidth="1.2" /><path d="M1.8 4h12.4M6 4V2.4h4V4M6.2 7v5M9.8 7v5" stroke={N} strokeWidth="1.3" fill="none" /></>),
  lock: svg(<><path d="M2.5 7h11v7h-11z" fill="#7fb2d9" stroke={N} strokeWidth="1.2" /><path d="M5 7V4.8a3 3 0 016 0V7" fill="none" stroke={N} strokeWidth="1.5" /></>),
  unlock: svg(<><path d="M1.5 7h10v7h-10z" fill="#7fb2d9" stroke={N} strokeWidth="1.2" /><path d="M9 7V4.8a2.8 2.8 0 015.6 0v1.6" fill="none" stroke={N} strokeWidth="1.5" /></>),
  selAll: svg(<><path d="M2 2h9v12H2z" fill="#fff" stroke={K} /><path d="M3.4 4.6h6M3.4 7.4h6M3.4 10.2h6" stroke="#4aa02c" strokeWidth="1.8" /><path d="M9.5 8l5 4.4-2.4.2 1 2.2-1.2.5-1-2.2-1.4 1.6z" fill="#fff" stroke="#111" strokeWidth=".8" /></>),
  selNone: svg(<><path d="M2 2h9v12H2z" fill="#fff" stroke={K} /><path d="M3.4 4.6h6M3.4 7.4h6M3.4 10.2h6" stroke={K} /><path d="M9.5 8l5 4.4-2.4.2 1 2.2-1.2.5-1-2.2-1.4 1.6z" fill="#fff" stroke="#111" strokeWidth=".8" /></>),
  hier: svg(<><path d="M5.8 2h4.4v3.4H5.8zM1.5 10h4.4v3.4H1.5zM10.1 10h4.4v3.4h-4.4z" fill="#cfe2f0" stroke={N} /><path d="M8 5.4v2.4M3.7 10V7.8h8.6V10" fill="none" stroke={N} /></>),
  price: svg(<><path d="M1.5 3h4v3.4h-4zM1.5 10h4v3.4h-4z" fill="#4aa02c" /><path d="M5.5 4.7h3v7h-3" fill="none" stroke={K} /><path d="M13.6 5.4c-.8-1.4-3.6-1.2-3.6.6 0 2 3.8 1.2 3.8 3.4 0 2-3 2.2-4 .6M11.9 3.4v9" fill="none" stroke={N} strokeWidth="1.4" /></>),
  docGo: svg(<><path d="M2 1.8h7v9H2z" fill="#fff" stroke={K} /><path d="M6 6.4h7.5V14H6z" fill="#dcefd2" stroke="#4d7a3a" /><path d="M8 10.2h3.6M10 8.4l1.9 1.8L10 12" fill="none" stroke="#2f7a1a" strokeWidth="1.3" /></>),
  up: svg(<path d="M2 11L8 4.6 14 11z" fill="#111" />),
  down: svg(<path d="M2 5l6 6.4L14 5z" fill="#111" />),
  refresh: svg(<><path d="M13 7A5.2 5.2 0 003.4 5.2M3 9a5.2 5.2 0 009.6 1.8" fill="none" stroke={N} strokeWidth="2" /><path d="M3.6 1.8v4h4zM12.4 14.2v-4h-4z" fill={N} /></>),
  glasses: svg(<><circle cx="4.4" cy="10" r="2.5" fill="none" stroke={N} strokeWidth="1.4" /><circle cx="11.4" cy="10" r="2.5" fill="none" stroke={N} strokeWidth="1.4" /><path d="M6.9 9.4h2M2.4 8.4l3-5M9.4 8.4l3.6-5" stroke={N} strokeWidth="1.3" /></>),
  calendar: svg(<><path d="M2 3h9v9H2z" fill="#fff" stroke="#b3381c" /><path d="M4.5 5.5h9.5v8.5H4.5z" fill="#fff" stroke="#b3381c" strokeWidth="1.2" /><path d="M4.5 7h9.5" stroke="#b3381c" strokeWidth="2" /><path d="M7 9.4v3M9 9.4h2v3" stroke="#b3381c" fill="none" /></>),
  calc: svg(<><path d="M3 1.5h10v13H3z" fill="#cfe2f0" stroke={N} strokeWidth="1.2" /><path d="M5 3.6h6v2H5z" fill="#fff" stroke={N} strokeWidth=".8" /><path d="M5 8h1.6M7.3 8h1.6M9.6 8h1.6M5 10.2h1.6M7.3 10.2h1.6M9.6 10.2h1.6M5 12.4h1.6M7.3 12.4h1.6M9.6 12.4h1.6" stroke={N} strokeWidth="1.3" /></>),
  expAll: svg(<path d="M2 2.4h12L8 7.2zM2 8.2h12L8 13z" fill={N} />),
  colAll: svg(<path d="M2 7.8h12L8 3zM2 13.6h12L8 8.8z" fill={N} />),
  close: svg(<><path d="M1.5 2h13v12h-13z" fill="#fff" stroke={N} strokeWidth="1.5" /><path d="M4.8 4.8l6.4 6.4M11.2 4.8l-6.4 6.4" stroke={N} strokeWidth="2" /></>),
  lights: <svg viewBox="0 0 26 12" aria-hidden="true"><circle cx="5" cy="6" r="4" fill="#fff" stroke="#111" strokeWidth="1.2" /><path d="M9.5 10L13 2.4 16.5 10z" fill="#ffd400" stroke="#111" strokeWidth="1.2" /><circle cx="21" cy="6" r="4" fill="#fff" stroke="#111" strokeWidth="1.2" /></svg>,
  warn: svg(<path d="M8 2l6.6 11.6H1.4z" fill="#ffee3c" stroke="#333" strokeWidth="1.1" />),
  inbox: svg(<><path d="M1.5 8L6 4.6l8.5 2.2L10 11z" fill="#ffd86b" stroke="#b34e12" /><path d="M1.5 8v3l8.5 3v-3zM10 11l4.5-4.2v3L10 14z" fill="#fdb813" stroke="#b34e12" /><path d="M8 1v3.6M6.2 3L8 5l1.8-2" stroke="#4aa02c" strokeWidth="1.4" fill="none" /></>),
  wfDoc: svg(<><path d="M1.5 2h13v12h-13z" fill={N} /><path d="M6 4.6L11 8l-5 3.4z" fill="#fff" /></>),
  msgDoc: svg(<><path d="M2 5.5h10V14H2z" fill={N} /><path d="M4 2.5h10.5v9H12V5.5H4z" fill="#9fc3de" stroke={N} /><path d="M3.6 8h6.6M3.6 10.4h6.6" stroke="#fff" /></>),
  person: svg(<><circle cx="9.5" cy="3.4" r="2.2" fill="#d8502a" /><path d="M6 13l1.6-5.6h4.6M3 14.4l3-1.4 4 .4" fill="none" stroke="#111" strokeWidth="1.4" /></>),
  persons: svg(<><circle cx="5.4" cy="5.200" r="2.300" fill="#fff" stroke={K} strokeWidth="1.2" /><path d="M1.400 13.500c0-3 1.600-4.800 4-4.800s4 1.800 4 4.800z" fill="#fff" stroke={K} strokeWidth="1.2" /><circle cx="11.200" cy="5.800" r="1.900" fill="#fff" stroke="#3f9c35" strokeWidth="1.2" /><path d="M10.400 9c2.600-.3 4.200 1.400 4.200 4.500h-3.200" fill="#fff" stroke="#3f9c35" strokeWidth="1.2" /></>),
  gear: svg(<><circle cx="8" cy="8" r="4" fill="none" stroke={N} strokeWidth="2.600" /><path d="M8 1v2.500M8 12.500V15M1 8h2.500M12.500 8H15M3 3l1.800 1.800M11.200 11.200L13 13M13 3l-1.800 1.800M4.800 11.200L3 13" stroke={N} strokeWidth="2.200" /></>),
  colFirst: svg(<path d="M3 3h2.200v10H3zM13 3v10L6 8z" fill="#111" />), colPrev: svg(<path d="M11 3v10L5 8z" fill="#111" />),
  colNext: svg(<path d="M5 3v10l6-5z" fill="#111" />), colLast: svg(<path d="M10.800 3H13v10h-2.200zM3 3v10l7-5z" fill="#111" />),
  moreRef: svg(<><path d="M2 5.500C2 3 6.500 3 6.500 5.500 6.500 7 4.600 7 4.600 8.800" fill="none" stroke={B} strokeWidth="1.700" /><rect x="3.700" y="10.300" width="1.800" height="1.800" fill={B} /><path d="M8 3h4v4H8z" fill="#f2930c" stroke="#8a4b00" strokeWidth=".8" /><path d="M10.500 7.500h4v4h-4z" fill="#ffe98f" stroke="#8a4b00" strokeWidth=".8" /><path d="M8 10h2.500v3.500H8z" fill="#8cc63f" stroke="#4d7a3a" strokeWidth=".8" /></>),
  coins: svg(<><ellipse cx="5.500" cy="8" rx="3" ry="5" fill="#ffc43d" stroke="#b36a00" strokeWidth="1.200" /><ellipse cx="10.500" cy="8" rx="3" ry="5" fill="#f2930c" stroke="#8a4b00" strokeWidth="1.200" /></>),
  gearCheck: svg(<><circle cx="6" cy="6" r="3.4" fill="none" stroke={B} strokeWidth="2.6" strokeDasharray="1.9 1.2" /><path d="M6.4 11l2.6 2.6 5.4-6" stroke="#4aa02c" strokeWidth="2.2" fill="none" /></>),
  clock: svg(<><circle cx="8" cy="8" r="6" fill="#fff" stroke={K} strokeWidth="1.3" /><path d="M8 4.4V8h2.8" fill="none" stroke={K} strokeWidth="1.3" /></>),
  treeCfg: svg(<><path d="M2 2h12v12H2z" fill="#fff" stroke={K} /><path d="M4 4.6h3M6 7.8h3M6 11h3" stroke={K} strokeWidth="1.6" /><path d="M10 4.6h3M10.6 7.8h2.4M10.6 11h2.4" stroke={K} /></>),
  selCfg: svg(<><path d="M2 2.5h9v10H2z" fill="#fff" stroke={K} /><path d="M2 5.6h9M2 8.8h9" stroke={K} /><path d="M8.5 7l5.5 4.6-2.6.3-1.3 2.3z" fill="#fff" stroke="#111" /></>),
};
export type GlyphName = keyof typeof G;

/** Standard function → icon, derived from the button text (the first match wins). */
const BY_LABEL: [RegExp, GlyphName][] = [
  [/시뮬|모의/, 'simulate'], [/미리보기|인쇄/, 'print'], [/역분개|되돌/, 'reverse'], [/출고 전기|납품 생성/, 'truck'],
  [/^실행|예약|최근 30일|백그라운드/, 'execute'], [/새 메시지|신규 메시지/, 'mail'], [/추세|차트|도넛|드릴/, 'chart'],
  [/찾기/, 'find'], [/개인 설정/, 'settings'], [/도움말/, 'info'], [/기준 값|변환 유형|품목 기준/, 'exchange'], [/일정표/, 'calendar'],
  [/이력|변경사항|납품 일정|서비스/, 'docGo'], [/합계/, 'sum'], [/상세 정보/, 'detail'], [/선택 화면/, 'variant'],
];
export const glyphFor = (label: unknown): ReactNode => {
  if (typeof label !== 'string') return null;
  const hit = BY_LABEL.find(([re]) => re.test(label));
  return hit ? G[hit[1]] : null;
};
