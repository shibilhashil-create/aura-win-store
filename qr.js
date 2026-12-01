/* =========================================================
   Aura Win Offline Dynamic QR Code Generator (ISO/IEC 18004)
   Byte-mode encoder (Versions 1–10, Error Correction M)
   Zero external dependencies — generates crisp SVG QR codes
   for dynamic UPI payment URIs with exact Grand Total.
   ========================================================= */

(function (global) {
  // EC Level M: [ecCodewordsPerBlock, numBlocks] for Versions 1..10
  const EC_M_TABLE = {
    1: [10, 1],
    2: [16, 1],
    3: [26, 1],
    4: [18, 2],
    5: [24, 2],
    6: [16, 4],
    7: [18, 4],
    8: [22, 4],
    9: [22, 5],
    10: [26, 5],
  };

  function getAlignmentPositions(version) {
    if (version === 1) return [];
    const size = version * 4 + 17;
    if (version <= 6) return [6, size - 7];
    return [6, Math.floor((size - 1) / 2), size - 7];
  }

  function gfMultiply(a, b) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
      z = (z << 1) ^ ((z >> 7) * 0x11d);
      if ((b >> i) & 1) z ^= a;
    }
    return z;
  }

  function rsComputeDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) {
        result[j] = gfMultiply(result[j], root);
        if (j + 1 < degree) result[j] ^= result[j + 1];
      }
      root = gfMultiply(root, 0x02);
    }
    return result;
  }

  function rsComputeRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const b of data) {
      const factor = b ^ result[0];
      result.copyWithin(0, 1);
      result[result.length - 1] = 0;
      for (let i = 0; i < divisor.length; i++) {
        result[i] ^= gfMultiply(divisor[i], factor);
      }
    }
    return result;
  }

  function createEmptyGrid(size) {
    const modules = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    return { modules, isFunc };
  }

  function setFunctionModule(grid, x, y, dark) {
    grid.modules[y][x] = dark ? 1 : 0;
    grid.isFunc[y][x] = 1;
  }

  function drawFinderPattern(grid, size, cx, cy) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const xx = cx + dx;
        const yy = cy + dy;
        if (xx < 0 || xx >= size || yy < 0 || yy >= size) continue;
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunctionModule(grid, xx, yy, dist !== 2 && dist !== 4);
      }
    }
  }

  function drawAlignmentPattern(grid, cx, cy) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        setFunctionModule(grid, cx + dx, cy + dy, dist !== 1);
      }
    }
  }

  function drawFormatBits(grid, size, mask) {
    // EC Level M = 0b00
    const data = (0 << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) setFunctionModule(grid, 8, i, ((bits >> i) & 1) !== 0);
    setFunctionModule(grid, 8, 7, ((bits >> 6) & 1) !== 0);
    setFunctionModule(grid, 8, 8, ((bits >> 7) & 1) !== 0);
    setFunctionModule(grid, 7, 8, ((bits >> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunctionModule(grid, 14 - i, 8, ((bits >> i) & 1) !== 0);

    for (let i = 0; i < 8; i++) setFunctionModule(grid, size - 1 - i, 8, ((bits >> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunctionModule(grid, 8, size - 15 + i, ((bits >> i) & 1) !== 0);
    setFunctionModule(grid, 8, size - 8, true);
  }

  function drawVersionBits(grid, version, size) {
    if (version < 7) return;
    let rem = version;
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >> 11) * 0x1f25);
    }
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunctionModule(grid, b, a, dark);
      setFunctionModule(grid, a, b, dark);
    }
  }

  function setupFunctionPatterns(version) {
    const size = version * 4 + 17;
    const grid = createEmptyGrid(size);

    for (let i = 0; i < size; i++) {
      setFunctionModule(grid, 6, i, i % 2 === 0);
      setFunctionModule(grid, i, 6, i % 2 === 0);
    }

    drawFinderPattern(grid, size, 3, 3);
    drawFinderPattern(grid, size, size - 4, 3);
    drawFinderPattern(grid, size, 3, size - 4);

    const alignPos = getAlignmentPositions(version);
    const numAlign = alignPos.length;
    for (let i = 0; i < numAlign; i++) {
      for (let j = 0; j < numAlign; j++) {
        if ((i === 0 && j === 0) || (i === 0 && j === numAlign - 1) || (i === numAlign - 1 && j === 0)) {
          continue;
        }
        drawAlignmentPattern(grid, alignPos[i], alignPos[j]);
      }
    }

    drawFormatBits(grid, size, 0);
    drawVersionBits(grid, version, size);

    let freeModules = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (!grid.isFunc[y][x]) freeModules++;
      }
    }
    return { grid, size, totalCodewords: Math.floor(freeModules / 8) };
  }

  function appendBits(bitBuffer, val, len) {
    for (let i = len - 1; i >= 0; i--) {
      bitBuffer.push((val >> i) & 1);
    }
  }

  function encodeDataCodewords(bytes, version, dataCapacityBytes) {
    const bits = [];
    // Byte mode = 0100
    appendBits(bits, 0b0100, 4);
    appendBits(bits, bytes.length, version <= 9 ? 8 : 16);
    for (const b of bytes) appendBits(bits, b, 8);

    const capBits = dataCapacityBytes * 8;
    const terminatorLen = Math.min(4, capBits - bits.length);
    appendBits(bits, 0, terminatorLen);
    while (bits.length % 8 !== 0) bits.push(0);

    let padByte = 0xec;
    while (bits.length < capBits) {
      appendBits(bits, padByte, 8);
      padByte = padByte === 0xec ? 0x11 : 0xec;
    }

    const codewords = new Uint8Array(dataCapacityBytes);
    for (let i = 0; i < dataCapacityBytes; i++) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) {
        byteVal = (byteVal << 1) | bits[i * 8 + b];
      }
      codewords[i] = byteVal;
    }
    return codewords;
  }

  function addEccAndInterleave(data, version, totalCodewords) {
    const [ecLen, numBlocks] = EC_M_TABLE[version];
    const numShortBlocks = numBlocks - (totalCodewords % numBlocks);
    const shortBlockLen = Math.floor(totalCodewords / numBlocks);
    const rsDiv = rsComputeDivisor(ecLen);

    const blocks = [];
    let offset = 0;
    for (let i = 0; i < numBlocks; i++) {
      const dataLen = shortBlockLen - ecLen + (i < numShortBlocks ? 0 : 1);
      const dat = data.subarray(offset, offset + dataLen);
      offset += dataLen;
      const ecc = rsComputeRemainder(dat, rsDiv);
      const combined = new Uint8Array(dataLen + ecLen);
      combined.set(dat, 0);
      combined.set(ecc, dataLen);
      blocks.push(combined);
    }

    const result = [];
    const maxBlockLen = blocks[blocks.length - 1].length;
    for (let i = 0; i < maxBlockLen; i++) {
      for (let j = 0; j < numBlocks; j++) {
        if (i < blocks[j].length) {
          result.push(blocks[j][i]);
        }
      }
    }
    return new Uint8Array(result);
  }

  function maskCondition(mask, x, y) {
    switch (mask) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
      case 6: return (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
      case 7: return (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function placeDataAndMask(grid, size, allCodewords, mask) {
    let bitIndex = 0;
    const totalBits = allCodewords.length * 8;

    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? size - 1 - vert : vert;
          if (grid.isFunc[y][x]) continue;

          let dark = false;
          if (bitIndex < totalBits) {
            dark = ((allCodewords[bitIndex >> 3] >> (7 - (bitIndex & 7))) & 1) !== 0;
            bitIndex++;
          }
          if (maskCondition(mask, x, y)) dark = !dark;
          grid.modules[y][x] = dark ? 1 : 0;
        }
      }
    }
    drawFormatBits(grid, size, mask);
  }

  function computePenaltyScore(modules, size) {
    let penalty = 0;

    // 1. Adjacent same-color runs
    for (let y = 0; y < size; y++) {
      let runColor = modules[y][0];
      let runLen = 1;
      for (let x = 1; x < size; x++) {
        if (modules[y][x] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[y][x];
          runLen = 1;
        }
      }
    }
    for (let x = 0; x < size; x++) {
      let runColor = modules[0][x];
      let runLen = 1;
      for (let y = 1; y < size; y++) {
        if (modules[y][x] === runColor) {
          runLen++;
          if (runLen === 5) penalty += 3;
          else if (runLen > 5) penalty += 1;
        } else {
          runColor = modules[y][x];
          runLen = 1;
        }
      }
    }

    // 2. 2x2 blocks
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
          penalty += 3;
        }
      }
    }

    // 3. Dark ratio
    let darkCount = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) darkCount++;
      }
    }
    const k = Math.floor(Math.abs(darkCount * 20 - size * size * 10) / (size * size));
    penalty += k * 10;
    return penalty;
  }

  function encodeText(text) {
    const bytes = new TextEncoder().encode(String(text));

    for (let version = 1; version <= 10; version++) {
      const { grid, size, totalCodewords } = setupFunctionPatterns(version);
      const [ecLen, numBlocks] = EC_M_TABLE[version];
      const dataCapacityBytes = totalCodewords - ecLen * numBlocks;
      const countBits = version <= 9 ? 8 : 16;
      const neededBits = 4 + countBits + bytes.length * 8;

      if (neededBits <= dataCapacityBytes * 8) {
        const dataCw = encodeDataCodewords(bytes, version, dataCapacityBytes);
        const allCw = addEccAndInterleave(dataCw, version, totalCodewords);

        let bestMask = 0;
        let bestPenalty = Infinity;
        let bestModules = null;

        for (let mask = 0; mask < 8; mask++) {
          placeDataAndMask(grid, size, allCw, mask);
          const score = computePenaltyScore(grid.modules, size);
          if (score < bestPenalty) {
            bestPenalty = score;
            bestMask = mask;
            bestModules = grid.modules.map((row) => row.slice());
          }
        }

        return { size, modules: bestModules, version, mask: bestMask };
      }
    }

    throw new Error("QR payload exceeds Version 10 capacity.");
  }

  function renderSvg(text, ariaLabel = "UPI Payment QR Code") {
    const { size, modules } = encodeText(text);
    const quiet = 3;
    const total = size + quiet * 2;
    const paths = [];

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) {
          paths.push(`M${x + quiet},${y + quiet}h1v1h-1z`);
        }
      }
    }

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" ` +
      `role="img" aria-label="${String(ariaLabel).replace(/"/g, "&quot;")}" ` +
      `shape-rendering="crispEdges">` +
      `<rect width="${total}" height="${total}" fill="#ffffff"/>` +
      `<path d="${paths.join("")}" fill="#0B1120"/>` +
      `</svg>`
    );
  }

  global.AuraQR = {
    encodeText,
    renderSvg,
  };
})(window);
