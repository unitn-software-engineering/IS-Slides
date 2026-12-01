---
theme: default
_class: lead
paginate: true
backgroundColor: #fff
marp: true
backgroundImage: url('https://marp.app/assets/hero-background.svg')
header: 'Continuous Integration - Continuous Deployment'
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

> **Repo EasyLib** - https://github.com/unitn-software-engineering/EasyLib
> This is a monorepo, with a *Vue project* in subfolder /frontend
> **Deploy backend + basic frontend** - https://easy-lib.onrender.com
> APIs docs self published at [/api-docs/v1](https://easy-lib.onrender.com/api-docs/v1)
> **Deploy Vue Frontend** - https://easylibvue.onrender.com

---

# CI-CD with GitHub Actions

**Automate your workflow from idea to production** - GitHub Actions makes it easy to automate all your software workflows, now with world-class CI/CD. Build, test, and deploy your code right from GitHub. Make code reviews, branch management, and issue triaging work the way you want.

---

## Workflows

- **Node.js CI** - This workflow will do a clean installation of node dependencies, cache/restore them, build the source code and run tests across different versions of node - https://help.github.com/actions/language-and-framework-guides/using-nodejs-with-github-actions

...if build succeed, we want to deploy to Heroku...

- **Deploy to Render.com** - A very simple GitHub action that allows you to deploy on Render - https://github.com/marketplace/actions/render-github-action

---

## Node.js CI Workflow

```yaml
                                                            # EasyLib/.github/workflows/node.js.yml
name: Node.js CI
on:
  push:
    branches: [ master ]
jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [14.x]
    steps:
    - uses: actions/checkout@v3
    - name: Use Node.js ${{ matrix.node-version }}
      uses: actions/setup-node@v3
      with:
        node-version: ${{ matrix.node-version }}
        cache: 'npm'
    - run: npm ci #similar to npm install , except it's meant to be used in automated environments
    - run: npm run build --if-present
    - run: npm test
```

---

## Environment variables

```yaml
                                                  # EasyLib/.github/workflows/node.js.yml
name: Node.js CI

    # This is used to load Environment-level secrets, from the specified environment.
    # Instead, repository secrets are loaded by default.
    environment: production
    
    env:
      SUPER_SECRET: ${{ secrets.SUPER_SECRET }} # Must be set as a GitHub secret
      DB_URL: ${{ secrets.DB_URL }} # Must be set as a GitHub secret
...
```

---

## Deploy on Render.com `sws2apps/render-deployment`

```yaml
                                                          # EasyLib/.github/workflows/node.js.yml
...

jobs:
  test:
    ...  
  deploy:
    name: Wait for Deploy
    runs-on: ubuntu-latest
    needs: test
    steps:
      - name: Trigger deployment
        uses: sws2apps/render-deployment@main
        with:
          serviceId: ${{ secrets.RENDER_ID }}         # Dashboard > Service ID > srv-...
          apiKey: ${{ secrets.RENDER_API_KEY }}       # Account settings > CLI Tokens
          multipleDeployment: false                   # Optional, default true
```

---

# Questions?

marco.robol@unitn.it

---

## Deploy on Render.com with `bounceapp/render-action`

```yaml
                                                          # EasyLib/.github/workflows/node.js.yml
...

jobs:
  test:
    ...  
  deploy:
    name: Wait for Deploy
    runs-on: ubuntu-latest
    needs: test
    steps:
      - name: Wait for Render Deployment
        uses: bounceapp/render-action@0.6.0
        # https://github.com/marketplace/actions/render-github-action
        with:
          render-token: ${{ secrets.RENDER_TOKEN }}
          github-token: ${{ secrets.GITHUB_TOKEN }}
          service-id: ${{ secrets.RENDER_ID }}        # srv-xxxxxxxxxxxxxxxxxxxx
          retries: 20
          wait: 16000
          sleep: 30000
```

---

## `.gitignore` - Ignoring files from git versioning

- You can start from generic `.gitignore` file generated on www.gitignore.io, such as, https://www.gitignore.io/api/node,windows,linux,visualstudiocode

- **Make sure to always ingore**: `node_modules` `coverage` `.env`

- Put the `.gitignore` file itself under version control `git add .gitignore`
