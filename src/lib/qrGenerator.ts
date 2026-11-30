// ISO/IEC 18004 QR Code matrix generator (Byte mode, ECC Level H - 30% recovery)

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    res.copyWithin(0, 1);
    res[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      res[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return res;
}

// Version 1..10 definitions for ECC Level H: [count, totalCodewords, dataCodewords][]
const ECC_H_BLOCKS: Record<number, [number, number, number][]> = {
  1: [[1, 26, 9]],
  2: [[1, 44, 16]],
  3: [[2, 35, 13]],
  4: [[4, 25, 9]],
  5: [
    [2, 33, 11],
    [2, 34, 12],
  ],
  6: [[4, 43, 15]],
  7: [
    [4, 39, 13],
    [1, 40, 14],
  ],
  8: [
    [4, 40, 14],
    [2, 41, 15],
  ],
  9: [
    [4, 36, 12],
    [4, 37, 13],
  ],
  10: [
    [6, 43, 15],
    [2, 44, 16],
  ],
};

const MAX_BYTES_H = [7, 14, 24, 34, 44, 58, 64, 84, 98, 119];

const ALIGNMENT_CENTERS: Record<number, number[]> = {
  1: [],
  2: [6, 18],
  3: [6, 22],
  4: [6, 26],
  5: [6, 30],
  6: [6, 34],
  7: [6, 22, 38],
  8: [6, 24, 42],
  9: [6, 26, 46],
  10: [6, 28, 50],
};

function getFormatBits(mask: number): number {
  const data = (0b10 << 3) | mask; // 0b10 = ECC Level H
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function getVersionBits(version: number): number {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >> i) & 1) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return (version << 12) | rem;
}

function placeFormatBits(grid: boolean[][], mask: number): void {
  const size = grid.length;
  const fmt = getFormatBits(mask);

  // Top-left finder format info: bit 14 (MSB) at (8,0) -> bit 0 (LSB) at (0,8)
  const topLeftCoords: [number, number][] = [
    [8, 0],
    [8, 1],
    [8, 2],
    [8, 3],
    [8, 4],
    [8, 5],
    [8, 7],
    [8, 8],
    [7, 8],
    [5, 8],
    [4, 8],
    [3, 8],
    [2, 8],
    [1, 8],
    [0, 8],
  ];

  // Second copy: bits 14..8 at bottom-left (size-1..size-7, 8), bits 7..0 at top-right (8, size-8..size-1)
  const secondCopyCoords: [number, number][] = [
    [size - 1, 8],
    [size - 2, 8],
    [size - 3, 8],
    [size - 4, 8],
    [size - 5, 8],
    [size - 6, 8],
    [size - 7, 8],
    [8, size - 8],
    [8, size - 7],
    [8, size - 6],
    [8, size - 5],
    [8, size - 4],
    [8, size - 3],
    [8, size - 2],
    [8, size - 1],
  ];

  for (let idx = 0; idx < 15; idx++) {
    const bit = ((fmt >> (14 - idx)) & 1) === 1;
    const [r1, c1] = topLeftCoords[idx];
    const [r2, c2] = secondCopyCoords[idx];
    grid[r1][c1] = bit;
    grid[r2][c2] = bit;
  }
}

