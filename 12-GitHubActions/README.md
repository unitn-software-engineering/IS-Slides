---
theme: default
_class: lead
paginate: true
backgroundColor: #fff
marp: true
backgroundImage: url('https://marp.app/assets/hero-background.svg')
header: 'CI/CD - GitHub Actions'
footer: 'Marco Robol - University of Trento, A.Y. 2026/2027 - Software Engineering'
style: |
  section pre, section pre > code {
    font-size: 16px;
    line-height: 1.25;
  }
  section.small {
    font-size: 24px;
    line-height: 1.3;
  }
  section.small pre, section.small pre > code {
    font-size: 14px;
    line-height: 1.2;
  }
  section.code {
    font-size: 22px;
    line-height: 1.25;
  }
  section.code pre, section.code pre > code {
    font-size: 13px;
    line-height: 1.15;
  }
---

# **Continuous Integration & Deployment**

Software Engineering - Lab

#### Marco Robol - marco.robol@unitn.it

---

# Contents of today class

In today's class, we will see how to set-up a continuous integration environment with Github Actions, and how to deploy our application on Render.com.

> **EasyLib Monorepo** - Backend & Frontend (subfolder /frontend)
> https://github.com/unitn-software-engineering/EasyLib

> **EasyLib Deploys** - Backend at https://easy-lib.onrender.com - 
> Frontend at https://easylibvue.onrender.com

---

# CI-CD with GitHub Actions

- **Continuous Integration (CI)** - every push and every pull request is built and tested automatically, so a broken change is found before it reaches `main`.
- **Continuous Deployment (CD)** - every change that passes CI on `main` is deployed automatically.

**GitHub Actions** runs *workflows*, YAML files in `.github/workflows/`, on GitHub's machines (*runners*) when an *event* happens (push, pull request, ...). A workflow is made of *jobs*, and a job is a list of *steps*.

---

## Workflows

- **Node.js CI** - This workflow will do a clean installation of node dependencies, cache/restore them, build the source code and run tests on each Node.js version listed in the *matrix* - https://docs.github.com/actions/use-cases-and-examples/building-and-testing/building-and-testing-nodejs

...if tests pass on `main`, we want to deploy to Render.com...

- **Deploy to Render.com** - A GitHub action that triggers a deploy on Render and waits for it to finish - https://github.com/marketplace/actions/render-deployment

---

<!-- _class: code -->

## Node.js CI Workflow

```yaml
# EasyLib/.github/workflows/node.js.yml
name: Node.js CI
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
jobs:
  test:
    runs-on: ubuntu-latest
    ...
    strategy:
      matrix:
        node-version: [22.x, 24.x]  # the job runs once for each version
    steps:
    - uses: actions/checkout@v7
    - uses: actions/setup-node@v7
      name: Use Node.js ${{ matrix.node-version }}
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'
    - run: npm ci                   # like npm install, but meant for automated environments
    - run: npm --prefix frontend ci # frontend dependencies (subfolder /frontend)
    - run: npm run build            # builds the frontend
    - run: npm test
```

---

## Environment variables

```yaml
# EasyLib/.github/workflows/node.js.yml
...
jobs:
  test:
    runs-on: ubuntu-latest

    # This is used to load Environment-level secrets, from the specified environment.
    # Instead, repository secrets are loaded by default.
    environment: production

    env:
      SUPER_SECRET: ${{ secrets.SUPER_SECRET }} # Must be set as a GitHub secret
      DB_URL: ${{ secrets.DB_URL }} # Must be set as a GitHub secret
    ...
```

> Secrets are **not** passed to workflows started by a pull request from a **fork**: there `DB_URL` is empty and the tests that need the database fail. Work on branches of the same repository.

---

## Setting secrets on GitHub

- **Repository secrets** - *Settings › Secrets and variables › Actions › New repository secret*. Available to every job, as `${{ secrets.NAME }}`.
- **Environment secrets** - *Settings › Environments › New environment* (e.g. `production`), then *Add environment secret*. Available only to jobs that declare `environment: production`.

Secret values are never shown again after saving, and are masked (`***`) in the logs.

Never commit them: locally they stay in `.env`, which is in `.gitignore`.

---

<!-- _class: code -->

## Deploy on Render.com `sws2apps/render-deployment`

```yaml
# EasyLib/.github/workflows/node.js.yml
...
jobs:
  test:
    ...
  deploy:
    name: Deploy to Render
    runs-on: ubuntu-latest
    needs: test                             # only if all test jobs succeed
    if: github.event_name == 'push'         # never deploy from a pull request
    steps:
      - name: Trigger deployment
        uses: sws2apps/render-deployment@v2.1.1   # pinned version, not @main
        with:
          serviceId: ${{ secrets.RENDER_ID }}     # srv-...
          apiKey: ${{ secrets.RENDER_API_KEY }}   # Account Settings > Create API key
```

- Without `if:`, a pull request would deploy its **unmerged** code to production: `needs: test` only checks that the tests passed.
- Pin a version (`@v2.1.1`): `@main` can change at any time. Even safer: pin the full commit SHA.

---

## Render Auto-Deploy

Render can deploy by itself on every push to the linked branch. *Service › Settings › Auto-Deploy*:

- **On Commit** (default) - deploys on every push, **even if tests fail**. Together with the `deploy` job, every push is deployed twice.
- **After CI Checks Pass** - deploys only when all GitHub checks of the commit pass. No `deploy` job needed.
- **Off** - deploys only when triggered, e.g. by the `deploy` job.

Choose one: **Off** + `deploy` job, or **After CI Checks Pass** without `deploy` job.

---

## Branch protection: CI as a merge gate

*Settings › Rules › Rulesets › New branch ruleset*, target `main`:

- **Require a pull request before merging** - no direct push to `main`
- **Require status checks to pass** - add the checks `test (22.x)` and `test (24.x)` (one per matrix version)

A pull request with failing tests cannot be merged: the review of chapter 02 + CI.

---

## See it run

- **Actions** tab of the repository: one entry per run, with the `test` jobs and then `deploy`; click a step to read its log.
- The pull request page shows the checks, with a link to the logs.
- Status badge in `README.md`:

```markdown
![Node.js CI](https://github.com/unitn-software-engineering/EasyLib/actions/workflows/node.js.yml/badge.svg)
```

---

# Questions?

marco.robol@unitn.it
