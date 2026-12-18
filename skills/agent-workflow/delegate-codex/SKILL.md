---
name: delegate-codex
description: Delegate a self-contained task to the local Codex CLI with `codex exec`, then verify the result. Use when AGENTS.md §6 calls for delegation and a second agent helps, such as parallel exploration, an independent review, or a write limited to its own set of paths. Requires the `codex` CLI on this host.
---

# Delegate to Codex

Tested with codex-cli 0.165.0 on Linux (2026-10-29); read-only and write runs re-measured from Claude Code with 0.167.2 (2026-11-12). On a new host, confirm with `codex sandbox` that read-only mode refuses writes and workspace-write mode writes only inside its working directory. If a flag is rejected, check `codex exec --help`.

## When to delegate

You decide, and need no approval from the owner for it (AGENTS.md §6.1). Judge by total cost: your time to write the brief and check the result, against doing the work yourself.

- Do it yourself when that is quicker: small or tightly coupled edits, a brief as long as the change, or work that depends on your conversation in ways a brief cannot carry.
- Delegate a write when it is separable and clearly larger than the brief plus the check: a module or feature with a written plan and checks that judge it. Point to the plan file; it is most of the brief.
- Delegate a review when you chose one under AGENTS.md §5.4. You cannot review your own change. A delegate being available is no reason to review more.
- Delegate exploration when it is broad and you do not need its raw output in your own context.

Delegated work stays out of your context and saves your own tool's quota; that counts in its favor when the choice is close.

Every run has a fixed cost: you write the brief, Codex reloads its own instructions (measured runs used 17k input tokens for a one-word reply, 12k of them cached, and 57k for two commands, 50k cached), and you verify. That cost is why trivial steps stay with you (AGENTS.md §6.2).

Verification is not a second copy of the work. You judge the findings or read the diff, which you must do before acting on or committing anything, and you rerun a check only when no trustworthy run of it exists (see Verify).

## Before you delegate

- Follow AGENTS.md §6: separable work, one writer per path, and no durable-file edits by the delegate.
- Codex updates itself. After a version change, re-run those `codex sandbox` checks before relying on its sandbox. If one fails, stop delegating to Codex and report it. Do not run the checks from a sandboxed shell; they fail there.
- Codex has none of your conversation. Where this agreement is linked as `~/.codex/AGENTS.md`, Codex loads it; it also reads `AGENTS.md` files in the repository. Check what a new host provides, and pass on any rule the task depends on.
- Where AGENTS.md is loaded, Codex replies in the owner's language (§1.1). Always state the hand-off language in the brief.

## Choose the model and effort

Choose them yourself (AGENTS.md §6.3), and match cost to stakes:

- Probes and simple lookups: the cheapest model at low effort.
- Exploration and small or documentation-only reviews: a mid-tier model at medium effort.
- Reviews of risky or cross-module changes, and hard write tasks: the strongest model at high effort.

Pass them on every run as `-m <model>` and `-c model_reasoning_effort="<level>"`; otherwise Codex falls back to `~/.codex/config.toml`, which is no basis for the choice. Pick from the slugs with `"visibility": "list"` in `~/.codex/models_cache.json`. Measured 2026-11-26 with a ChatGPT login: `gpt-6-luna`, `gpt-5.6-terra` and `gpt-5.6-luna` were listed, and `gpt-6.1-sol`, which was not, was rejected (`not supported when using Codex with a ChatGPT account`). A family other than yours gives a different viewpoint, but independence comes from the delegate not having written the change (AGENTS.md §5.3), not from the family.

## Write the brief

Codex has none of your conversation. Put everything it needs in the prompt:

1. Goal: what done looks like, in one or two sentences.
2. Context: the current state, and the decisions and constraints that matter.
3. Files: the exact paths to read, and for a write task the exact paths it may change. Point to files and prepared diffs by path instead of pasting them.
4. Limits: no commits, branch switches, stashes, tags, pushes, network calls or durable-file edits unless you allow them. For read-only work, say it must not create, modify or delete any file.
5. Checks: the exact commands that judge the result. In a write task Codex may run them, and its command log then counts as evidence (see Verify). In read-only work, run them yourself.
6. Hand-off: the language and the format of its final message.

Keep one task per brief. Hand-off formats:

- Review: first line `Verdict: APPROVE` or `Verdict: CHANGES REQUIRED`; then numbered blocking issues (file:line, problem, concrete fix); then non-blocking notes; then any read-only commands it ran, with results.
- Exploration: findings with file:line, each marked verified or inferred (AGENTS.md §1.7); then open questions.
- Write task: files changed, commands run with exit codes and results, and anything left undone.

## Run

```bash
codex exec \
  -C <workdir> \
  -s read-only \
  -m <model> \
  -c model_reasoning_effort="<level>" \
  -c approval_policy="never" \
  -o <outdir>/last-message.md \
  "<brief>"
```

