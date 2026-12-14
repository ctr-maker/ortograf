// Génère les icônes PNG provisoires de l'application (fond bleu, anneau blanc, point jaune).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) {
    c = (crc ^ b) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function bloc(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function icone(taille) {
  const lignes = [];
  const c = taille / 2;
  for (let y = 0; y < taille; y++) {
    const ligne = Buffer.alloc(1 + taille * 3);
    for (let x = 0; x < taille; x++) {
      const d = Math.hypot(x + 0.5 - c, y + 0.5 - c) / taille;
      const dp = Math.hypot(x + 0.5 - taille * 0.68, y + 0.5 - taille * 0.32) / taille;
      let rgb = [0x3b, 0x6f, 0xd8];
      if (d > 0.17 && d < 0.27) rgb = [255, 255, 255];
      if (dp < 0.07) rgb = [0xff, 0xc8, 0x3a];
      ligne.set(rgb, 1 + x * 3);
    }
    lignes.push(ligne);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(taille, 0); ihdr.writeUInt32BE(taille, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloc('IHDR', ihdr), bloc('IDAT', deflateSync(Buffer.concat(lignes))), bloc('IEND', Buffer.alloc(0)),
  ]);
}
for (const t of [192, 512]) writeFileSync(`public/icone-${t}.png`, icone(t));
console.log('icônes générées');
