import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import * as simpleIcons from 'simple-icons';

const ROOT = path.resolve(import.meta.dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'profile', 'config.json');
const DATA_PATH = path.join(ROOT, 'profile', 'data', 'github.json');
const CARDS_DIR = path.join(ROOT, 'profile', 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_REG_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

const [fontRegBuf, fontBoldBuf] = await Promise.all([
  fs.readFile(FONT_REG_PATH),
  fs.readFile(FONT_BOLD_PATH),
]);

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
let liveData = null;
try {
  liveData = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
} catch {
  liveData = null;
}

await fs.mkdir(CARDS_DIR, { recursive: true });

// ---------------------------------------------------------------------------
// Palettes (Crimson Red — Dark & Light)
// ---------------------------------------------------------------------------
const THEMES = {
  dark: {
    bg: '#140A0B',
    border: '#2E1A1C',
    tileBg: '#1C0E10',
    tileBorder: '#351C1F',
    pillBg: '#261214',
    pillBorder: '#471F23',
    text: '#FBF3EC',
    muted: '#A98F8B',
    dim: '#755A57',
    empty: '#221113',
    accent: '#E1141A',
    accentBright: '#FF5A5E',
    ramp: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    portraitRamp: ['#190B0C', '#311013', '#591116', '#8B141A', '#C4181F', '#EC4148', '#FF9194'],
    waffle: ['#FF5A5E', '#E1141A', '#9A1218', '#5A0D12'],
    invertPortrait: false,
  },
  light: {
    bg: '#FBF3EC',
    border: '#EAD3CC',
    tileBg: '#F6E8E0',
    tileBorder: '#E4C8BF',
    pillBg: '#F1DDD5',
    pillBorder: '#DFBDB2',
    text: '#1E0B0C',
    muted: '#7A5E5A',
    dim: '#9B7C77',
    empty: '#EFE0D9',
    accent: '#E1141A',
    accentBright: '#B00F15',
    ramp: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    portraitRamp: ['#F6E6DF', '#F2CBC3', '#EBA298', '#E36C65', '#D61E24', '#9A0C12', '#4F080C'],
    waffle: ['#9A0B10', '#E1141A', '#F08A80', '#F7C6BF'],
    invertPortrait: true,
  },
};

// ---------------------------------------------------------------------------
// Icons (simple-icons + crisp custom fallbacks for xgboost / linkedin / email)
// ---------------------------------------------------------------------------
const iconBySlug = new Map(Object.values(simpleIcons).map((i) => [i.slug, i.path]));

const CUSTOM_ICONS = {
  xgboost:
    'M12 2L4 6.5v11L12 22l8-4.5v-11L12 2zm0 2.3l5.5 3.1-5.5 3.1-5.5-3.1L12 4.3zM6 9.3l5 2.8v6.5l-5-2.8V9.3zm12 0v6.5l-5 2.8v-6.5l5-2.8z',
  linkedin:
    'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  email:
    'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
  maildotru:
    'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z',
};

function getIconPath(slug) {
  return CUSTOM_ICONS[slug] || iconBySlug.get(slug) || CUSTOM_ICONS.xgboost;
}

// ---------------------------------------------------------------------------
// 5x7 Pixel Matrix Font
// ---------------------------------------------------------------------------
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

function esc(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function hash2d(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = (line + ' ' + w).trim();
    }
  }
  if (line) lines.push(line);
  return lines;
}

// ---------------------------------------------------------------------------
// Embedded subsetted JetBrains Mono helper
// ---------------------------------------------------------------------------
async function fontFaceCss(textUsed) {
  const unique = [...new Set((' ' + textUsed).split(''))].join('');
  const [subReg, subBold] = await Promise.all([
    subsetFont(fontRegBuf, unique, { targetFormat: 'woff2' }),
    subsetFont(fontBoldBuf, unique, { targetFormat: 'woff2' }),
  ]);
  return `
    @font-face {
      font-family: 'JBMono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${subReg.toString('base64')}) format('woff2');
    }
    @font-face {
      font-family: 'JBMono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');
    }
  `;
}

