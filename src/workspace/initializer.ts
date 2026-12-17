import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";

import { DEFAULT_CONFIG } from "../config/defaults";
import { CPRunnerConfig, LanguageId } from "../config/types";
import { loadConfig, saveConfig } from "../config/configManager";

import {
    resolveWorkspacePath,
    getSourcePath,
    getTemplatePath,
    getInputPath,
    getExpectedPath,
    getOutputPath,
    getBuildDirectory
} from "./paths";

import {
    ensureDirectory,
    ensureFile,
    copyFileIfMissing
} from "./fileManager";

import { DEFAULT_TEMPLATES } from "./templates";
import { PENDING_LAYOUT_KEY } from "./layoutInitializer";

export interface WorkspaceResult {
    root: string;
    created: string[];
    existing: string[];
}

function getLanguageDirectories(
    root: string,
    config: CPRunnerConfig
): string[] {
    return [
        resolveWorkspacePath(root, config.workspace.directories.cpp),
        resolveWorkspacePath(root, config.workspace.directories.python),
        resolveWorkspacePath(root, config.workspace.directories.java),
        resolveWorkspacePath(root, config.workspace.directories.testcases),
        resolveWorkspacePath(root, config.workspace.directories.output),
        getBuildDirectory(root, config)
    ];
}

export function initializeWorkspace(
    root: string,
    defaultLanguage: LanguageId
): WorkspaceResult {
    fs.mkdirSync(root, { recursive: true });

    const configPath = path.join(root, "config.json");

    let config: CPRunnerConfig;

    if (fs.existsSync(configPath)) {
        // Preserve existing configuration.
        config = loadConfig(root);
    } else {
        config = JSON.parse(JSON.stringify(DEFAULT_CONFIG)) as CPRunnerConfig;
        config.defaultLanguage = defaultLanguage;
        saveConfig(root, config);
    }

    const created: string[] = [];
    const existing: string[] = [];

    // Create required directories.
    for (const directory of getLanguageDirectories(root, config)) {
        const wasCreated = ensureDirectory(directory);

        (wasCreated ? created : existing).push(directory);
    }

    // Ensure every language has a template and source.
    const languages: LanguageId[] = [
        "cpp",
        "python",
        "java"
    ];

    for (const language of languages) {
        const templatePath = getTemplatePath(
            root,
            config,
            language
        );

        const sourcePath = getSourcePath(
            root,
            config,
            language
        );

        const templateCreated = ensureFile(
            templatePath,
            DEFAULT_TEMPLATES[language]
        );

        (templateCreated ? created : existing).push(templatePath);

        // If the source doesn't exist, initialize it from
        // the user's template, not necessarily our default.
        const sourceCreated = copyFileIfMissing(
            templatePath,
            sourcePath
        );

        (sourceCreated ? created : existing).push(sourcePath);
    }

    // Shared testcase and output files.
    const sharedFiles = [
        getInputPath(root, config),
        getExpectedPath(root, config),
        getOutputPath(root, config)
    ];

    for (const file of sharedFiles) {
        const wasCreated = ensureFile(file, "");

        (wasCreated ? created : existing).push(file);
    }

    return {
        root,
        created,
        existing
    };
}

export async function promptAndInitializeWorkspace(
    context: vscode.ExtensionContext
): Promise<void> {
    const folders = await vscode.window.showOpenDialog({
        canSelectFiles: false,
        canSelectFolders: true,
        canSelectMany: false,
        openLabel: "Initialize CP Runner Here",
        title: "Choose CP Runner workspace folder"
    });

    if (!folders || folders.length === 0) {
        return;
    }

    const root = folders[0].fsPath;

    const selected = await vscode.window.showQuickPick(
        [
            { label: "C++", value: "cpp" as LanguageId },
            { label: "Python", value: "python" as LanguageId },
            { label: "Java", value: "java" as LanguageId }
        ],
        {
            placeHolder: "Choose your default programming language"
        }
    );

    if (!selected) {
        return;
    }

    try {
        const result = initializeWorkspace(
            root,
            selected.value
        );

        await context.globalState.update(
            "cp-runner.workspaceRoot",
            root
        );

        const message =
            `CP Runner workspace initialized. ` +
            `${result.created.length} items created, ` +
            `${result.existing.length} already existed.`;

        vscode.window.showInformationMessage(message);

        const choice = await vscode.window.showInformationMessage(
            "Open this CP Runner workspace?",
            "Open in Current Window",
            "Open in New Window"
        );

        if (choice === "Open in Current Window") {
            await context.globalState.update(PENDING_LAYOUT_KEY, {
                root,
                language: selected.value
            });

            await vscode.commands.executeCommand(
                "vscode.openFolder",
                vscode.Uri.file(root),
                { forceNewWindow: false }
            );
        }
        else if (choice === "Open in New Window") {
            await context.globalState.update(PENDING_LAYOUT_KEY, {
                root,
                language: selected.value
            });

            await vscode.commands.executeCommand(
                "vscode.openFolder",
                vscode.Uri.file(root),
                { forceNewWindow: true }
            );
        }
        
    } catch (error) {
        vscode.window.showErrorMessage(
            `CP Runner initialization failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}
