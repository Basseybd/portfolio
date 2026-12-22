// Where each frame sits on /photos. The viewing order never changes; frames only
// get bigger or smaller, in blocks that always fill the full width.

type Spot = { span: number; rows: number; at?: number };
export type Frame = { phone: number; mid: Spot; wide: Spot };

// Wide screens. Seven is one big frame beside six small ones, five is one beside
// four, and the rest are plain rows of that many.
function wideBlocks(n: number): number[] {
  if (n <= 0) return [];
  if (n <= 5) return [n];
  const left = n - 7;
  if (left < 0 || left === 1 || left === 2) return [3, ...wideBlocks(n - 3)];
  const after = left - 3;
  return after === 0 || after > 2 ? [7, 3, ...wideBlocks(after)] : [7, ...wideBlocks(left)];
}

// Phones and tablets: one big frame and a pair, over and over. A leftover one
// borrows from the last block and becomes two pairs.
function smallBlocks(n: number): number[] {
  if (n <= 3) return n > 0 ? [n] : [];
  return n === 4 ? [2, 2] : [3, ...smallBlocks(n - 3)];
}

export function layout(count: number): Frame[] {
  const wide: Spot[] = [];
  let flip = false;
  for (const size of wideBlocks(count)) {
    if (size === 7 || size === 5) {
      const big = size === 7 ? 24 : 30;
      wide.push({ span: big, rows: 2, at: flip ? 61 - big : 1 });
      for (let i = 1; i < size; i++) wide.push({ span: size === 7 ? 12 : 15, rows: 1 });
      flip = !flip;
    } else {
      for (let i = 0; i < size; i++) wide.push({ span: 60 / Math.max(size, 2), rows: 1 });
    }
  }
  const mid: Spot[] = [];
  const phone: number[] = [];
  flip = false;
  for (const size of smallBlocks(count)) {
    if (size === 3) {
      mid.push({ span: 40, rows: 2, at: flip ? 21 : 1 }, { span: 20, rows: 1 }, { span: 20, rows: 1 });
      phone.push(60, 30, 30);
      flip = !flip;
    } else {
      for (let i = 0; i < size; i++) {
        mid.push({ span: 30, rows: 1 });
        phone.push(size === 1 ? 60 : 30);
      }
    }
  }
  return phone.map((p, i) => ({ phone: p, mid: mid[i], wide: wide[i] }));
}
