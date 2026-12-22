import fs from 'fs';
import zlib from 'zlib';

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function makePng(size, outFile) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const pad = Math.max(2, Math.floor(size / 12));
  const stroke = Math.max(3, Math.floor(size / 14));
  const left = Math.floor(size * 0.28);
  const right = Math.floor(size * 0.72);
  const top = Math.floor(size * 0.28);
  const bot = Math.floor(size * 0.72);

  for (let y = 0; y < size; y++) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      let r = 5, g = 8, b = 22;
      const onBorder =
        (x >= pad && x < size - pad && (Math.abs(y - pad) < stroke / 2 || Math.abs(y - (size - pad)) < stroke / 2)) ||
        (y >= pad && y < size - pad && (Math.abs(x - pad) < stroke / 2 || Math.abs(x - (size - pad)) < stroke / 2));
      if (onBorder) { r = 6; g = 182; b = 212; }
      if (y >= top && y <= bot) {
        if ((x >= left && x < left + stroke) || (x > right - stroke && x <= right)) {
          r = 34; g = 211; b = 238;
        } else {
          const diag = left + Math.floor(((y - top) * (right - left - stroke)) / Math.max(1, bot - top));
          if (x >= diag && x < diag + stroke) { r = 16; g = 185; b = 129; }
        }
      }
      const px = row + 1 + x * 4;
      raw[px] = r; raw[px + 1] = g; raw[px + 2] = b; raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(outFile, png);
}

makePng(192, 'icon-192.png');
makePng(512, 'icon-512.png');
console.log('Gerados icon-192.png e icon-512.png');
