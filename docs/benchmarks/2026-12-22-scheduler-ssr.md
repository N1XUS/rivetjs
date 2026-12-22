# Scheduler week rendering and server bundles

All six isolated runs met the existing **under 6 ms median** target for a week with 1,000 visible events. The timing includes creating the view and rendering the complete resumable string. Individual renders still exceeded 6 ms. The test verifies all 1,000 chips and reports the budget separately.

| Node on macOS | Median of three medians | Three run medians (ms) | HTML bytes |
| --- | ---: | --- | ---: |
| 24.18.1 | 4.637 ms | 4.918, 4.628, 4.637 | 943,573 |
| 26.5.1 | 4.977 ms | 4.980, 4.920, 4.977 | 943,573 |

Each fresh process ran the [Scheduler SSR fixture](../../libs/cdk/tests/scheduler-ssr.test.ts) with 50 warmups and 50 measured renders. Run the following from the workspace root with each Node version selected.

```sh
for i in 1 2 3; do
  nice node_modules/.bin/vitest run libs/cdk/tests/scheduler-ssr.test.ts \
    --reporter=verbose --disableConsoleIntercept --maxWorkers=1
done
```

## Paired measurements

The starting point was the working Scheduler before this round, including its minute-label cache, with the string renderer from `20ea259e3`. Both versions used the same fixture source. The new implementation reads the existing keyed segment directly, formats repeated message templates once per strings table and renders at most two resize handles without a separate keyed list. The string writer now appends chunks directly. V8 can defer copying that string until a reader consumes it, so the second measurement includes `TextEncoder.encode`.

| Fixture | Render before / after (ms) | Render plus UTF-8 before / after (ms) |
| --- | ---: | ---: |
| Month | 0.351 / 0.329 | 0.364 / 0.349 |
| Week | 0.609 / 0.421 | 0.720 / 0.706 |
| Week with 1,000 events | 8.390 / 4.842 | 9.606 / 7.568 |

These are medians of three round medians on Node 24.18.1. The local comparison harness alternated order on each pair, with 50 warmup pairs and 50 pairs per round. The one-minute load average was 23.53. The [measurements](2026-12-22-scheduler-ssr.json) include the range for each round. The three HTML comparisons matched after normalizing generated IDs. The paired harness and the isolated test use different ID sequences, which affects the byte count.

```sh
# Local experiment with the saved pre-change sources in the adjacent base directory
MEASURE=1 nice node --import @rivetjs/runtime/testing/register .artifacts/perf-review/phase3/compare.mjs
```

## Bundle checks

The server route table uses the handler's data synchronously. Browser navigation, focus restoration and fetches stay in the browser branch. The optional shell cache owns its replay logic. Pages with no compressed runs of boundary records can omit the corresponding decoder in the inline loader.

```sh
npm run size-report -- --check
node scripts/size-report/frames.mjs --check
sh scripts/zero-cost/check.sh
```

Both size checks passed with the committed ceilings. All 28 measured application server bundles shrank by 5,812–13,071 minified bytes and 1,296–5,865 Brotli bytes. The table compares each application with the committed baseline. The JSON includes every application and the three Rivet SSR benchmark bundles.

| Server bundle | Minified before / after (B) | Brotli before / after (B) |
| --- | ---: | ---: |
| Minimal starter | 155,369 / 147,765 | 53,397 / 50,761 |
| Playground | 211,401 / 199,308 | 75,809 / 69,944 |
| Scheduler views example | 442,176 / 435,065 | 134,491 / 133,195 |
| Router benchmark | 33,139 / 32,561 | 12,182 / 12,160 |

The Scheduler browser frame stayed at 18 JavaScript files. Its raw JavaScript dropped from 321,042 to 320,696 bytes, gzip from 114,744 to 114,689 and Brotli from 103,240 to 103,177.

The zero-cost check still fails on changed hashes. The standalone route cache grew from 19,228 to 21,995 bytes with the bounded response buffering changes. Moving replay into the optional shell module grew that standalone entry from 38,563 to 40,008 bytes and reduced the shared derived renderer from 90,377 to 88,795. These independent entry measurements overlap and cannot be summed. The check found no development leaks in 269 entries, passed all 22 condition checks and matched all 176 compiler reference cases. No size, frame or zero-cost baseline was updated.
