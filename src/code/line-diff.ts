// Two versions of a text compared line by line, for `CodeDiff` (0.75). Myers' O((N+M)·D)
// shortest edit script, after the common head and tail are set aside — so two versions of a
// 300-line file that differ in a few lines cost a few hundred steps. No dependency.

/** One line of the comparison: in both versions, only in the old one, or only in the new. */
export interface DiffLine {
  kind: "same" | "removed" | "added";
  text: string;
  /** Its number in the old version (1-based); none for an added line. */
  oldLine?: number;
  /** Its number in the new version (1-based); none for a removed line. */
  newLine?: number;
}

/** A text's lines: `\r\n` read as `\n`, no empty last line for a text that ends in one. */
export function textLines(text: string): string[] {
  if (text === "") return [];
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  if (lines[lines.length - 1] === "") lines.pop();
  return lines;
}

/**
 * The lines of `before` and `after` in reading order: each line the two share once, each
 * removed line before the added ones that replace it. The fewest removed plus added lines
 * that turn `before` into `after`.
 */
export function diffLines(before: string, after: string): DiffLine[] {
  const a = textLines(before);
  const b = textLines(after);

  let head = 0;
  while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;

  const out: DiffLine[] = [];
  for (let i = 0; i < head; i++) out.push({ kind: "same", text: a[i]!, oldLine: i + 1, newLine: i + 1 });
  middle(a.slice(head, a.length - tail), b.slice(head, b.length - tail), head, head, out);
  for (let k = tail; k > 0; k--) {
    const i = a.length - k;
    const j = b.length - k;
    out.push({ kind: "same", text: a[i]!, oldLine: i + 1, newLine: j + 1 });
  }
  return out;
}

/** Myers' greedy forward pass with a saved frontier per edit count, then the path walked
 *  back from the end. `offsetA`/`offsetB` number the lines as in the whole texts. */
function middle(a: string[], b: string[], offsetA: number, offsetB: number, out: DiffLine[]) {
  const n = a.length;
  const m = b.length;
  if (n === 0 && m === 0) return;
  const max = n + m;
  const v = new Int32Array(2 * max + 2);
  const trace: Int32Array[] = [];
  let found = false;
  for (let d = 0; d <= max && !found; d++) {
    trace.push(v.slice());
    for (let k = -d; k <= d; k += 2) {
      const down = k === -d || (k !== d && v[max + k - 1]! < v[max + k + 1]!);
      let x = down ? v[max + k + 1]! : v[max + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[max + k] = x;
      if (x >= n && y >= m) {
        found = true;
        break;
      }
    }
  }

  // Walk back: each step one edit, after it the diagonal of shared lines it reached.
  const steps: DiffLine[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d >= 0; d--) {
    const vd = trace[d]!;
    const k = x - y;
    const down = k === -d || (k !== d && vd[max + k - 1]! < vd[max + k + 1]!);
    const prevK = down ? k + 1 : k - 1;
    const prevX = d === 0 ? 0 : vd[max + prevK]!;
    const prevY = d === 0 ? 0 : prevX - prevK;
    while (x > prevX && y > prevY) {
      x--;
      y--;
      steps.push({ kind: "same", text: a[x]!, oldLine: offsetA + x + 1, newLine: offsetB + y + 1 });
    }
    if (d === 0) break;
    if (down) {
      y--;
      steps.push({ kind: "added", text: b[y]!, newLine: offsetB + y + 1 });
    } else {
      x--;
      steps.push({ kind: "removed", text: a[x]!, oldLine: offsetA + x + 1 });
    }
  }
  steps.reverse();
  out.push(...groupChanges(steps));
}

/** Within each run of changes, the removed lines before the added ones: a replaced block
 *  reads as the old lines, then the new. */
function groupChanges(lines: DiffLine[]): DiffLine[] {
  const out: DiffLine[] = [];
  let removed: DiffLine[] = [];
  let added: DiffLine[] = [];
  const flush = () => {
    out.push(...removed, ...added);
    removed = [];
    added = [];
  };
  for (const line of lines) {
    if (line.kind === "removed") removed.push(line);
    else if (line.kind === "added") added.push(line);
    else {
      flush();
      out.push(line);
    }
  }
  flush();
  return out;
}

/** A stretch of the comparison: lines to show, or unchanged lines folded away. */
export type DiffStretch = { kind: "shown"; lines: DiffLine[] } | { kind: "folded"; lines: DiffLine[] };

/**
 * The comparison with each run of unchanged lines longer than twice `context` folded,
 * `context` lines kept beside every change. A fold of a single line is shown instead: the
 * button to open it would take the same room.
 */
export function foldUnchanged(lines: DiffLine[], context = 3): DiffStretch[] {
  const keep = new Array<boolean>(lines.length).fill(false);
  lines.forEach((line, i) => {
    if (line.kind === "same") return;
    for (let j = Math.max(0, i - context); j <= Math.min(lines.length - 1, i + context); j++) keep[j] = true;
  });
  const stretches: DiffStretch[] = [];
  let i = 0;
  while (i < lines.length) {
    const shown = keep[i]!;
    let j = i;
    while (j < lines.length && keep[j] === shown) j++;
    const run = lines.slice(i, j);
    const kind = shown || run.length < 2 ? "shown" : "folded";
    const last = stretches[stretches.length - 1];
    if (last && last.kind === kind) last.lines.push(...run);
    else stretches.push({ kind, lines: run });
    i = j;
  }
  return stretches;
}
