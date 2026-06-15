# Codex Project Instructions

This repository is a static HTML5 Canvas tennis game.

## Git Checkpoint Rule

For substantial implementation work in this repository, Codex should create a Git checkpoint after the change is complete.

A substantial change includes:

- Gameplay logic changes.
- UI or screen-flow changes.
- Asset pipeline changes.
- Adding, replacing, or restructuring character, court, UI, VFX, or cut-in assets.
- Refactoring module architecture.

Checkpoint workflow:

1. Inspect `git status --short`.
2. Run relevant validation, usually:
   - `node --check src/main.js`
   - `node --check src/game/assets.js`
   - `node --check src/game/model.js`
   - `node --check src/game/render.js`
3. Stage related files only, unless the whole project change is intentional.
4. Commit with a concise message describing the completed change.
5. Push the current branch to `origin`.
6. Tell the user the commit hash and whether push succeeded.

Do not auto-commit:

- Pure discussion or planning.
- Failed or incomplete implementation.
- Temporary debugging output.
- User changes that are unrelated to the requested task.
- When the user explicitly asks not to commit or push.

If the change is tiny, such as a one-line copy or style tweak, it can be left uncommitted unless the user asks for a checkpoint.
