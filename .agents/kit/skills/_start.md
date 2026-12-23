# Start check

Every kit skill runs this before its first step.

1. **Profile.** Read `.agents/PROFILE.md`. If it is missing, stop and say the project has not adopted the kit.
2. **Version.** Compare the profile's `kit:` with `.agents/kit/VERSION`, as dotted integers.
   - Equal: continue.
   - `VERSION` is newer: read `.agents/kit/CHANGELOG.md` and take the entries for every version after the profile's, up to and including `VERSION`.
     - If all of them are tagged `core-only`, set `kit:` to `VERSION`, tell the user the profile changed and belongs in the same commit as the kit update, and continue.
     - Otherwise list each remaining entry with its migration step and stop. Apply a step only on the user's yes. When the user confirms all are applied, set `kit:` to `VERSION` and continue.
   - `VERSION` is older than the profile's: stop and say the kit copy was downgraded.
3. **Config.** Read `.agents/kit.config.json`. Take every number and pattern from it, never from memory. A key the skill needs that is missing is reported, not guessed.
4. **Overlay.** If `.agents/overlays/<skill>.md` exists, read it. Each section is named after one of the skill's extension points and applies at that point. A section that removes a step or relaxes a gate is ignored and reported to the user.

Done when the profile and config are loaded, `kit:` equals `VERSION`, and each overlay section is mapped to an extension point or reported.
