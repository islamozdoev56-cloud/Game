# Benchmark: Astra 6.3 vs ChatGPT — Echo of the Last Light

## Purpose
Implement the same isolated gameplay feature on this branch and compare the resulting code and browser-test evidence. This is a benchmark task, not permission to merge into gh-pages or main.

## Starting point
- Repository: islamozdoev56-cloud/Game
- Base commit: ba852e5a0707a913067af652eecbaf97ecd90c1f
- Branches: benchmark/astra-6-3 and benchmark/chatgpt-gpt6
- Game: Phaser 3, JavaScript, browser build, Playwright tests.

## Task: add a distinct elite enemy, the Shadow Hunter
Create a new enemy archetype for the first region. It must feel and behave differently from existing melee, brute, and hexer enemies.

### Required gameplay
1. The Shadow Hunter periodically marks the hero's current position with a clearly visible warning.
2. After a readable wind-up (roughly 0.45–0.75 seconds), it performs a fast dash toward the marked position.
3. The dash travels toward the locked target, not continuously homing in. A player moving away during the warning can dodge it.
4. A hit applies damage through the existing damage/invulnerability system, at most once per dash.
5. Add cooldown and robust movement/attack state handling.
6. Clean up warning/dash effects when the enemy dies, the encounter ends, or the scene shuts down.
7. Spawn it naturally in the first region without replacing existing enemy types or breaking encounters.
8. Keep mobile controls and HUD usable. No paid services, new dependencies, or external assets.

### Required tests
Add Playwright tests proving warning-before-dash, locked target direction, dodge success, at-most-once damage, and effect cleanup. Run the full suite and report exact pass/fail counts.

## Constraints
- Do not modify main or gh-pages.
- Do not merge or open a production PR.
- Do not claim tests passed unless the browser runner passed them.
- Keep the implementation focused; avoid unrelated refactors.
- Record commit SHA and workflow run URLs.

## Scoring rubric (100 points)
- Correct gameplay and dodgeability: 30
- Readable telegraph and feedback: 15
- Robust state/cooldown/damage handling: 15
- Cleanup and lifecycle safety: 10
- Automated tests and honest CI evidence: 20
- Maintainability and minimal scope: 10

## Baseline status at benchmark creation
The shared starting commit's GitHub Pages deployment completed successfully, but its Validate workflow is failing before the benchmark task is attempted. The failure is in the pre-existing hexer test (`hexer warns along its target line before launching a dodgeable projectile`), whose `aimDot` assertion is unstable. Both implementations must report this baseline failure and may fix it only with a real, deterministic assertion; do not delete or skip the test. The benchmark score should distinguish baseline repair from new Shadow Hunter functionality.
