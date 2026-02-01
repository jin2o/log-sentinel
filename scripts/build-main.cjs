/**
 * Script per compilare il Main Process con esbuild
 */

const esbuild = require('esbuild');
const path = require('path');

async function build() {
  try {
    // Build main process
    await esbuild.build({
      entryPoints: [path.join(__dirname, '../src/main/main.ts')],
      bundle: true,
      platform: 'node',
      target: 'node18',
      outfile: path.join(__dirname, '../dist/main.js'),
      external: ['electron', 'chokidar', 'fs', 'path'],
      sourcemap: true,
      format: 'cjs',
      // IMPORTANTE: non bundlare electron
      packages: 'external',
    });
    
    // Build preload script
    await esbuild.build({
      entryPoints: [path.join(__dirname, '../src/preload/preload.ts')],
      bundle: true,
      platform: 'node',
      target: 'chrome118',
      outfile: path.join(__dirname, '../dist/preload.js'),
      external: ['electron'],
      sourcemap: true,
      format: 'cjs',
      packages: 'external',
    });
    
    console.log('Build main completata!');
  } catch (error) {
    console.error('Errore build:', error);
    process.exit(1);
  }
}

build();