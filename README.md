# 🛡️ GitHub Developer Power Suite & Repository Privacy Manager

A modern, local, privacy-first web application for GitHub developers and data engineers to manage repository visibility, enforce branch protection, inject CI/CD workflows, manage access, edit pull request descriptions and automate bulk repository maintenance — with a **preview before every change**, a **results report**, and an **undo history**.

Created by **Vivek Pandey**.

![Dashboard (demo data)](docs/screenshot-demo.jpg)

---

## 🌟 Key Features

Every option in the app has an **ⓘ** button. Click it to see how to use that option.

### Tools

| Tab                          | What it does                                                                                                                                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🛡️ Visibility & Archival     | Bulk public/private, archive/unarchive, delete (you must type every repository name to delete)                                                                                                                                   |
| 🔐 Security & Branches       | Dependabot alerts and security updates, secret scanning, push protection, auto-delete merged branches, rename default branch (e.g. `master` → `main`)                                                                            |
| 🌿 Branch Protection         | Required approvals, up-to-date branches, admins included, block force pushes and deletions                                                                                                                                       |
| 🤖 Actions Workflow Injector | CI build, Dependabot config, stale-issue closer, or your own YAML                                                                                                                                                                |
| ⚙️ Feature Toggles           | Issues, Wiki, Projects, Discussions                                                                                                                                                                                              |
| 🏷️ Topics & Tags             | Add, remove or replace topics (validated)                                                                                                                                                                                        |
| 👥 Collaborators             | Invite with a role or remove a user across many repos                                                                                                                                                                            |
| 📜 License & Files           | LICENSE (MIT), `.gitignore`, `SECURITY.md`, `CONTRIBUTING.md`, `CODEOWNERS`, PR template, issue templates. `{{OWNER}}`, `{{REPO}}`, `{{YEAR}}` are filled in per repo; existing files are skipped unless you choose to overwrite |
| 🔀 PR Descriptions           | Find & replace (text or regex) in the descriptions of open, closed **and merged** pull requests, with a red/green preview and a backup download                                                                                  |
| 📋 Audit                     | Finds repos with no license, no description, no topics, stale activity, unprotected default branch (deep audit) or no CI (deep audit); one click selects them                                                                    |

### Safety

- **Preview before every change** – each repository and what will change; repos already in the wanted state are marked _skip_.
- **Typed confirmation** – type `CONFIRM`; for deletions, type the full name of every repository.
- **Results report** – per-repository success / failed / skipped, plain-language hints for failures, **Retry failed**, CSV and JSON export, and a **Stop** button.
- **Undo history** – previous visibility, archive state, features, topics, branch protection, files, collaborator roles, security settings, branch names and PR descriptions are recorded so a whole batch can be reverted (repository deletion cannot be undone). History lives in `sessionStorage` and disappears when the tab closes.
- **Rate-limit handling** – reads GitHub's `X-RateLimit-*` headers, shows your remaining quota, spaces out write requests, waits for the reset when the quota is nearly used, and backs off on 403/429 (`Retry-After`, secondary limits).
- **Token check** – each tab tells you which scopes it needs and which are missing (classic tokens) or which permissions to grant (fine-grained tokens).

### Selecting repositories

Search plus filters for visibility, state, language, owner/organization, topic and last push; **saved groups** (stored on this device only) let you reselect the same set later.

---

## 🔒 Security & Token Protection

1. **100% client-side** – requests go straight from your browser to `https://api.github.com`. No backend, no proxy, no analytics.
2. **Token stays with you** – the Personal Access Token is kept in memory and used only as an `Authorization` header. It is saved to this browser's local storage **only if you tick "Remember on this device"**, and removed on Disconnect.
3. **Content-Security-Policy** – the production build restricts network access to `api.github.com` and loads scripts only from its own origin.
4. **Open & auditable** – the source is in this repository.

---

## 🚀 Setup & Usage

### Prerequisites

- Node.js 18 or higher
- npm

### Install & run

```bash
git clone https://github.com/VP171097/github-repo-privacy-tool.git
cd github-repo-privacy-tool
npm ci
npm run dev
```

Open the address printed in the terminal (usually `http://localhost:3000`).

### Try it without a token (demo mode)

Add `?demo` to the address, for example `http://localhost:3000/?demo`. The whole UI then runs against a small in-memory fake of the GitHub API: no token, no network, nothing real is touched. Good for exploring every feature safely.

### Scripts

| Command                             | Purpose                                                                        |
| ----------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                       | Development server                                                             |
| `npm run build` / `npm run preview` | Production build and local preview                                             |
| `npm run lint`                      | ESLint (React, hooks, accessibility rules)                                     |
| `npm test`                          | Vitest unit and integration tests (API layer runs against the fake GitHub API) |
| `npm run format`                    | Prettier                                                                       |
| `npm run check`                     | Lint, test and build together                                                  |

CI (`.github/workflows/ci.yml`) runs lint, tests and build on every push and pull request. `.github/workflows/deploy-pages.yml` can publish the build to GitHub Pages (enable it under **Settings → Pages → Source: GitHub Actions**).

---

## 🔑 Generating a GitHub Personal Access Token

1. Go to [GitHub Token Settings](https://github.com/settings/tokens).
2. **Classic token** – scopes: `repo`, `workflow` (workflow files), `delete_repo` (only if you want to delete repositories).
3. **Fine-grained token** – repository permissions: Administration, Contents, Workflows and Pull requests (read & write), plus Metadata (read).
4. For organizations that use SAML SSO, click **Configure SSO → Authorize** on the token.
5. Paste the token into the login card.

---

## 👨‍💻 About the Developer

**Vivek Pandey**  
_Data & Cloud Engineer_  
📍 Noida, Uttar Pradesh, India  
✉️ [vivekpandey.iimt@gmail.com](mailto:vivekpandey.iimt@gmail.com)

### Expertise & Stack

- **Data Engineering & Cloud**: Azure Databricks, PySpark, Databricks Lakehouse, Unity Catalog, Kafka, AWS S3, Azure Data Lake, Azure Key Vault, Azure SQL.
- **Languages**: Python, SQL, JavaScript/React.
- **Education**: B.Tech in Electronics & Communication Engineering (IIMT College of Engineering).

---

Licensed under the [MIT License](LICENSE).
