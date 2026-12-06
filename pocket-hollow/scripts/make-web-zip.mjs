// Builds PocketHollow-web.zip: the browser game ready to upload to itch.io (HTML game), or any static host.
//   npm run web-zip      →  PocketHollow-web.zip at the top of the repository (index.html sits at the root of the zip)
// The page is marked <meta name="ph-static">, so the game never looks for the optional local AI server and runs
// fully on its offline engines. No dependencies: a tiny zip writer using Node's own zlib.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as zlib from 'node:zlib';
const { deflateRawSync } = zlib, zcrc = zlib.crc32;   // crc32 is only built in on newer Node; older ones use the table below

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
const out = process.argv[2] ? join(process.cwd(), process.argv[2]) : join(root, '..', 'PocketHollow-web.zip');

const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = zcrc || ((buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; });

const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(pub).filter((p) => !/(^|[\\/])\.(DS_Store|git)/.test(p)).sort();

const locals = [], centrals = []; let offset = 0;
const now = new Date(), dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
for (const p of files) {
  const name = relative(pub, p).split('\\').join('/');
  let data = readFileSync(p);
  if (name === 'index.html') data = Buffer.from(data.toString('utf8').replace('<head>', '<head>\n  <meta name="ph-static" content="1">'));
  const crc = crc32(data), comp = deflateRawSync(data, { level: 9 }), store = comp.length >= data.length, body = store ? data : comp;
  const nb = Buffer.from(name, 'utf8');
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(store ? 0 : 8, 8);
  lh.writeUInt16LE(dosTime, 10); lh.writeUInt16LE(dosDate, 12); lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
  const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8); ch.writeUInt16LE(store ? 0 : 8, 10);
  ch.writeUInt16LE(dosTime, 12); ch.writeUInt16LE(dosDate, 14); ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(offset, 42);
  locals.push(lh, nb, body); centrals.push(ch, nb);
  offset += 30 + nb.length + body.length;
}
const cd = Buffer.concat(centrals), end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
writeFileSync(out, Buffer.concat([...locals, cd, end]));
console.log(`${relative(process.cwd(), out) || out}: ${files.length} files, ${(statSync(out).size / 1048576).toFixed(1)} MB (index.html at the root)`);
