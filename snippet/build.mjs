import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { buildSync } from '../frontend/node_modules/esbuild/lib/main.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(__dirname, 'citeline-referrals.js');
const outFile = path.join(__dirname, 'dist', 'citeline-referrals.min.js');

fs.mkdirSync(path.dirname(outFile), { recursive: true });
buildSync({
  entryPoints: [entry],
  outfile: outFile,
  minify: true,
  bundle: false,
  target: 'es2018',
});

const raw = fs.readFileSync(outFile);
const gz = zlib.gzipSync(raw, { level: 9 });
console.log(`Raw bytes: ${raw.length}, Gzipped bytes: ${gz.length}`);
if (gz.length >= 2048) {
  throw new Error(`Snippet gzipped size ${gz.length} exceeds 2048 byte limit!`);
}
