import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CAP_ROOT = process.cwd();
const parentRoot = path.resolve(CAP_ROOT, '..');
const WEB_SOURCE = process.env.WEB_SOURCE
  || (fs.existsSync(path.join(parentRoot, 'index.html')) ? parentRoot : 'C:\\Users\\adel\\Desktop\\196565899-98-disjoncteur_406771');
const WWW_DIR = path.join(CAP_ROOT, 'www');
const THREE_SRC = path.join(CAP_ROOT, 'node_modules', 'three');

if (fs.existsSync(WWW_DIR)) {
  fs.rmSync(WWW_DIR, { recursive: true, force: true });
}
fs.mkdirSync(WWW_DIR, { recursive: true });

function copyDir(src, dst, skipDirs = new Set(['node_modules'])) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (entry.isDirectory() && skipDirs.has(entry.name)) continue;
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d, skipDirs);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// 1. Copy root HTML, manifest & CAD asset files (exclude deprecated viewer.html)
const staleViewer = path.join(WWW_DIR, 'viewer.html');
if (fs.existsSync(staleViewer)) fs.rmSync(staleViewer, { force: true });
const rootFiles = fs.readdirSync(WEB_SOURCE, { withFileTypes: true })
  .filter((e) => e.isFile() && ((e.name.endsWith('.html') && e.name !== 'viewer.html') || e.name === 'disjoncteur_406771.js' || e.name === 'manifest.webmanifest'))
  .map((e) => e.name);

for (const file of rootFiles) {
  fs.copyFileSync(path.join(WEB_SOURCE, file), path.join(WWW_DIR, file));
}

// Automatically copy ALL runtime directories in src/ (except raw TypeScript source `src/core`) + `assets/models` + `assets/textures`
const srcRoot = path.join(WEB_SOURCE, 'src');
if (fs.existsSync(srcRoot)) {
  for (const entry of fs.readdirSync(srcRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === 'core') continue;
    copyDir(path.join(srcRoot, entry.name), path.join(WWW_DIR, 'src', entry.name));
  }
}
for (const dir of ['assets/models', 'assets/textures', 'assets/branding', 'assets/edu', 'assets/fonts']) {
  const s = path.join(WEB_SOURCE, dir);
  if (fs.existsSync(s)) copyDir(s, path.join(WWW_DIR, dir));
}

// Load ASSETS_MANIFEST dynamically for Modelec texture list
const manifestMod = await import(pathToFileURL(path.join(WEB_SOURCE, 'src', 'config', 'assetsManifest.js')).href);
const deployedTextures = manifestMod.ASSETS_MANIFEST?.textures?.modelecFiles ?? [];
const texDstDir = path.join(WWW_DIR, 'textures', 'Modelec');
fs.mkdirSync(texDstDir, { recursive: true });
for (const tex of deployedTextures) {
  const s = path.join(WEB_SOURCE, 'textures', 'Modelec', tex);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(texDstDir, tex));
}

// 2. Vendor Three.js locally so WebView runs 100% offline
const vendorThree = path.join(WWW_DIR, 'vendor', 'three');
fs.mkdirSync(path.join(vendorThree, 'build'), { recursive: true });
for (const f of ['three.module.js']) {
  const s = path.join(THREE_SRC, 'build', f);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(vendorThree, 'build', f));
}
const requiredJsmFiles = [
  'controls/OrbitControls.js',
  'environments/RoomEnvironment.js',
  'loaders/GLTFLoader.js',
  'loaders/DRACOLoader.js',
  'renderers/CSS2DRenderer.js',
  'geometries/RoundedBoxGeometry.js',
  'utils/BufferGeometryUtils.js'
];
for (const rel of requiredJsmFiles) {
  const s = path.join(THREE_SRC, 'examples', 'jsm', rel);
  const d = path.join(vendorThree, 'examples', 'jsm', rel);
  if (fs.existsSync(s)) {
    fs.mkdirSync(path.dirname(d), { recursive: true });
    fs.copyFileSync(s, d);
  }
}
const dracoSrc = path.join(THREE_SRC, 'examples', 'jsm', 'libs', 'draco', 'gltf');
if (fs.existsSync(dracoSrc)) {
  copyDir(dracoSrc, path.join(vendorThree, 'examples', 'jsm', 'libs', 'draco', 'gltf'));
}

// 3. Automatically scan ALL .js and .html files in www/ and rewrite external Three.js CDN URLs to local ./vendor/three/
const threeCdnPattern = /https:\/\/unpkg\.com\/three@[^/"'`\s]+\/?/g;
let rewrittenFiles = 0;
for (const filePath of walkFiles(WWW_DIR, ['.js', '.html'])) {
  if (filePath.includes(`${path.sep}vendor${path.sep}`)) continue;
  const orig = fs.readFileSync(filePath, 'utf8');
  if (!threeCdnPattern.test(orig)) continue;
  threeCdnPattern.lastIndex = 0;
  const updated = orig.replace(threeCdnPattern, (m) => (m.endsWith('/') ? './vendor/three/' : './vendor/three'));
  if (updated !== orig) {
    fs.writeFileSync(filePath, updated, 'utf8');
    rewrittenFiles++;
  }
}

// 4. Inject mobile safe-area inset polish + native Capacitor StatusBar/Haptics hook across ALL HTML pages
const capShimMarker = '<!-- eleclab-capacitor-shim -->';
const capShimScript = `${capShimMarker}
  <style>
    #topBar { top: max(10px, env(safe-area-inset-top, 10px)) !important; }
    #bottomDock { bottom: calc(60px + max(8px, env(safe-area-inset-bottom, 8px))) !important; }
    #lampStatus, #mnaReadout, #safetyAlertPill, #wsTpBanner, #wsWireBox, #wsCatalogBox, #wsSelectedBar,
    #lessonsBtn, #resetCamBtn, .top-pill, #lessonsDrawer, .focus-chip, #drawer, #bottomBar {
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
    }
  </style>
  <script type="module">
    const isLightMeta = document.querySelector('meta[name="theme-color"]')?.getAttribute('content') === '#f1f5f9';
    const overlayOpen = isLightMeta || document.getElementById('brandIntroOverlay')?.style.display === 'flex';
    window.Capacitor?.Plugins?.StatusBar?.setStyle({ style: overlayOpen ? 'LIGHT' : 'DARK' }).catch(() => {});
    if (window.Capacitor?.Plugins?.Haptics) {
      document.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) {
          window.Capacitor.Plugins.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
        }
      }, { passive: true });
    }
  </script>
`;

for (const htmlFile of walkFiles(WWW_DIR, ['.html'])) {
  let html = fs.readFileSync(htmlFile, 'utf8');
  if (!html.includes(capShimMarker) && html.includes('</head>')) {
    html = html.replace('</head>', `${capShimScript}</head>`);
    fs.writeFileSync(htmlFile, html, 'utf8');
  }
}

console.log(`SYNC_WWW_DONE (rewrote_cdn_files=${rewrittenFiles}, html_pages=${rootFiles.filter((f) => f.endsWith('.html')).length})`);
