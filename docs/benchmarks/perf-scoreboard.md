# Perf scoreboard

- Run: 2026-11-10T13:56:06.719Z → 2026-11-10T14:10:28.308Z
- Measured: main @ 01034e3 (dirty) (this checkout); real pages: every lane measured in the same run; micro: Rivet only, competitors from apps/dom-bench/competitors.json and krausest/published.json
- Verdicts: WIN = Rivet ≥3% better than every listed competitor with non-overlapping trial ranges (where both have ranges); LOSE = the same in reverse vs any; otherwise TIE. Values: median (min–max).
- Browsers: real {"measured":"157.0.8103.50","reference":"157.0.8103.50","drift":"same"}; dom {"measured":"153.0.8010.12","reference":"153.0.8010.12","drift":"same","crossOriginIsolated":true,"protocol":{"measured":"nowrap-2026-11-06","reference":"nowrap-2026-11-06"}}; krausest {"measured":"157.0.8103.50","reference":"154.0.8037.98","drift":"major"}; resume {"measured":"157.0.8103.50","reference":"155.0.8059.84","drift":"major"}
- Raw: .artifacts/perf-night/scoreboard/2026-11-10T13-56-06-716Z.json

## Real pages (headline)

Totals: 6 WIN / 22 TIE / 4 LOSE / 0 n/a. Products listing, dashboard, settings form, docs article (apps/resume-bench/real-pages); identical markup + behaviour per lane (parity + behaviour gate); slow = Slow 4G + 4× CPU. Report: docs/benchmarks/2026-10-28-real-pages.md.

