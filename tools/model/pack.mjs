// body.raw.glb → public/models/body.glb (정점 합치기 + 양자화 + meshopt 압축), body.meta.json 복사
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, quantize, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { copyFileSync, mkdirSync, statSync } from 'node:fs';

const [src, outDir] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(`${src}/body.raw.glb`);
await doc.transform(weld(), prune(), quantize({ pattern: /^(NORMAL|TEXCOORD_\d+|JOINTS_\d+|WEIGHTS_\d+)$/, quantizeNormal: 10, quantizeTexcoord: 14, quantizeWeight: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
mkdirSync(outDir, { recursive: true });
await io.write(`${outDir}/body.glb`, doc);
copyFileSync(`${src}/body.meta.json`, `${outDir}/body.meta.json`);
console.log('body.glb', (statSync(`${outDir}/body.glb`).size / 1e6).toFixed(2), 'MB');
