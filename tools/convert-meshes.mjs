// STL -> compressed GLB for the web.
// Usage: node convert-meshes.mjs <stlDir> <outDir> [ratio=1.0] [error=0]
// The SO-101 meshes were built with ratio 1.0 (no triangles removed).
import fs from 'node:fs';
import path from 'node:path';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { weld, simplify, quantize, meshopt, dedup, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const [srcDir, outDir, ratio = '1.0', error = '0'] = process.argv.slice(2);
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const loader = new STLLoader();
let inTot = 0, outTot = 0;
for (const f of fs.readdirSync(srcDir).filter(f => f.endsWith('.stl')).sort()) {
  const buf = fs.readFileSync(path.join(srcDir, f));
  const geom = loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const pos = geom.getAttribute('position').array;
  const doc = new Document(); const b = doc.createBuffer();
  const acc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(b);
  const prim = doc.createPrimitive().setAttribute('POSITION', acc);
  const mesh = doc.createMesh(f.replace('.stl', '')).addPrimitive(prim);
  doc.createScene().addChild(doc.createNode(f.replace('.stl', '')).setMesh(mesh));
  const before = pos.length / 9;
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: +ratio, error: +error }),
    dedup(), prune(), quantize({ quantizePosition: 14 }), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  const idx = doc.getRoot().listMeshes()[0].listPrimitives()[0].getIndices();
  const out = await io.writeBinary(doc);
  fs.writeFileSync(path.join(outDir, f.replace('.stl', '.glb')), out);
  inTot += buf.length; outTot += out.length;
  console.log(`${f.padEnd(40)} tris ${String(before).padStart(7)} -> ${String(idx.getCount() / 3).padStart(7)}  ${(buf.length/1024).toFixed(0).padStart(5)}KB -> ${(out.length/1024).toFixed(0).padStart(4)}KB`);
}
console.log(`TOTAL ${(inTot/1048576).toFixed(2)} MB -> ${(outTot/1048576).toFixed(2)} MB`);