| scenario | unit | Rivet | competitors | verdict | loses to | ties with |
|---|---|---|---|---|---|---|
| real products slow main interaction to paint | ms | 29.8 (29.5–31.5) | Solid 1.9.15 50.3 (48.2–58.4), Solid 2.0.0-rc.13 47.6 (41.0–51.7), Qwik 1.20.1 31.5 (29.1–32.2), Qwik 2.0.0-rc.0 35.8 (35.0–38.6) | TIE |  | Qwik 1.20.1 |
| real products fast main interaction to paint | ms | 32.1 (31.5–32.5) | Solid 1.9.15 45.1 (42.1–49.3), Solid 2.0.0-rc.13 44.4 (43.1–49.6), Qwik 1.20.1 32.1 (31.8–32.5), Qwik 2.0.0-rc.0 32.0 (31.8–32.4) | TIE |  | Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real products slow JS transfer before input | B | 3,882 | Solid 1.9.15 7,490, Solid 2.0.0-rc.13 22,021, Qwik 1.20.1 24,037, Qwik 2.0.0-rc.0 38,554 | WIN |  |  |
| real products slow JS requests before input | req | 1 | Solid 1.9.15 1, Solid 2.0.0-rc.13 1, Qwik 1.20.1 3, Qwik 2.0.0-rc.0 14 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13 |
| real products slow main-thread CPU before input | ms | 79.1 (75.1–85.2) | Solid 1.9.15 84.2 (82.3–93.9), Solid 2.0.0-rc.13 94.2 (90.8–108.5), Qwik 1.20.1 90.1 (81.6–108.7), Qwik 2.0.0-rc.0 95.0 (94.0–98.6) | TIE |  | Solid 1.9.15, Qwik 1.20.1 |
| real products slow LCP | ms | 232.0 (232.0–248.0) | Solid 1.9.15 240.0 (236.0–248.0), Solid 2.0.0-rc.13 248.0 (232.0–252.0), Qwik 1.20.1 244.0 (236.0–252.0), Qwik 2.0.0-rc.0 244.0 (240.0–248.0) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real products slow TBT before input | ms | 0.00 | Solid 1.9.15 0.00, Solid 2.0.0-rc.13 0.00, Qwik 1.20.1 0.00, Qwik 2.0.0-rc.0 0.00 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real products slow HTML transfer | B | 4,499 | Solid 1.9.15 3,187, Solid 2.0.0-rc.13 3,256, Qwik 1.20.1 5,877, Qwik 2.0.0-rc.0 4,636 | LOSE | Solid 1.9.15, Solid 2.0.0-rc.13 |  |
| real dashboard slow main interaction to paint | ms | 35.3 (34.6–36.4) | Solid 1.9.15 61.2 (52.9–65.2), Solid 2.0.0-rc.13 60.5 (51.9–64.6), Qwik 2.0.0-rc.0 47.6 (43.6–79.7), Qwik 1.20.1 withheld (failed gate) | WIN |  |  |
| real dashboard fast main interaction to paint | ms | 31.4 (19.7–32.7) | Solid 1.9.15 54.9 (39.4–69.9), Solid 2.0.0-rc.13 47.3 (39.7–50.5), Qwik 2.0.0-rc.0 32.5 (23.8–33.5), Qwik 1.20.1 withheld (failed gate) | TIE |  | Qwik 2.0.0-rc.0 |
| real dashboard slow JS transfer before input | B | 4,906 | Solid 1.9.15 7,714, Solid 2.0.0-rc.13 22,281, Qwik 2.0.0-rc.0 38,512, Qwik 1.20.1 withheld (failed gate) | WIN |  |  |
| real dashboard slow JS requests before input | req | 1 | Solid 1.9.15 1, Solid 2.0.0-rc.13 1, Qwik 2.0.0-rc.0 14, Qwik 1.20.1 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13 |
| real dashboard slow main-thread CPU before input | ms | 93.0 (84.7–99.0) | Solid 1.9.15 90.3 (88.3–94.5), Solid 2.0.0-rc.13 109.9 (99.8–119.2), Qwik 2.0.0-rc.0 117.3 (113.7–117.9), Qwik 1.20.1 withheld (failed gate) | TIE |  | Solid 1.9.15 |
| real dashboard slow LCP | ms | 240.0 (228.0–264.0) | Solid 1.9.15 240.0 (232.0–264.0), Solid 2.0.0-rc.13 248.0 (240.0–264.0), Qwik 2.0.0-rc.0 256.0 (248.0–264.0), Qwik 1.20.1 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 2.0.0-rc.0 |
| real dashboard slow TBT before input | ms | 0.00 | Solid 1.9.15 0.00, Solid 2.0.0-rc.13 0.00, Qwik 2.0.0-rc.0 0.00, Qwik 1.20.1 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 2.0.0-rc.0 |
| real dashboard slow HTML transfer | B | 4,354 | Solid 1.9.15 3,189, Solid 2.0.0-rc.13 3,190, Qwik 2.0.0-rc.0 4,412, Qwik 1.20.1 withheld (failed gate) | LOSE | Solid 1.9.15, Solid 2.0.0-rc.13 | Qwik 2.0.0-rc.0 |
| real settings slow main interaction to paint | ms | 57.0 (52.0–62.3) | Solid 1.9.15 49.4 (45.1–59.8), Solid 2.0.0-rc.13 53.4 (50.7–59.9), Qwik 1.20.1 81.5 (64.7–83.2), Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13 |
| real settings fast main interaction to paint | ms | 42.7 (42.3–63.4) | Solid 1.9.15 41.7 (39.3–47.7), Solid 2.0.0-rc.13 43.4 (39.8–52.0), Qwik 1.20.1 49.3 (49.1–66.0), Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1 |
| real settings slow JS transfer before input | B | 3,811 | Solid 1.9.15 7,624, Solid 2.0.0-rc.13 21,260, Qwik 1.20.1 24,541, Qwik 2.0.0-rc.0 withheld (failed gate) | WIN |  |  |
| real settings slow JS requests before input | req | 1 | Solid 1.9.15 1, Solid 2.0.0-rc.13 1, Qwik 1.20.1 3, Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13 |
| real settings slow main-thread CPU before input | ms | 63.6 (59.5–70.9) | Solid 1.9.15 68.3 (67.5–94.4), Solid 2.0.0-rc.13 76.6 (72.9–80.6), Qwik 1.20.1 71.4 (67.5–74.5), Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Qwik 1.20.1 |
| real settings slow LCP | ms | 228.0 (220.0–236.0) | Solid 1.9.15 224.0 (220.0–252.0), Solid 2.0.0-rc.13 220.0 (216.0–244.0), Qwik 1.20.1 224.0 (212.0–232.0), Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1 |
| real settings slow TBT before input | ms | 0.00 | Solid 1.9.15 0.00, Solid 2.0.0-rc.13 0.00, Qwik 1.20.1 0.00, Qwik 2.0.0-rc.0 withheld (failed gate) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1 |
| real settings slow HTML transfer | B | 3,308 | Solid 1.9.15 1,959, Solid 2.0.0-rc.13 1,857, Qwik 1.20.1 4,454, Qwik 2.0.0-rc.0 withheld (failed gate) | LOSE | Solid 1.9.15, Solid 2.0.0-rc.13 |  |
| real article slow main interaction to paint | ms | 32.2 (30.3–33.0) | Solid 1.9.15 52.6 (50.7–66.1), Solid 2.0.0-rc.13 50.7 (42.0–64.6), Qwik 1.20.1 36.9 (35.7–41.6), Qwik 2.0.0-rc.0 51.3 (44.5–64.7) | WIN |  |  |
| real article fast main interaction to paint | ms | 32.3 (31.3–33.5) | Solid 1.9.15 44.9 (38.8–54.0), Solid 2.0.0-rc.13 48.8 (40.4–54.6), Qwik 1.20.1 32.3 (31.8–32.6), Qwik 2.0.0-rc.0 32.2 (32.0–32.8) | TIE |  | Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real article slow JS transfer before input | B | 3,600 | Solid 1.9.15 7,886, Solid 2.0.0-rc.13 21,332, Qwik 1.20.1 24,753, Qwik 2.0.0-rc.0 44,416 | WIN |  |  |
| real article slow JS requests before input | req | 1 | Solid 1.9.15 1, Solid 2.0.0-rc.13 1, Qwik 1.20.1 3, Qwik 2.0.0-rc.0 31 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13 |
| real article slow main-thread CPU before input | ms | 77.2 (73.4–89.5) | Solid 1.9.15 79.4 (75.6–98.9), Solid 2.0.0-rc.13 90.8 (86.4–95.9), Qwik 1.20.1 87.0 (86.0–90.0), Qwik 2.0.0-rc.0 117.1 (108.6–119.9) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1 |
| real article slow LCP | ms | 244.0 (240.0–256.0) | Solid 1.9.15 236.0 (236.0–248.0), Solid 2.0.0-rc.13 244.0 (236.0–264.0), Qwik 1.20.1 244.0 (240.0–252.0), Qwik 2.0.0-rc.0 248.0 (236.0–256.0) | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real article slow TBT before input | ms | 0.00 | Solid 1.9.15 0.00, Solid 2.0.0-rc.13 0.00, Qwik 1.20.1 0.00, Qwik 2.0.0-rc.0 0.00 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 1.20.1, Qwik 2.0.0-rc.0 |
| real article slow HTML transfer | B | 3,667 | Solid 1.9.15 2,316, Solid 2.0.0-rc.13 2,226, Qwik 1.20.1 4,163, Qwik 2.0.0-rc.0 3,043 | LOSE | Solid 1.9.15, Solid 2.0.0-rc.13, Qwik 2.0.0-rc.0 |  |

