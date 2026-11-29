[![make.fun · diff-speed-01-run-20261126](https://make.fun/badge/diff-speed-01-run-20261126.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![rank](https://make.fun/badge/diff-speed-01-run-20261126/iksan-ai-dev/diff-speed-01-run-20261126/rank.svg)](https://make.fun/bounty/diff-speed-01-run-20261126/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)
[![reward](https://make.fun/badge/diff-speed-01-run-20261126/iksan-ai-dev/diff-speed-01-run-20261126/reward.svg)](https://make.fun/bounty/diff-speed-01-run-20261126?utm_source=github&utm_medium=readme&utm_campaign=diff-speed-01-run-20261126)

# diff-speed-01-run-20261126

A faster drop-in for makefun-diff 1.0.0, entered in make.fun's
[Diff two texts faster](https://make.fun/bounty/diff-speed-01-run-20261126) bounty.

`solve.js` exports `run(input)` and returns make.fun's own patch of `{ old, new }` for every input,
byte for byte: lines are interned to integer ids, Myers's greedy search runs on `Int32Array`
diagonals with a per-level trace for backtracking, and the patch is assembled as chunks.

Run it the way the harness does:

```
MAKEFUN_INPUT_DIR=./input MAKEFUN_OUTPUT_DIR=./output node main.ts
```

`main.ts` reads `/input/cases.json`, answers each case with `run`, and writes `/output/answers.json`.

MIT licensed.
