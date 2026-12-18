# My-AI-best-practice

Skills and working rules for AI coding agents (Claude Code, Codex and others), grouped by what they are for. Each folder under `skills/` stands on its own; take only what you need.

| Folder | What it is for |
|---|---|
| [`skills/agent-workflow/`](skills/agent-workflow/) | Running software projects with agents across many sessions: the working agreement (`AGENTS.md`), the durable-file format (`DURABLE_FILES.md`), and the skills for kickoff, GitHub setup, milestone acceptance guides and delegation between agents. See its README to install. |
| [`skills/presentation/`](skills/presentation/) | `editable-pptx-workflow`: build an editable 16:9 PPTX as a placeholder deck with marked frames, then integrate generated images by frame ID |
| [`skills/research/`](skills/research/) | `research-proposal`: turn a materials-chemistry research goal into a literature-grounded NSDB proposal (Need, Solution, Differentiation, Benefit) with PubChem-verified chemicals, a procedure and a safety section |

The presentation and research skills are independent of the agent workflow. Install a skill by linking its folder (the one holding `SKILL.md`) into your agent's skills directory, for example `ln -s <this repo>/skills/research/research-proposal ~/.claude/skills/`.

## License

MIT. See `LICENSE`.
