---
fmContentType: blog
title: "The first release of an npm package, without the manual publish"
description: "Use npm staged publishing to create a new package, connect a trusted publisher, and let GitHub Actions publish the first real version without a token."
summary: "Trusted publishing needs a package that already exists. Staged publishing creates a placeholder for it, so the first real release can come from CI, with provenance and without a stored token."
draft: true
tags:
  - npm
  - github-actions
  - security
  - trusted-publishing
  - release-it
  - how-to
date: "2026-12-22"
cover:
  src: postimages/postimage-for-using-npx-link-for-local-package-development.jpg
  type: image
  title: "Photo by [Paul Esch-Laurent](https://unsplash.com/@pinjasaur) via [Unsplash](https://unsplash.com/)"
---

Turns out there is a built-in, secure way to publish the very first release of an npm package from GitHub to npmjs.com. Trusted publishing also works with other providers, such as GitLab and CircleCI, but this post is about the route from a GitHub repository, through GitHub Actions, to the npm registry.

Publishing from CI used to mean creating a long-lived npm token, storing it as a GitHub Actions secret, and hoping it never leaked. A token can be copied, logged, or forgotten, and it can stay active long after the workflow has changed.

[Trusted publishing](https://docs.npmjs.com/trusted-publishers) replaces the token with trust in one specific workflow. GitHub gives the workflow run a short-lived identity token via OpenID Connect (OIDC), npm checks that it comes from the configured repository and workflow, and accepts the release. Nothing is stored anywhere. It has one catch: you can only configure it for a package that already exists on npm. That meant the first version of every new package had to come from my own machine, only to get access to a settings page.

npm's [staged publishing](https://docs.npmjs.com/staged-publishing) closes that gap. When you stage a package that does not exist yet, npm creates it with a public placeholder version, `0.0.0-stage`. Your own files stay private until you approve them. And a package with a placeholder is a package that can have a trusted publisher.

I used this for the first release of `@dnbhq/cspell-config`. From placeholder to `0.1.0` took a bit more than three minutes.

## What you need

* npm `11.15.0` or newer, and Node.js `22.14.0` or newer
* two-factor authentication on your npm account
* a `repository.url` in `package.json` that matches the GitHub repository
* a publish workflow on GitHub

I split a release into two jobs. My machine prepares it: version, changelog, commit, and tag. GitHub Actions publishes it when the tag arrives. This is the short version of the workflow, saved as `.github/workflows/publish.yml`:

```yaml
name: Publish package

on:
  push:
    tags:
      - "v*"

permissions:
  contents: read
  id-token: write

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-node@v6
        with:
          node-version: "26"
          registry-url: "https://registry.npmjs.org"
          package-manager-cache: false
      - run: npm install --global npm@latest
      - run: npm ci
      - run: npm run build --if-present
      - run: npm test --if-present
      - run: npm publish --access public
```

The line that matters is `id-token: write`. It lets the workflow prove its identity to npm. The workflow does not need a `NODE_AUTH_TOKEN`. `package-manager-cache: false` keeps cached files out of the release build.

If you want a human to confirm each release, add `environment: npm` to the job and protect that environment in the GitHub repository settings, for example with required reviewers.

## Step 1: stage a version you will never release

Set the version in `package.json` to `0.0.0`. Then log in, check that you are who you think you are, and look at the list of files that would end up in the package:

```bash
npm login
npm whoami
npm pack --dry-run
```

If the account, the package name, and the files are correct, stage the package:

```bash
npm stage publish --access public
```

A staged version occupies its version number, so do not use the number of your real first release here.

If your `package.json` contains `"provenance": true` in `publishConfig`, add `--provenance=false`. npm can only create provenance in a supported CI environment, not on your laptop.

The package now exists. All the public gets to see is a `package.json` and a README that says "Temporary Holding Version". Do not approve the staged version, because approval publishes it.

## Step 2: connect the workflow

Tell npm which workflow is allowed to publish:

```bash
npm trust github @your-scope/your-package \
  --repo your-name/your-package \
  --file publish.yml \
  --allow-publish
```

`--file` takes the filename only, not the path. `--allow-publish` is required for a workflow that runs `npm publish`. If your job uses an environment, add `--environment npm`. The same options are on npmjs.com, in the package settings under "Trusted publishing".

Two things to know before you walk away from the keyboard:

* npm does not check the configuration when you save it. A typo in the repository name shows up when the release fails.
* A new trusted publisher expires if there is no successful publish [within two days](https://docs.npmjs.com/trusted-publishers). Do this step when you are ready to release, not a week earlier.

## Step 3: release

Make sure that `publish.yml` is committed. Then set the real version, tag it, and push. Plain npm can do that:

```bash
npm version 0.1.0
git push --follow-tags
```

I leave this part to [`release-it`](https://github.com/release-it/release-it), because with a plugin it also writes the changelog. It must not publish to npm itself, so I switch that off in `.release-it.json`. The tag name needs its `v`, because the workflow only reacts to tags that start with one:

```json
{
  "git": {
    "tagName": "v${version}"
  },
  "npm": {
    "publish": false
  }
}
```

The release is then one command:

```bash
npx release-it 0.1.0
```

Either way, the tag starts the workflow, and the workflow publishes the package. Check the result:

```bash
npm view @your-scope/your-package dist-tags
npm view @your-scope/your-package dist.attestations
```

`latest` should point to `0.1.0`, and the attestations should contain a `provenance` entry. That entry links the published package to the commit and the workflow run that built it.

## Step 4: throw the staged version away

The staged `0.0.0` has done its job. Find its ID and reject it:

```bash
npm stage list @your-scope/your-package
npm stage reject <stage-id>
```

This deletes the staged files for good. The placeholder `0.0.0-stage` stays in the version list, which is a small price.

## Step 5: close the other door

A trusted publisher does not switch off the old way. The package still accepts releases with a token until you tell it not to. Open the package settings on npmjs.com, go to "Publishing access", and select "Require two-factor authentication and disallow tokens". The workflow is not affected, because it does not use one of those tokens.

If you have an old publishing token in your GitHub secrets, and no other package needs it, revoke it.

## Why not approve the staged version?

You can. Approve it with your second factor, and it becomes the first release. But then the first release is again something that was packed on your own machine, without provenance. Using the staged version only as a door opener means that every version with actual code in it comes from the same workflow.

Staging is also useful after the first release. Replace `npm publish` with `npm stage publish` in the workflow, and connect it with `--allow-stage-publish` instead of `--allow-publish`. CI then uploads each version, and nothing goes public until you approve it with your second factor. npm recommends this setup. For a small configuration package I am fine with the direct route.
