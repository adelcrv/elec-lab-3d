const path = require('path');
const { execFileSync } = require('child_process');
const esbuild = require('esbuild');

const appDir = __dirname;
const outDir = path.resolve(appDir, '..', 'src', 'parallel');

async function build() {
  await esbuild.build({
    entryPoints: [path.join(appDir, 'src', 'main.jsx')],
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020'],
    outfile: path.join(outDir, 'parallel.bundle.js'),
    define: { 'process.env.NODE_ENV': '"production"' },
  });

  const twCli = path.join(appDir, 'node_modules', 'tailwindcss', 'lib', 'cli.js');
  execFileSync(
    process.execPath,
    [
      twCli,
      '-c', path.join(appDir, 'tailwind.config.js'),
      '-i', path.join(appDir, 'src', 'input.css'),
      '-o', path.join(outDir, 'parallel.css'),
      '--minify',
    ],
    { cwd: appDir, stdio: 'inherit' }
  );

  console.log('PARALLEL_BUILD_DONE ->', outDir);
}

build().catch((err) => {
  console.error(err);
  process.exit(1);
});
