
import * as vscode from "vscode";

import { loadConfig } from "../config/configManager";
import { getCPWorkspaceRoot } from "../workspace/workspaceManager";

import {
    detectAllToolchains,
    LanguageToolchainResult
} from "./detector";

function formatExecutable(
    label: string,
    result?: {
        available: boolean;
        command: string;
        version: string;
        error?: string;
    }
): string {
    if (!result) {
        return `${label}: Not applicable`;
    }

    if (result.available) {
        return [
            `${label}: AVAILABLE`,
            `  Command: ${result.command}`,
            `  Version: ${result.version}`
        ].join("\n");
    }

    return [
        `${label}: NOT AVAILABLE`,
        `  Tried: ${result.command}`,
        `  Reason: ${result.error ?? "Unknown error"}`
    ].join("\n");
}

function formatLanguageResult(
    result: LanguageToolchainResult
): string {
    const sections = [
        `========== ${result.language.toUpperCase()} ==========`,
        `Overall status: ${result.available ? "AVAILABLE" : "INCOMPLETE"}`
    ];

    if (result.compiler) {
        sections.push(
            formatExecutable("Compiler", result.compiler)
        );
    }

    if (result.interpreter) {
        sections.push(
            formatExecutable("Interpreter", result.interpreter)
        );
    }

    if (result.runtime) {
        sections.push(
            formatExecutable("Runtime", result.runtime)
        );
    }

    return sections.join("\n");
}

export async function checkAllToolchains(
    context: vscode.ExtensionContext
): Promise<void> {
    const root = await getCPWorkspaceRoot(context);

    if (!root) {
        vscode.window.showWarningMessage(
            "Open or initialize a CP Runner workspace first."
        );
        return;
    }

    const output = vscode.window.createOutputChannel(
        "CP Runner Toolchains"
    );

    output.clear();
    output.show(true);

    output.appendLine("CP RUNNER TOOLCHAIN DETECTION");
    output.appendLine(`Workspace: ${root}`);
    output.appendLine("");

    try {
        const config = loadConfig(root);

        output.appendLine("Checking installed toolchains...");
        output.appendLine("");

        const results = await detectAllToolchains(config);

        for (const result of results) {
            output.appendLine(formatLanguageResult(result));
            output.appendLine("");
        }

        const available = results.filter(
            result => result.available
        ).length;

        output.appendLine(
            `Summary: ${available}/3 language toolchains available.`
        );

        if (available === 3) {
            vscode.window.showInformationMessage(
                "All CP Runner toolchains are available."
            );
        } else {
            vscode.window.showWarningMessage(
                `${available}/3 toolchains available. Check the CP Runner Toolchains output.`
            );
        }
    } catch (error) {
        const message =
            error instanceof Error
                ? error.message
                : String(error);

        output.appendLine(`ERROR: ${message}`);

        vscode.window.showErrorMessage(
            `Toolchain detection failed: ${message}`
        );
    }
}