- `-C <workdir>`: the working root.
- `-s read-only` for exploration and review. Use `-s workspace-write` for a write task, in its own git worktree, and add these overrides so `~/.codex/config.toml` cannot widen it:

  ```bash
  -c sandbox_workspace_write.exclude_slash_tmp=true \
  -c sandbox_workspace_write.exclude_tmpdir_env_var=true \
  -c 'sandbox_workspace_write.writable_roots=[]' \
  -c sandbox_workspace_write.network_access=false
  ```

  Without the first two it can also write to `/tmp`; `writable_roots` adds writable directories beyond `-C`. With them it can write only inside `-C` and any `--add-dir`, and `.git` stays read-only.
- `-c approval_policy="never"`: Codex cannot ask to run a command outside the sandbox. Without it `codex exec` ran with `approval: on-request`, and if `approvals_reviewer` is set in `config.toml`, such a request can be approved with no person involved.
- Network is off in both modes. Turn it on for one run with `-c sandbox_workspace_write.network_access=true` only for a write task in its own worktree that needs to install packages or run tests that use the network, and say so in the hand-off record. Never turn it on for a review or exploration of private code.
- `-o <file>`: the final message is written here as well as to stdout.
- `--json` for write tasks: stdout becomes a JSON event log in which each `command_execution` item records the command, `exit_code` and output. That log is your evidence for its checks. Run in the background so the log goes to a file instead of your context.
- Without `--json`, stdout repeats the whole transcript. For a review, run in the background as well and read only the `-o` file.
- Codex reads stdin for extra input. If your shell keeps stdin open, add `< /dev/null` (unless your sandbox forbids redirection; see below). Claude Code's `Bash` tool gives it none, so it prints `Reading additional input from stdin...` and continues.
- `--skip-git-repo-check`: needed only when `<workdir>` is not a Git repo.
- `--output-schema <file>`: force a JSON final message when you will parse it.
- Keep `<outdir>` separate from `<workdir>`, every `--add-dir` and the repo.
- The command blocks until Codex finishes. Run it in the background and continue other work.

## If your own shell is sandboxed

- Claude Code (measured 2.1.311; re-measured 2026-11-12): a sandbox `excludedCommands` entry for `codex *` exempts the command only when it starts with `codex` and has no `cd`, `timeout`, other prefix, pipe or redirection. Run it exactly as shown, set the time limit with the tool's own timeout, and read the final message from `-o`. Start it in the foreground with the tool's maximum timeout, not with `run_in_background`: on 2026-11-25 a background start left stdin open, and Codex waited at `Reading additional input from stdin...` until it was killed 30 minutes later. A foreground call that passes 600 s moves to the background by itself and keeps running. A long brief can go in a file under `<outdir>`, with the prompt asking Codex to read it; that keeps the command short. With a redirection added, the same command ran inside the sandbox and failed with `host is not on the allow list`. Never add `dangerouslyDisableSandbox`; the bare command does not need it.
- Other callers: not measured. Codex needs its API host and writes to `~/.codex`.

## Never use

- `--dangerously-bypass-approvals-and-sandbox` or `--dangerously-bypass-hook-trust`.
- `--approve-for-me`, unless the owner approved it for this task.
- Codex as a way around an operation you were denied, or a switch of tools, paths, identities or settings to get around a gate Codex hits (AGENTS.md §7.4). Report the gate. Running the brief's checks yourself afterwards is verification, not a workaround.

## Verify

Codex's sandbox enforces its limits, so verification is mostly about what it produced.

1. The header in its output must show the `workdir`, `approval: never` and `sandbox:` mode you asked for. If not, discard the run. `bwrap:` errors mean the sandbox did not start and no command ran.
2. Exit code 0 is necessary, not sufficient. Read `last-message.md`. If it is empty, says the task could not be done, or describes work still pending, the task is not done. A refused command means that part was not done. Report it; do not loosen permissions to retry.
3. Read-only runs: the sandbox refused every write in measured runs, so no fingerprint is needed. A quick `git -C <workdir> status --porcelain` is enough.
4. Review hand-offs: open the cited lines of each blocking issue and confirm it holds before acting. Drop or downgrade any that do not; you own the decision. This judges the findings; it is not a second review.
5. Write tasks: read `git -C <workdir> status` (including untracked files) and the full diff against the brief: what was asked, nothing more and nothing less, only the allowed paths. Codex cannot commit, switch branches, stash or tag, because `.git` is read-only in its sandbox. Look closely at changed tests; a delegate can make a check pass by weakening it.
6. A check passed only if a real run of the exact command covers the final changes and its output shows the expected result, such as tests collected and passed rather than an exit 0 with nothing run. Accept a `command_execution` item in the `--json` log after the last edit, with `exit_code` 0 and its `aggregated_output` read (not Codex's own summary), the relevant CI check on the final commit, or your own run. Use whichever exists; run it yourself only when none does. Record the command, exit code, result summary and tool version as AGENTS.md §5.1 asks. A check that needs the network fails inside the sandbox; run that one yourself.
7. You commit the verified work, not Codex.
8. Codex's review counts as independent only if Codex did not write the change (AGENTS.md §5.3).

## Follow-up

- Do not use `codex exec resume`. It takes no `-s`, `-C` or `-o`, and a measured resume (0.165.0) ran in the caller's current directory with `approval: on-request` instead of the original settings.
- For a follow-up, such as a re-review after fixes, start a fresh run with the settings above. Put the earlier hand-off and only what changed in the brief.
