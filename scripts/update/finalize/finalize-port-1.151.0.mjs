// Version-specific resolutions for porting the VSCodium ca7f7b4 lineage (local 1.150.00001) to VS Code 1.151.0.
// "ours" is the 1.150.0 port; port-rules.mjs runs afterwards for the recurring parts (agent SDKs, forks,
// pnpm allowBuilds, removed workspace packages, copilot SKU telemetry).
import { dropLines, edit, replace, resolve } from './port-lib.mjs';

// Custom-font patch: quick-input tree rows scale with the font size; 1.151 adds a caller-supplied minimum height.
resolve('src/vs/platform/quickinput/browser/tree/quickInputDelegate.ts', [
  () => '\t\treturn Math.max(FONT.sidebarSize22, this.minimumItemHeight);\n',
]);

// Custom-font import plus 1.151's imports for the new notification-center transition tests.
resolve('src/vs/workbench/test/browser/notificationsList.test.ts', [(ours, theirs) => ours + theirs]);

// Agent host: the Copilot, Claude and Codex providers stay unregistered (VSCodium removes them). 1.151 only added
// a constructor argument to the CopilotAgent registration.
resolve('src/vs/platform/agentHost/node/agentHostServerMain.ts', ['ours']);
resolve('src/vs/platform/agentHost/node/agentHostMain.ts', ['ours']);

// Agent-host telemetry: keep the 1.150 port's imports and add 1.151's assignment-context helper, which the
// cleanly merged turn and session events use. The client-connection event stays empty, as before.
resolve('src/vs/platform/agentHost/node/agentHostTelemetryReporter.ts', [
  (ours, theirs) => ours + theirs.split('\n').filter(l => l.includes("telemetry/common/assignmentContext.js'")).join('\n') + '\n',
  'ours',
]);

// VSCodium's 00-ext-github-remove-vscodedev: the vscode.dev link commands stay removed. 1.151 exported
// copyVscodeDevLink for a test and changed the `when` clauses of the share menus, so the patch hunk that drops
// those menus no longer applied.
resolve('extensions/github/src/commands.ts', ['ours']);
edit('extensions/github/package.json', s => {
  const start = s.indexOf('      "file/share": [\n');
  const end = s.indexOf('      "scm/historyItem/context": [\n');
  if (start < 0 || end < start) throw new Error('github share menus not found');
  const removed = s.slice(start, end);
  const commands = removed.match(/"command": "[^"]+"/g) ?? [];
  if (commands.length !== 6 || commands.some(c => !c.startsWith('"command": "github.copyVscodeDevLink'))) {
    throw new Error(`Unexpected commands in the github share menus: ${commands.join(', ')}`);
  }
  return s.slice(0, start) + s.slice(end);
});
// New in 1.151: getLink tests. Drop the one that calls the removed copyVscodeDevLink command function.
edit('extensions/github/src/test/github.test.ts', s => {
  s = dropLines(s, "import { copyVscodeDevLink } from '../commands.js';");
  s = replace(s, "import { getLink, getVscodeDevHost } from '../links.js';", "import { getLink } from '../links.js';");
  s = replace(s, 'commands, window, env, NotebookData,', 'commands, window, NotebookData,');
  const start = s.indexOf("\t\ttest('copies the repository link from File > Share when the active editor is not a file in a repository'");
  const end = s.indexOf("\t\ttest('returns no link for an untitled notebook or its cells'");
  if (start < 0 || end < start) throw new Error('copyVscodeDevLink test not found');
  return s.slice(0, start) + s.slice(end);
});

// New in 1.151: Mission Control reads the remote-control policy inputs from the Copilot API service, which VSCodium
// deletes. Without it the organization logins are unknown, which missionControlRemoteControlPolicy.ts treats as
// "member of none" (a requireSSO policy then denies), and there is no Copilot user refresh to listen to.
edit('src/vs/platform/agentHost/node/missionControl/missionControlHost.ts', s => {
  s = dropLines(s, "import { ICopilotApiService } from '../shared/copilotApiService.js';",
    '@ICopilotApiService private readonly _copilotApiService: ICopilotApiService,');
  const start = s.indexOf('\t\tif (this._copilotApiService.onDidRefreshCopilotUser) {\n');
  const end = s.indexOf('\t\tif (this._getCurrentCopilotToken()) {\n');
  if (start < 0 || end < start) throw new Error('onDidRefreshCopilotUser block not found');
  s = s.slice(0, start) + s.slice(end);
  return replace(s,
    '\tprivate async _readRemoteControlAuth(credential: string): Promise<IRemoteControlAuthContext> {\n' +
    '\t\tconst enterpriseHost = this._gitHubEndpoints.getEnterpriseHost?.();\n' +
    '\t\tconst organizations = enterpriseHost ? undefined : await this._copilotApiService.resolveOrganizationLogins?.(credential);\n' +
    '\t\treturn {\n\t\t\torganizations,\n\t\t\tenterpriseHost,\n\t\t};\n',
    '\tprivate async _readRemoteControlAuth(_credential: string): Promise<IRemoteControlAuthContext> {\n' +
    '\t\treturn {\n\t\t\torganizations: undefined,\n\t\t\tenterpriseHost: this._gitHubEndpoints.getEnterpriseHost?.(),\n\t\t};\n');
});
