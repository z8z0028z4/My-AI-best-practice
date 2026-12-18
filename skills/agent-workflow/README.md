# Agent workflow

A working agreement and the skills that go with it, for running software projects with coding agents (Claude Code, Codex and others) across many sessions.

The core idea: every repo keeps three **durable files** (SPEC.md, PLAN.md, STATUS.md). Any new session reads them and continues where the last one stopped, without the old conversation. Work is delivered as **features** (one PR each, verified and merged by agents) and **milestones** (3–4 features the owner accepts by following an illustrated guide).

| Path | What it is |
|---|---|
| `AGENTS.md` | The working agreement every agent loads: communication, decisions, verification, delegation, when to ask the owner, Git and delivery |
| `DURABLE_FILES.md` | Format of SPEC.md, PLAN.md and STATUS.md, the cold-read check, records, GitHub coordination, CI cost rules |
| `repo-kickoff/` | From an idea to a running loop: goals, repo map (roadmap of milestones and features), durable files, board, roadmap issues, first feature |
| `github-repo-setup/` | Prepare a repo for GitHub coordination: labels, milestones, issue and PR templates, a private auto-maintained Project board, CI template |
| `acceptance-guide/` | Illustrated acceptance guide for a milestone PR: scripted, annotated screenshots in one fixed format |
| `delegate-codex/` | Hand a scoped task to the Codex CLI in its sandbox and verify the result |
| `delegate-claude/` | Hand a scoped task to the Claude Code CLI and verify the result |

The skills refer to `AGENTS.md` and `DURABLE_FILES.md` by section, so install them together.

## Install

1. Clone this repo somewhere stable, for example `~/skills-repo`.
2. Load `AGENTS.md` in every agent:
   - Claude Code: add `@~/skills-repo/skills/agent-workflow/AGENTS.md` to `~/.claude/CLAUDE.md`.
   - Codex: link it as `~/.codex/AGENTS.md` (`ln -s ~/skills-repo/skills/agent-workflow/AGENTS.md ~/.codex/AGENTS.md`).
3. Link the skills into each agent's skills directory, for example `ln -s ~/skills-repo/skills/agent-workflow/repo-kickoff ~/.claude/skills/` and the same under `~/.codex/skills/`. Do not give an agent the skill that delegates to itself (`delegate-claude` is for Codex, `delegate-codex` for Claude Code).
4. Set the owner's language in `AGENTS.md` §1.1.

## Adapting it

- The agreement calls the person the agents work for "the owner".
- Repo-specific facts (a bot identity, deploy rules, tooling) go in each repo's SPEC Constraints, not in `AGENTS.md`.
- Version numbers and dates in the skills record what was measured; re-check them on your own setup.

## Delegation: principles and pitfalls

The `delegate-*` skills let one agent hand a scoped task to another agent's CLI. Exact flags change with every CLI release, so this section states the principles; each skill holds the command shapes that were tested, and the tool's own docs hold the current ones.

### Principles

- **Delegate only separable work.** A review, a broad exploration, or a write task with a written plan and checks. Small or tightly coupled edits are quicker to do yourself (AGENTS.md §6.1).
- **Every delegate runs in a sandbox.** Read-only for reviews and exploration. For a write task, writable only inside its own git worktree, with `.git` read-only so it cannot commit, push or switch branches.
- **Network off by default.** A delegate can read whatever the account can read, including keys and tokens; with no network, a misled delegate cannot send them anywhere. Turn network on only for one write run that must install packages or run network tests, and never for a review of private code.
- **No permission prompts inside a delegate.** Set it so it cannot ask to leave its sandbox; nobody is watching to answer.
- **Never use bypass flags** (`--dangerously-*` and similar), and never switch tools to get past a refusal (AGENTS.md §7.4).
- **Verify, don't trust the summary.** Read the hand-off, the diff and the real output of the checks; compare what changed on disk before and after a run when the delegate has no OS sandbox (`delegate-claude` ships `fingerprint.py` for this). The calling agent commits, not the delegate.
- **Deny the dangerous calls at the caller too.** Add deny rules in your own agent's settings for the delegate CLI's bypass flags, so a misled caller cannot start an unsandboxed run.

### Pitfalls worth a reminder

- **Your own sandbox can block the delegate.** When the calling agent's shell is itself sandboxed (as in Claude Code), the delegate CLI may be unable to reach its API or write its state directory and fail or hang. The usual fix is to exempt exactly that CLI command from the caller's sandbox, so the delegate's own sandbox takes over. Keep the exemption narrow: a command prefix, a pipe or a redirection can make it stop matching.
- **The OS may stop sandboxes from starting.** Some Linux distributions restrict the user namespaces that bubblewrap-style sandboxes need; the symptom is a sandbox error and no command run. Treat that run as failed, fix the host (usually an AppArmor profile, set by an admin), and re-check. Do not run the delegate without its sandbox instead.
- **A missing dependency can turn a sandbox off silently.** Some tools fall back to running unsandboxed with only a warning. Check once on each new host that a write outside the allowed folder is really refused and a network call really fails.
- **A delegate waiting for stdin looks like a hang.** Run it with no open input, or as the skill describes.
- **"Resume" may drop your settings.** Some CLIs resume a session without its sandbox and approval settings. Prefer a fresh run with the earlier hand-off in the brief.
- **Re-check after updates.** CLIs update themselves. After a version change, repeat the quick checks (writes refused, network refused, the header shows the mode you asked for) before relying on the sandbox again.
