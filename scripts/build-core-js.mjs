import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';

const root = process.cwd();
const srcRoot = path.join(root, 'src', 'core');
const outRoot = path.join(root, 'src', 'core-js');

function walkTsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

fs.rmSync(outRoot, { recursive: true, force: true });

for (const tsFile of walkTsFiles(srcRoot)) {
  const rel = path.relative(srcRoot, tsFile);
  const outFile = path.join(outRoot, rel.replace(/\.ts$/, '.js'));
  const tsCode = fs.readFileSync(tsFile, 'utf8');
  let jsCode = stripTypeScriptTypes(tsCode, { mode: 'strip' });
  jsCode = jsCode.replace(/(from\s+['"][^'"]+)\.ts(['"])/g, '$1.js$2');
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, jsCode, 'utf8');
  console.log(`Built ${path.relative(root, outFile)}`);
}