async function wrapSvg({ width, height, styles, body, textUsed, theme }) {
  const fonts = await fontFaceCss(textUsed);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img">
  <style>
    ${fonts}
    .mono { font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; transition: none !important; opacity: 1 !important; transform: none !important; stroke-dashoffset: 0 !important; }
    }
    ${styles}
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="18" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>`;
}

// ---------------------------------------------------------------------------
// Portrait processor -> 40x40 matrix (values 0..6, or -1 for empty background)
// ---------------------------------------------------------------------------
async function loadPortraitGrid() {
  const avatarPath = path.join(ROOT, config.avatar);
  const meta = await sharp(avatarPath).metadata();
  const crop = config.avatarCrop;
  const size = Math.round(Math.min(meta.width, meta.height) * crop.sizeRatio);
  const left = Math.max(0, Math.min(meta.width - size, Math.round(meta.width * crop.leftRatio)));
  const top = Math.max(0, Math.min(meta.height - size, Math.round(meta.height * crop.topRatio)));

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: size, height: size })
    .resize(40, 40, { fit: 'cover', kernel: 'lanczos3' })
    .normalise()
    .modulate({ brightness: 1.03 })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Sample edge background luminance (top-left & top-right corners) to cleanly mask hallway
  const grid = [];
  for (let r = 0; r < 40; r++) {
    const row = [];
    for (let c = 0; c < 40; c++) {
      const lum = data[r * 40 + c] / 255; // 0 = dark, 1 = bright

      // Tight head + shoulders foreground mask so zero hallway background leaks in:
      const dxH = (c - 19.6) / 8.8;
      const dyH = (r - 15.2) / 11.4;
      const inHead = dxH * dxH + dyH * dyH <= 1.0;

      // Neck bridge
      const inNeck = r >= 23 && r <= 30 && Math.abs(c - 19.6) <= 6.2;

      // Rounded suit shoulders sloping smoothly from row 28 down to bottom
      const shoulderHalfW = 10.5 + Math.max(0, r - 27) * 1.15;
      const inTorso = r >= 28 && Math.abs(c - 19.6) <= Math.min(18.5, shoulderHalfW);

      const isSubject = inHead || inTorso || inNeck;

      if (!isSubject) {
        row.push(-1); // empty square for clean floating contribution-grid portrait!
      } else {
        // S-curve contrast boost so eyes, hair, skin, white collar, and dark suit pop
        const boosted = Math.max(0, Math.min(1, (lum - 0.06) / 0.86));
        const gamma = Math.pow(boosted, 0.80);
        const shade = Math.min(6, Math.max(0, Math.floor(gamma * 6.99)));
        row.push(shade);
      }
    }
    grid.push(row);
  }
  return grid;
}

// ---------------------------------------------------------------------------
// Card 1: Header (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeader(theme, portraitGrid) {
  const W = 1280;
  const H = 420;

  // Left: 40x40 contribution-square portrait
  const pX = 36;
  const pY = 34;
  const pCell = 8.8;
  const pSize = 7.0;

  let portraitRects = '';
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const val = portraitGrid[r][c];
      const x = (pX + c * pCell).toFixed(1);
      const y = (pY + r * pCell).toFixed(1);
      if (val === -1) {
        // Sparse faint background contribution squares for authentic GitHub grid texture
        const rnd = hash2d(c, r);
        const fill = rnd > 0.86 ? theme.ramp[0] : theme.empty;
        portraitRects += `<rect x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}" opacity="${rnd > 0.86 ? '0.65' : '0.38'}"/>`;
      } else {
        const idx = theme.invertPortrait ? 6 - val : val;
        const fill = theme.portraitRamp[idx];
        const delay = ((r + c) * 0.018).toFixed(2);
        portraitRects += `<rect class="px" x="${x}" y="${y}" width="${pSize}" height="${pSize}" rx="1.8" fill="${fill}" style="animation-delay:${delay}s"/>`;
      }
    }
  }

  // Right: 5x7 Pixel Display Name ("OLZHAS") on contribution grid
  const name = config.displayName.toUpperCase();
  const nameCols = [];
  for (let i = 0; i < name.length; i++) {
    const ch = PIXEL_FONT[name[i]] || PIXEL_FONT[' '];
    const cw = ch[0].length;
    for (let c = 0; c < cw; c++) {
      const colBits = [];
      for (let r = 0; r < 7; r++) colBits.push(ch[r][c] === '1');
      nameCols.push(colBits);
    }
    if (i < name.length - 1) nameCols.push([false, false, false, false, false, false, false]);
  }

  const gridCols = nameCols.length + 4; // 2 padding cols on left & right
  const gridRows = 9; // 1 padding row top & bottom
  const nX = 432;
  const nY = 54;
  const nCell = 20.5;
  const nSize = 16.5;

  let nameRects = '';
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const x = (nX + c * nCell).toFixed(1);
      const y = (nY + r * nCell).toFixed(1);
      const isLit =
        r >= 1 && r <= 7 && c >= 2 && c < gridCols - 2 && nameCols[c - 2][r - 1];
      if (isLit) {
        const delay = (0.35 + c * 0.032 + r * 0.018).toFixed(2);
        const isPeak = (c + r) % 4 === 0;
        const fill = isPeak ? theme.accentBright : theme.accent;
        nameRects += `<rect class="lit" x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="3.5" fill="${fill}" style="animation-delay:${delay}s"/>`;
      } else {
        const rnd = hash2d(c + 13, r + 7);
        const bgFill = rnd > 0.78 ? theme.ramp[1] : rnd > 0.5 ? theme.ramp[0] : theme.empty;
        const op = rnd > 0.78 ? '0.45' : '0.7';
        nameRects += `<rect x="${x}" y="${y}" width="${nSize}" height="${nSize}" rx="3.5" fill="${bgFill}" opacity="${op}"/>`;
      }
    }
  }

  const badgeText = 'OPEN TO AI / ML ROLES · ASTANA';
  const body = `
    <rect x="${pX - 10}" y="${pY - 10}" width="370" height="370" rx="14" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="1"/>
    ${portraitRects}

    <g>
      <text x="434" y="38" class="mono" font-size="13" fill="${theme.muted}">$ whoami --matrix</text>
      ${nameRects}
      <text x="434" y="276" class="mono" font-size="22" font-weight="700" fill="${theme.text}">${esc(config.fullName)}</text>
      <text x="434" y="308" class="mono" font-size="15.5" fill="${theme.muted}">${esc(config.role)}</text>
      <text x="434" y="336" class="mono" font-size="14" fill="${theme.dim}">${esc(config.location)}</text>

      <rect x="434" y="354" width="274" height="32" rx="8" fill="${theme.pillBg}" stroke="${theme.pillBorder}" stroke-width="1"/>
      <rect class="pulse" x="448" y="365" width="10" height="10" rx="2.5" fill="${theme.accentBright}"/>
      <text x="468" y="375" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(badgeText)}</text>

      <text x="1238" y="375" text-anchor="end" class="mono" font-size="12.5" fill="${theme.dim}">EN (IELTS 7.0) · RU · KZ</text>
    </g>
  `;

  const styles = `
    .px { animation: pxCycle 12s ease-in-out infinite; }
    .lit { animation: litSweep 12s ease-in-out infinite; }
    .pulse { animation: softPulse 3s ease-in-out infinite; }
    @keyframes pxCycle {
      0%, 4% { opacity: 0.15; }
      14%, 88% { opacity: 1; }
      95%, 100% { opacity: 0.15; }
    }
    @keyframes litSweep {
      0%, 5% { opacity: 0.12; }
      16%, 84% { opacity: 1; }
      94%, 100% { opacity: 0.12; }
    }
    @keyframes softPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
  `;

  const textUsed = `$ whoami --matrix ${config.fullName} ${config.role} ${config.location} ${badgeText} EN (IELTS 7.0) · RU · KZ`;
  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Card 2: About / Timeline ($ git log --graph, 1280 x 352)
