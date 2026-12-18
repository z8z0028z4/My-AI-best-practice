# Skills

A working agreement and a set of agent skills for running software projects with coding agents (Claude Code, Codex and others) across many sessions.

The core idea: every repo keeps three **durable files** (SPEC.md, PLAN.md, STATUS.md). Any new session reads them and continues where the last one stopped, without the old conversation. Work is delivered as **features** (one PR each, verified and merged by agents) and **milestones** (3–4 features the owner accepts by following an illustrated guide).

| Path | What it is |
|---|---|
| `AGENTS.md` | The working agreement every agent loads: communication, decisions, verification, delegation, when to ask the owner, Git and delivery |
| `DURABLE_FILES.md` | Format of SPEC.md, PLAN.md and STATUS.md, the cold-read check, records, GitHub coordination, CI cost rules |
| `SETUP.md` | How to install the agreement and skills |
| `skills/` | Skills that go with the agreement (below) |

## Skills

| Skill | Purpose |
|---|---|
| `repo-kickoff` | From an idea to a running loop: goals, repo map (roadmap of milestones and features), durable files, board, roadmap issues, first feature |
| `github-repo-setup` | Prepare a repo for GitHub coordination: labels, milestones, issue and PR templates, a private auto-maintained Project board, CI template |
| `acceptance-guide` | Illustrated acceptance guide for a milestone PR: scripted, annotated screenshots in one fixed format |
| `delegate-codex` | Hand a scoped task to the Codex CLI in its sandbox and verify the result |
| `delegate-claude` | Hand a scoped task to the Claude Code CLI and verify the result |
| `editable-pptx-workflow` | Build an editable 16:9 PPTX: placeholder deck with marked frames, then generated images integrated by frame ID |
| `llm-wiki` | Build a local, LLM-summarized wiki over a folder of mixed documents: Markdown conversion, tagged summaries from a local model, a deterministic index, zero-write queries |
| `research-proposal` | Turn a materials-chemistry research goal into a literature-grounded NSDB proposal (Need, Solution, Differentiation, Benefit), with PubChem-verified chemicals, a procedure and a safety section |

## Adapting it

- The agreement calls the person the agents work for "the owner". Set the owner's language in `AGENTS.md` §1.1.
- Repo-specific facts (a bot identity, deploy rules, tooling) go in each repo's SPEC Constraints, not in `AGENTS.md`.
- Version numbers and dates in the skills record what was measured; re-check them on your own setup.

## License

MIT. See `LICENSE`.
