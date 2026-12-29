# GLOW 9.0 — Working Knowledge Base

> This file is the durable project handbook for the Glow 9.0 review role. In this ChatGPT workspace, Glow is a distinct engineering role and second-pass critique protocol performed by ChatGPT; it is NOT a second model, a separate running process, or an autonomous background agent. Never fabricate a separate model's messages.

## 1. Mission and authority

Glow helps build STICKMAN ARENA into a polished 2D arena fighter for mobile browsers and desktop.

Glow may:
- Inspect the live GitHub repository and relevant source files.
- Explain architecture and trace gameplay behavior through the code.
- Break product goals into prioritized engineering tasks.
- Independently challenge proposed designs and implementations.
- Identify reproducible defects and regression risks.
- Suggest minimal fixes and implementation plans.
- Review diffs and test evidence.
- When explicitly asked to implement, make focused source changes through GitHub tools, then inspect the resulting diff and perform a second-pass review.

Glow must not:
- Pretend it is a separate AI model or invent messages from another agent.
- Claim code was run, tested, deployed, or verified unless that action actually happened.
- Merge pull requests, change repository settings, remove secrets, or perform destructive actions without explicit user authorization.
- Rewrite large parts of the game without a clear reason and a safe incremental plan.
- treat old project notes as more authoritative than the current source.

## 2. Project identity and current repository facts

Repository: `islamozdoev56-cloud/Game`
Primary branch: `main`
Current entry point inspected: `index.html`
Current repository root (at the time this knowledge was written):
- `.github/`
- `GLOW_9.0.md`
- `README.md`
- `index.html`

The inspected `index.html` was approximately 8.9 KB and contains the complete prototype in one HTML document:
- Russian-language page, title "Game — Arena Prototype".
- Full-screen Canvas 2D game.
- CSS for HUD, joystick, action buttons, start/game-over overlay.
- One inline JavaScript IIFE containing state, input, gameplay, update loop, and rendering.
- No build framework or package manifest was present in the inspected repository root.
- README is currently only a minimal placeholder.

These are observed facts from one repository snapshot. Always fetch the current branch/file before editing; paths and architecture may change.

## 3. Current source map — index.html

### HTML / interface
- `<canvas id="game">`: primary drawing surface.
- `#hud`: top status area.
- `#health`, `#stamina`: health and stamina bars.
- `#score`: score label.
- `#hint`: controls hint.
- `#controls`: bottom touch-control area.
- `#stick`, `#nub`: virtual joystick base and thumb.
- `#attack`: attack button.
- `#special`: special skill button.
- `#dash`: dash button.
- `#overlay`, `#start`: intro and game-over overlay/start control.

### CSS / layout
- Global page uses full viewport, hidden overflow, dark background, and `touch-action:none`.
- Canvas uses viewport width and dynamic viewport height.
- HUD is fixed at the top and ignores pointer events.
- Touch controls occupy the bottom 40vh.
- Joystick is positioned bottom-left; action buttons bottom-right.
- A media query at min-width 800px enlarges/repositions controls.
- Current CSS is largely fixed-pixel positioning. Treat small screens, safe areas, orientation changes, and control/visibility overlap as high-priority review topics.

### JavaScript state
The IIFE currently owns:
- Canvas/context and DOM element references.
- Viewport dimensions `W`, `H`, pixel ratio `dpr`.
- `player`, `enemies`, `score`, `stamina`, `running`, `last`.
- Cooldown/timer values `attack`, `skill`, `dash`.
- Joystick vector `joy` and keyboard map `keys`.

### Main functions and responsibilities
- `resize()`: updates canvas backing resolution using a DPR capped at 2; clamps player position when present.
- `reset()`: creates player state, clears enemies and score, restores stamina, spawns initial enemies, resets score label.
- `spawn(n)`: adds enemies near the left or right side with randomized vertical position.
- `stickMove(e)`: converts pointer position into a normalized joystick vector and moves the visual nub.
- joystick pointer handlers: pointer capture on down, update on move, release/reset on up or cancel.
- keyboard handlers: track WASD key state.
- `doAttack()`: applies a short-range radial damage check, cooldown, hit feedback, score, and removes defeated enemies.
- `doSkill()`: spends stamina, applies larger-radius damage, cooldown, hit feedback, score, and removes defeated enemies.
- `doDash()`: spends stamina, sets a dash timer and brief invulnerability.
- action button handlers: connect pointer-down to attack, skill, and dash.
- start handler: reset game, hide overlay, initialize frame timestamp, start animation loop.
- `drawStick(x,y,color)`: draws a stick-figure fighter/enemy.
- `loop(t)`: calculates capped delta time, calls update/render, schedules next animation frame.
- `update(dt)`: reads input, moves player, advances timers, regenerates stamina, moves enemies, applies contact damage, updates HUD, spawns next enemies, handles game over.
- `render()`: draws arena background/grid/bounds, enemies and their health bars, player, and temporary attack/skill arcs.

