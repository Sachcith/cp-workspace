import * as fs from "fs";
import * as vscode from "vscode";
import * as path from "path";

import { loadConfig } from "../config/configManager";
import { getCPWorkspaceRoot } from "../workspace/workspaceManager";

import {
    getSourcePath,
    getTemplatePath,
    getInputPath,
    getExpectedPath,
    getOutputPath
} from "../workspace/paths";

import { getActiveLanguage } from "../languages/languageDetector";
import { runCPProgram } from "../execution/executionService";

async function runCommand(
    context: vscode.ExtensionContext,
    fullTest: boolean
): Promise<void> {
    const root = await getCPWorkspaceRoot(context);

    if (!root) {
        vscode.window.showWarningMessage(
            "Open or initialize a CP Runner workspace first."
        );
        return;
    }

    try {
        const result = await runCPProgram(
            root,
            context,
            fullTest
        );

        const message = fullTest
            ? `CP Runner: ${result.status}`
            : `CP Runner: ${result.status} (${result.language.toUpperCase()})`;

        if (
            result.status === "SUCCESS" ||
            result.status === "ACCEPTED"
        ) {
            vscode.window.showInformationMessage(message);
        } else if (result.status === "WRONG ANSWER") {
            vscode.window.showWarningMessage(message);
        } else {
            vscode.window.showErrorMessage(message);
        }
        
        const outputPath = getOutputPath(
            root,
            loadConfig(root)
        );

        const outputUri = vscode.Uri.file(outputPath);

        // Check whether output.txt is already visible in any editor group.
        const existingEditor = vscode.window.visibleTextEditors.find(
            editor => editor.document.uri.toString() === outputUri.toString()
        );

        if (!existingEditor) {
            const document = await vscode.workspace.openTextDocument(
                outputUri
            );

            // Only open it when it isn't already visible.
            await vscode.window.showTextDocument(
                document,
                {
                    preview: false,
                    viewColumn: vscode.window.activeTextEditor?.viewColumn
                }
            );
        }

    } catch (error) {
        vscode.window.showErrorMessage(
            `CP Runner failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}

export async function quickRun(
    context: vscode.ExtensionContext
): Promise<void> {
    await runCommand(context, false);
}

export async function fullTest(
    context: vscode.ExtensionContext
): Promise<void> {
    await runCommand(context, true);
}

export async function resetSource(
    context: vscode.ExtensionContext
): Promise<void> {
    const root = await getCPWorkspaceRoot(context);

    if (!root) {
        vscode.window.showWarningMessage(
            "Open or initialize a CP Runner workspace first."
        );
        return;
    }

    try {
        const config = loadConfig(root);

        const language = getActiveLanguage(
            root,
            config,
            context
        );

        const sourcePath = getSourcePath(
            root,
            config,
            language
        );

        const templatePath = getTemplatePath(
            root,
            config,
            language
        );

        if (!fs.existsSync(templatePath)) {
            vscode.window.showErrorMessage(
                `Template not found: ${templatePath}`
            );
            return;
        }

        const shouldConfirmReset =
            config.ui?.confirmReset ?? true;

        if (shouldConfirmReset) {
            const confirmation =
                await vscode.window.showWarningMessage(
                    `Reset ${language.toUpperCase()} source? Existing source content will be replaced.`,
                    { modal: true },
                    "Reset Source"
                );

            if (confirmation !== "Reset Source") {
                return;
            }
        }

        let content = fs.readFileSync(
            templatePath,
            "utf8"
        );

        const marker = content.indexOf("$$");

        content = content.replace("$$", "");

        const uri = vscode.Uri.file(sourcePath);

        let document: vscode.TextDocument;

        if (fs.existsSync(sourcePath)) {
            document = await vscode.workspace.openTextDocument(uri);
        } else {
            fs.mkdirSync(
                path.dirname(sourcePath),
                { recursive: true }
            );

            fs.writeFileSync(sourcePath, content, "utf8");

            document = await vscode.workspace.openTextDocument(uri);
        }

        const edit = new vscode.WorkspaceEdit();

        const fullRange = new vscode.Range(
            document.positionAt(0),
            document.positionAt(document.getText().length)
        );

        edit.replace(uri, fullRange, content);

        const success = await vscode.workspace.applyEdit(edit);

        if (!success) {
            throw new Error("Could not update source document.");
        }

        const updatedDocument =
            await vscode.workspace.openTextDocument(uri);

        await updatedDocument.save();

        const editor = await vscode.window.showTextDocument(
            updatedDocument
        );

        if (marker >= 0) {
            const position = updatedDocument.positionAt(
                marker
            );

            editor.selection = new vscode.Selection(
                position,
                position
            );

            editor.revealRange(
                new vscode.Range(position, position),
                vscode.TextEditorRevealType.InCenter
            );
        }

        vscode.window.showInformationMessage(
            `${language.toUpperCase()} source reset.`
        );

    } catch (error) {
        vscode.window.showErrorMessage(
            `Reset failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}

export async function clearTestcases(
    context: vscode.ExtensionContext
): Promise<void> {
    const root = await getCPWorkspaceRoot(context);

    if (!root) {
        vscode.window.showWarningMessage(
            "Open or initialize a CP Runner workspace first."
        );
        return;
    }

    try {
        const config = loadConfig(root);

        const files = [
            getInputPath(root, config),
            getExpectedPath(root, config),
            getOutputPath(root, config)
        ];

        for (const file of files) {
            const uri = vscode.Uri.file(file);

            const openDocument =
                vscode.workspace.textDocuments.find(
                    document =>
                        document.uri.toString() === uri.toString()
                );

            if (openDocument) {
                const edit = new vscode.WorkspaceEdit();

                edit.delete(
                    uri,
                    new vscode.Range(
                        openDocument.positionAt(0),
                        openDocument.positionAt(
                            openDocument.getText().length
                        )
                    )
                );

                await vscode.workspace.applyEdit(edit);
                await openDocument.save();
            } else {
                fs.mkdirSync(
                    path.dirname(file),
                    { recursive: true }
                );

                fs.writeFileSync(file, "", "utf8");
            }
        }

        vscode.window.showInformationMessage(
            "CP Runner testcases and output cleared."
        );

    } catch (error) {
        vscode.window.showErrorMessage(
            `Clear testcases failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}

export function registerExecutionCommands(
    context: vscode.ExtensionContext
): void {
    context.subscriptions.push(
        vscode.commands.registerCommand(
            "cp-runner.quickRun",
            () => quickRun(context)
        ),

        vscode.commands.registerCommand(
            "cp-runner.fullTest",
            () => fullTest(context)
        ),

        vscode.commands.registerCommand(
            "cp-runner.reset",
            () => resetSource(context)
        ),

        vscode.commands.registerCommand(
            "cp-runner.clearTestcases",
            () => clearTestcases(context)
        )
    );
}
