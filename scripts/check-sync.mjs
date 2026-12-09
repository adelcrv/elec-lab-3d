import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { stripTypeScriptTypes } from 'node:module';
import { ASSETS_MANIFEST } from '../src/config/assetsManifest.js';

const root = process.cwd();
const coreDir = path.join(root, 'src', 'core');
const coreJsDir = path.join(root, 'src', 'core-js');

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && (entry.name === 'node_modules' || entry.name === 'backups' || entry.name === 'capacitor')) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, ext));
    } else if (entry.name.endsWith(ext)) {
      out.push(full);
    }
  }
  return out;
}

// 1. Verify exact parity between src/core/*.ts and generated src/core-js/*.js
const tsFiles = walkFiles(coreDir, '.ts');
const expectedJsRel = new Set();
for (const tsFile of tsFiles) {
  const rel = path.relative(coreDir, tsFile).replace(/\.ts$/, '.js');
  expectedJsRel.add(rel);
  const jsFile = path.join(coreJsDir, rel);
  if (!fs.existsSync(jsFile)) {
    console.error(`MISSING_CORE_JS: ${rel} (run npm run build:core)`);
    process.exit(1);
  }
  const expectedCode = stripTypeScriptTypes(fs.readFileSync(tsFile, 'utf8'), { mode: 'strip' })
    .replace(/(from\s+['"][^'"]+)\.ts(['"])/g, '$1.js$2');
  const actualCode = fs.readFileSync(jsFile, 'utf8');
  if (expectedCode.replace(/\r\n/g, '\n') !== actualCode.replace(/\r\n/g, '\n')) {
    console.error(`OUT_OF_SYNC_CORE_JS: ${rel} differs from src/core/${rel.replace(/\.js$/, '.ts')} (run npm run build:core)`);
    process.exit(1);
  }
}

for (const jsFile of walkFiles(coreJsDir, '.js')) {
  const rel = path.relative(coreJsDir, jsFile);
  if (!expectedJsRel.has(rel)) {
    console.error(`ORPHAN_CORE_JS: ${rel} has no TS source in src/core/`);
    process.exit(1);
  }
}

// 2. Verify all local assets listed in ASSETS_MANIFEST exist on disk
const assetUrls = [
  ASSETS_MANIFEST.breakerGeometryUrl,
  ...Object.values(ASSETS_MANIFEST.models),
  ASSETS_MANIFEST.textures.atlas,
  ...ASSETS_MANIFEST.textures.modelecFiles.map((f) => `${ASSETS_MANIFEST.textures.modelecBaseDir}${f}`),
  ...Object.values(ASSETS_MANIFEST.branding),
  ...Object.values(ASSETS_MANIFEST.edu),
  ...Object.values(ASSETS_MANIFEST.fonts ?? {}),
  `${ASSETS_MANIFEST.dracoDecoderPath}draco_decoder.js`,
  `${ASSETS_MANIFEST.dracoDecoderPath}draco_wasm_wrapper.js`,
  `${ASSETS_MANIFEST.dracoDecoderPath}draco_decoder.wasm`
];

for (const url of assetUrls) {
  const localPath = path.resolve(root, url.replace(/^\.\//, ''));
  if (!fs.existsSync(localPath)) {
    console.error(`MISSING_MANIFEST_ASSET: ${url} -> ${localPath}`);
    process.exit(1);
  }
}

// 3. Syntax check every ESM JS / MJS file under src/, scripts/, and capacitor/scripts/
const jsFiles = walkFiles(path.join(root, 'src'), '.js');
for (const jf of jsFiles) {
  execFileSync(process.execPath, ['--check', jf], { stdio: 'inherit' });
}
const scriptFiles = [
  ...walkFiles(path.join(root, 'scripts'), '.mjs'),
  ...walkFiles(path.join(root, 'capacitor', 'scripts'), '.mjs')
].filter((f) => !f.endsWith('convert-legrand-glb-to-dae.mjs'));
for (const sf of scriptFiles) {
  execFileSync(process.execPath, ['--check', sf], { stdio: 'inherit' });
}

// 4. Verify PWA manifest.webmanifest exists and is valid JSON with local icon paths
const manifestPath = path.join(root, 'manifest.webmanifest');
if (!fs.existsSync(manifestPath)) {
  console.error('MISSING_MANIFEST: manifest.webmanifest not found at project root');
  process.exit(1);
}
const manifestJson = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
for (const icon of manifestJson.icons ?? []) {
  const iconPath = path.resolve(root, String(icon.src || '').replace(/^\.\//, ''));
  if (!fs.existsSync(iconPath)) {
    console.error(`MISSING_MANIFEST_ICON: ${icon.src} -> ${iconPath}`);
    process.exit(1);
  }
}

console.log(`CHECK_SYNC_OK (core_parity=${tsFiles.length}, manifest_assets=${assetUrls.length}, js_syntax_checked=${jsFiles.length + scriptFiles.length})`);