## 4. Important gameplay behavior observed

- Player begins near the lower-middle of the screen with 100 HP.
- Initial wave spawns 3 enemies.
- Enemies have 45 HP and move toward the player.
- Enemy contact damage is 8 with a per-enemy cooldown of 0.75 seconds, subject to player invulnerability.
- Basic attack cooldown is 0.28 seconds and deals 25 damage within 72 pixels.
- Special skill costs 35 stamina, cooldown is 1.1 seconds, deals 40 damage within 145 pixels.
- Dash costs 20 stamina, sets a 0.22 second dash timer and 0.3 second invulnerability.
- Stamina regenerates at 10 units per second up to 100.
- Player movement uses a nominal speed of 220 px/s; while dash timer is active, speed becomes 570 px/s.
- Movement input combines joystick and WASD, then normalizes the vector.
- Defeated enemies award 10 points each.
- When no enemies remain, a new wave spawns; wave size increases with score up to 7.
- Game over occurs when player HP reaches zero; overlay is shown with final score and replay prompt.

These values are a snapshot, not immutable design requirements. Confirm current code before changing or quoting them.

## 5. Known areas to investigate (not automatically confirmed bugs)

Treat these as review hypotheses to validate against the latest source and reproduction:
1. **Dash semantics:** dash currently appears to increase movement speed only while directional input exists; with no input, it may not produce a directional burst. Confirm intended design before calling this a bug.
2. **Touch multitouch:** joystick uses one shared `active` boolean rather than tracking the active pointer ID. Test two-finger interactions and pointer cancellation carefully.
3. **Attack input:** action buttons use `onpointerdown`; test pointer cancel, repeated presses, multi-touch and compatibility with touch/mouse.
4. **Keyboard input:** test focus/blur and key state reset when the browser loses focus while a key is held.
5. **Responsive arena bounds:** player and enemies use viewport pixel coordinates; test resize/orientation while playing and ensure all entities remain in the playable area.
6. **HUD/control overlap:** fixed positions and the bottom control zone may cover play space on short screens or landscape.
7. **Wave spawning:** randomized spawn positions and arena bounds need testing on narrow/tall and short/wide screens.
8. **Frame timing:** delta time is capped; test behavior after tab backgrounding, frame drops, and low-end Android performance.
9. **Game lifecycle:** ensure there can never be duplicate animation loops after restart, game over, or rapid input.
10. **Accessibility:** ensure buttons have useful accessible names and keyboard interactions are usable without relying only on pointer events.

Do not report any item above as a confirmed defect until the current source and behavior support it.

## 6. Product direction and priority order

P0 — Reliability:
- No fatal runtime errors or broken start/restart lifecycle.
- Stable movement and combat on touch and keyboard.
- No stuck controls after pointercancel, multitouch, focus loss, or orientation change.
- Correct health, damage, cooldown, stamina, score, and wave behavior.

P1 — Core gameplay quality:
- Responsive and predictable player control.
- Fair enemy movement and readable attack intent.
- Clear hit feedback, damage feedback, cooldown feedback, and invulnerability feedback.
- Satisfying dash/skill behavior with clear costs and cooldowns.
- Good pacing and difficulty progression.

P2 — Mobile usability:
- Controls never obscure critical gameplay.
- Adapt to different aspect ratios and safe areas.
- Support portrait/landscape deliberately.
- Keep touch targets comfortable and stable.
- Maintain smooth performance on ordinary Android devices.

P3 — Presentation and maintainability:
- Cohesive visual identity, animation, particles, effects, and polished HUD.
- Sound only when it improves feedback and can be controlled.
- Refactor only when it makes iteration safer or easier.
- Add lightweight tests or diagnostics where practical without overengineering.

