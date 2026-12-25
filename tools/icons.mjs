// Precision colorimeter icon generator for Screen Check (zero dependencies).
// Deep slate background, calibrated hairline crosshair frame, and RGB subpixel bars.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const buf = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;
  const bgBase = [20, 22, 26]; // #14161a precision anodized charcoal
  const lineW = Math.max(1.5, n * 0.016);
  const framePad = n * 0.14;
  const cornerLen = n * 0.16;
  const radius = n * 0.28;
  const barW = n * 0.068;
  const barH = n * 0.19;
  const barGap = n * 0.026;
  const barTop = cy - barH / 2;

  for (let y = 0; y < n; y++) {
    buf[y * (n * 3 + 1)] = 0; // filter byte
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let rgb = bgBase;

      // Subtle concentric inspection circle
      const dist = Math.hypot(px - cx, py - cy);
      const ringAlpha = Math.max(0, 1 - Math.abs(dist - radius) / (lineW * 0.9));
      if (ringAlpha > 0) rgb = blend(rgb, [232, 234, 230], ringAlpha * 0.55);

      // Hairline outer frame ticks at 4 corners
      const inXFrame = px >= framePad && px <= n - framePad;
      const inYFrame = py >= framePad && py <= n - framePad;
      const onLeft = Math.abs(px - framePad) <= lineW * 0.7;
      const onRight = Math.abs(px - (n - framePad)) <= lineW * 0.7;
      const onTop = Math.abs(py - framePad) <= lineW * 0.7;
      const onBottom = Math.abs(py - (n - framePad)) <= lineW * 0.7;
      const nearXCorner = px <= framePad + cornerLen || px >= n - framePad - cornerLen;
      const nearYCorner = py <= framePad + cornerLen || py >= n - framePad - cornerLen;
      if (((onLeft || onRight) && inYFrame && nearYCorner) ||
          ((onTop || onBottom) && inXFrame && nearXCorner)) {
        rgb = blend(rgb, [242, 244, 240], 0.92);
      }

      // Outer crosshair ticks
      const onCrossX = Math.abs(px - cx) <= lineW * 0.55;
      const onCrossY = Math.abs(py - cy) <= lineW * 0.55;
      const inTickRange = dist >= radius * 0.86 && dist <= radius * 1.18;
      if ((onCrossX || onCrossY) && inTickRange) {
        rgb = blend(rgb, [242, 244, 240], 0.82);
      }

      // Three calibrated RGB subpixel bars at the center
      if (py >= barTop && py <= barTop + barH) {
        const totalW = barW * 3 + barGap * 2;
        const leftStart = cx - totalW / 2;
        const dx = px - leftStart;
        if (dx >= 0 && dx <= barW) rgb = [235, 64, 52]; // calibrated red
        else if (dx >= barW + barGap && dx <= barW * 2 + barGap) rgb = [46, 204, 113]; // calibrated green
        else if (dx >= (barW + barGap) * 2 && dx <= totalW) rgb = [45, 136, 255]; // calibrated blue
      }

      const off = y * (n * 3 + 1) + 1 + x * 3;
      buf[off] = rgb[0];
      buf[off + 1] = rgb[1];
      buf[off + 2] = rgb[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(buf)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
