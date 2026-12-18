---
name: delegate-claude
description: Delegate a self-contained task to the local Claude Code CLI with `claude -p`, then verify the result. Use when AGENTS.md §6 calls for delegation and a second agent helps, such as parallel exploration, an independent review, or a write limited to its own set of paths. Requires the `claude` CLI on this host.
---

# Delegate to Claude

Tested with Claude Code 2.1.309; the event log with 2.1.311 on Linux (2026-10-29). If a flag is rejected, check `claude --help`.

## When to delegate

You decide, and need no approval from the owner for it (AGENTS.md §6.1). Judge by total cost: your time to write the brief and check the result, against doing the work yourself.

- Do it yourself when that is quicker: small or tightly coupled edits, a brief as long as the change, or work that depends on your conversation in ways a brief cannot carry.
- Delegate a write when it is separable and clearly larger than the brief plus the check: a module or feature with a written plan and checks that judge it. Point to the plan file; it is most of the brief.
- Delegate a review when you chose one under AGENTS.md §5.4. You cannot review your own change. A delegate being available is no reason to review more.
- Delegate exploration when it is broad and you do not need its raw output in your own context.

Delegated work stays out of your context and saves your own tool's quota; that counts in its favor when the choice is close.

Every run has a fixed cost: you write the brief, Claude reloads its own instructions (a two-command run on `haiku` cost about 0.01 USD), and you verify. That cost is why trivial steps stay with you (AGENTS.md §6.2).

Verification is not a second copy of the work. You judge the findings or read the diff, which you must do before acting on or committing anything, and you rerun a check only when no trustworthy run of it exists (see Verify).

## Before you delegate

- Follow AGENTS.md §6: separable work, one writer per path, and no durable-file edits by the delegate.
- Claude has none of your conversation. Where this agreement is imported in `~/.claude/CLAUDE.md` (`@/path/to/AGENTS.md`), Claude loads it; project instruction files can add more. Check what a new host provides, and pass on any rule the task depends on.
- Where AGENTS.md is loaded, Claude replies in the owner's language (§1.1). Always state the hand-off language in the brief.

## Choose the model and effort

Choose them yourself (AGENTS.md §6.3), and match cost to stakes:

- Probes and simple lookups: the cheapest model, such as `haiku`, at low effort.
- Exploration and small or documentation-only reviews: a mid-tier model, such as `sonnet`, at medium effort.
- Reviews of risky or cross-module changes, and hard write tasks: the strongest model, such as `opus`, at high effort.

Pass them on every run as `--model <model>` and `--effort <level>`; otherwise Claude Code uses its own default, which is no basis for the choice. A family other than yours gives a different viewpoint, but independence comes from the delegate not having written the change (AGENTS.md §5.3), not from the family.

## Write the brief

Claude has none of your conversation. Put everything it needs in the prompt:

1. Goal: what done looks like, in one or two sentences.
2. Context: the current state, and the decisions and constraints that matter.
3. Files: the exact paths to read, and for a write task the exact paths it may change. Point to files and prepared diffs by path instead of pasting them.
4. Limits: no commits, branch switches, stashes, tags, pushes, network calls or durable-file edits unless you allow them. For read-only work, say it must not create, modify or delete any file.
5. Checks: the exact commands that judge the result. In a write task Claude may run them, and its event log then counts as evidence (see Verify). In read-only work, run them yourself after the second fingerprint.
6. Hand-off: the language and the format of its final message.

Keep one task per brief. Hand-off formats:

- Review: first line `Verdict: APPROVE` or `Verdict: CHANGES REQUIRED`; then numbered blocking issues (file:line, problem, concrete fix); then non-blocking notes; then any read-only commands it ran, with results.
- Exploration: findings with file:line, each marked verified or inferred (AGENTS.md §1.7); then open questions.
- Write task: files changed, commands run with exit codes and results, and anything left undone.

## Run

```bash
(cd <workdir> && timeout 900 claude -p "<brief>" \
  --model <model> --effort <level> \
  --output-format stream-json --verbose \
  --permission-mode dontAsk \
  < /dev/null > <outdir>/events.jsonl 2> <outdir>/stderr.log)
echo "exit $?"
```

