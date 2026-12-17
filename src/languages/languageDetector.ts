
import * as path from "path";
import * as vscode from "vscode";

import { CPRunnerConfig, LanguageId } from "../config/types";

import { resolveWorkspacePath } from "../workspace/paths";

export function detectLanguageFromFile(
    filePath: string
): LanguageId | undefined {
    const extension = path.extname(filePath).toLowerCase();

    switch (extension) {
        case ".cpp":
        case ".cc":
        case ".cxx":
        case ".c":
            return "cpp";

        case ".py":
            return "python";

        case ".java":
            return "java";

        default:
            return undefined;
    }
}

export function isFileInsideWorkspace(
    root: string,
    filePath: string
): boolean {
    const relative = path.relative(
        path.resolve(root),
        path.resolve(filePath)
    );

    return (
        relative !== "" &&
        !relative.startsWith(".." + path.sep) &&
        relative !== ".." &&
        !path.isAbsolute(relative)
    );
}


export function getActiveLanguage(
    root: string,
    config: CPRunnerConfig,
    context: vscode.ExtensionContext
): LanguageId {
    const editor = vscode.window.activeTextEditor;

    const selected = context.workspaceState.get<LanguageId>(
        "cp-runner.selectedLanguage"
    );

    const selectedUri = context.workspaceState.get<string>(
        "cp-runner.selectedForUri"
    );

    if (editor) {
        const activeUri = editor.document.uri.toString();

        // A manual selection applies to the editor where
        // the user made that selection.
        if (
            selected &&
            selectedUri === activeUri
        ) {
            return selected;
        }

        // Otherwise, detect from the active source file.
        if (
            editor.document.uri.scheme === "file" &&
            isFileInsideWorkspace(
                root,
                editor.document.uri.fsPath
            )
        ) {
            const detected = detectLanguageFromFile(
                editor.document.uri.fsPath
            );

            if (detected) {
                return detected;
            }
        }
    }

    // Fall back to the last explicit selection.
    if (selected) {
        return selected;
    }

    return config.defaultLanguage;
}


export function getConfiguredSourcePath(
    root: string,
    config: CPRunnerConfig,
    language: LanguageId
): string {
    return resolveWorkspacePath(
        root,
        config.languages[language].source
    );
}
