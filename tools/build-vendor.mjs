// Builds ../vendor/lab-vendor.min.js from vendor-entry.js (run: npm run vendor).
// urdf-loader imports the STL and Collada loaders, but the site gives it its own mesh
// loader (GLB only), so those two are replaced with small stubs that throw if used.
import * as esbuild from 'esbuild';
import { readFileSync } from 'node:fs';

const stubLoaders = {
  name: 'stub-unused-loaders',
  setup(b) {
    b.onResolve({ filter: /(STLLoader|ColladaLoader)\.js$/ }, (a) => ({ path: a.path, namespace: 'stub' }));
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => {
      const name = a.path.match(/(\w+)\.js$/)[1];
      return { contents: `export class ${name} { constructor() { throw new Error('${name} is not in this build: the site loads GLB meshes only.'); } }`, loader: 'js' };
    });
  },
};

await esbuild.build({
  entryPoints: ['vendor-entry.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  legalComments: 'eof',
  banner: { js: readFileSync('vendor-banner.txt', 'utf8').trimEnd() },
  plugins: [stubLoaders],
  outfile: '../vendor/lab-vendor.min.js',
});
