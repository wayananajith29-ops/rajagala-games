# Rajagala Play 3.0 · Testing report

Run date: 2 December 2026. Environment: Chromium 156.0.8078.79 on Linux, Playwright, and Node.js 24.22.3.

## Automated results

| Area | Verification performed | Result |
| --- | --- | --- |
| Module and asset integrity | Imported 18 game modules. Checked each thumbnail and required module in the service-worker manifest. | Passed |
| Procedural maze | Traversed 300 seeded mazes. Checked connection to each cell, outer boundaries and reciprocal walls. | Passed |
| Match-three generation | Checked 200 starting boards for zero existing matches and at least one valid swap. | Passed |
| Water puzzle generation | Checked 300 seeded puzzles for an unsolved start, a connected target, and a leak-free solution. | Passed |
| Sliding shuffle | Checked 300 shuffles across 3×3, 4×4 and 5×5 for tile uniqueness, nontrivial starts and solvable parity. | Passed |
| Obstacle and physics geometry | Checked 900 dash rows, runner gaps at three speeds/difficulties, stacking intersection and weighted balance. | Passed |
| Browser library and layout | Checked all cards, search, category and favorites, mobile navigation, eight requested screen sizes and two landscape layouts. | Passed |
| Browser game lifecycle | Started all games in desktop Hard and touch-emulated Easy, checked instructions, paused and resumed, restarted twice, exited and reopened. | Passed |
| Action game outcomes | Exercised both scored wins and failure paths in the nine Canvas action game modules using deterministic input and the fixed 60 Hz step. | Passed |
| Browser puzzle actions | Completed Jungle Escape, Restore the Ruins, Hidden Rajagala, Spot the Difference, Ancient Water Flow, Archaeology Sort, Rajagala Sliding Puzzle and Brahmi Memory. Verified a scored Match 3 swap. | Passed |
| Progression | Verified saved best scores, sanitized nickname, persistence, local rankings, unlocks and actual PNG certificate download after five game wins. | Passed |
| Settings and QR | Changed graphics, motion, language and vibration settings. Generated a canvas QR image with the local encoder and checked the PNG download link. | Passed |
| Web app offline simulation | Verified a 69-resource cache, subdirectory hosting and a valid manifest. With connectivity disabled, reloaded the app and started each game. | Passed |
| Single-file build | Loaded the final HTML into an isolated browser document with networking disabled and started all 18 games. Checked that the browser made no HTTP requests. | Passed |
| Console and requests | Checked for unexpected browser errors and failed local asset responses across the full browser suite. | Passed |

The primary unit suite executed seven tests. The full browser suite executed 32 checks. A supplementary browser run tested touch hold and swipe, completed the sliding and memory puzzles, and generated a standalone QR code with networking disabled. The console check applies to that suite. The supplied screenshots show desktop home and gameplay at 1366×768 and touch-emulated mobile home and gameplay at 390×844 CSS pixels.

## Playback coverage

| Game | Verified gameplay |
| --- | --- |
| Rajagala Bird | Browser touch flap, loss and replay. A deterministic flight also collected tokens and won. |
| Stone Jump | Successful crossing and exhausted retries in simulation. A real emulated touch hold and release advanced its browser score. |
| Jungle Escape | Keyboard navigation followed a computed route and saved a personal best. |
| Catch the Brahmi | Correct and incorrect catches, target changes, win and timeout in simulation. |
| Rajagala Match 3 | Legal adjacent swap scored in-browser, and randomized starting boards were checked for valid moves. |
| Restore the Ruins | Touch selection, rotation, placement and a successful reconstruction in-browser. |
| Hidden Rajagala | Checked illustrated target hitboxes and completed the checklist in-browser. |
| Mountain Climber | Scored summit ascent and loss in simulation. |
| Brahmi Memory | Completed six matching pairs in the touch-emulated browser. |
| Spot the Difference | Real image changes, an incorrect-click time penalty and successful completion in-browser. |
| Ancient Water Flow | Hint-assisted tile rotations reached the pond with no leaks in-browser. |
| Archaeology Sort | Keyboard choices classified ten replicas over two rounds in-browser. |
| Rajagala Sliding Puzzle | Solved the 3×3 board in the touch-emulated browser. Solvable parity also verified at all three sizes. |
| Forest Dash | Win and collision in simulation. A touch swipe was dispatched to the running browser game. |
| Ancient Balance | Positioned the complete replica loads, recorded stability scores and reached a loss in simulation. |
| Rajagala Run | Timed jumps reached the finish with scored tokens. Omitting input led to a collision in simulation. |
| Ancient Discovery | Small brush revealed three replicas with a full carefulness score in simulation. Timeout exercised separately. |
| Stone Builder | Repeated aligned placements completed a tower, and a missed placement produced a failure in simulation. |

## Verification limits

The suite checks lifecycle and offline loading for every game, plus the particular game paths above. It does not exhaustively cover every win, failure or control combination across three difficulty levels. Android and iOS hardware performance, Safari and Firefox behavior, native install flows, physical vibration, listening tests, Windows launcher execution and live venue usage remain unverified. The managed Chromium browser blocked direct navigation to local files by policy. The single-file test used an isolated document with no network and avoided changing that policy.

An additional mobile home load measured 418,839 transferred bytes after 500 ms using Chromium Resource Timing, including the document and observed resources. Frame rates were not measured on a budget phone.
