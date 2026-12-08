import fs from 'node:fs';
import path from 'node:path';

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

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDir(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

// 1. Copy deployed website files
for (const file of ['index.html', 'viewer.html', 'parallel.html', 'disjoncteur_406771.js']) {
  const s = path.join(WEB_SOURCE, file);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(WWW_DIR, file));
}

for (const dir of ['src/core-js', 'src/scene', 'src/ui', 'src/workshop', 'src/styles', 'src/parallel', 'assets/models', 'assets/textures']) {
  const s = path.join(WEB_SOURCE, dir);
  if (fs.existsSync(s)) copyDir(s, path.join(WWW_DIR, dir));
}

// Deployed Modelec textures (matching .vercelignore whitelist)
const deployedTextures = [
  'Modelec Brushed Brass.jpg',
  'Modelec Brushed Nickel.jpg',
  'Modelec Gun Metal.jpg',
  'Modelec Matt Black.jpg',
  'Modelec Matt White.jpg',
  'Modelec Stabilized steel.jpg',
];
const texDstDir = path.join(WWW_DIR, 'textures', 'Modelec');
fs.mkdirSync(texDstDir, { recursive: true });
for (const tex of deployedTextures) {
  const s = path.join(WEB_SOURCE, 'textures', 'Modelec', tex);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(texDstDir, tex));
}

// 2. Vendor Three.js 0.170.0 locally so WebView runs 100% offline (slimmed to required modules only)
const vendorThree = path.join(WWW_DIR, 'vendor', 'three');
fs.mkdirSync(path.join(vendorThree, 'build'), { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) {
  const s = path.join(THREE_SRC, 'build', f);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(vendorThree, 'build', f));
}
const requiredJsmFiles = [
  'controls/OrbitControls.js',
  'environments/RoomEnvironment.js',
  'loaders/GLTFLoader.js',
  'loaders/DRACOLoader.js',
  'utils/BufferGeometryUtils.js',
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

// 3. Rewrite CDN imports to local ./vendor/three/
for (const rel of ['index.html', 'viewer.html', 'src/scene/hardwareBuilders.js', 'src/workshop/workshopSceneBuilder.js']) {
  const p = path.join(WWW_DIR, rel);
  if (!fs.existsSync(p)) continue;
  let txt = fs.readFileSync(p, 'utf8');
  txt = txt.replaceAll(
    'https://unpkg.com/three@0.170.0/build/three.module.js',
    './vendor/three/build/three.module.js'
  );
  txt = txt.replaceAll(
    'https://unpkg.com/three@0.170.0/examples/jsm/',
    './vendor/three/examples/jsm/'
  );
  fs.writeFileSync(p, txt, 'utf8');
}

// 4. Add mobile safe-area inset polish + native Capacitor StatusBar/Haptics hook to index.html
const indexPath = path.join(WWW_DIR, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');
const capShimScript = `
  <style>
    #topBar { top: max(10px, env(safe-area-inset-top, 10px)) !important; }
    #bottomDock { bottom: max(10px, env(safe-area-inset-bottom, 10px)) !important; }
    #lampStatus, #mnaReadout, #safetyAlertPill, #wsTpBanner, #wsWireBox, #wsCatalogBox, #wsSelectedBar,
    #lessonsBtn, #resetCamBtn, .top-pill, #lessonsDrawer, .focus-chip, #drawer, #bottomBar {
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
    }
  </style>
  <script type="module">
    window.Capacitor?.Plugins?.StatusBar?.setStyle({ style: 'DARK' }).catch(() => {});
    if (window.Capacitor?.Plugins?.Haptics) {
      document.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) {
          window.Capacitor.Plugins.Haptics.impact({ style: 'LIGHT' }).catch(() => {});
        }
      }, { passive: true });
    }
  </script>
`;
indexHtml = indexHtml.replace('</head>', `${capShimScript}</head>`);
fs.writeFileSync(indexPath, indexHtml, 'utf8');

console.log('SYNC_WWW_DONE');
