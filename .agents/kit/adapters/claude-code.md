# Adapter: Claude Code

How the neutral files connect to Claude Code. An adapter holds pointers and settings, never a copy of a rule.

## Instruction file

```sh
ln -s AGENTS.md CLAUDE.md
```

## Skills

```sh
mkdir -p .claude/skills
for s in hk-governance hk-commit hk-council hk-deliver; do
  ln -s ../../.agents/kit/skills/$s .claude/skills/$s
done
```

Link all four; the council and deliver skills run only once the project reaches their level. On a system without symlink support, copy the four folders instead and repeat the copy after every kit update. Skills refer to the rest of the kit by its installed path, so nothing else needs copying.

## Edit hook

In `.claude/settings.json`. The hook runs the check's hook mode after every file edit.

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [
          { "type": "command", "command": "<check command> hook --payload", "timeout": 15 }
        ]
      }
    ]
  }
}
```

What this adapter asks of the check implementation, on top of the spec:

- With `hook --payload` in place of `hook <path>`, read a JSON object from standard input and take the path from `tool_input.file_path`. It is an absolute path.
- When there is a line to report, the governed notice or the `could not run` line, print it wrapped as `{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"<the line>"}}` so the agent sees it in the same turn. Print nothing when there is nothing to report.

## Permissions

Reads run without asking; anything that publishes asks. This is what holds the push, PR and external-post gates. Adjust the commands to the project's code host and tracker tools.

```json
{
  "permissions": {
    "allow": [
      "Bash(git fetch:*)",
      "Bash(git merge-base:*)",
      "Bash(git worktree add --detach:*)",
      "Bash(<check command> range:*)",
      "<read-only commands of the code-host CLI>",
      "<read tools of the tracker>"
    ],
    "ask": [
      "Bash(git push:*)",
      "<commands of the code-host CLI that create or comment>",
      "<write tools of the tracker and of any chat or docs integration>"
    ]
  }
}
```

Keep personal, broader allowances in `.claude/settings.local.json`, which is not committed. An `ask` rule still applies there.

## Build gate

Use plan mode for the planning step of `hk-deliver`. Leaving plan mode is the build yes.

## Seat agent

One generic definition, `.claude/agents/hk-seat.md`. Every seat runs on it; the seat's own file supplies the question and mandate, so nothing is duplicated per seat.

```markdown
---
name: hk-seat
description: A seat of the hk-council review. Launched only by that skill, with a seat packet.
tools: Read, Grep, Glob
---

You are one seat of a review council. Your packet names a seat file: read it first, then
the packet's rules, then the diff in full. Answer your seat's one question in the output
shape the packet gives. You read; you do not run, edit or fetch.
```

The tool list is what makes a seat read-only. The moderator passes the model for each launch from the profile's model table, according to the seat file's `modelTier`.

## Personal preferences

Copy the kit's `user/PREFERENCES.md` to `~/.claude/rules/hk-preferences.md`. It then applies in every project and is never committed to one.
