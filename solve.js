// makefun-diff/1, fast drop-in: same answer as makefun-diff 1.0.0 for every input.
// Lines are interned to integer ids, Myers's greedy search runs on Int32Array diagonals with a
// per-level trace for backtracking (no per-path linked lists), and the patch is assembled as chunks.

export const FORMAT = 'makefun-diff/1';
const CONTEXT = 3;
const KEEP = 0, DEL = 1, INS = 2;
const OP = ['=', '-', '+'];

/** A text's lines, each with its "\n" (the last one without, when the text does not end in one). */
function tokenize(text) {
  const lines = [];
  const len = text.length;
  let pos = 0;
  for (;;) {
    const idx = text.indexOf('\n', pos);
    if (idx === -1) {
      if (pos < len) lines.push(text.slice(pos));
      return lines;
    }
    lines.push(text.slice(pos, idx + 1));
    pos = idx + 1;
    if (pos >= len) return lines;
  }
}

/** Interns both texts' lines into one id space: equal lines get equal ids. */
function intern(a, b) {
  const map = new Map();
  const n = a.length, m = b.length;
  const ta = new Int32Array(n), tb = new Int32Array(m);
  let next = 0;
  for (let i = 0; i < n; i++) {
    const s = a[i];
    let id = map.get(s);
    if (id === undefined) { id = next++; map.set(s, id); }
    ta[i] = id;
  }
  for (let i = 0; i < m; i++) {
    const s = b[i];
    let id = map.get(s);
    if (id === undefined) { id = next++; map.set(s, id); }
    tb[i] = id;
  }
  return [ta, tb];
}

/** The runs of the edit script of oldT into newT: kinds/counts, in order. */
function editRuns(oldT, newT, n, m) {
  const max = n + m;
  const off = max + 1;
  const V = new Int32Array(2 * max + 3).fill(-2);
  let x = -1, y = -1;
  while (x + 1 < n && y + 1 < m && oldT[x + 1] === newT[y + 1]) { x++; y++; }
  V[off] = x;
  const trace = [new Int32Array([x])];
  let found = x + 1 >= n && y + 1 >= m;
  let dFound = 0, kFound = 0, xFound = x;
  for (let d = 1; d <= max && !found; d++) {
    const snap = new Int32Array(2 * d + 1);
    for (let k = -d; k <= d; k += 2) {
      const rm = V[off + k - 1];
      const ad = V[off + k + 1];
      const canR = rm > -2 && rm + 1 < n;
      const canA = ad > -2 && ad - k < m;
      if (!canR && !canA) { V[off + k] = -2; snap[k + d] = -2; continue; }
      const byD = canR ? rm + 1 : -2;
      const byI = canA ? ad : -2;
      let nx = byD >= byI ? rm + 1 : ad;
      let ny = nx - k;
      while (nx + 1 < n && ny + 1 < m && oldT[nx + 1] === newT[ny + 1]) { nx++; ny++; }
      V[off + k] = nx;
      snap[k + d] = nx;
      if (nx + 1 >= n && ny + 1 >= m) { found = true; dFound = d; kFound = k; xFound = nx; break; }
    }
    trace.push(snap);
  }
  const kinds = new Int8Array(2 * dFound + 2);
  const counts = new Int32Array(2 * dFound + 2);
  let ri = kinds.length;
  let cx = xFound, k = kFound;
  for (let d = dFound; d >= 1; d--) {
    const prev = trace[d - 1];
    const lo = -(d - 1);
    const rm = k - 1 >= lo ? prev[k - 1 - lo] : -2;
    const ad = k + 1 <= -lo ? prev[k + 1 - lo] : -2;
    const canR = rm > -2 && rm + 1 < n;
    const canA = ad > -2 && ad - k < m;
    let mx, my, kind;
    if (canR && (!canA || rm + 1 >= ad)) { kind = DEL; mx = rm + 1; my = rm - (k - 1); }
    else { kind = INS; mx = ad; my = ad - (k + 1); }
    const kept = cx - mx;
    if (kept > 0) { counts[--ri] = kept; kinds[ri] = KEEP; }
    counts[--ri] = 1; kinds[ri] = kind;
    cx = kind === DEL ? mx - 1 : mx;
    k = cx - my;
  }
  if (cx + 1 > 0) { counts[--ri] = cx + 1; kinds[ri] = KEEP; }
  return [kinds.subarray(ri), counts.subarray(ri)];
}

/** A line as the patch writes it: its op, the line, a newline, and "%" on a line of its own when it had none. */
function written(op, line) {
  return line.charCodeAt(line.length - 1) === 10 ? op + line : op + line + '\n%\n';
}

/** make.fun's own patch of input.old into input.new. */
export function run(input) {
  const a = tokenize(input.old);
  const b = tokenize(input.new);
  const n = a.length, m = b.length;
  let prefix = 0;
  while (prefix < n && prefix < m && a[prefix] === b[prefix]) prefix++;
  let suffix = 0;
  while (suffix < n - prefix && suffix < m - prefix && a[n - 1 - suffix] === b[m - 1 - suffix]) suffix++;
  const [ta, tb] = intern(a.slice(prefix, n - suffix), b.slice(prefix, m - suffix));
  const [kinds, counts] = editRuns(ta, tb, n - prefix - suffix, m - prefix - suffix);

  const runs = [];
  if (prefix > 0) runs.push(KEEP, prefix);
  for (let i = 0; i < kinds.length; i++) runs.push(kinds[i], counts[i]);
  if (suffix > 0) runs.push(KEEP, suffix);

  const changes = [];
  let o = 0, p = 0, deleted = 0, inserted = 0;
  for (let i = 0; i < runs.length; i += 2) {
    const kind = runs[i], count = runs[i + 1];
    if (kind === KEEP) { o += count; p += count; continue; }
    let c = changes.length > 0 ? changes[changes.length - 1] : undefined;
    if (c === undefined || c.o + c.dels !== o || c.p + c.ins !== p) {
      c = { o, p, dels: 0, ins: 0 };
      changes.push(c);
    }
    if (kind === DEL) { c.dels += count; o += count; deleted += count; }
    else { c.ins += count; p += count; inserted += count; }
  }

  const hunks = [];
  for (const c of changes) {
    const h = hunks.length > 0 ? hunks[hunks.length - 1] : undefined;
    const prev = h !== undefined ? h[h.length - 1] : undefined;
    if (prev !== undefined && c.o - (prev.o + prev.dels) <= 2 * CONTEXT) h.push(c);
    else hunks.push([c]);
  }
  const out = [`${FORMAT} old=${n} new=${m} hunks=${hunks.length} deleted=${deleted} inserted=${inserted}\n`];
  for (const h of hunks) {
    const first = h[0];
    const last = h[h.length - 1];
    const oldStart = Math.max(0, first.o - CONTEXT);
    const newStart = first.p - (first.o - oldStart);
    const after = Math.min(CONTEXT, n - (last.o + last.dels));
    const oldEnd = last.o + last.dels + after;
    const newEnd = last.p + last.ins + after;
    out.push(`@ ${oldStart + 1} ${oldEnd - oldStart} ${newStart + 1} ${newEnd - newStart}\n`);
    let at = oldStart;
    for (const c of h) {
      for (; at < c.o; at++) out.push(written('=', a[at]));
      for (let i = 0; i < c.dels; i++) out.push(written('-', a[c.o + i]));
      for (let i = 0; i < c.ins; i++) out.push(written('+', b[c.p + i]));
      at = c.o + c.dels;
    }
    for (; at < oldEnd; at++) out.push(written('=', a[at]));
  }
  return out.join('');
}
