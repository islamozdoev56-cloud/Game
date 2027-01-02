# Benchmark: Astra 6.3 vs ChatGPT — Echo of the Last Light

## Purpose
Implement the same isolated gameplay feature on this branch and compare the resulting code and browser-test evidence. This is a benchmark task, not permission to merge into gh-pages or main.

## Starting point
- Repository: islamozdoev56-cloud/Game
- Base commit: ba852e5a0707a913067af652eecbaf97ecd90c1f
- Branch: benchmark/astra-6-3
- Game: Phaser 3, JavaScript, browser build, Playwright tests.

## Task: add a distinct elite enemy, the Shadow Hunter
Create a new enemy archetype for the first region. It must feel and behave differently from existing melee, brute, and hexer enemies.

### Required gameplay
1. The Shadow Hunter periodically marks the hero's current position with a clearly visible warning.
2. After a short, readable wind-up (roughly 0.45–0.75 seconds), it performs a fast dash toward the marked position.
3. The dash must travel toward the locked target, not continuously home in on the hero. A player who moves away during the warning should be able to dodge it.
4. If the dash hits the player, apply damage through the existing damage/invulnerability system; do not apply repeated damage every frame.
5. Add a cooldown and sensible movement/attack state handling so the enemy does not become stuck or attack continuously.
6. Clean up warning/dash effects when the enemy dies, the encounter ends, or the scene shuts down.
7. Make the archetype spawn naturally in the first region without replacing the existing enemy types or breaking existing encounters.
8. Keep mobile controls and the current HUD usable. No paid services, new dependencies, or external assets.

### Required tests
Add Playwright coverage proving:
- The warning appears before the dash.
- The dash direction is locked to the target position at cast time.
- Moving away during the warning avoids the attack.
- A player hit takes damage only once per dash.
- Death/cleanup removes active telegraph effects.

Run the full existing browser test suite and report exact pass/fail counts. Fix regressions introduced by the feature.

## Constraints
- Do not modify main or gh-pages.
- Do not merge or open a production PR.
- Do not claim a test passed unless the browser test runner actually passed it.
- Keep the implementation focused; avoid unrelated refactors.
- Record the commit SHA and workflow run URLs in your final report.

## Scoring rubric (100 points)
- Correct gameplay and dodgeability: 30
- Readable telegraph and feedback: 15
- Robust state/cooldown/damage handling: 15
- Cleanup and lifecycle safety: 10
- Automated tests and honest CI evidence: 20
- Maintainability and minimal scope: 10

## Baseline status at benchmark creation
The shared starting commit's GitHub Pages deployment completed successfully, but its Validate workflow is failing before the benchmark task is attempted. The failure is in the pre-existing hexer test (`hexer warns along its target line before launching a dodgeable projectile`), whose `aimDot` assertion is unstable. Both implementations must report this baseline failure and may fix it only with a real, deterministic assertion; do not delete or skip the test. The benchmark score should distinguish baseline repair from new Shadow Hunter functionality.
