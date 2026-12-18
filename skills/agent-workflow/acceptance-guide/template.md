# {{Repo}} {{M}} acceptance guide: {{What the owner can do now, as one sentence}}

{{Repo}} · [PR #{{n}}]({{PR URL}}) · about {{N}} minutes · version `{{branch}}` @ `{{short sha}}`
<!-- The version is the tested code commit, not the guide's own commit. -->

What this version improves:

- {{One user-visible change per line, 2–4 lines}}

{{Where the screenshots come from, e.g. The screenshots were taken by running the app on Linux with synthetic data (script: [`capture.py`](capture.py)).}} Red numbers mark where to click; green frames show what you should see when it passes.

## Before you start

1. {{How to get this version. Packaged app: keep the line and the prompt below. Otherwise: a preview link or a command, and delete the prompt}}

   Paste the whole block below to an AI agent on your computer. It builds this version and tells you where the file is:

   ```text
   Build the acceptance version of {{Repo}} on this computer. Follow only the steps below; do not change any code, commit or push.

   1. Get the source: repo {{https://github.com/owner/repo}}, branch {{branch}}, commit {{full sha}}.
      Clone it if it is not here yet, otherwise git fetch; then git checkout {{full sha}} and confirm with git rev-parse HEAD.
      If the folder has uncommitted changes, stop and tell me first.
   2. Install ({{Python 3.12, in a new virtual environment}}): {{install command}}
   3. Test: {{test command}}. If anything fails, stop and report it; do not package.
   4. Package (first make sure the old version is closed; if it is still open, ask me to close it): {{package command with every argument}}
   5. The output file should be at: {{output path}}

   When done, report: the commit actually built, the test result (passed and failed counts), and the full path and size of the output file; on failure, the failing command and its full error message.
   ```

2. {{How to start it; say to use copies of real data when the app writes to it}}

<!-- ITEM: repeat per checklist item. On a recheck, append (recheck) to the heading of each item to recheck. -->
## ① {{Item name}}

Why you need to look:{{Why a test cannot judge this, in one sentence}}

1. {{Step, naming each control as **Name** with its marker ①}}

   ![{{What the screenshot shows}}](item1-1-{{slug}}.png)
   <!-- Screenshots are optional per step: drop the image where the text is enough. A stand-in screenshot: add a line (illustration) {{what differs on the owner's side}} under it. CLI steps: a code block instead. -->

2. {{A step that needs no picture}}

**Passes when:** {{What the owner should see}}

![{{The expected result}}](item1-pass.png)
<!-- /ITEM -->

## Report

- **All passed:** merge [PR #{{n}}]({{PR URL}}); that completes acceptance.
- **An item failed:** comment on PR #{{n}} with the item number and a screenshot, for example "{{sample comment}}". I will fix it in a new PR with a test, then ask you to recheck only the failed item.

## More details

The agent's decisions, known limitations and test results are in the body of [PR #{{n}}]({{PR URL}}).
