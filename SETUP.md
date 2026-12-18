# Setup

## Install the agreement and skills

1. Clone this repo somewhere stable, for example `~/skills-repo`.
2. Load `AGENTS.md` in every agent:
   - Claude Code: add `@~/skills-repo/AGENTS.md` to `~/.claude/CLAUDE.md`.
   - Codex: link it as `~/.codex/AGENTS.md` (`ln -s ~/skills-repo/AGENTS.md ~/.codex/AGENTS.md`).
3. Link the skills you want into each agent's skills directory, for example `ln -s ~/skills-repo/skills/repo-kickoff ~/.claude/skills/` and the same under `~/.codex/skills/`. Do not give an agent the skill that delegates to itself (`delegate-claude` is for Codex, `delegate-codex` for Claude Code).
4. Set the owner's language in `AGENTS.md` §1.1.
