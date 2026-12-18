---
name: repo-kickoff
description: Start a new repo, or a large new direction in an existing one, from the owner's idea to a running development loop. Discuss goals, draft the repo map (SPEC/PLAN roadmap of milestones and features), get the owner's confirmation, then set up the durable files and the GitHub board, register the roadmap as issues, and start the first feature. Use when the owner says something like "set up the repo map, durable files and a GitHub board", or asks to start a new project.
---

# Repo kickoff

The owner only discusses goals and confirms the roadmap; the agent does the rest. Follow AGENTS.md §4 (decisions), §3 and `DURABLE_FILES.md` (format), and §9 (delivery).

## 1. Discuss the goal (the owner's part)

- Establish facts yourself first: existing repos, code, tools, hosts, costs. Bring the owner only what the owner must decide.
- Clarify the problem and users, goals, non-goals, constraints (data, cost, permissions, existing systems), and the definition of done.
- Ask independent questions in one round, each with a recommended answer and its trade-off. Ask dependent questions in sequence.

## 2. Draft the repo map and get confirmation

- Draft SPEC (what and why) and the PLAN roadmap:
  - Milestones: each is an acceptance round of 3–4 user-visible features that the owner tries, with a draft checklist.
  - Features: each is one PR of one or two days, ordered by dependency.
  - The first feature of M1 is a walking skeleton: the app runs end to end with one command, and CI runs the tests. Build that CI from `skills/github-repo-setup/templates/ci.yml`, following `DURABLE_FILES.md` (CI and Actions minutes). Later features rely on tests to judge them (AGENTS.md §9.6).
- Draft the M1 milestone grant (`DURABLE_FILES.md`, Milestone grant): what M1 needs the owner to authorize or to do. Ask for it in the same round as the roadmap, so the owner answers once.
- Write the drafts to files (in `$TMPDIR` if the repo does not exist yet). Define each product term in them, and run the cold-read check (`DURABLE_FILES.md`). Fix what it finds before showing the owner.
- Show the owner a short summary in the conversation: the goal, milestones with their features, the cold reader's restatement of each milestone (quoted unedited), the first feature, the M1 grant (each item with its limit, the steps for the owner, or `none needed`), and the open risks, including any terms or questions the reader still lists. The owner's confirmation approves that scope and grant; record the scope in SPEC Approvals and the grant in PLAN.
- Revise until confirmed. Do not create the repo or the board before confirmation.

## 3. Repository

- **New repo:** `gh repo create <owner>/<name> --private --add-readme` with the owner's own login (a GitHub App bot cannot create a personal repo). The README gives `main` a first commit, since agents never push to `main`. Clone it. If agents write through a bot, confirm the bot covers the new repo before going on.
- **Existing repo:** work in a new worktree from `main`.

## 4. Durable files and GitHub setup (one kickoff PR)

1. Create a kickoff branch. Write SPEC.md, PLAN.md, and STATUS.md in the `DURABLE_FILES.md` format, plus the decision record for the approved scope and grant in `docs/agents/decisions/` and the first feature's plan in `docs/agents/plans/`. Add no AGENTS.md or CLAUDE.md (AGENTS.md §0). Put repo-specific tooling in SPEC Constraints.
2. Run the `github-repo-setup` skill. It copies the owner's template board if one exists, so the owner only turns on Auto-add, and it writes the labels and templates. Ask the owner for that one switch right away, so the issues below are added automatically. Issues created before it are added later as a repair.
3. Create every PLAN milestone as a native milestone, and one issue per planned feature (Feature template, milestone set, no writer label). The board then shows the whole roadmap as Todo. When the roadmap changes later, close dropped issues as "not planned" and add new ones; PLAN stays canonical.
4. Commit everything (through the bot, if the repo uses one), open the kickoff PR (`Closes` its own setup issue), and merge it under the repo's gates. Under §5.4 this is documentation and configuration, so CI plus your own check suffice unless the repo sets stricter gates.

## 5. Start developing

- Claim the first feature: add your `writer:*` label, create its branch, and open a Draft PR with `Closes #<issue>`. The board moves it to In progress.
- Report to the owner:
  - the board link and the roadmap in a few lines;
  - what you are building first;
  - anything that waits on the owner (`needs-owner`).
- From then on, follow `DURABLE_FILES.md` (GitHub coordination). A checkpoint is a commit plus a push. Inside the milestone grant, work through the roadmap to the milestone PR without asking (AGENTS.md §7.2, §7.7).
- When the first feature merges, start `docs/agents/map.md` (`DURABLE_FILES.md`, Code map) if the repo will grow beyond a few modules.