## Micro benchmarks (secondary)

Totals: 8 WIN / 4 TIE / 1 LOSE / 40 n/a. Synthetic stress cases kept on purpose (removing losing cases would be cherry-picking): large keyed lists, krausest, the resume counter / 1,000-row fixture.

| scenario | unit | Rivet | competitors | verdict | loses to | ties with |
|---|---|---|---|---|---|---|
| dom 1000 mount | ms | 17.4 (16.8–17.7) | React 19.3 41.3 (39.4–42.2), Solid 2.0.0-rc.13 18.3 (17.0–18.7), Solid 1.9.15 17.4 (16.8–17.8) | TIE |  | Solid 2.0.0-rc.13, Solid 1.9.15 |
| dom 1000 update100 | ms | 3.49 (3.42–3.52) | React 19.3 20.5 (19.8–20.8), Solid 2.0.0-rc.13 5.18 (4.82–5.38), Solid 1.9.15 5.77 (5.30–6.07) | WIN |  |  |
| dom 1000 update10 | ms | 1.26 (1.25–1.31) | React 19.3 5.10 (4.54–5.48), Solid 2.0.0-rc.13 1.73 (1.66–1.99), Solid 1.9.15 1.84 (1.66–1.89) | WIN |  |  |
| dom 1000 update1 | ms | 0.19 (0.19–0.20) | React 19.3 0.99 (0.97–1.04), Solid 2.0.0-rc.13 0.36 (0.34–0.41), Solid 1.9.15 0.28 (0.25–0.30) | WIN |  |  |
| dom 1000 heap | MiB | 3.18 (3.18–3.18) | React 19.3 16.3 (16.3–16.3), Solid 2.0.0-rc.13 6.57 (6.50–6.58), Solid 1.9.15 5.34 (5.34–5.35) | WIN |  |  |
| dom 1000 DOM nodes (comments) | nodes | 90,001 | Solid 1.9.15 90,001, Solid 2.0.0-rc.13 90,001, React 19.3 90,001 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, React 19.3 |
| dom 5000 mount | ms | 84.3 (81.3–89.2) | React 19.3 217.3 (213.4–235.3), Solid 2.0.0-rc.13 90.5 (84.7–92.0), Solid 1.9.15 82.9 (76.7–88.8) | TIE |  | Solid 2.0.0-rc.13, Solid 1.9.15 |
| dom 5000 update100 | ms | 17.2 (16.7–17.7) | React 19.3 110.5 (104.3–115.2), Solid 2.0.0-rc.13 25.2 (24.5–25.9), Solid 1.9.15 29.6 (28.1–30.9) | WIN |  |  |
| dom 5000 update10 | ms | 6.24 (6.08–6.29) | React 19.3 29.4 (28.1–31.9), Solid 2.0.0-rc.13 11.2 (10.5–11.6), Solid 1.9.15 9.90 (9.41–10.3) | WIN |  |  |
| dom 5000 update1 | ms | 0.79 (0.78–0.81) | React 19.3 4.07 (3.94–4.43), Solid 2.0.0-rc.13 1.40 (1.33–1.54), Solid 1.9.15 1.28 (1.19–1.38) | WIN |  |  |
| dom 5000 heap | MiB | 15.5 (15.5–15.5) | React 19.3 81.7 (81.7–81.7), Solid 2.0.0-rc.13 33.2 (33.2–33.2), Solid 1.9.15 27.2 (26.7–27.3) | WIN |  |  |
| dom 5000 DOM nodes (comments) | nodes | 450,001 | Solid 1.9.15 450,001, Solid 2.0.0-rc.13 450,001, React 19.3 450,001 | TIE |  | Solid 1.9.15, Solid 2.0.0-rc.13, React 19.3 |
| dom bundle gzip | B | 7,653 | Solid 1.9.15 5,402, Solid 2.0.0-rc.13 14,737, React 19.3 69,754 | LOSE | Solid 1.9.15 |  |
| krausest 01_run1k | x vanilla | 1.03 | solid-v1.9.3 1.05, svelte-v5.42.1 1.07, react-hooks-v19.2.0 1.15, react-compiler-hooks-v19.0.0 1.17, react-classes-v19.0.0 1.18 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 02_replace1k | x vanilla | 1.08 | solid-v1.9.3 1.08, svelte-v5.42.1 1.13, react-hooks-v19.2.0 1.37, react-compiler-hooks-v19.0.0 1.35, react-classes-v19.0.0 1.33 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 03_update10th1k_x16 | x vanilla | 0.98 | solid-v1.9.3 1.07, svelte-v5.42.1 1.12, react-hooks-v19.2.0 1.52, react-compiler-hooks-v19.0.0 1.54, react-classes-v19.0.0 1.39 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 04_select1k | x vanilla | 1.12 | solid-v1.9.3 1.28, svelte-v5.42.1 2.00, react-hooks-v19.2.0 2.16, react-compiler-hooks-v19.0.0 2.80, react-classes-v19.0.0 2.08 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 05_swap1k | x vanilla | 1.01 | solid-v1.9.3 1.14, svelte-v5.42.1 1.18, react-hooks-v19.2.0 8.15, react-compiler-hooks-v19.0.0 8.26, react-classes-v19.0.0 8.08 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 06_remove-one-1k | x vanilla | 1.02 | solid-v1.9.3 1.01, svelte-v5.42.1 1.04, react-hooks-v19.2.0 1.12, react-compiler-hooks-v19.0.0 1.19, react-classes-v19.0.0 1.14 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 07_create10k | x vanilla | 1.03 | solid-v1.9.3 1.07, svelte-v5.42.1 1.09, react-hooks-v19.2.0 1.88, react-compiler-hooks-v19.0.0 2.03, react-classes-v19.0.0 2.02 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 08_create1k-after1k_x2 | x vanilla | 1.07 | solid-v1.9.3 1.05, svelte-v5.42.1 1.06, react-hooks-v19.2.0 1.24, react-compiler-hooks-v19.0.0 1.25, react-classes-v19.0.0 1.25 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 09_clear1k_x8 | x vanilla | 1.04 | solid-v1.9.3 1.22, svelte-v5.42.1 1.20, react-hooks-v19.2.0 2.02, react-compiler-hooks-v19.0.0 2.02, react-classes-v19.0.0 2.00 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest local_append1k-to10k | x vanilla | 1.01 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 21_ready-memory | x vanilla | 1.07 | solid-v1.9.3 1.25, svelte-v5.42.1 1.40, react-hooks-v19.2.0 2.48, react-compiler-hooks-v19.0.0 2.31, react-classes-v19.0.0 2.35 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 22_run-memory | x vanilla | 1.33 | solid-v1.9.3 1.43, svelte-v5.42.1 1.54, react-hooks-v19.2.0 2.34, react-compiler-hooks-v19.0.0 2.45, react-classes-v19.0.0 2.42 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 25_run-clear-memory | x vanilla | 1.27 | solid-v1.9.3 1.33, svelte-v5.42.1 1.62, react-hooks-v19.2.0 3.41, react-compiler-hooks-v19.0.0 3.36, react-classes-v19.0.0 3.26 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 26_run-10k-memory | x vanilla | 1.42 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest local_clear-memory | x vanilla | 1.26 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 41_size-uncompressed | kB | 26.1 | solid-v1.9.3 11.5, svelte-v5.42.1 26.6, react-hooks-v19.2.0 190.3, react-compiler-hooks-v19.0.0 183.0, react-classes-v19.0.0 184.6 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 42_size-compressed | kB | 8.97 | solid-v1.9.3 4.50, svelte-v5.42.1 9.70, react-hooks-v19.2.0 51.4, react-compiler-hooks-v19.0.0 50.0, react-classes-v19.0.0 50.2 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 43_first-paint | x vanilla | 1.36 | solid-v1.9.3 0.96, svelte-v5.42.1 1.33, react-hooks-v19.2.0 4.21, react-compiler-hooks-v19.0.0 4.09, react-classes-v19.0.0 4.15 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest startup_ready | x vanilla | 1.05 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest startup_consistentlyInteractive | x vanilla | 1.02 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest startup_scriptBootup | x vanilla | 1.78 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest startup_totalBytes | x vanilla | 4.22 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 01_run1k script above vanilla | ms | 0.39 | solid-v1.9.3 0.99, svelte-v5.42.1 1.58, react-hooks-v19.2.0 4.35, react-compiler-hooks-v19.0.0 4.45, react-classes-v19.0.0 4.94 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 02_replace1k script above vanilla | ms | 1.22 | solid-v1.9.3 1.63, svelte-v5.42.1 2.65, react-hooks-v19.2.0 8.36, react-compiler-hooks-v19.0.0 7.85, react-classes-v19.0.0 7.45 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 03_update10th1k_x16 script above vanilla | ms | 0.41 | solid-v1.9.3 0.56, svelte-v5.42.1 0.94, react-hooks-v19.2.0 7.51, react-compiler-hooks-v19.0.0 7.51, react-classes-v19.0.0 5.07 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 04_select1k script above vanilla | ms | 0.68 | solid-v1.9.3 1.61, svelte-v5.42.1 5.02, react-hooks-v19.2.0 5.82, react-compiler-hooks-v19.0.0 8.43, react-classes-v19.0.0 5.42 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 05_swap1k script above vanilla | ms | 1.10 | solid-v1.9.3 1.68, svelte-v5.42.1 2.61, react-hooks-v19.2.0 33.7, react-compiler-hooks-v19.0.0 36.9, react-classes-v19.0.0 32.6 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 06_remove-one-1k script above vanilla | ms | 0.32 | solid-v1.9.3 -0.14, svelte-v5.42.1 0.14, react-hooks-v19.2.0 1.14, react-compiler-hooks-v19.0.0 1.99, react-classes-v19.0.0 1.28 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 07_create10k script above vanilla | ms | 6.56 | solid-v1.9.3 6.56, svelte-v5.42.1 8.89, react-hooks-v19.2.0 180.1, react-compiler-hooks-v19.0.0 212.6, react-classes-v19.0.0 213.2 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 08_create1k-after1k_x2 script above vanilla | ms | 1.27 | solid-v1.9.3 1.25, svelte-v5.42.1 1.47, react-hooks-v19.2.0 5.89, react-compiler-hooks-v19.0.0 6.23, react-classes-v19.0.0 6.34 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 09_clear1k_x8 script above vanilla | ms | 0.79 | solid-v1.9.3 2.67, svelte-v5.42.1 2.67, react-hooks-v19.2.0 12.7, react-compiler-hooks-v19.0.0 12.5, react-classes-v19.0.0 12.4 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 21_ready-memory heap above vanilla | MB | 0.07 | solid-v1.9.3 0.12, svelte-v5.42.1 0.19, react-hooks-v19.2.0 0.71, react-compiler-hooks-v19.0.0 0.63, react-classes-v19.0.0 0.65 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 22_run-memory heap above vanilla | MB | 0.76 | solid-v1.9.3 0.81, svelte-v5.42.1 1.01, react-hooks-v19.2.0 2.50, react-compiler-hooks-v19.0.0 2.71, react-classes-v19.0.0 2.65 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 25_run-clear-memory heap above vanilla | MB | 0.30 | solid-v1.9.3 0.19, svelte-v5.42.1 0.36, react-hooks-v19.2.0 1.40, react-compiler-hooks-v19.0.0 1.37, react-classes-v19.0.0 1.31 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest 26_run-10k-memory heap above vanilla | MB | 5.40 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest local_clear-memory heap above vanilla | MB | 0.28 | – | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| krausest CPU weighted geomean | x vanilla | 1.04 | solid-v1.9.3 1.08, svelte-v5.42.1 1.13, react-hooks-v19.2.0 1.53, react-compiler-hooks-v19.0.0 1.58, react-classes-v19.0.0 1.53 | n/a (browser drift: published 154.0.8037.98, this run 157.0.8103.50) |  |  |
| resume slow click (to paint) | ms | 32.6 (30.7–34.4) | Qwik 2.0.0-rc.0 32.6 (31.7–46.6), Qwik 1.20.1 32.9 (31.3–33.8), Solid 2.0.0-rc.13 53.4 (35.2–70.7), Solid 1.9.15 51.0 (39.4–66.8) | n/a (browser drift: competitors 155.0.8059.84, this run 157.0.8103.50) |  |  |
| resume slow filter (to paint) | ms | 71.1 (57.6–73.6) | Qwik 2.0.0-rc.0 159.8 (129.2–179.0), Qwik 1.20.1 144.1 (114.0–165.7), Solid 2.0.0-rc.13 87.0 (61.8–90.2), Solid 1.9.15 89.4 (73.2–111.5) | n/a (browser drift: competitors 155.0.8059.84, this run 157.0.8103.50) |  |  |
| resume slow navigate (to paint) | ms | 36.4 (34.2–38.2) | Qwik 2.0.0-rc.0 57.6 (54.8–106.7), Qwik 1.20.1 42.3 (38.9–45.6), Solid 2.0.0-rc.13 188.3 (185.6–193.1), Solid 1.9.15 182.6 (176.8–187.3) | n/a (browser drift: competitors 155.0.8059.84, this run 157.0.8103.50) |  |  |

Notes: real = apps/resume-bench/real-pages (all lanes same run, fresh context per sample, rotating lane order); dom = apps/dom-bench (5k rows = 285k elements, 50k reactive fields; Chromium bundled with Playwright; mount = warm-up cycle, forced GC (heap baseline), one unforced re-warm cycle, one macrotask, timed mount; wrapper-free page checks — protocol nowrap-2026-11-06); krausest = ratios to vanillajs (local Rivet/local vanilla vs published framework/vanillajs, Chrome 154), sizes absolute kB; resume = Slow 4G + 4x CPU, input → paint of the update; ssr = c1 closed loop, rivet-compiled vs static peers (Razor, Solid 1 hydratable:false), rivet-resume vs hydratable/resumable peers (Solid, Qwik), same generator/window/GC profile. Methodology: apps/dom-bench/README.md.
