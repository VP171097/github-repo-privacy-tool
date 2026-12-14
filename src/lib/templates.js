// Pre-built file templates. {{OWNER}}, {{REPO}} and {{YEAR}} are replaced per repository.

export function fillTemplate(content, repo) {
  return content
    .replaceAll('{{OWNER}}', repo.owner)
    .replaceAll('{{REPO}}', repo.name)
    .replaceAll('{{YEAR}}', String(new Date().getFullYear()));
}

export const WORKFLOW_TEMPLATES = {
  ci: {
    id: 'ci',
    name: '⚡ Node.js / React CI Build',
    filename: '.github/workflows/ci.yml',
    content: `name: CI Build & Test

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Use Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20.x'
      - run: npm ci
      - run: npm test --if-present
      - run: npm run build --if-present
`
  },
  dependabot: {
    id: 'dependabot',
    name: '🤖 Dependabot Security Config',
    filename: '.github/dependabot.yml',
    content: `version: 2
updates:
  - package-ecosystem: "npm"
    directory: "/"
    schedule:
      interval: "weekly"
`
  },
  stale: {
    id: 'stale',
    name: '🧹 Auto Stale Issue & PR Closer',
    filename: '.github/workflows/stale.yml',
    content: `name: "Mark stale issues and PRs"
on:
  schedule:
  - cron: '30 1 * * *'

jobs:
  stale:
    runs-on: ubuntu-latest
    permissions:
      issues: write
      pull-requests: write
    steps:
    - uses: actions/stale@v9
      with:
        stale-issue-message: 'This issue is stale because it has been open 60 days with no activity.'
        stale-pr-message: 'This pull request is stale because it has been open 60 days with no activity.'
        days-before-stale: 60
        days-before-close: 7
`
  }
};

export const FILE_TEMPLATES = {
  mit: {
    id: 'mit',
    name: '📜 MIT License',
    filename: 'LICENSE',
    content: `MIT License

Copyright (c) {{YEAR}} {{OWNER}}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`
  },
  gitignore: {
    id: 'gitignore',
    name: '🙈 Standard Node/React .gitignore',
    filename: '.gitignore',
    content: `# Dependencies
node_modules/
.pnpm-store/

# Production Build
dist/
build/

# Environment & Local Secrets
.env
.env.local
.DS_Store
`
  },
  security: {
    id: 'security',
    name: '🛡️ SECURITY.md',
    filename: 'SECURITY.md',
    content: `# Security Policy

## Reporting a Vulnerability

Please do not open a public issue for security problems.
Use GitHub's private vulnerability reporting for this repository
(Security tab -> "Report a vulnerability"), or contact @{{OWNER}} directly.

We aim to acknowledge reports within a few days.

## Supported Versions

Only the latest release of {{REPO}} receives security fixes.
`
  },
  contributing: {
    id: 'contributing',
    name: '🤝 CONTRIBUTING.md',
    filename: 'CONTRIBUTING.md',
    content: `# Contributing to {{REPO}}

Thanks for your interest in contributing!

1. Fork the repository and create a branch from the default branch.
2. Make your change and add or update tests where it makes sense.
3. Open a pull request describing what changed and why.

Please keep pull requests focused and be kind in discussions.
`
  },
  codeowners: {
    id: 'codeowners',
    name: '👤 CODEOWNERS',
    filename: '.github/CODEOWNERS',
    content: `# Each line is a file pattern followed by one or more owners.
# The owners are requested for review when matching files change.
* @{{OWNER}}
`
  },
  prTemplate: {
    id: 'prTemplate',
    name: '🔀 Pull request template',
    filename: '.github/pull_request_template.md',
    content: `## What does this PR do?

<!-- A short summary of the change -->

## How was it tested?

<!-- Commands run, screenshots, etc. -->

## Checklist

- [ ] Tests added or updated
- [ ] Documentation updated
`
  },
  bugReport: {
    id: 'bugReport',
    name: '🐞 Bug report issue template',
    filename: '.github/ISSUE_TEMPLATE/bug_report.md',
    content: `---
name: Bug report
about: Report something that is not working
labels: bug
---

**What happened?**

**What did you expect to happen?**

**Steps to reproduce**
1.
2.

**Environment** (OS, browser, version)
`
  },
  featureRequest: {
    id: 'featureRequest',
    name: '💡 Feature request issue template',
    filename: '.github/ISSUE_TEMPLATE/feature_request.md',
    content: `---
name: Feature request
about: Suggest an idea for {{REPO}}
labels: enhancement
---

**What problem would this solve?**

**What would you like to see?**

**Alternatives you considered**
`
  }
};
