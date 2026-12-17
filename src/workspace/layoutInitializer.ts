import * as path from "path";
import * as vscode from "vscode";

import { LanguageId } from "../config/types";
import { loadConfig } from "../config/configManager";

import {
    getSourcePath,
    getInputPath,
    getExpectedPath,
    getOutputPath
} from "./paths";

export const PENDING_LAYOUT_KEY = "cp-runner.pendingInitialLayout";

interface PendingLayout {
    root: string;
    language: LanguageId;
}


export async function initializeWorkspaceLayout(
    sourcePath: string,
    inputPath: string,
    expectedPath: string,
    outputPath: string
): Promise<void> {

    // Close sidebars.
    await vscode.commands.executeCommand(
        "workbench.action.closeSidebar"
    );

    await vscode.commands.executeCommand(
        "workbench.action.closeAuxiliaryBar"
    );

    // Close existing editor groups and establish a clean layout.
    await vscode.commands.executeCommand(
        "workbench.action.closeAllGroups"
    );

    await vscode.commands.executeCommand(
        "workbench.action.editorLayoutTwoColumns"
    );

    const openInColumn = async (
        filePath: string,
        column: vscode.ViewColumn
    ) => {
        const document =
            await vscode.workspace.openTextDocument(filePath);

        await vscode.window.showTextDocument(document, {
            viewColumn: column,
            preview: false,
            preserveFocus: false
        });
    };

    // Left: source.
    await openInColumn(sourcePath, vscode.ViewColumn.One);

    // Right: input.
    await openInColumn(inputPath, vscode.ViewColumn.Two);

    // Split the right group below.
    await vscode.commands.executeCommand(
        "workbench.action.moveEditorToBelowGroup"
    );

    // Explicitly create the middle and bottom groups.
    await vscode.commands.executeCommand(
        "workbench.action.newGroupBelow"
    );

    await openInColumn(expectedPath, vscode.window.tabGroups.activeTabGroup.viewColumn);

    await vscode.commands.executeCommand(
        "workbench.action.newGroupBelow"
    );

    await openInColumn(outputPath, vscode.window.tabGroups.activeTabGroup.viewColumn);

    // Restore source focus.
    await vscode.commands.executeCommand(
        "workbench.action.focusFirstEditorGroup"
    );
}


function pathsEqual(a: string, b: string): boolean {
    const first = path.resolve(a);
    const second = path.resolve(b);

    return process.platform === "win32"
        ? first.toLowerCase() === second.toLowerCase()
        : first === second;
}

export async function applyPendingWorkspaceLayout(
    context: vscode.ExtensionContext
): Promise<void> {
    const pending = context.globalState.get<PendingLayout>(
        PENDING_LAYOUT_KEY
    );

    if (!pending) return;

    const workspaceFolder = vscode.workspace.workspaceFolders?.find(
        folder => pathsEqual(folder.uri.fsPath, pending.root)
    );

    if (!workspaceFolder) return;

    // Consume the request before arranging the layout.
    await context.globalState.update(
        PENDING_LAYOUT_KEY,
        undefined
    );

    try {
        const config = loadConfig(pending.root);

        await initializeWorkspaceLayout(
            getSourcePath(pending.root, config, pending.language),
            getInputPath(pending.root, config),
            getExpectedPath(pending.root, config),
            getOutputPath(pending.root, config)
        );
    } catch (error) {
        vscode.window.showWarningMessage(
            `CP Runner could not arrange the editor layout: ${
                error instanceof Error ? error.message : String(error)
            }`
        );
    }
}
