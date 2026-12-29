// 手冊樣式編譯：掃描 index.html 用到的 Tailwind class，產生 CSS 後內嵌回 index.html
// 用法：在 _build 資料夾執行 `npm install` 一次，之後每次改完 index.html 執行 `node build.js`
// 顏色全部改成 CSS 變數，主題（深色／護眼灰／淺色）只換變數值。
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const tw = require('tailwindcss/colors');

const ROOT = path.resolve(__dirname, '..');
const HTML = path.join(ROOT, 'index.html');
const START = '/*TW-START*/', END = '/*TW-END*/';

const FAMILIES = ['slate', 'rose', 'emerald', 'amber', 'blue', 'sky', 'violet', 'fuchsia', 'teal', 'red'];
const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const rgb = (hex) => { const h = hex.replace('#', ''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(' '); };

// 淺色主題：深色背景的色階反過來，500、600 維持（按鈕底色）
const LIGHT_ACCENT = { 50: 950, 100: 900, 200: 800, 300: 700, 400: 600, 500: 500, 600: 600, 700: 300, 800: 200, 900: 100, 950: 50 };
const LIGHT_SLATE = { 950: '#f1f5f9', 900: '#ffffff', 800: '#e2e8f0', 700: '#cbd5e1', 600: '#94a3b8', 500: '#64748b', 400: '#475569', 300: '#334155', 200: '#1e293b', 100: '#0f172a', 50: '#020617' };
// 護眼灰：灰階改成中性灰（同工具箱、輔助程式），對比稍低
const GRAY_SLATE = { 950: '#18181b', 900: '#27272a', 800: '#3f3f46', 700: '#52525b', 600: '#71717a', 500: '#a1a1aa', 400: '#b1b1ba', 300: '#d4d4d8', 200: '#e4e4e7', 100: '#f4f4f5', 50: '#fafafa' };
// 特殊底色：頁面、面板、頁尾
const SPECIAL = {
  dark: { page: '#0b0f19', panel: '#0e1424', foot: '#080d17', white: '#ffffff', fg: '#f1f5f9', scroll: '#1e293b', scrollHover: '#334155' },
  gray: { page: '#1c1c1f', panel: '#232326', foot: '#18181b', white: '#fafafa', fg: '#e4e4e7', scroll: '#3f3f46', scrollHover: '#52525b' },
  light: { page: '#eef2f7', panel: '#ffffff', foot: '#e2e8f0', white: '#0f172a', fg: '#0f172a', scroll: '#cbd5e1', scrollHover: '#94a3b8' }
};

function varsFor(theme) {
  const out = [];
  FAMILIES.forEach((f) => SHADES.forEach((s) => {
    let hex = tw[f][s];
    if (f === 'slate') {
      if (theme === 'light') hex = LIGHT_SLATE[s];
      if (theme === 'gray') hex = GRAY_SLATE[s];
    } else if (theme === 'light') hex = tw[f][LIGHT_ACCENT[s]];
    out.push(`--${f}-${s}:${rgb(hex)}`);
  }));
  const sp = SPECIAL[theme];
  ['page', 'panel', 'foot', 'white'].forEach((k) => out.push(`--c-${k}:${rgb(sp[k])}`));
  out.push(`--fg:${sp.fg}`, `--scroll:${sp.scroll}`, `--scroll-hover:${sp.scrollHover}`);
  return out.join(';');
}

function themeCss() {
  const solids = [];
  ['rose', 'emerald', 'blue', 'violet', 'sky', 'teal', 'fuchsia', 'amber', 'red'].forEach((f) => ['500', '600'].forEach((s) => solids.push(`.bg-${f}-${s}`)));
  const solid = solids.join(',');
  return `:root{${varsFor('dark')};color-scheme:dark}`
    + `html.theme-gray{${varsFor('gray')}}`
    + `html.theme-light{${varsFor('light')};color-scheme:light}`
    // 淺色主題：實心彩色按鈕上的字維持白色
    + `html.theme-light :is(${solid},.from-rose-600){color:#fff}`
    + `html.theme-light :is(${solid},.from-rose-600) :is(.text-white,svg){color:#fff}`
    + `html.theme-light :is(${solid}).text-white{color:#fff}`
    + `html.theme-light .shadow-2xl,html.theme-light .shadow-lg{--tw-shadow-color:rgb(15 23 42/.12)}`;
}

function config(contentFile) {
  const colors = { transparent: 'transparent', current: 'currentColor', black: '#000', white: 'rgb(var(--c-white) / <alpha-value>)' };
  FAMILIES.forEach((f) => { colors[f] = {}; SHADES.forEach((s) => { colors[f][s] = `rgb(var(--${f}-${s}) / <alpha-value>)`; }); });
  ['page', 'panel', 'foot'].forEach((k) => { colors[k] = `rgb(var(--c-${k}) / <alpha-value>)`; });
  colors.league = '#101714';
  return `module.exports=${JSON.stringify({ darkMode: 'class', content: [contentFile], theme: { colors, extend: {} } })};`;
}

function build() {
  const html = fs.readFileSync(HTML, 'utf8');
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < 0) throw new Error('index.html 找不到 /*TW-START*/ … /*TW-END*/ 標記');
  const stripped = html.slice(0, a + START.length) + html.slice(b);
  const tmp = path.join(__dirname, '.tmp');
  fs.mkdirSync(tmp, { recursive: true });
  const content = path.join(tmp, 'content.html');
  fs.writeFileSync(content, stripped);
  fs.writeFileSync(path.join(tmp, 'tailwind.config.js'), config(content));
  fs.writeFileSync(path.join(tmp, 'in.css'), '@tailwind base;@tailwind components;@tailwind utilities;');
  const bin = path.join(__dirname, 'node_modules', '.bin', 'tailwindcss');
  execFileSync(bin, ['-c', path.join(tmp, 'tailwind.config.js'), '-i', path.join(tmp, 'in.css'), '-o', path.join(tmp, 'out.css'), '--minify'], { stdio: 'pipe' });
  const css = fs.readFileSync(path.join(tmp, 'out.css'), 'utf8').replace(/\/\*![\s\S]*?\*\//, '');
  const out = html.slice(0, a + START.length) + themeCss() + css + html.slice(b);
  fs.writeFileSync(HTML, out);
  console.log('CSS 已更新：' + Math.round((themeCss().length + css.length) / 1024) + ' KB');
}
build();
