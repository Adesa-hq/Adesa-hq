/* Fixed version 8-L byte-mode QR encoder, mask 0. No remote QR service or PII.
 * Matrix placement follows python-qrcode (BSD-3-Clause); see QR-LICENSE.txt.
 * Fixed format keeps the implementation small; maximum URL payload: 192 UTF-8 bytes.
 */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 192)
    throw new Error("Campaign URL exceeds QR capacity (192 bytes).");
  const bits = [];
  const put = (value, n) => {
    for (let i = n - 1; i >= 0; i--) bits.push((value >>> i) & 1);
  };
  put(4, 4);
  put(bytes.length, 8);
  bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, 1552 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8)
    data.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
  for (let i = 0; data.length < 194; i++) data.push(i % 2 ? 0x11 : 0xec);
  const exp = Array(512),
    log = Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    exp[i] = x;
    log[x] = i;
    x <<= 1;
    if (x & 256) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
  const mul = (a, b) => (a && b ? exp[log[a] + log[b]] : 0);
  let generator = [1];
  for (let i = 0; i < 24; i++) {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((g, j) => {
      next[j] ^= g;
      next[j + 1] ^= mul(g, exp[i]);
    });
    generator = next;
  }
  const blocks = [data.slice(0, 97), data.slice(97)];
  const parity = blocks.map((block) => {
    const remainder = [...block, ...Array(24).fill(0)];
    for (let i = 0; i < 97; i++) {
      const factor = remainder[i];
      generator.forEach((g, j) => {
        remainder[i + j] ^= mul(g, factor);
      });
    }
    return remainder.slice(97);
  });
  const code = [];
  for (let i = 0; i < 97; i++)
    for (let b = 0; b < 2; b++) code.push(blocks[b][i]);
  for (let i = 0; i < 24; i++)
    for (let b = 0; b < 2; b++) code.push(parity[b][i]);
  const size = 49,
    m = Array.from({ length: size }, () => Array(size).fill(null));
  for (const [row, col] of [
    [0, 0],
    [42, 0],
    [0, 42],
  ])
    for (let r = -1; r <= 7; r++)
      for (let c = -1; c <= 7; c++) {
        if (row + r < 0 || row + r >= size || col + c < 0 || col + c >= size)
          continue;
        m[row + r][col + c] =
          (r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
          (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
          (r >= 2 && r <= 4 && c >= 2 && c <= 4);
      }
  for (const row of [6, 24, 42])
    for (const col of [6, 24, 42]) {
      if (m[row][col] !== null) continue;
      for (let r = -2; r <= 2; r++)
        for (let c = -2; c <= 2; c++)
          m[row + r][col + c] =
            Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
    }
  for (let i = 8; i < size - 8; i++) {
    if (m[i][6] === null) m[i][6] = i % 2 === 0;
    if (m[6][i] === null) m[6][i] = i % 2 === 0;
  }
  function bch(value, shift, poly) {
    let v = value << shift;
    const degree = (n) => (n === 0 ? 0 : 32 - Math.clz32(n));
    while (degree(v) >= degree(poly)) v ^= poly << (degree(v) - degree(poly));
    return (value << shift) | v;
  }
  const version = bch(8, 12, 0x1f25);
  for (let i = 0; i < 18; i++) {
    const bit = !!((version >>> i) & 1);
    m[Math.floor(i / 3)][(i % 3) + 38] = bit;
    m[(i % 3) + 38][Math.floor(i / 3)] = bit;
  }
  const format = bch(8, 10, 0x537) ^ 0x5412;
  for (let i = 0; i < 15; i++) {
    const bit = !!((format >>> i) & 1);
    m[i < 6 ? i : i < 8 ? i + 1 : size - 15 + i][8] = bit;
    m[8][i < 8 ? size - i - 1 : i < 9 ? 15 - i : 14 - i] = bit;
  }
  m[size - 8][8] = true;
  let row = size - 1,
    inc = -1,
    bit = 0;
  for (let base = size - 1; base > 0; base -= 2) {
    const col = base <= 6 ? base - 1 : base;
    while (true) {
      for (const c of [col, col - 1])
        if (m[row][c] === null) {
          const dark = !!((code[Math.floor(bit / 8)] >>> (7 - (bit % 8))) & 1);
          m[row][c] = (row + c) % 2 === 0 ? !dark : dark;
          bit++;
        }
      row += inc;
      if (row < 0 || row >= size) {
        row -= inc;
        inc = -inc;
        break;
      }
    }
  }
  return m;
}
export function qrSvg(text) {
  const matrix = qrMatrix(text);
  const path = matrix
    .flatMap((row, y) =>
      row.flatMap((dark, x) => (dark ? [`M${x + 4} ${y + 4}h1v1h-1z`] : [])),
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 57 57" width="570" height="570" shape-rendering="crispEdges"><rect width="57" height="57" fill="white"/><path d="${path}" fill="#071523"/></svg>`;
}
