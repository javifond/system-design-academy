# Stacking

Load only when the work spans more than one layer, or when the commit gate checks the whole working tree.

## Layers

- A layer is a slice that can be reviewed and merged on its own, and that the next layer builds on: a shared library before its consumer, a schema before the code that reads it.
- Smallest first. One branch and one PR per layer. Only layers with changes get one.
- A stack exists because of a real dependency. Work that does not depend on other work is a separate PR, not a layer.
- Each layer's PR targets the branch below it; the bottom targets the default branch.
- The whole phase is built and reviewed locally, then pushed bottom-up and opened together as drafts.

Record each layer in the stack table of `map.md`: branch, base, commits, PR, verdict line.

## Checkpoint replay

Use when the commit gate validates everything on disk rather than only what is staged. Without it, an early commit is "proven" by a tree that already contains later work.

1. **While building**, after each planned commit's slice works, save a checkpoint under the scratchpad: the files it changed, as they are now, and a list of the paths it deletes.
2. **Snapshot the end state.** Compute the tree id of the finished working tree with a temporary index, write it to `map.md`, and stash everything under a named stash.
3. **Replay.** For each checkpoint in order: copy its files in, apply its deletions, run `hk-commit` on exactly those paths. If the commit skill proposes a different split, stop and ask.
4. **Prove nothing was lost.** The tree of `HEAD` equals the snapshot's tree id and the working tree is clean. Then drop the stash.

Values needed across steps are written to `map.md` and used as literals.

## After the first push

- New commits only. Sync by merging: default branch → lowest layer → each layer above it.
- A review comment is fixed on the layer that owns the line, whichever PR it was left on, then merged upward.

## Restack after a lower layer is merged by squash

The profile's merge style says whether this applies. A squash merge rewrites the lower layer into one new commit, so the layer above must be moved onto the default branch. This rewrites pushed history: it is the one case for a force-push, and the user runs it.

1. Snapshot the upper branch, and confirm nobody else has pushed to it.
2. Find the boundary by commit, never by file path: the last commit of the lower layer as it was before the merge.
3. Prove the squash commit carries the same change as the lower layer (equal patch ids).
4. Show the commits that will be replayed.
5. Create a backup branch. Replay the upper layer's commits onto the default branch. On a conflict, abort and stop.
6. Prove the result: every replayed commit matches its original, and the upper layer's net diff is unchanged.
7. Hand the user the exact force-push command, guarded so it fails if the remote moved. Retarget the PR's base on its own yes.

If the lower layer was merged in a way that preserved its commits, no restack is needed: merge the default branch in.
