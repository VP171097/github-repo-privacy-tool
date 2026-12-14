# 🛡️ GitHub Developer Power Suite & Repository Privacy Manager

A modern, local, privacy-first web application designed for GitHub developers and data engineers to manage repository visibility, enforce branch protection rules, inject CI/CD workflows, manage access control, and automate bulk repository maintenance.

Created by **Vivek Pandey** (Senior Associate Consultant at Infosys Limited).

---

## 🌟 Key Features

### 1. 🛡️ Visibility & Archival Manager
- **Bulk Visibility Toggle**: Convert repositories from Public to Private or Private to Public in seconds.
- **Bulk Archival**: Archive inactive or read-only repositories, or unarchive restored projects.
- **Bulk Repository Deletion**: Safely delete test or disposable repositories with two-step validation.

### 2. 🔒 Branch Protection Rules Engine
- **Enforce PR Approvals**: Require code review approvals before merging into default branches (`main` / `master`).
- **Block Force-Pushes & Deletions**: Enforce repository stability across your developer team.

### 3. 🤖 GitHub Actions Workflow Injector
- Pre-packaged templates:
  - ⚡ **Node.js / React CI Build** (`.github/workflows/ci.yml`)
  - 🤖 **Dependabot Security Config** (`.github/dependabot.yml`)
  - 🧹 **Auto Stale Issue & PR Closer** (`.github/workflows/stale.yml`)
- **Custom YAML Injector**: Commit custom GitHub Actions scripts directly to default branches.

### 4. ⚙️ Feature Toggles Suite
- Bulk enable or disable **Issues**, **Wiki**, **GitHub Projects**, and **Discussions**.

### 5. 🏷️ Topics & Repository Tags
- Bulk add, remove, or replace repository topics (e.g. `react`, `data-engineering`, `pyspark`, `azure`).

### 6. 👥 Collaborator & Access Control
- Bulk invite team members with specific roles (`Read`, `Write`, `Admin`).
- Bulk revoke collaborator permissions for departed team members.

### 7. 📜 Standard Files & License Generator
- Bulk commit standard repository files such as `LICENSE` (MIT) and `.gitignore` across repositories missing them.

---

## 🔒 Security & Token Protection Architecture

Your security is the top priority. The application enforces a **Zero-Trust Client-Only Model**:

1. **100% Client-Side Direct REST Integration**:
   - Requests are sent directly from your browser to `https://api.github.com`.
   - **No Backend / No Proxy**: There is zero middleman server or third-party backend.

2. **In-Memory Token Lifetime**:
   - Your Personal Access Token (PAT) is used strictly for HTTPS headers (`Authorization: Bearer <PAT>`).
   - Token data is never logged, transmitted, or shared.

3. **Open & Auditable Code**:
   - All source code runs transparently in your local environment.

---

## 🚀 Step-by-Step Setup & Usage Guide

### Prerequisites
- Node.js (v18.x or higher)
- npm or yarn

### Installation & Launch

1. Clone the repository from a directory such as `Documents`, `Projects`, or `Repos`:

   ```bash
   git clone https://github.com/VP171097/github-repo-privacy-tool.git
   cd github-repo-privacy-tool
   ```

   If you already cloned the repository, open a terminal inside the project folder and skip the `git clone` and `cd` commands. Do not run `cd github-repo-privacy-tool` when you are already inside that folder.

2. Install the project dependencies from the project folder:

   ```bash
   npm ci
   ```

   If `npm ci` reports that the lock file is missing or out of date, use `npm install` instead.

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open the local address printed in the terminal (usually `http://localhost:5173`). Keep the terminal open while using the application.

4. Create and preview a production build:

   ```bash
   npm run build
   npm run preview
   ```

   The production preview is also served at a local address printed in the terminal.

---

## 🔑 Generating a GitHub Personal Access Token (PAT)

1. Go to [GitHub Token Settings](https://github.com/settings/tokens).
2. Click **Generate new token (classic)** or **Fine-grained token**.
3. Select the required scope:
   - `repo` (Full control of private and public repositories)
   - `workflow` (For injecting GitHub Actions YAML workflows)
4. Copy the token and paste it into the application's login card.

---

## 👨‍💻 About the Developer

**Vivek Pandey**  
*Senior Associate Consultant at Infosys Limited*  
📍 Noida, Uttar Pradesh, India  
✉️ [vivekpandey.iimt@gmail.com](mailto:vivekpandey.iimt@gmail.com)  

### Expertise & Stack
- **Data Engineering & Cloud**: Azure Databricks, PySpark, Databricks Lakehouse, Unity Catalog, Kafka, AWS S3, Azure Data Lake, Azure Key Vault, Azure SQL.
- **Languages**: Python, SQL, JavaScript/React.
- **Experience**: Senior Associate Consultant at Infosys Limited (2025–Present), Systems Engineer at Tata Consultancy Services (2020–2025), Hardware Design Engineer at Satyam Software Solutions.
- **Education**: B.Tech in Electronics & Communication Engineering (IIMT College of Engineering).
