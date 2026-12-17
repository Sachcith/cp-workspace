
import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";

export async function getCPWorkspaceRoot(
    context: vscode.ExtensionContext
): Promise<string | undefined> {
    const folders = vscode.workspace.workspaceFolders;

    // If the user has an active file, prefer its workspace folder.
    const activeEditor = vscode.window.activeTextEditor;

    if (activeEditor && folders) {
        const activeFolder = vscode.workspace.getWorkspaceFolder(
            activeEditor.document.uri
        );

        if (activeFolder) {
            return activeFolder.uri.fsPath;
        }
    }

    // A single open workspace is unambiguous.
    if (folders?.length === 1) {
        return folders[0].uri.fsPath;
    }

    // For multi-root workspaces, ask which folder to use.
    if (folders && folders.length > 1) {
        const selected = await vscode.window.showQuickPick(
            folders.map(folder => ({
                label: folder.name,
                description: folder.uri.fsPath,
                path: folder.uri.fsPath
            })),
            {
                placeHolder: "Select your CP Runner workspace"
            }
        );

        if (selected) {
            return selected.path;
        }
    }

    // Fall back to the last initialized workspace.
    const remembered = context.globalState.get<string>(
        "cp-runner.workspaceRoot"
    );

    if (remembered && fs.existsSync(remembered)) {
        return remembered;
    }

    return undefined;
}

export async function openRememberedWorkspace(
    context: vscode.ExtensionContext
): Promise<void> {
    const root = context.globalState.get<string>(
        "cp-runner.workspaceRoot"
    );

    if (!root || !fs.existsSync(root)) {
        vscode.window.showWarningMessage(
            "No remembered CP Runner workspace. Initialize one first."
        );
        return;
    }

    await vscode.commands.executeCommand(
        "vscode.openFolder",
        vscode.Uri.file(path.resolve(root)),
        true
    );
}
