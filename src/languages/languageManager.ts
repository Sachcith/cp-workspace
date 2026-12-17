
import * as vscode from "vscode";

import {
    CPRunnerConfig,
    LanguageId
} from "../config/types";

import { loadConfig, saveConfig } from "../config/configManager";
import { getCPWorkspaceRoot } from "../workspace/workspaceManager";

const LANGUAGE_OPTIONS: {
    label: string;
    description: string;
    value: LanguageId;
}[] = [
    {
        label: "C++",
        description: "Use the C++ toolchain",
        value: "cpp"
    },
    {
        label: "Python",
        description: "Use the Python interpreter",
        value: "python"
    },
    {
        label: "Java",
        description: "Use the Java compiler and runtime",
        value: "java"
    }
];

async function chooseLanguage(
    current?: LanguageId
): Promise<LanguageId | undefined> {
    const selected = await vscode.window.showQuickPick(
        LANGUAGE_OPTIONS.map(option => ({
            ...option,
            picked: option.value === current
        })),
        {
            placeHolder: "Select CP Runner language"
        }
    );

    return selected?.value;
}

export async function selectLanguage(
    context: vscode.ExtensionContext
): Promise<void> {
    const root = await getCPWorkspaceRoot(context);

    if (!root) {
        vscode.window.showWarningMessage(
            "Open or initialize a CP Runner workspace first."
        );
        return;
    }

    const config = loadConfig(root);

    const language = await chooseLanguage(
        context.workspaceState.get<LanguageId>(
            "cp-runner.selectedLanguage"
        ) ?? config.defaultLanguage
    );

    if (!language) {
        return;
    }

        
    await context.workspaceState.update(
        "cp-runner.selectedLanguage",
        language
    );

    await context.workspaceState.update(
        "cp-runner.selectedForUri",
        vscode.window.activeTextEditor?.document.uri.toString()
    );


    vscode.window.showInformationMessage(
        `CP Runner language selected: ${language.toUpperCase()}`
    );
}

export async function setDefaultLanguage(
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
        const config: CPRunnerConfig = loadConfig(root);

        const language = await chooseLanguage(
            config.defaultLanguage
        );

        if (!language) {
            return;
        }

        config.defaultLanguage = language;

        saveConfig(root, config);

        // Also update the current selection so the change
        // takes effect immediately.        
        await context.workspaceState.update(
            "cp-runner.selectedLanguage",
            undefined
        );

        await context.workspaceState.update(
            "cp-runner.selectedForUri",
            undefined
        );



        vscode.window.showInformationMessage(
            `Default language changed to ${language.toUpperCase()}.`
        );
    } catch (error) {
        vscode.window.showErrorMessage(
            `Could not update default language: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}
