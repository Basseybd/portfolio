// Where each frame sits on /photos. The viewing order never changes; frames only
// get bigger or smaller, in blocks that always fill the full width.

type Spot = { span: number; rows: number; at?: number };
export type Frame = { phone: number; mid: Spot; wide: Spot };

// Wide screens. Seven is one big frame beside six small ones, five is one beside
// four, and the rest are plain rows of that many. A long set opens and closes on a
// seven: the strongest frame gets the most room, and the dark ones at the end the least.
function rows(n: number): number[] {
  if (n <= 5) return n > 0 ? [n] : [];
  return [3, ...rows(n - 3)];
}
function wideBlocks(n: number): number[] {
  if (n === 7) return [7];
  if (n < 10) return rows(n);
  const middle = n - 14;
  return middle === 0 || middle > 2 ? [7, ...rows(middle), 7] : [7, ...rows(n - 7)];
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
