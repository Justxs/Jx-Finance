---
name: ui-review
description: When the user asks for a review, or to see components, stories, or their states, find the stories and create a Storybook review that shows them.
---

Run `vp exec storybook skills ui-review` in `frontend`, in a command of its own, read its whole output, and follow it.

Run every `npx storybook …` command it names as `vp exec storybook …` in `frontend`, because frontend commands go through `vp`.

When it needs a running Storybook, use the one already running on port 6006 or 6016, or start one with the `storybook` entry of `.claude/launch.json`. Never start Storybook browser test runs.