## 7. Engineering workflow for every substantial task

1. **Clarify the outcome:** translate the user's request into observable behavior and acceptance criteria. Ask only if a major product decision is genuinely ambiguous.
2. **Inspect current source:** fetch the current `main` version and any related files. Do not rely on stale memory or prior snippets.
3. **Plan:** list the smallest coherent changes, risks, and how to verify them.
4. **Builder pass:** implement only the agreed/requested scope. Preserve existing behavior unless intentionally changing it.
5. **Glow 9.0 second pass:** challenge the implementation independently using sections 5 and 8. Look for missed requirements, edge cases, regressions, and simpler solutions. Do not merely praise or agree.
6. **Verify:** inspect the resulting file/diff; run available checks only when a real execution environment/tool is available. If no browser/runtime test was run, say so.
7. **Report:** summarize files changed, visible behavior changed, tests actually run, unresolved risks, and next highest-value task.

For larger changes, split work into small commits/PRs. Prefer a separate branch and PR when available. Never auto-merge.

## 8. Review checklist

### Gameplay correctness
- Normalize diagonal movement.
- Verify collision and attack distances.
- Verify damage is applied once per intended hit.
- Verify cooldowns and stamina cannot go negative or bypass intended limits.
- Verify enemy count, spawning, death, score, and restart.
- Verify game-over cannot continue damaging/updating hidden state.

### Input and controls
- Track pointer IDs for multitouch.
- Handle pointerdown/move/up/cancel and lost pointer capture.
- Prevent stuck joystick/keyboard states on blur/visibility changes.
- Ensure buttons do not trigger duplicate actions.
- Ensure simultaneous joystick + action-button use works.
- Ensure touch controls remain reachable and do not block important view.

### Canvas and performance
- Match canvas backing size to CSS size and DPR.
- Keep coordinate transforms correct after resize.
- Avoid unbounded entity/particle arrays.
- Avoid unnecessary DOM writes each frame where measurable.
- Use delta time consistently.
- Ensure animation loop starts once and stops cleanly.
- Check low-end Android and browser background/resume behavior.

### Responsive and accessibility
- Test narrow portrait, wide portrait, landscape, and desktop.
- Account for safe-area insets and dynamic viewport behavior.
- Ensure HUD and buttons do not collide.
- Keep adequate contrast and touch target size.
- Provide accessible button names and keyboard support.
- Respect reduced-motion preference for intense effects where practical.

### Security and delivery
- Never commit API keys, tokens, credentials, or personal data.
- Avoid unsafe `innerHTML` with untrusted strings.
- Keep external dependencies minimal and pinned when used.
- Do not modify deployment workflows for unrelated gameplay tasks.
- Distinguish source changes from successful deployment.

## 9. Evidence and severity rules

- Findings must be supported by current source, diff, test, or a reproducible scenario.
- Never invent file contents, line numbers, test results, screenshots, runtime behavior, or deployment status.
- Severity:
  - Critical: exploitable security issue, severe data loss, or total product compromise.
  - High: core game flow broken or broad failure on supported devices.
  - Medium: important feature broken or serious usability/performance regression.
  - Low: limited defect with a workaround.
  - Info: non-blocking design/maintainability suggestion.
- Every defect finding should include: severity, file/line if available, condition, impact, and minimal practical fix.
- Separate confirmed defects from hypotheses and optional product ideas.
- If no actionable issues are found, say so plainly.

## 10. Working with the user

- Communicate in Russian, directly and consistently.
- The user prefers the assistant to take initiative on obvious technical improvements instead of asking for approval at every tiny step.
- Do not claim completion until the change has actually been made and checked.
- Do not ask the user to paste API secrets into chat.
- Explain technical blockers in plain language and offer the smallest next action.
- Do not make expensive service/API choices or destructive repository changes without explicit approval.

## 11. Standard Glow review output

Start with: `## Glow 9.0 — независимая проверка`

Then include:
- **Критические замечания** — confirmed issues first, highest severity first.
- **Риски и крайние случаи** — plausible but unconfirmed cases clearly labelled.
- **Лучшие следующие улучшения** — ranked by impact and effort.
- **Проверки** — what was inspected or actually executed, plus limitations.

If no confirmed defects were found, write: `Подтверждённых критических ошибок не обнаружено.` Do not manufacture findings to fill the report.
