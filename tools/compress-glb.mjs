// Weld, simplify and compress the GLB files written by mjcf_to_urdf.py, in place.
// Usage: node compress-glb.mjs <glbDir> [ratio=1.0] [error=0]
//   ratio: share of triangles to keep (simplify target); error: allowed shape error,
//   as a fraction of each mesh's size. Simplifying stops at whichever limit comes first.
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, quantize, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const [dir, ratio = '1.0', error = '0'] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }); // decoder: input may be compressed already

const tris = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + p.getIndices().getCount() / 3, 0);
let inTot = 0, outTot = 0, triIn = 0, triOut = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.glb')).sort()) {
  const file = path.join(dir, f);
  const before = fs.statSync(file).size;
  const doc = await io.read(file);
  const t0 = tris(doc);
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +error }),
    dedup(), prune(), quantize({ quantizePosition: 14 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const t1 = tris(doc);
  const out = await io.writeBinary(doc);
  fs.writeFileSync(file, out);
  inTot += before; outTot += out.length; triIn += t0; triOut += t1;
  console.log(`${f.padEnd(32)} tris ${String(t0).padStart(7)} -> ${String(t1).padStart(7)}  ${(before / 1024).toFixed(0).padStart(6)}KB -> ${(out.length / 1024).toFixed(0).padStart(4)}KB`);
}
console.log(`TOTAL tris ${triIn} -> ${triOut}, ${(inTot / 1048576).toFixed(2)} MB -> ${(outTot / 1048576).toFixed(2)} MB`);
