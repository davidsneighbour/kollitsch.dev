---
fmContentType: blog
title: "Discord notifications for GitHub Actions in many repositories"
linktitle: "Discord notifications for GitHub Actions"
description: "Send GitHub Actions results from many repositories to one Discord channel, with one shared action, one stored webhook URL, and no leaked secrets."
summary: "One shared action, one webhook URL in a password store, and a small job in each workflow. How to set it up, what the webhook URL gives away, and how to keep the action away from your write token."
date: 2026-12-31T20:15:56+07:00
tags:
  - automation
  - github
  - github-actions
  - security
  - how-to
cover:
  src: postimages/postimage-for-disable-comments-on-gists.jpg
  type: image
  title: Photo by [Roman Synkevych](https://unsplash.com/@synkevych) on [Unsplash](https://unsplash.com/photos/black-and-white-penguin-toy-wX2L8L-fGeA)
---

I have workflows in many repositories, and I want to see their results in one place: my monitoring channel on Discord. Posting a message to Discord takes one `curl` command - via a webhook. Doing it from many repositories, without copying the same script around and without leaking the webhook URL, takes a little more thought.

My setup has five steps:

1. [Create the webhook](#step-1-create-the-webhook) for a Discord channel.
2. [Store the URL once](#step-2-store-the-url-once) in a password store.
3. [Copy it to the repositories](#step-3-copy-it-to-the-repositories) as a secret.
4. [Create the shared action](#step-4-create-the-shared-action) that builds and sends the message. Mine is in my public [`.github` repository](https://github.com/davidsneighbour/.github).
5. [Add it to a workflow](#step-5-add-it-to-a-workflow) as a small `notify` job.

## You do not need all of this

A webhook, a repository secret, and one `curl` command in your workflow are enough. The rest is my own way of being overly cautious, and of not doing the same work in every repository. `pass` is a secure place for the webhook URL, but you could also write it on a sticky note and put it on your monitor. Just keep it out of your workflow files.

## Personal accounts have no global secret

My first idea was to save the URL once and use it everywhere. GitHub can do that, but only for organisations. A personal account has no account-wide secrets for Actions, so every repository needs its own copy.

If your repositories belong to an organisation, use an [organisation secret](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets) and skip the script below. On the GitHub Free plan, private repositories cannot read organisation secrets.

For a personal account, the next best thing is one place where the URL lives and a script that copies it.

## Treat the webhook URL as a password

A Discord webhook URL looks like an address, but it contains a token. There is no other login. According to [the Discord documentation](https://docs.discord.com/developers/resources/webhook), whoever has the URL can:

* post messages to the channel, with any name and avatar
* rename the webhook
* delete the webhook

So the URL does not belong in a workflow file, a commit, an issue, a screenshot, or a chat with an AI assistant. An open editor tab counts too, if your assistant can see the editor.

If the URL ends up in one of these places, do not try to clean up after it. Delete the webhook in Discord, create a new one, and distribute the new URL.

## Set it up

### Step 1: Create the webhook

In Discord, open the settings of the channel, then **Integrations**, then **Webhooks**. Create a webhook and copy its URL. Use a separate channel for this. It keeps the noise away from people, and a leaked URL can do less harm there.

### Step 2: Store the URL once

I use [`pass`](https://www.passwordstore.org/), which keeps every entry in a GPG-encrypted file:

```bash
pass insert github-actions/discord/DISCORD_MONITORING_WEBHOOK_URL
```

The last part is the name of the entry. `pass` asks for the URL itself, so it does not end up in the shell history. Any password manager with a command line tool works the same way.

### Step 3: Copy it to the repositories

This script reads the URL from `pass` and saves it as a secret in every repository you name:

```bash
#!/usr/bin/env bash
set -euo pipefail

owner="your-account"
secret="DISCORD_MONITORING_WEBHOOK_URL"

url="$(pass show "github-actions/discord/${secret}")"

if [[ ! "${url}" =~ ^https://(discord|discordapp)\.com/api/webhooks/[0-9]+/[A-Za-z0-9_-]+$ ]]; then
  echo "This is not a Discord webhook URL." >&2
  exit 1
fi

for repo in "$@"; do
  printf '%s' "${url}" | gh secret set "${secret}" --repo "${owner}/${repo}"
done
```

```bash
./set-discord-secret.sh first-repo second-repo
```

The URL goes to `gh` through standard input. With `--body "${url}"` it would be visible in the process list while the command runs. The [version I use](https://github.com/davidsneighbour/.github/blob/main/scripts/set-discord-secret.sh) has a few more error messages.

To replace the URL later, update the entry in `pass` and run the script again for all repositories.

### Step 4: Create the shared action

A composite action needs one `action.yml`. Mine is in `actions/discord-notify/` and only passes its inputs to a script:

```yaml
name: Discord notification
description: Send the result of a workflow run to a Discord channel

inputs:
  webhook-url:
    description: Discord webhook URL. Pass it from a repository secret.
    required: true
  status:
    description: Result to report.
    required: true
  message:
    description: Optional text below the title.
    required: false
    default: ''

runs:
  using: composite
  steps:
    - name: Send Discord notification
      shell: bash
      env:
        DISCORD_WEBHOOK_URL: ${{ inputs.webhook-url }}
        STATUS: ${{ inputs.status }}
        MESSAGE: ${{ inputs.message }}
      run: bash "${GITHUB_ACTION_PATH}/notify.sh"
```

The inputs go through `env`. If you write `${{ inputs.message }}` directly into a `run` block, GitHub pastes the text into the script before Bash sees it, and a message with the right characters becomes a command.

The [complete `notify.sh`](https://github.com/davidsneighbour/.github/blob/main/actions/discord-notify/notify.sh) builds the message with `jq` and sends it with `curl`. Three details matter if you write your own.

`jq` does the quoting, and `allowed_mentions` stops a branch called `@everyone` from alerting the whole server:

```bash
payload="$(jq -n \
  --arg title "${GITHUB_REPOSITORY}: ${GITHUB_WORKFLOW} (${STATUS})" \
  --arg description "${MESSAGE:-}" \
  '{
    allowed_mentions: {parse: []},
    embeds: [{title: $title, description: $description}]
  }')"
```

`curl` reads the URL from standard input, again to keep it out of the process list. If Discord does not answer, the script prints a warning and the workflow continues:

```bash
if ! printf 'url = "%s"\n' "${DISCORD_WEBHOOK_URL}" | curl --config - \
  --silent --show-error --fail --output /dev/null \
  --max-time 15 --retry 3 \
  --header 'Content-Type: application/json' \
  --data "${payload}"; then
  echo "::warning::The Discord notification failed."
fi
```

A missing secret is also only a warning. A broken notification should not turn a good build red.

### Step 5: Add it to a workflow

Add a job at the end of the workflow. Replace `build` with the ID of the job you want to report, and `your-account` with the account that has the action:

```yaml
jobs:
  # build: ...

  notify:
    name: Notify Discord
    needs: build
    if: always()
    runs-on: ubuntu-latest
    permissions: {}

    steps:
      - name: Send notification
        uses: your-account/.github/actions/discord-notify@main
        with:
          webhook-url: ${{ secrets.DISCORD_MONITORING_WEBHOOK_URL }}
          status: ${{ needs.build.result }}
```

`if: always()` makes the job run after a failure, which is when the message is most useful. Use `if: failure()` if you want to hear about failures only.

If the workflow has more jobs, list all of them. A job that is not in `needs` can fail without a word:

```yaml
    needs: [test, build, deploy]
```

The status then has to cover all results:

```yaml
          status: >-
            ${{ contains(needs.*.result, 'failure') && 'failure'
            || contains(needs.*.result, 'cancelled') && 'cancelled'
            || 'success' }}
```

To show a value from another job, for example a version number, make it an output of that job and use it in `message`.

With the complete `notify.sh`, the result in Discord looks like this. The line below the title is the text from `message`:

![Discord message from GitHub Actions for the workflow "Generate GitHub Skyline", with the status "success", the branch "main", and a manual trigger.](discord-message.png)

## Secure it

### Keep the action away from the write token

My first version was a last step in the existing job. It worked, but that job had `contents: write`, because it commits a file. Every action in the job can use this permission, the notification included.

In a separate job with `permissions: {}`, the notification gets the webhook URL and nothing else worth stealing.

### Decide between a branch and a commit

`@main` means that a change to the shared action reaches all repositories at once. It also means that everyone who can push to that repository can run code in all of these workflows and read the webhook URL.

I accept that for my own action, in a job without permissions. I would not accept it for someone else's action, and that includes mine if you are not me. Copy the action to your own account, or [pin it to a commit hash](/blog/2026/pinning-github-actions-to-commit-hashes/).

### Know who can read the secret

[Everyone with write access](https://docs.github.com/en/actions/reference/security/secure-use) to a repository can read its secrets, because they can change a workflow to send the secret somewhere. GitHub hides secrets in logs, but it does not guarantee that. If you share a repository with others, give it its own webhook. Then you can delete that one without touching the rest.

### Leave pull requests from forks alone

Workflows started by a pull request from a fork do not receive secrets, and neither do workflows started by Dependabot. The action then prints its warning and sends nothing. That is the correct result. Do not switch to `pull_request_target` to get a message, because that trigger gives secrets to a workflow that handles code from strangers.

### Think about what you send

Every message leaves GitHub and stays on Discord. Mine contains the repository, the workflow, the status, the branch, the trigger, and a link to the run. For a public repository, all of this is public anyway. For a private one, the name of the repository or the branch may already say too much about a client. Everyone in the channel can read it, so check who that is.

Do not send log output. You do not know in advance what a failing command prints.

## Let an agent add it to all the workflows that require it

Adding the job is the same small edit every time, with a few ways to get it wrong: a forgotten job in `needs`, a missing secret, or the wrong trigger. I wrote a skill for it. It needs the workflow file as input:

```text
/discord-notify .github/workflows/build.yaml
```

Without a file name it stops and asks. I do not want an agent to pick a workflow because it is the only one or because it happens to be open. The skill also never asks for the webhook URL and never reads it. It only checks that a secret with the right name exists, and leaves the rest to me.

Save it as `.agents/skills/discord-notify/SKILL.md`, or in `.claude/skills/` for Claude Code, and replace `davidsneighbour` with your account. The [current version](https://github.com/davidsneighbour/.github/blob/main/.agents/skills/discord-notify/SKILL.md) is in my `.github` repository.

````markdown
---
name: discord-notify
description: Add a Discord notification job to one named GitHub Actions workflow, using the shared discord-notify action and the DISCORD_MONITORING_WEBHOOK_URL secret. Use when the user asks to send the result of a workflow to Discord. Requires the path of the workflow file as input.
argument-hint: "<path to the workflow file>"
---

# Add a Discord notification to a workflow

Add one `notify` job to one workflow. The job reports the result of all other jobs to Discord.

## Input

The user must name the workflow file, for example `/discord-notify .github/workflows/build.yaml`.

* If no workflow is named, stop. List the files in `.github/workflows/` and ask which one to change. Do not choose one, not even if there is only one or if one is open in the editor.
* If the file does not exist or has no `jobs`, stop and say so.
* Change only the named workflow. To change more than one, the user must name each file.

## Rules for the webhook URL

Anyone who has the URL can post to the channel.

* Never ask for the URL, and never read, print, or write it. Do not run `pass show`.
* Refer to it only as `${{ secrets.DISCORD_MONITORING_WEBHOOK_URL }}`.
* If a webhook URL appears in the conversation or in a file, do not repeat it. Tell the user to replace the webhook in Discord.

## Steps

1. Read the whole workflow and the rules of its repository, for example `AGENTS.md`. If a job already uses `discord-notify`, report that and stop.
2. Check the triggers:
   * `pull_request`: runs from forks and from Dependabot do not receive the secret. The action then shows a warning and sends nothing. Tell the user. Never change the trigger to `pull_request_target` to get around this.
   * only `workflow_call`: stop and recommend adding the job to the calling workflow.
3. Add the job from the template below as the last job. List the IDs of all other jobs in `needs`. If a job is missing from the list, its failure is not reported.
4. Choose the reference of the action. Use `@main` by default. If the repository pins its actions to commits, or its rules require it, use the full commit hash:

   ```bash
   gh api repos/davidsneighbour/.github/commits/main --jq .sha
   ```

5. Do not change the other jobs. The only exception is a job output, and only if the user wants a value from a job in the message. Never put secrets or personal data in the message.
6. Check that the YAML is valid. Run `actionlint` too if it is installed.
7. Check that the secret exists. This command shows names only:

   ```bash
   gh secret list --repo <owner>/<repo>
   ```

   If `DISCORD_MONITORING_WEBHOOK_URL` is missing, give the user this command to run in the `davidsneighbour/.github` repository. Do not run it yourself:

   ```bash
   scripts/set-discord-secret.sh <repo>
   ```

8. Show the diff. Do not commit, push, or start the workflow unless the user asks for it.

## Template

```yaml
  notify:
    name: Notify Discord
    needs: [build, deploy]
    if: always()
    runs-on: ubuntu-latest
    permissions: {}

    steps:
      - name: Send notification
        uses: davidsneighbour/.github/actions/discord-notify@main
        with:
          webhook-url: ${{ secrets.DISCORD_MONITORING_WEBHOOK_URL }}
          status: >-
            ${{ contains(needs.*.result, 'failure') && 'failure'
            || contains(needs.*.result, 'cancelled') && 'cancelled'
            || 'success' }}
```

* Replace `[build, deploy]` with the real job IDs.
* With only one other job, use `status: ${{ needs.<job_id>.result }}`.
* Add `message: <text>` below `status` for an optional line of text.
* Use `if: failure()` instead of `if: always()` if the user wants messages for failed runs only.

Keep `permissions: {}` and the separate job. They keep the action away from the write token of the other jobs.

## Report

Tell the user which file changed, which jobs are reported, whether the secret exists, and what they must still do.
````

## What is left to do by hand

Creating the webhook and typing the URL into `pass`. Both involve the one value that nobody else should see, so I am fine with that.
