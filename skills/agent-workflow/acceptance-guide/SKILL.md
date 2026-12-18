---
name: acceptance-guide
description: Build the illustrated acceptance guide for a milestone PR (AGENTS.md §9.5), in one fixed format, so the owner can accept by following a step-by-step manual instead of reading the PR. Detailed steps for a first-time user, with scripted, annotated screenshots where a step needs one; a GitHub version in the repo always, and a private Claude artifact when the agent can publish one. Use when opening a milestone PR, or when asking the owner to recheck failed items (§9.8).
---

# Illustrated acceptance guide

The owner accepts a milestone by following the guide with the app open: each checklist item is a card with why the owner must look, numbered steps written like a manual for someone new to the app, screenshots with red numbered boxes where a step needs one, and a green "pass looks like" frame. The owner does not read the PR text or search the UI. The format is fixed by `template.html` and `template.md` in this skill's directory; do not restyle them per repo. Which steps get a screenshot is your choice (Step 2): fewer pictures save time and cost, as long as the owner never has to search.

Measured on 2026-12-12 with a PyQt6 desktop app (Linux host, Claude Code): Qt capture, artifact publish of the page with its images, and the page check all worked. The helpers were tested on small pages and windows. Not yet measured: the web helper on a real repo, other agents producing a guide, the Draft-first order below, and a recheck round.

The templates are in English. Translate their fixed labels into the owner's language once, and keep that translation for every guide.

Paths below that start with `helpers/` or `template.` are in this skill's directory, not in the repo.

## Output

One directory per milestone in the repo:

```
docs/agents/evidence/<milestone>/guide/
  README.md          GitHub version, from template.md (always)
  index.html         Artifact version, from template.html (always; published when you can)
  item<N>-<step>-<slug>.png, item<N>-pass.png   Screenshots, if any
  capture.<py|cjs>   The script that drives the app and saves the screenshots, if any
```

Both versions say the same thing in the owner's language (AGENTS.md §1.1). The checklist's English original stays in PLAN.

## Order

The guide names the milestone PR and the tested commit, so it is written after the PR exists:

1. All the milestone's features are on `main` and the cross-feature review approved (AGENTS.md §9.5).
2. Open the milestone PR as a Draft: `gh pr create --draft --base release --head main`, with the preview link or run command, the checklist item names, the agent decisions, the known limitations and the validation. No `needs-owner` and no review request yet. A repo with a web preview of this PR builds it now. Do not publish a prerelease or upload a package.
3. Build and check the guide (Steps 1–6) on a docs branch, against `main` at the tested commit.
4. Publish the artifact, if you can (Step 7). Then record the guide links in STATUS Awaiting acceptance and merge the guide and STATUS in a docs-only PR into `main`. The milestone PR picks it up; docs-only changes run no CI.
5. `gh pr edit <n> --body-file <file>` so the body starts with the guide links (Step 8); then `gh pr ready <n>`, add `needs-owner` and request the owner's review (DURABLE_FILES.md, Finish a milestone).

## Steps

1. **Content.** Take the milestone's acceptance checklist from PLAN (3–4 items, §9.6). For each item write: one sentence on why the owner must look (what a test cannot judge), the steps in the owner's words, and what the owner should see when it passes. Write the steps for someone using the app for the first time: one action per step, where the control is (which tab, which corner, right-click on what), and its name exactly as the app shows it. The text alone must be enough to follow; screenshots help, they do not replace it. The page opens with one sentence of what the owner can do now and a 2–4 line list of what changed. For a packaged app, Before you start gives the owner the local build prompt, not a download link: fill the one in the templates with what DURABLE_FILES.md (Local build handoff) requires, copying the commands from the repo's CI `full` job and the SHA of the tested commit.
2. **Choose screenshots, then capture.** Give a step a screenshot when the control is hard to find from text alone (a right-click or nested menu, a control in a crowded screen, a new screen or dialog the owner has not seen) or when the pass state is visual (a layout, a changed value among many). Leave it out when the text names an obvious control (a tab or a large button) or when the pass state is a plain message. A guide may have no screenshot at all; then skip the script. For the screenshots you keep, write a script that starts the app on the tested commit with synthetic data and walks the checklist's steps, saving a marked screenshot at each chosen step. Point the app's settings and storage at a fresh temporary directory (or a fresh browser context), so no host path, user name or recent file shows. Red numbered boxes mark what to click, in step order; green boxes mark the expected result. Helpers for the fixed mark style:
   - Web: `helpers/web_marks.cjs` (`shot(page, path, marks)`) with Playwright.
   - Qt: `helpers/qt_marks.py` (`compose`, `mark`, `in_base`) on `QT_QPA_PLATFORM=offscreen`. Menus and popups are separate windows: open them with `popup()`, then paint them onto the window grab with `compose`. Patch modal calls (`exec`, `QInputDialog.get*`, `QMessageBox.*`) to record their arguments, then rebuild the dialog with `show()` to grab it. On a host without `libGL.so.1`, build a stub: collect the undefined `gl*`/`egl*`/`glX*` symbols of Qt's Gui, Widgets and OpenGL libraries and platform plugins (`nm -D --undefined-only`), compile empty functions with those names into `libGL.so.1`, `libEGL.so.1`, `libOpenGL.so.0` and `libGLX.so.0` under the repo's ignored `.venv/glstub/`, and run with `LD_LIBRARY_PATH` pointing there.
   - CLI: no screenshots; show the command and the expected output in code blocks (`<pre><code>` in the HTML).
