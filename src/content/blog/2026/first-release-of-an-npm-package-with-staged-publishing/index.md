---
fmContentType: blog
title: "The first release of an npm package, without the manual publish"
description: "Use npm staged publishing to reserve a package name, connect a trusted publisher, and let GitHub Actions publish the first real version."
summary: "Trusted publishing needs a package that already exists. Staged publishing creates a placeholder for it, so the first real release can come from CI, with provenance and without a stored token."
draft: true
tags:
  - npm
  - github-actions
  - security
  - trusted-publishing
  - how-to
date: "2026-12-22"
cover:
  src: postimages/postimage-for-using-npx-link-for-local-package-development.jpg
  type: image
  title: "Photo by [Paul Esch-Laurent](https://unsplash.com/@pinjasaur) via [Unsplash](https://unsplash.com/)"
---

Turns out there is a built in way to release the first package in a secure way.

Trusted publishing lets npm accept releases from one specific GitHub Actions workflow, without an npm token stored anywhere. It has one catch: you can only configure it for a package that already exists on npm. That meant the first version of every new package had to come from my own machine, only to get access to a settings page.

npm's [staged publishing](https://docs.npmjs.com/staged-publishing) closes that gap. When you stage a package that does not exist yet, npm creates it with a public placeholder version, `0.0.0-stage`. Your own files stay private until you approve them. And a package with a placeholder is a package that can have a trusted publisher.

I used this for the first release of `@dnbhq/cspell-config`. From placeholder to `0.1.0` took a bit more than three minutes.

## What you need

* npm `11.15.0` or newer, and Node.js `22.14.0` or newer
* two-factor authentication on your npm account
* a `repository.url` in `package.json` that matches the GitHub repository
* a publish workflow on GitHub

The workflow runs when a version tag arrives. This is the short version:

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
      - run: npm install --global npm@latest
      - run: npm ci
      - run: npm test
      - run: npm publish --access public
```

The line that matters is `id-token: write`. It lets the workflow prove its identity to npm. The workflow does not need a `NODE_AUTH_TOKEN`.

## Step 1: stage a version you will never release

Set the version in `package.json` to `0.0.0`, log in, and stage the package:

```bash
npm login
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

`--file` takes the filename only, not the path. `--allow-publish` is required for a workflow that runs `npm publish`. The same options are on npmjs.com, in the package settings under "Trusted publishing".

Two things to know before you walk away from the keyboard:

* npm does not check the configuration when you save it. A typo in the repository name shows up when the release fails.
* A new trusted publisher expires if there is no successful publish [within two days](https://docs.npmjs.com/trusted-publishers). Do this step when you are ready to release, not a week earlier.

## Step 3: release

Set the real version, tag it, and push. I leave that to `release-it`, but plain npm does it too:

```bash
npm version 0.1.0
git push --follow-tags
```

The tag starts the workflow, and the workflow publishes the package. Check the result:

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

## Why not approve the staged version?

You can. Approve it with your second factor, and it becomes the first release. But then the first release is again something that was packed on your own machine, without provenance. Using the staged version only as a door opener means that every version with actual code in it comes from the same workflow.

Staging is also useful after the first release. Replace `npm publish` with `npm stage publish` in the workflow, and connect it with `--allow-stage-publish` instead of `--allow-publish`. CI then uploads each version, and nothing goes public until you approve it with your second factor. npm recommends this setup. For a small configuration package I am fine with the direct route.
