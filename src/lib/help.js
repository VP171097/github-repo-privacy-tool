// Text shown when a user clicks the ⓘ next to an option.
// Each entry: { title, text, steps? (ordered how-to), tip? }
// src/__tests__/help.test.js checks that every <Help id="..."> used in the UI exists here.

export const HELP = {
  // ---- App shell ----
  'app.about': {
    title: 'About',
    text: 'Shows what this app does, how your token is protected, and who built it.',
    steps: ['Click About.', 'Switch between the two tabs in the dialog.', 'Close it with the Close button or Esc.']
  },
  'app.disconnect': {
    title: 'Disconnect',
    text: 'Signs out: forgets the token in this browser tab, removes it from this device if you had chosen to remember it, and clears the undo history.',
    tip: 'Do this on shared computers when you are done.'
  },
  'app.theme': { title: 'Light / dark theme', text: 'Switches the colour theme. Your choice is remembered on this device.' },
  'app.rateLimit': {
    title: 'GitHub API quota',
    text: 'GitHub allows about 5,000 API requests per hour per token. This shows how many are left. When it runs low the app pauses by itself until the reset time, and it backs off automatically if GitHub says you are going too fast.',
    tip: 'If you see "waiting", just let it run - nothing is lost.'
  },
  'app.history': {
    title: 'Undo history',
    text: 'Every change made by a bulk run is recorded with its previous state, so you can revert a whole batch. History is kept only until you close this browser tab.',
    steps: ['Open Undo history below the tabs.', 'Pick a batch and click Undo batch.', 'Check the report that appears.']
  },

  // ---- Sign-in ----
  'auth.token': {
    title: 'Personal Access Token',
    text: 'A GitHub token that lets this app act on your behalf. It is sent only to api.github.com from your browser.',
    steps: [
      'Open GitHub -> Settings -> Developer settings -> Personal access tokens.',
      'Create a classic token with the repo, workflow and (to delete repos) delete_repo scopes, or a fine-grained token with Administration, Contents, Workflows and Pull requests read & write.',
      'Paste it here and click Connect.'
    ]
  },
  'auth.showToken': {
    title: 'Show / hide token',
    text: 'Reveals the token text so you can check what you pasted. Hide it again before sharing your screen.'
  },
  'auth.remember': {
    title: 'Remember on this device',
    text: "Off (default): the token stays in memory and is gone when you close or reload the tab. On: it is saved in this browser's local storage so you are signed in next time.",
    tip: 'Leave this off on shared or work computers.'
  },
  'auth.connect': { title: 'Connect', text: 'Checks the token with GitHub, then loads every repository you can access (all pages).' },

  // ---- User bar / tabs ----
  'bar.refresh': { title: 'Refresh repos', text: 'Reloads the repository list from GitHub. Use it after changes made outside this app.' },
  'token.check': {
    title: 'Token check',
    text: 'Compares your token with what the current tab needs. Classic tokens are checked exactly; fine-grained tokens cannot be inspected, so the needed permissions are listed instead.',
    tip: 'If an action fails with "Resource not accessible", add the listed permission and reconnect.'
  },
  'tab.visibility': {
    title: 'Visibility & Archival tab',
    text: 'Make repositories public or private, archive or unarchive them, or delete them.'
  },
  'tab.security': {
    title: 'Security & Branches tab',
    text: 'Turn on Dependabot alerts, security updates and secret scanning, auto-delete merged branches, or rename the default branch.'
  },
  'tab.protection': { title: 'Branch Protection tab', text: "Apply protection rules to each repository's default branch." },
  'tab.workflows': {
    title: 'Actions Workflow Injector tab',
    text: 'Commit a GitHub Actions workflow or Dependabot config to many repositories.'
  },
  'tab.features': { title: 'Feature Toggles tab', text: 'Switch Issues, Wiki, Projects and Discussions on or off in bulk.' },
  'tab.topics': { title: 'Topics & Tags tab', text: 'Add, remove or replace topics on many repositories.' },
  'tab.collaborators': { title: 'Collaborators tab', text: 'Invite a user to, or remove them from, many repositories.' },
  'tab.files': {
    title: 'License & Files tab',
    text: 'Commit standard files (LICENSE, SECURITY.md, issue and PR templates, CODEOWNERS...) to many repositories.'
  },
  'tab.prs': {
    title: 'PR Descriptions tab',
    text: 'Find and replace text in pull request descriptions - including closed and merged ones.'
  },
  'tab.audit': {
    title: 'Audit tab',
    text: 'A health dashboard: finds repositories with no license, no description, no topics, stale activity, unprotected default branch or no CI.'
  },

  // ---- Search, filters, selection ----
  'filter.search': { title: 'Search', text: 'Filters the list by repository name, owner/name, description or topic as you type.' },
  'filter.visibility': { title: 'Visibility filter', text: 'Show all repositories, only public ones, or only private ones.' },
  'filter.state': {
    title: 'State filter',
    text: 'Active shows normal repos, Archived shows read-only repos, All shows both. Archived repos cannot be changed until unarchived.'
  },
  'filter.language': { title: 'Language filter', text: 'Show only repositories whose main language is the one you pick.' },
  'filter.owner': { title: 'Owner / organization filter', text: 'Show only repositories owned by one user or organization.' },
  'filter.topic': { title: 'Topic filter', text: 'Show only repositories tagged with a topic.' },
  'filter.pushed': { title: 'Last push filter', text: 'Filter by when code was last pushed. "Older than a year" finds abandoned repos.' },
  'filter.sort': { title: 'Sort', text: 'Orders the list by recent activity, name, stars or size.' },
  'select.public': { title: 'Select all public', text: 'Selects every public repository that matches the current filters.' },
  'select.all': {
    title: 'Select all filtered',
    text: 'Selects every repository that matches the current filters. Actions in the tabs apply to the selected repositories.'
  },
  'select.clear': { title: 'Clear selection', text: 'Unselects every repository.' },
  'group.name': { title: 'Group name', text: 'A name for the current selection so you can reselect the same repositories later.' },
  'group.save': {
    title: 'Save selection as group',
    text: 'Stores the names of the selected repositories under the group name, on this device only.',
    steps: ['Select repositories.', 'Type a group name.', 'Click Save group.']
  },
  'group.apply': { title: 'Saved groups', text: 'Pick a saved group to select its repositories (those that still exist).' },
  'group.delete': { title: 'Delete group', text: 'Removes the chosen saved group. The repositories themselves are not touched.' },
  'card.checkbox': {
    title: 'Select repository',
    text: 'Tick to include this repository in bulk actions. Press Space or Enter when it is focused.'
  },

  // ---- Visibility tab ----
  'vis.private': {
    title: 'Make private',
    text: 'Changes the selected public repositories to private. Already-private ones are skipped.',
    steps: ['Select repositories.', 'Click the button.', 'Review the preview and type CONFIRM.'],
    tip: 'Forks of a repo and GitHub Pages sites can be affected by going private.'
  },
  'vis.public': {
    title: 'Make public',
    text: 'Changes the selected private repositories to public - anyone can then read the code and history. Already-public ones are skipped.',
    tip: 'Check for secrets in the history first.'
  },
  'vis.archive': { title: 'Archive', text: 'Makes the selected repositories read-only. You can unarchive later.' },
  'vis.unarchive': {
    title: 'Unarchive',
    text: 'Makes archived repositories writable again. Set the State filter to Archived to find them.'
  },
  'vis.delete': {
    title: 'Delete permanently',
    text: 'Permanently deletes the selected repositories. This cannot be undone from this app. You must type the full name of every repository to confirm.',
    steps: ['Select repositories.', 'Click Delete.', 'Paste or type each full name (owner/repo), one per line.'],
    tip: 'Needs the delete_repo scope.'
  },

  // ---- Branch protection ----
  'prot.requirePR': {
    title: 'Require pull request reviews',
    text: 'Changes to the default branch must go through a pull request with approvals.'
  },
  'prot.approvals': {
    title: 'Required approvals',
    text: 'How many approving reviews a pull request needs (1-6). Only used when "Require pull request reviews" is on.'
  },
  'prot.statusChecks': {
    title: 'Require status checks',
    text: 'Pull requests must be up to date with the base branch before merging. Add specific required checks on GitHub afterwards.'
  },
  'prot.enforceAdmins': { title: 'Include administrators', text: 'Applies the rules to repository admins too, so nobody can bypass them.' },
  'prot.forcePush': { title: 'Block force pushes', text: 'Prevents rewriting history on the default branch.' },
  'prot.deletions': { title: 'Block branch deletion', text: 'Prevents the default branch from being deleted.' },
  'prot.apply': {
    title: 'Apply protection',
    text: 'Writes these rules to the default branch of each selected repository (replacing existing rules). The previous rules are saved in the undo history.',
    tip: 'Branch protection on private repos needs a paid GitHub plan.'
  },

  // ---- Workflows ----
  'wf.template': {
    title: 'Workflow template',
    text: 'Click a card to load a ready-made file into the editor below. You can edit it before committing.'
  },
  'wf.path': { title: 'File path', text: 'Where the file is written in each repository, for example .github/workflows/ci.yml.' },
  'wf.yaml': { title: 'YAML content', text: 'The exact file content. {{OWNER}}, {{REPO}} and {{YEAR}} are replaced for each repository.' },
  'wf.overwrite': {
    title: 'Overwrite existing files',
    text: 'Off (default): repositories that already have this file are skipped. On: the file is replaced (the old version is saved in the undo history).'
  },
  'wf.apply': {
    title: 'Inject workflow',
    text: 'Commits the file to the default branch of every selected repository.',
    tip: 'Classic tokens need the workflow scope for files under .github/workflows.'
  },

  // ---- Security ----
  'sec.vuln': {
    title: 'Dependabot alerts',
    text: 'Notifies you when a dependency has a known vulnerability. Pick Enable, Disable, or No change.'
  },
  'sec.autofix': {
    title: 'Dependabot security updates',
    text: 'Automatically opens pull requests that upgrade vulnerable dependencies. Needs Dependabot alerts to be on.'
  },
  'sec.secretScanning': {
    title: 'Secret scanning',
    text: 'Detects API keys and tokens committed to the repository. Free for public repos; private repos need GitHub Advanced Security.'
  },
  'sec.pushProtection': {
    title: 'Secret push protection',
    text: 'Blocks pushes that contain recognised secrets before they reach the repo.'
  },
  'sec.deleteBranch': { title: 'Auto-delete merged branches', text: "Deletes a pull request's branch automatically after it is merged." },
  'sec.rename': {
    title: 'Rename default branch',
    text: 'Tick to rename the default branch of every selected repository that currently uses the "From" name. Others are skipped.'
  },
  'sec.renameFrom': {
    title: 'Rename default branch: from',
    text: 'Only repositories whose default branch has exactly this name are renamed, for example master.'
  },
  'sec.renameTo': {
    title: 'Rename default branch: to',
    text: 'The new name, for example main. Leave empty to skip renaming. GitHub redirects old links and updates open pull requests.',
    tip: 'Local clones need: git branch -m old new && git fetch && git branch -u origin/new new.'
  },
  'sec.apply': {
    title: 'Apply security settings',
    text: 'Applies every setting that is not "No change" to the selected repositories. Settings already in the wanted state are skipped, and the previous values go to the undo history.'
  },

  // ---- Features ----
  'feat.issues': { title: 'Issues', text: 'Tick to turn Issues on, untick to turn them off for the selected repositories.' },
  'feat.wiki': { title: 'Wiki', text: 'Tick to turn the Wiki on, untick to turn it off.' },
  'feat.projects': { title: 'Projects', text: 'Tick to turn repository Projects on, untick to turn them off.' },
  'feat.discussions': { title: 'Discussions', text: 'Tick to turn Discussions on, untick to turn them off.' },
  'feat.apply': {
    title: 'Apply features',
    text: 'Sets all four toggles exactly as shown on every selected repository. Repositories that already match are skipped.'
  },

  // ---- Topics ----
  'topics.mode': {
    title: 'Topic mode',
    text: 'Add appends to the existing topics, Remove deletes only the listed ones, Replace overwrites all topics with your list.'
  },
  'topics.input': {
    title: 'Topics',
    text: 'Comma-separated, lowercase letters, numbers and hyphens, for example react, data-engineering.'
  },
  'topics.apply': {
    title: 'Apply topics',
    text: 'Updates the topics of each selected repository. Repositories whose topics would not change are skipped.'
  },

  // ---- Collaborators ----
  'collab.action': {
    title: 'Invite or remove',
    text: 'Invite sends an invitation (or changes the role of an existing collaborator). Remove revokes access.'
  },
  'collab.user': { title: 'GitHub username', text: 'The username only, without @, for example octocat.' },
  'collab.role': { title: 'Role', text: 'Read can view, Write can push, Admin can manage settings.' },
  'collab.apply': {
    title: 'Apply collaborator change',
    text: "Runs the invite or removal on every selected repository. The user's previous role is stored for undo. Pending invitations are not cancelled by undo - cancel them in the repository's Settings -> Collaborators."
  },

  // ---- Files ----
  'file.template': {
    title: 'File template',
    text: 'Click a card to load a standard file. {{OWNER}}, {{REPO}} and {{YEAR}} are filled in per repository.'
  },
  'file.path': {
    title: 'File path',
    text: 'Where the file is written, for example LICENSE or .github/CODEOWNERS. Folders are created automatically.'
  },
  'file.content': { title: 'File content', text: 'The exact text to commit. Edit it freely before applying.' },
  'file.overwrite': {
    title: 'Overwrite existing files',
    text: 'Off (default): repositories that already have this file are skipped. On: the file is replaced and the old version is stored in the undo history.'
  },
  'file.apply': { title: 'Commit file', text: 'Commits the file to the default branch of every selected repository.' },

  // ---- Pull requests ----
  'pr.state': {
    title: 'Which pull requests',
    text: 'Open only, closed and merged only, or all. Descriptions of closed and merged pull requests can be edited too.'
  },
  'pr.load': {
    title: 'Load PRs',
    text: 'Fetches the pull requests of the selected repositories. Do this before searching.',
    steps: ['Select repositories in the list.', 'Choose which PRs.', 'Click Load.']
  },
  'pr.find': {
    title: 'Find text',
    text: 'The text to look for in descriptions - for example a sentence you want to remove. Line breaks are matched whether the PR uses LF or CRLF.'
  },
  'pr.replace': {
    title: 'Replace with',
    text: 'What to put instead. Leave empty to delete the found text. In regex mode you can use $1, $2 and $&.'
  },
  'pr.regex': { title: 'Regular expression', text: 'Treat the find text as a JavaScript regular expression instead of plain text.' },
  'pr.case': { title: 'Case sensitive', text: 'When on, "Foo" does not match "foo".' },
  'pr.tidy': {
    title: 'Tidy leftovers',
    text: 'When removing text, also removes the extra space or empty line it leaves behind. Has no effect when the replacement is not empty.'
  },
  'pr.onlyMatching': { title: 'Show only PRs that change', text: 'Hides pull requests where the edit would change nothing.' },
  'pr.selectAll': { title: 'Select all matching', text: 'Ticks every listed pull request whose description would change.' },
  'pr.clear': { title: 'Clear PR selection', text: 'Unticks all pull requests.' },
  'pr.backup': {
    title: 'Download backup',
    text: 'Saves the current descriptions of the ticked pull requests as a JSON file before you change them.'
  },
  'pr.apply': {
    title: 'Apply to PRs',
    text: 'Writes the new description to each ticked pull request. The old text is kept in the undo history (this tab session).',
    steps: [
      'Load PRs.',
      'Enter find / replace text and check the red/green preview.',
      'Tick the PRs, optionally download a backup, then Apply.'
    ]
  },

  // ---- Audit ----
  'audit.staleDays': { title: 'Stale after (days)', text: 'A repository counts as stale when its last push was longer ago than this.' },
  'audit.deep': {
    title: 'Run deep audit',
    text: 'Also checks branch protection and CI workflows. This needs 2 API calls per repository, so it is optional and runs slowly on big lists.'
  },
  'audit.card': {
    title: 'Issue card',
    text: 'Shows how many repositories have this problem. Click Select to select them and then fix them from another tab.'
  },
  'audit.select': {
    title: 'Select affected repos',
    text: 'Selects exactly the repositories with this problem so you can use the other tabs on them.'
  },

  // ---- Dialogs / reports ----
  'modal.preview': {
    title: 'Preview',
    text: 'Every repository (or pull request) and what will change. Items marked "skip" are already in the wanted state and will not be touched.'
  },
  'modal.confirm': { title: 'Confirmation', text: 'Type CONFIRM to enable the button. This extra step prevents accidental bulk changes.' },
  'modal.names': {
    title: 'Type the repository names',
    text: "For permanent deletion, enter every repository's full name (owner/repo), one per line. Pasting is fine. The button unlocks only when the list matches exactly."
  },
  'progress.stop': {
    title: 'Stop',
    text: 'Stops after the item currently running. Remaining items are marked skipped. Finished changes stay applied (and can be undone from the history).'
  },
  'report.table': {
    title: 'Results report',
    text: 'What happened for each item: success, failed (with a hint on how to fix it) or skipped.'
  },
  'report.retry': {
    title: 'Retry failed',
    text: 'Runs the same action again, only on the items that failed. Useful after fixing a permission or after a rate-limit wait.'
  },
  'report.csv': { title: 'Export CSV', text: 'Downloads the results as a spreadsheet-friendly CSV file.' },
  'report.json': { title: 'Export JSON', text: 'Downloads the results as JSON.' },
  'report.dismiss': { title: 'Dismiss report', text: 'Hides the report. The undo history keeps the changes.' },
  'undo.batch': {
    title: 'Undo batch',
    text: 'Reverts every change from this run that has not been reverted yet, restoring the values stored before the run. Deleted repositories cannot be restored.'
  },
  'undo.clear': { title: 'Clear history', text: 'Forgets the saved previous states. After this the earlier runs can no longer be undone.' },
  'log.clear': { title: 'Clear logs', text: 'Empties the activity log on screen. It does not undo anything.' },
  'about.modal': { title: 'About dialog', text: 'Application overview and developer details.' }
};

export function getHelp(id) {
  return HELP[id];
}
