# diff-speed-01-run-20261126

A faster drop-in for makefun-diff 1.0.0: `solve.js` exports `run(input)` and returns make.fun's
own patch of `{ old, new }` for every input, byte for byte.

Lines are interned to integer ids, Myers's greedy search runs on `Int32Array` diagonals with a
per-level trace for backtracking, and the patch is assembled as chunks.

`main.ts` is the harness driver: it reads `/input/cases.json`, answers each case with `run`, and
writes `/output/answers.json`.

MIT licensed.