// ---------------------------------------------------------------------------
async function renderAbout(theme) {
  const W = 1280;
  const H = 352;
  const startY = 92;
  const stepY = 52;
  const lineX = 56;
  const lineEndY = startY + (config.timeline.length - 1) * stepY;

  let rows = '';
  let textUsed = '$ git log --graph --oneline --decorate ';

  config.timeline.forEach((item, idx) => {
    const y = startY + idx * stepY;
    const delay = (0.25 + idx * 0.22).toFixed(2);
    const nodeFill = idx === 0 ? theme.accentBright : theme.accent;
    const branchPill = item.branch
      ? `<rect x="150" y="${y - 14}" width="118" height="22" rx="6" fill="${theme.pillBg}" stroke="${theme.accent}" stroke-width="1"/>
         <text x="209" y="${y + 1}" text-anchor="middle" class="mono" font-size="11.5" font-weight="700" fill="${theme.accentBright}">${esc(item.branch)}</text>`
      : '';
    const msgX = item.branch ? 282 : 150;

    rows += `
      <g class="row" style="animation-delay:${delay}s">
        <rect x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${nodeFill}" stroke="${theme.bg}" stroke-width="2"/>
        <text x="82" y="${y + 4}" class="mono" font-size="13.5" font-weight="700" fill="${theme.accentBright}">${esc(item.hash)}</text>
        ${branchPill}
        <text x="${msgX}" y="${y + 4}" class="mono" font-size="14.5" font-weight="700" fill="${theme.accent}">${esc(item.prefix)}</text>
        <text x="${msgX + item.prefix.length * 9.2 + 8}" y="${y + 4}" class="mono" font-size="14.5" fill="${theme.text}">${esc(item.message)}</text>
        <text x="${W - 40}" y="${y + 4}" text-anchor="end" class="mono" font-size="13" fill="${theme.dim}">${esc(item.date)}</text>
      </g>
    `;
    textUsed += `${item.hash} ${item.branch || ''} ${item.prefix} ${item.message} ${item.date} `;
  });

  const branchLen = lineEndY - startY;
  const body = `
    <text x="40" y="42" class="mono" font-size="14" font-weight="700" fill="${theme.muted}">$ git log --graph --oneline --decorate</text>
    <line x1="40" y1="58" x2="${W - 40}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    <line class="branch" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${lineEndY}" stroke="${theme.accent}" stroke-width="2.5" stroke-dasharray="${branchLen}" stroke-dashoffset="0"/>
    ${rows}
  `;

  const styles = `
    .branch { animation: drawBranch 12s ease-in-out infinite; }
    .row { animation: rowFade 12s ease-in-out infinite; }
    @keyframes drawBranch {
      0%, 4% { stroke-dashoffset: ${branchLen}; }
      22%, 86% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: ${branchLen}; }
    }
    @keyframes rowFade {
      0%, 5% { opacity: 0; transform: translateX(-8px); }
      16%, 86% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; transform: translateX(-8px); }
    }
  `;

  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Card 3: Stack ($ ls stack/, 1280 x 304) — 2 rows x 7 square tiles
// ---------------------------------------------------------------------------
async function renderStack(theme) {
  const W = 1280;
  const H = 304;
  const cols = 7;
  const tileW = 160;
  const tileH = 96;
  const gapX = 13.3;
  const gapY = 16;
  const startX = 40;
  const startY = 76;

  let tiles = '';
  let textUsed = '$ ls stack/ 14 tools ';

  config.stack.forEach((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = (startX + c * (tileW + gapX)).toFixed(1);
    const y = (startY + r * (tileH + gapY)).toFixed(1);
    const delay = (0.15 + idx * 0.08).toFixed(2);
    const iconPath = getIconPath(tool.slug);
    const iconX = (Number(x) + tileW / 2 - 14).toFixed(1);
    const iconY = (Number(y) + 18).toFixed(1);

    tiles += `
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="1"/>
        <rect x="${Number(x) + 10}" y="${Number(y) + 10}" width="6" height="6" rx="1.5" fill="${theme.ramp[(idx % 3) + 2]}"/>
        <g transform="translate(${iconX}, ${iconY}) scale(1.166)">
          <path d="${iconPath}" fill="${theme.text}"/>
        </g>
        <text x="${(Number(x) + tileW / 2).toFixed(1)}" y="${Number(y) + 77}" text-anchor="middle" class="mono" font-size="13" font-weight="700" fill="${theme.muted}">${esc(tool.name)}</text>
      </g>
    `;
    textUsed += tool.name + ' ';
  });

  const body = `
    <text x="40" y="42" class="mono" font-size="14" font-weight="700" fill="${theme.muted}">$ ls stack/</text>
    <text x="${W - 40}" y="42" text-anchor="end" class="mono" font-size="13" fill="${theme.dim}">${config.stack.length} tools</text>
    <line x1="40" y1="56" x2="${W - 40}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${tiles}
  `;

  const styles = `
    .tile { animation: tilePop 12s ease-in-out infinite; }
    @keyframes tilePop {
      0%, 4% { opacity: 0.15; transform: translateY(6px); }
      14%, 86% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0.15; transform: translateY(6px); }
    }
  `;

  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Card 4: Verified Benchmarks ($ cat benchmarks.log, 630 x 340, 49% left)
// Contribution-block towers dropping into place!
// ---------------------------------------------------------------------------
async function renderBenchmarks(theme) {
  const W = 630;
  const H = 340;
  const cols = config.benchmarks;
  const colW = (W - 80) / cols.length;
  const baseY = 278;
  const blockW = 46;
  const blockH = 13;
  const blockGap = 4.5;
  const maxBlocks = 10;

  let towers = '';
  let textUsed = '$ cat benchmarks.log verified impact ';

  cols.forEach((b, ci) => {
    const cx = 40 + ci * colW + colW / 2;
    const bx = (cx - blockW / 2).toFixed(1);

    // Ghost slots up to maxBlocks
    for (let k = 0; k < maxBlocks; k++) {
      const y = (baseY - (k + 1) * (blockH + blockGap)).toFixed(1);
      if (k < b.blocks) {
        const shadeIdx = Math.min(4, Math.max(1, Math.floor((k / (maxBlocks - 1)) * 3.99) + 1));
        const fill = theme.ramp[shadeIdx];
        const delay = (0.15 + ci * 0.12 + k * 0.06).toFixed(2);
        towers += `<rect class="blk" x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}" style="animation-delay:${delay}s"/>`;
      } else {
        towers += `<rect x="${bx}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${theme.empty}" opacity="0.45"/>`;
      }
    }

    const topY = (baseY - b.blocks * (blockH + blockGap) - 10).toFixed(1);
    towers += `
      <text class="mono val" x="${cx.toFixed(1)}" y="${topY}" text-anchor="middle" font-size="14" font-weight="700" fill="${theme.text}" style="animation-delay:${(0.4 + ci * 0.12).toFixed(2)}s">${esc(b.display)}</text>
      <text x="${cx.toFixed(1)}" y="306" text-anchor="middle" class="mono" font-size="11.5" fill="${theme.muted}">${esc(b.label)}</text>
    `;
    textUsed += `${b.display} ${b.label} `;
  });

  const body = `
    <text x="36" y="42" class="mono" font-size="14" font-weight="700" fill="${theme.muted}">$ cat benchmarks.log</text>
    <text x="${W - 36}" y="42" text-anchor="end" class="mono" font-size="12.5" fill="${theme.dim}">verified impact</text>
    <line x1="36" y1="56" x2="${W - 36}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${towers}
  `;

  const styles = `
    .blk { animation: dropIn 12s ease-in-out infinite; }
    .val { font-family: 'JBMono', ui-monospace, monospace; animation: fadeVal 12s ease-in-out infinite; }
    @keyframes dropIn {
      0%, 5% { opacity: 0; transform: translateY(-10px); }
      15%, 86% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(-10px); }
    }
    @keyframes fadeVal {
      0%, 10% { opacity: 0; }
      20%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
  `;

  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Card 5: Focus / Languages 10x10 Waffle Grid (630 x 340, 49% right)
// ---------------------------------------------------------------------------
async function renderWaffle(theme) {
  const W = 630;
  const H = 340;
  const items =
    config.useLiveLanguages && liveData?.live && liveData.languages?.length
      ? liveData.languages
      : config.focusSplit;

  // Normalize to exactly 100 squares
  const total = items.reduce((s, i) => s + i.percent, 0) || 100;
  const counts = items.map((i) => Math.round((i.percent / total) * 100));
  const diff = 100 - counts.reduce((a, b) => a + b, 0);
  if (counts.length) counts[0] += diff;

  const cellCategory = [];
  counts.forEach((cnt, idx) => {
    for (let i = 0; i < cnt; i++) cellCategory.push(idx);
  });

  const gX = 36;
  const gY = 78;
  const cell = 22.8;
  const size = 18.2;

  let squares = '';
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const idx = r * 10 + c;
      const cat = cellCategory[idx] ?? 0;
      const fill = theme.waffle[cat % theme.waffle.length];
      const delay = (0.12 + idx * 0.015).toFixed(2);
      squares += `<rect class="wf" x="${(gX + c * cell).toFixed(1)}" y="${(gY + r * cell).toFixed(1)}" width="${size}" height="${size}" rx="4" fill="${fill}" style="animation-delay:${delay}s"/>`;
    }
  }

  let legend = '';
  const cmdLabel = config.useLiveLanguages && liveData?.live ? '$ cloc --languages' : '$ cloc --focus';
  const subLabel = config.useLiveLanguages && liveData?.live ? '1 sq = 1% code' : '1 sq = 1% focus';
  let textUsed = `${cmdLabel} ${subLabel} `;

  items.forEach((item, idx) => {
    const ly = 112 + idx * 52;
    const fill = theme.waffle[idx % theme.waffle.length];
    legend += `
      <rect x="296" y="${ly - 13}" width="15" height="15" rx="3.5" fill="${fill}"/>
      <text x="322" y="${ly}" class="mono" font-size="14" font-weight="700" fill="${theme.text}">${esc(item.name)}</text>
      <text x="322" y="${ly + 20}" class="mono" font-size="13" fill="${theme.muted}">${counts[idx]}% · ${counts[idx]} squares</text>
    `;
    textUsed += `${item.name} ${counts[idx]}% · squares `;
  });

  const body = `
    <text x="36" y="42" class="mono" font-size="14" font-weight="700" fill="${theme.muted}">${esc(cmdLabel)}</text>
    <text x="${W - 36}" y="42" text-anchor="end" class="mono" font-size="12.5" fill="${theme.dim}">${esc(subLabel)}</text>
    <line x1="36" y1="56" x2="${W - 36}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${squares}
    ${legend}
  `;

  const styles = `
    .wf { animation: wfFill 12s ease-in-out infinite; }
    @keyframes wfFill {
      0%, 4% { opacity: 0.14; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.14; }
    }
  `;

  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Card 6: Projects Heading ($ ls projects/, 1280 x 72)
// ---------------------------------------------------------------------------
async function renderProjectsHeader(theme) {
  const W = 1280;
  const H = 72;
  let bar = '';
  for (let i = 0; i < 16; i++) {
    const x = W - 40 - (16 - i) * 16;
    const fill = theme.ramp[Math.min(4, Math.floor((i / 15) * 4.9))];
    bar += `<rect class="sq" x="${x}" y="29" width="12" height="12" rx="3" fill="${fill}" style="animation-delay:${(i * 0.06).toFixed(2)}s"/>`;
  }
  const body = `
    <text x="40" y="42" class="mono" font-size="15" font-weight="700" fill="${theme.text}">$ ls projects/ --featured</text>
    ${bar}
  `;
  const styles = `
    .sq { animation: sqWave 10s ease-in-out infinite; }
    @keyframes sqWave {
      0%, 6% { opacity: 0.25; }
      18%, 84% { opacity: 1; }
      94%, 100% { opacity: 0.25; }
    }
  `;
  return wrapSvg({
    width: W,
    height: H,
    styles,
    body,
    textUsed: '$ ls projects/ --featured',
    theme,
  });
}

// ---------------------------------------------------------------------------
// Card 7..10: Individual Project Card (630 x 196, 49% each in 2x2 grid)
// ---------------------------------------------------------------------------
async function renderProjectCard(theme, proj, idx) {
  const W = 630;
  const H = 196;
  const descLines = wrapText(proj.description, 56).slice(0, 2);

  let pills = '';
  let px = 32;
  for (const tag of proj.tags) {
    const pw = tag.length * 8.4 + 22;
    pills += `
      <rect x="${px}" y="138" width="${pw.toFixed(0)}" height="28" rx="7" fill="${theme.pillBg}" stroke="${theme.pillBorder}" stroke-width="1"/>
      <text x="${(px + pw / 2).toFixed(0)}" y="156" text-anchor="middle" class="mono" font-size="12" font-weight="700" fill="${theme.muted}">${esc(tag)}</text>
    `;
    px += pw + 10;
  }

  const body = `
    <rect x="32" y="28" width="12" height="12" rx="3" fill="${theme.accentBright}"/>
    <text x="54" y="40" class="mono" font-size="17" font-weight="700" fill="${theme.text}">${esc(proj.name)}</text>
    <text x="${W - 32}" y="39" text-anchor="end" class="mono" font-size="13" fill="${theme.dim}">0${idx + 1}</text>

    <text x="32" y="78" class="mono" font-size="13.5" fill="${theme.muted}">${esc(descLines[0] || '')}</text>
    ${descLines[1] ? `<text x="32" y="102" class="mono" font-size="13.5" fill="${theme.muted}">${esc(descLines[1])}</text>` : ''}

    ${pills}

    <rect x="${(W - 32 - proj.language.length * 8.2 - 18).toFixed(0)}" y="147" width="10" height="10" rx="2.5" fill="${theme.accent}"/>
    <text x="${W - 32}" y="156" text-anchor="end" class="mono" font-size="13" font-weight="700" fill="${theme.text}">${esc(proj.language)}</text>
  `;

  const textUsed = `${proj.name} 0${idx + 1} ${proj.description} ${proj.tags.join(' ')} ${proj.language}`;
  return wrapSvg({ width: W, height: H, styles: '', body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Links Cards (414 x 88, 3 cards in one row at 32% width)
// ---------------------------------------------------------------------------
async function renderLinkCard(theme, link) {
  const W = 414;
  const H = 88;
  const iconPath = getIconPath(link.slug);

  const body = `
    <rect x="20" y="20" width="48" height="48" rx="12" fill="${theme.tileBg}" stroke="${theme.tileBorder}" stroke-width="1"/>
    <g transform="translate(32, 32) scale(1)">
      <path d="${iconPath}" fill="${theme.accentBright}"/>
    </g>
    <text x="84" y="41" class="mono" font-size="15.5" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
    <text x="84" y="63" class="mono" font-size="12.5" fill="${theme.muted}">${esc(link.handle)}</text>
    <rect x="${W - 30}" y="39" width="10" height="10" rx="2.5" fill="${theme.accent}"/>
  `;

  const textUsed = `${link.label} ${link.handle}`;
  return wrapSvg({ width: W, height: H, styles: '', body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Footer ($ git push origin main, 1280 x 124)
// ---------------------------------------------------------------------------
async function renderFooter(theme) {
  const W = 1280;
  const H = 124;
  const totalSquares = 54;
  const startX = 40;
  const step = (W - 80) / totalSquares;

  let bar = '';
  for (let i = 0; i < totalSquares; i++) {
    const x = (startX + i * step).toFixed(1);
    const delay = (0.15 + i * 0.045).toFixed(2);
    const shade = theme.ramp[Math.min(4, Math.floor((i / (totalSquares - 1)) * 3.99) + 1)];
    bar += `<rect x="${x}" y="54" width="16" height="16" rx="3.5" fill="${theme.empty}"/>`;
    bar += `<rect class="prog" x="${x}" y="54" width="16" height="16" rx="3.5" fill="${shade}" style="animation-delay:${delay}s"/>`;
  }

  const body = `
    <text x="40" y="38" class="mono" font-size="14" font-weight="700" fill="${theme.text}">${esc(config.footer.command)}</text>
    <text x="${W - 40}" y="38" text-anchor="end" class="mono" font-size="13" fill="${theme.accentBright}">100%</text>
    ${bar}
    <text x="40" y="98" class="mono" font-size="13" fill="${theme.muted}">${esc(config.footer.status)}</text>
  `;

  const styles = `
    .prog { animation: fillBar 12s ease-in-out infinite; }
    @keyframes fillBar {
      0%, 4% { opacity: 0; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
  `;

  const textUsed = `${config.footer.command} 100% ${config.footer.status}`;
  return wrapSvg({ width: W, height: H, styles, body, textUsed, theme });
}

// ---------------------------------------------------------------------------
// Generate all SVGs (dark + light) and write README.md
// ---------------------------------------------------------------------------
const portraitGrid = await loadPortraitGrid();

for (const [mode, theme] of Object.entries(THEMES)) {
  const jobs = [
    ['header', renderHeader(theme, portraitGrid)],
    ['about', renderAbout(theme)],
    ['stack', renderStack(theme)],
    ['benchmarks', renderBenchmarks(theme)],
    ['waffle', renderWaffle(theme)],
    ['projects-header', renderProjectsHeader(theme)],
    ...config.projects.map((p, idx) => [`project-${idx + 1}`, renderProjectCard(theme, p, idx)]),
    ...config.links.map((l, idx) => [`link-${idx + 1}`, renderLinkCard(theme, l)]),
    ['footer', renderFooter(theme)],
  ];

  await Promise.all(
    jobs.map(async ([name, promise]) => {
      const svg = await promise;
      await fs.writeFile(path.join(CARDS_DIR, `${name}-${mode}.svg`), svg, 'utf8');
    })
  );
}

function pic(name, alt, width = '100%') {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="./profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="./profile/cards/${name}-light.svg"><img src="./profile/cards/${name}-dark.svg" alt="${alt}" width="${width}"></picture>`;
}

const projectCardsHtml = config.projects
  .map((p, i) => `<a href="${p.url}">${pic(`project-${i + 1}`, p.name, '49%')}</a>`)
  .reduce((acc, card, i) => {
    if (i % 2 === 0) acc.push([card]);
    else acc[acc.length - 1].push(card);
    return acc;
  }, [])
  .map((pair) => `<p align="center">\n  ${pair.join('&nbsp;\n  ')}\n</p>`)
  .join('\n\n');

const linksHtml = config.links
  .map((l, i) => `<a href="${l.url}">${pic(`link-${i + 1}`, l.label, '32%')}</a>`)
  .join('&nbsp;\n  ');

const readme = `<p align="center">
  ${pic('header', `${config.fullName} — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pic('about', 'Engineering timeline', '100%')}
</p>

<p align="center">
  ${pic('stack', 'Technical stack', '100%')}
</p>

<p align="center">
  ${pic('benchmarks', 'Verified benchmarks', '49%')}&nbsp;
  ${pic('waffle', 'Engineering focus distribution', '49%')}
</p>

<p align="center">
  ${pic('projects-header', 'Featured projects', '100%')}
</p>

${projectCardsHtml}

<p align="center">
  ${linksHtml}
</p>

<p align="center">
  ${pic('footer', 'Git push origin main', '100%')}
</p>
`;

await fs.writeFile(README_PATH, readme, 'utf8');
console.log('[render] Generated all dark/light SVG cards and README.md');