- Claude works in the current directory, so run it from `<workdir>` in a subshell. Add more directories with `--add-dir`.
- `--permission-mode dontAsk` for read-only work. Reads and read-only shell commands run; anything not pre-approved, including file writes, is denied without prompting.
- For a write task, run it in its own git worktree with `--permission-mode acceptEdits`, which accepts file edits in the working directories. Allow the check commands with `--allowedTools`, for example `--allowedTools "Bash(npm test)"`.
- `--output-format stream-json --verbose` writes one event per line. The last line is the result. Each Bash `tool_use` is followed by a `tool_result` whose `is_error` is `true` on failure, with `Exit code N` in its content. That log is what you audit. Use `--output-format json` when you need only the result.
- `--max-budget-usd <amount>`: cap the spend for this run.
- `--json-schema <schema>`: force a structured final result when you will parse it.
- Keep `<outdir>` separate from `<workdir>`, every `--add-dir` and the repo.
- The command blocks until Claude finishes. Run it in the background and continue other work.

## If your own shell is sandboxed

Not measured. Claude needs its API host and writes to `~/.claude`, so a sandbox without network or home writes stops it. Run it outside the sandbox only through your tool's own approval, never through a bypass flag.

## Never use

- `--dangerously-skip-permissions` or `--permission-mode bypassPermissions`.
- `--permission-mode auto`, unless the owner approved it for this task.
- Claude as a way around an operation you were denied, or a switch of tools, paths, identities or settings to get around a gate Claude hits (AGENTS.md §7.4). Report the gate. Running the brief's checks yourself afterwards is verification, not a workaround.

## Verify

`dontAsk` blocks writes through permissions, not an OS sandbox, and was not measured for escapes. Check what Claude touched as well as what it produced.

1. Before the run, record the monitored paths: `python3 <this skill's directory>/fingerprint.py <workdir> <each --add-dir> <repo> > <outdir>/fp-before.txt`. It covers ignored files, empty directories and every git ref. Run it again after the run and `diff` the two. Compare only when both runs exited 0; on an error it exits 1, because an incomplete fingerprint could hide a change.
   - Any change in a read-only run is a violation. Any change outside the allowed paths, or any new commit, branch, stash or tag, is a violation in a write task. Keep the evidence and report it.
   - In the repo or another shared path, a difference may come from a concurrent edit by someone else. Investigate before attributing it to Claude.
2. In the last line, exit code 0, `"is_error": false` and `"subtype": "success"` are necessary, not sufficient.
3. Any entry in `permission_denials` means that part was not done; a denied tool still ends as `"subtype": "success"`. Report it; do not loosen permissions to retry.
4. Read `result` in the last line. If it is empty, says the task could not be done, or describes work still pending, the task is not done. Check `stderr.log` for errors.
5. Review hand-offs: open the cited lines of each blocking issue and confirm it holds before acting. Drop or downgrade any that do not; you own the decision. This judges the findings; it is not a second review.
6. Write tasks: read `git -C <workdir> status` (including untracked files) and the full diff against the brief: what was asked, nothing more and nothing less, only the allowed paths. Look closely at changed tests; a delegate can make a check pass by weakening it.
7. A check passed only if a real run of the exact command covers the final changes and its output shows the expected result, such as tests collected and passed rather than an exit 0 with nothing run. Accept a Bash `tool_result` after the last edit, without `is_error`, whose content shows that result (not Claude's own summary), the relevant CI check on the final commit, or your own run. Use whichever exists; run it yourself only when none does. Record the command, exit code, result summary and tool version as AGENTS.md §5.1 asks.
8. You commit the verified work, not Claude.
9. Claude's review counts as independent only if Claude did not write the change (AGENTS.md §5.3).

## Follow-up

- Continue a session with `claude -p --resume <session_id> "<brief>"` and the same flags only when it needs the earlier context, such as a re-review after fixes. Send only what changed. Otherwise start fresh.
- `--no-session-persistence` saves no session, so it cannot be resumed.
