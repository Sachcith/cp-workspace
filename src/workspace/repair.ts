
import * as fs from "fs";
import * as vscode from "vscode";
import * as path from "path";

import { CPRunnerConfig, LanguageId } from "../config/types";
import { DEFAULT_CONFIG } from "../config/defaults";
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
    copyFileIfMissing,
    overwriteFile
} from "./fileManager";

import { DEFAULT_TEMPLATES } from "./templates";

export interface RepairResult {
    created: string[];
    existing: string[];
}

export function repairWorkspace(
    root: string
): RepairResult {
    const configPath = path.join(root, "config.json");

    let config: CPRunnerConfig;

    if (fs.existsSync(configPath)) {
        config = loadConfig(root);
    } else {
        config = JSON.parse(JSON.stringify(DEFAULT_CONFIG)) as CPRunnerConfig;
        saveConfig(root, config);
    }

    const result: RepairResult = {
        created: [],
        existing: []
    };

    const directories = [
        config.workspace.directories.cpp,
        config.workspace.directories.python,
        config.workspace.directories.java,
        config.workspace.directories.testcases,
        config.workspace.directories.output
    ].map(directory =>
        resolveWorkspacePath(root, directory)
    );

    directories.push(getBuildDirectory(root, config));

    for (const directory of directories) {
        const wasCreated = ensureDirectory(directory);

        (wasCreated
            ? result.created
            : result.existing
        ).push(directory);
    }

    const languages: LanguageId[] = [
        "cpp",
        "python",
        "java"
    ];

    for (const language of languages) {
        const template = getTemplatePath(
            root,
            config,
            language
        );

        const source = getSourcePath(
            root,
            config,
            language
        );

        const templateCreated = ensureFile(
            template,
            DEFAULT_TEMPLATES[language]
        );

        (templateCreated
            ? result.created
            : result.existing
        ).push(template);

        const sourceCreated = copyFileIfMissing(
            template,
            source
        );

        (sourceCreated
            ? result.created
            : result.existing
        ).push(source);
    }

    const files = [
        getInputPath(root, config),
        getExpectedPath(root, config),
        getOutputPath(root, config)
    ];

    for (const file of files) {
        const wasCreated = ensureFile(file, "");

        (wasCreated
            ? result.created
            : result.existing
        ).push(file);
    }

    return result;
}

export async function runWorkspaceRepair(
    root: string
): Promise<void> {
    try {
        const result = repairWorkspace(root);

        vscode.window.showInformationMessage(
            `CP Runner repair complete. ` +
            `${result.created.length} items created; ` +
            `${result.existing.length} items preserved.`
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Workspace repair failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}

export async function regenerateTemplate(
    root: string,
    language: LanguageId
): Promise<void> {
    const config = loadConfig(root);

    const templatePath = getTemplatePath(
        root,
        config,
        language
    );

    const confirmation =
        await vscode.window.showWarningMessage(
            `This will overwrite your existing ${
                language
            } template. This cannot be undone.`,
            { modal: true },
            "Overwrite Template"
        );

    if (confirmation !== "Overwrite Template") {
        return;
    }

    try {
        overwriteFile(
            templatePath,
            DEFAULT_TEMPLATES[language]
        );

        vscode.window.showInformationMessage(
            `${language} template regenerated. Your source file was not changed.`
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Template regeneration failed: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}
