---
name: github-repo-setup
description: Prepare one of the owner's GitHub repos for the GitHub coordination flow in DURABLE_FILES.md, covering coordination labels, milestones, issue and PR templates, a private auto-maintained board, and the SPEC line. Use when a new repo starts, or when an older repo without this setup is resumed.
---

# Set up a repo for GitHub coordination

The flow itself is defined in `DURABLE_FILES.md` (GitHub coordination): one issue, branch, and Draft PR per feature; `writer:*` / `needs-owner` / `blocked` labels; checkpoint = commit plus push; GitHub derives the board. This skill does the one-time setup so an agent can follow that flow in the repo. Treat the setup as one small maintenance feature with its own issue and PR.

## Before you start

- The repo has SPEC.md, PLAN.md, and STATUS.md (AGENTS.md §3). If not, write them first.
- `gh auth status` shows a login with access to the repo, and with the `project` scope for the board (`gh auth refresh -s project`). A GitHub App cannot write a personal-owner Project, so the board always uses the owner's login. If the repo uses a bot identity for agent writes (SPEC Constraints), use it for everything else.
- Check open PRs and STATUS for an active writer. Do not edit files another writer has in flight; the setup touches only `.github/` templates, one SPEC Constraints line, and one PLAN line.

## Steps

1. In a clean worktree on a new branch from `main`, run `node <this skill's directory>/setup.mjs --dry-run`, then without `--dry-run`. It is safe to re-run. It:
   - creates the coordination labels (`writer:<agent>` for each agent in `--agents`, default `claude,codex`; `needs-owner`; `blocked`);
   - writes `.github/ISSUE_TEMPLATE/feature.md` and `.github/pull_request_template.md` if absent (existing ones are left unchanged; reconcile by hand);
   - copies the owner's private template board, if one titled `Board template (do not delete)` exists, to `<repo> progress` and links it to the repo. The copy brings the Status options, the views, and every built-in workflow except auto-add. Without the template, it builds the board from scratch: Status Todo / In progress / Done and the views Board, Needs owner, Milestones and All;
   - prints the board URL and the owner's checklist: one switch (Auto-add) with the template, four steps without it.
   After the first board is set up by hand, the owner can copy it as `Board template (do not delete)` so later repos need only the one switch.
2. Create native milestones for the open milestones in PLAN: `gh api repos/<owner>/<repo>/milestones -X POST --raw-field 'title=<ID> <name>' --raw-field 'description=<one line>'`.
3. Create the setup issue (Feature template, your writer label) and open the Draft PR with `Closes #<issue>`. The commit contains:
   - the two templates;
   - in SPEC Constraints: "GitHub: coordinate per DURABLE_FILES.md (GitHub coordination); agent writes use <the bot and its helper, or the owner's account>; the private board is <URL>, maintained by built-in workflows";
   - a PLAN line for the setup feature, and the STATUS update.
   Repos keep no AGENTS.md or CLAUDE.md (AGENTS.md §0).
4. Ask the owner to turn on Auto-add in the board's Workflows page (repository, filter `is:issue`). There is no API for it. Issues created before that are not added; edit them once, or add them as a repair.
5. Verify live: edit the setup issue and confirm it appears on the board as In progress (its PR is linked). After the merge, confirm it moves to Done.
6. Register work in flight: give each open feature an issue (Feature template) and add `Closes #<n>` to its PR when its writer next touches it. Closed history needs no retrospective issues.
7. CI: `setup.mjs` does not write a workflow, since the steps depend on the stack. If the repo has CI, compare it with `templates/ci.yml` and `DURABLE_FILES.md` (CI and Actions minutes); bring its triggers, job conditions, `concurrency` and `timeout-minutes` into line, keeping the repo's own steps. Do this in its own small maintenance PR, and record any deliberate deviation in SPEC Constraints. A repo without CI gets it in its next feature, built from the template.

Merge the setup PR under the repo's normal gates. Per AGENTS.md §5.4 it is documentation and configuration, so CI plus your own check suffice unless the repo's gates say otherwise.

## Do not

- Add custom Project fields, sync stamps, or per-checkpoint board edits. The board must stay derived from issues, PRs, labels, and milestones.
- Make the board public, or touch other Projects. Never delete or rename the template board; change it only on purpose, since every new board copies it.
- Where the repo uses a bot, use the owner's login for anything but the board's setup and repair.