3. **Treat capture as a check.** If the script cannot reach a step, the step is wrong or the path is broken: fix the guide or the app before the owner sees it. If capture shows something odd (overlapping controls, a cut-off label), add it under Report as "Also worth a look". Record the run in STATUS Verified: command, exit code, what it showed, version.
4. **Honest pictures.** Use only synthetic data; never the owner's real data, credentials or private content. Say once, in the note under the title, where the screenshots come from (platform, synthetic data). Mark any screenshot that stands in for something different on the owner's side, such as content that depends on the owner's real data: `<span class="tag-mock">Illustration</span>` under it in the HTML, "(illustration)" in its Markdown caption. A step that cannot be captured (another OS, a real account) gets text only; never draw a fake screenshot.
5. **Write both versions.** Copy `template.md` to `README.md` and `template.html` to `index.html`, fill every `{{…}}`, and delete the template comments. Per checklist item, repeat the ITEM block and add its link to the nav, numbering ids (`item-N`), nav and checkbox `data-i` and circled numbers (① ② ③ ④) together. The version line names the tested code commit, not the guide's own commit. For a CLI milestone, drop the sentence about red numbers. The HTML's More details holds the agent decisions (§4.8), known limitations and tests and review, collapsed; the Markdown version links to the PR for them.
6. **Check.** Read the guide once as the owner would, with only the app: every step says where to click without a guess. `node helpers/check_page.cjs <guide>/index.html` must print OK at both widths (no overflow, no broken image, no script error, no placeholder left). Look at every screenshot yourself: the numbers sit on the right controls and cover no text that matters.
7. **Publish (optional).** The GitHub folder is always the guide; a hosted page is an extra.
   - An agent with a private page-hosting tool (for example Claude's artifact tools): publish `index.html` and every screenshot with `publish_files` title `<Repo> <M> acceptance guide`, icon `checklist`. The artifact is private to the owner; never change who can see it.
   - Any other agent, or when publishing fails: skip it.
8. **Point to it.** The milestone PR body starts with the guide: the artifact link if one was published, then the GitHub folder (`…/tree/main/docs/agents/evidence/<milestone>/guide`). Then the preview link, the run command or a pointer to the build prompt in the guide's Before you start, the checklist item names as checkboxes, and the agent decisions, known limitations and validation inside `<details>`. STATUS Awaiting acceptance records the same links. Under validation, record how long the guide took and how many screenshots it has, plus the tokens if your tool shows them, to judge the guide's cost.

## Recheck (§9.8)

The fix PR also re-runs the capture script, updates both versions and marks each item to recheck (`<span class="recheck">Recheck</span>` after its heading in the HTML; "(recheck)" in Markdown), so the guide merges with the fix. For a packaged app the build prompt must name the commit that holds the fix, which exists only after the merge: then set the new full SHA in the prompt and the version line of both versions, in a docs-only PR, before asking for the recheck. If an artifact was published and you have the claude-artifacts tools, republish it at the same slug (from STATUS; `base_version` from `get_artifact`). Otherwise the GitHub folder is the updated guide. Comment on the milestone PR with the link and the items to recheck and, for a packaged app, the complete new build prompt, so the owner can paste it from the comment. Say that the owner can reuse the same folder and should close the running app first.

## Where the owner answers

On the milestone PR, as now: merging is acceptance, and a failed item is a PR comment. Artifact comments reach only the session that published the page, and only while it runs; repo agents do not read them. If the owner writes one anyway, the agent that finds it posts the acceptance feedback in it to the PR, leaving out anything private (AGENTS.md §8.2).
