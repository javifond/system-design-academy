# Changelog

Newest version first. Each entry has one tag and, unless the tag is `core-only`, a migration step a project applies after replacing `.agents/kit/`.

| Tag | What a project must do |
| --- | --- |
| `core-only` | Nothing beyond replacing `.agents/kit/` |
| `profile` | Edit `.agents/PROFILE.md` as the step says |
| `config` | Edit `.agents/kit.config.json` as the step says; its `schema` number rises |
| `register` | Rewrite invariant files as the step says; their `schema` number rises |
| `harness` | Patch or re-implement the governance check; the spec version rises |
| `overlay` | Rename or move sections in `.agents/overlays/` |

## 0.1.0 (unreleased)

- `core-only` First version. Spec version 1, register schema 1, config schema 1.

A version is released by its first commit in the kit's history. Changes made before that carry no entry of their own.