function computePenalty(grid: boolean[][]): number {
  const n = grid.length;
  let penalty = 0;

  for (let r = 0; r < n; r++) {
    let runColor = grid[r][0];
    let runLen = 1;
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let c = 0; c < n; c++) {
    let runColor = grid[0][c];
    let runLen = 1;
    for (let r = 1; r < n; r++) {
      if (grid[r][c] === runColor) {
        runLen++;
      } else {
        if (runLen >= 5) penalty += 3 + (runLen - 5);
        runColor = grid[r][c];
        runLen = 1;
      }
    }
    if (runLen >= 5) penalty += 3 + (runLen - 5);
  }

  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c];
      if (
        grid[r][c + 1] === v &&
        grid[r + 1][c] === v &&
        grid[r + 1][c + 1] === v
      ) {
        penalty += 3;
      }
    }
  }

  let darkCount = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (grid[r][c]) darkCount++;
    }
  }
  const percent = (darkCount * 100) / (n * n);
  const k = Math.floor(Math.abs(percent - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function generateQrMatrix(text: string): boolean[][] {
  const bytes = new TextEncoder().encode(text);
  let version = 1;
  while (version < 10 && bytes.length > MAX_BYTES_H[version - 1]) {
    version++;
  }

  const blockDefs = ECC_H_BLOCKS[version];
  const totalDataCodewords = blockDefs.reduce(
    (sum, [cnt, , dataCw]) => sum + cnt * dataCw,
    0
  );

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  pushBits(0b0100, 4);
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }

  const capacityBits = totalDataCodewords * 8;
  const terminatorLen = Math.min(4, Math.max(0, capacityBits - bits.length));
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const dataCw = new Uint8Array(totalDataCodewords);
  for (let i = 0; i < bits.length / 8 && i < totalDataCodewords; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    dataCw[i] = b;
  }

  let padToggle = 0;
  for (let i = bits.length / 8; i < totalDataCodewords; i++) {
    dataCw[i] = padToggle === 0 ? 0xec : 0x11;
    padToggle ^= 1;
  }

  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  let offset = 0;

  for (const [count, totalCw, dCw] of blockDefs) {
    const ecCount = totalCw - dCw;
    for (let b = 0; b < count; b++) {
      const slice = dataCw.slice(offset, offset + dCw);
      offset += dCw;
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, ecCount));
    }
  }

  const interleaved: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }
  const maxEcLen = Math.max(...ecBlocks.map((b) => b.length));
  for (let i = 0; i < maxEcLen; i++) {
    for (const blk of ecBlocks) {
      if (i < blk.length) interleaved.push(blk[i]);
    }
  }

  const size = 17 + version * 4;
  const baseModules: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );
  const isFunction: boolean[][] = Array.from({ length: size }, () =>
    Array(size).fill(false)
  );

  const setFunctionModule = (r: number, c: number, dark: boolean) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      baseModules[r][c] = dark;
      isFunction[r][c] = true;
    }
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const inRing =
          inOuter && (dr === 0 || dr === 6 || dc === 0 || dc === 6);
        const inCore = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(r, c, inRing || inCore);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  const centers = ALIGNMENT_CENTERS[version];
  for (const cy of centers) {
    for (const cx of centers) {
      const overlapsFinder =
        (cy <= 8 && cx <= 8) ||
        (cy <= 8 && cx >= size - 9) ||
        (cy >= size - 9 && cx <= 8);
      if (overlapsFinder) continue;

      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark =
            Math.max(Math.abs(dr), Math.abs(dc)) === 2 ||
            (dr === 0 && dc === 0);
          setFunctionModule(cy + dr, cx + dc, dark);
        }
      }
    }
  }

  for (let i = 8; i < size - 8; i++) {
    const dark = i % 2 === 0;
    if (!isFunction[6][i]) setFunctionModule(6, i, dark);
    if (!isFunction[i][6]) setFunctionModule(i, 6, dark);
  }

  setFunctionModule(size - 8, 8, true);

  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      isFunction[8][i] = true;
      isFunction[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunction[8][size - 1 - i] = true;
  }
  for (let i = 0; i < 7; i++) {
    isFunction[size - 1 - i][8] = true;
  }

  if (version >= 7) {
    const vBits = getVersionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = ((vBits >> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setFunctionModule(a, b, bit);
      setFunctionModule(b, a, bit);
    }
  }

  const allBits: boolean[] = [];
  for (const cw of interleaved) {
    for (let b = 7; b >= 0; b--) {
      allBits.push(((cw >> b) & 1) === 1);
    }
  }

  let bitIdx = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dx = 0; dx < 2; dx++) {
        const c = right - dx;
        if (!isFunction[r][c]) {
          baseModules[r][c] = bitIdx < allBits.length ? allBits[bitIdx] : false;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  let bestScore = Infinity;
  let bestGrid = baseModules;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row, r) =>
      row.map((val, c) => {
        if (isFunction[r][c]) return val;
        let invert = false;
        switch (mask) {
          case 0:
            invert = (r + c) % 2 === 0;
            break;
          case 1:
            invert = r % 2 === 0;
            break;
          case 2:
            invert = c % 3 === 0;
            break;
          case 3:
            invert = (r + c) % 3 === 0;
            break;
          case 4:
            invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
            break;
          case 5:
            invert = ((r * c) % 2) + ((r * c) % 3) === 0;
            break;
          case 6:
            invert = (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
          case 7:
            invert = (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
            break;
        }
        return invert ? !val : val;
      })
    );

    placeFormatBits(candidate, mask);

    const score = computePenalty(candidate);
    if (score < bestScore) {
      bestScore = score;
      bestGrid = candidate;
    }
  }

  return bestGrid;
}