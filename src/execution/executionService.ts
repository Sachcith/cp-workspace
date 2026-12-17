
import * as fs from "fs";
import * as path from "path";
import * as vscode from "vscode";

import {
    CPRunnerConfig,
    LanguageId
} from "../config/types";

import { loadConfig } from "../config/configManager";

import {
    getActiveLanguage,
    detectLanguageFromFile,
    isFileInsideWorkspace
} from "../languages/languageDetector";

import {
    getSourcePath,
    getInputPath,
    getExpectedPath,
    getOutputPath
} from "../workspace/paths";

import { executeLanguage } from "./languageHandlers";

import { getTemplatePath } from "../workspace/paths";

export interface ExecutionSummary {
    language: LanguageId;
    source: string;
    status: string;
    passed?: boolean;
    report: string;
}

function ensureParentDirectory(filePath: string): void {
    fs.mkdirSync(path.dirname(filePath), {
        recursive: true
    });
}

async function writeOutputReport(
    outputPath: string,
    report: string
): Promise<void> {
    const uri = vscode.Uri.file(outputPath);

    // Check whether VS Code already has this document open.
    const document = vscode.workspace.textDocuments.find(
        doc => doc.uri.toString() === uri.toString()
    );

    if (document) {
        // Update the existing in-memory document.
        const edit = new vscode.WorkspaceEdit();

        edit.replace(
            uri,
            new vscode.Range(
                document.positionAt(0),
                document.positionAt(document.getText().length)
            ),
            report
        );

        const success = await vscode.workspace.applyEdit(edit);

        if (!success) {
            throw new Error("Could not update the open output.txt document.");
        }

        // Persist the updated document to disk.
        const saved = await document.save();

        if (!saved) {
            throw new Error("Could not save output.txt.");
        }

        return;
    }

    // If the document isn't open, write directly to disk.
    ensureParentDirectory(outputPath);

    fs.writeFileSync(outputPath, report, "utf8");
}

async function saveWorkspaceDocuments(
    root: string
): Promise<void> {
    for (const document of vscode.workspace.textDocuments) {
        if (
            document.isDirty &&
            document.uri.scheme === "file" &&
            isFileInsideWorkspace(
                root,
                document.uri.fsPath
            )
        ) {
            const saved = await document.save();

            if (!saved) {
                throw new Error(
                    `Could not save ${document.uri.fsPath}`
                );
            }
        }
    }
}


function resolveSource(
    root: string,
    config: CPRunnerConfig,
    language: LanguageId
): string {
    const configuredSource = getSourcePath(
        root,
        config,
        language
    );

    const configuredTemplate = getTemplatePath(
        root,
        config,
        language
    );

    const editor = vscode.window.activeTextEditor;

    if (
        editor &&
        editor.document.uri.scheme === "file" &&
        isFileInsideWorkspace(root, editor.document.uri.fsPath)
    ) {
        const activePath = path.resolve(
            editor.document.uri.fsPath
        );

        const activeLanguage = detectLanguageFromFile(
            activePath
        );

        const isTemplate =
            activePath === path.resolve(configuredTemplate);

        if (
            activeLanguage === language &&
            !isTemplate
        ) {
            return activePath;
        }
    }

    return configuredSource;
}


function readFileOrEmpty(filePath: string): string {
    if (!fs.existsSync(filePath)) {
        return "";
    }

    return fs.readFileSync(filePath, "utf8");
}

function normalizeOutput(
    value: string,
    config: CPRunnerConfig
): string {
    let result = value;

    if (config.comparison.ignoreLineEnding) {
        result = result.replace(/\r\n/g, "\n");
    }

    if (config.comparison.ignoreTrailingWhitespace) {
        result = result
            .split("\n")
            .map(line => line.trimEnd())
            .join("\n");

        // Ignore trailing newline characters, not leading spaces.
        result = result.replace(/\n+$/, "");
    }

    return result;
}

function extractErrorLocations(
    text: string
): string[] {
    const locations = new Set<string>();

    const patterns = [
        /([^:\n]+):(\d+):(\d+):\s*(?:fatal\s+)?(?:error|warning):/g,
        /File "([^"]+)", line (\d+)/g,
        /([A-Za-z0-9_./\\-]+\.java):(\d+):/g
    ];

    for (const pattern of patterns) {
        let match: RegExpExecArray | null;

        while ((match = pattern.exec(text)) !== null) {
            if (pattern === patterns[0]) {
                locations.add(
                    `${match[1]} : Line ${match[2]}, Column ${match[3]}`
                );
            } else {
                locations.add(
                    `${match[1]} : Line ${match[2]}`
                );
            }
        }
    }

    return [...locations];
}


function createReport(
    root: string,
    source: string,
    language: LanguageId,
    status: string,
    compileOutput: string,
    stdout: string,
    stderr: string,
    durationMs: number,
    exitCode: number | null,
    locations: string[],
    fullTest: boolean,
    passed?: boolean
): string {

    // Quick Run: stdout only. Absolutely no decorations.
    const hasExecutionError =
        status !== "SUCCESS" &&
        status !== "ACCEPTED" &&
        status !== "WRONG ANSWER";

    if (!fullTest && !hasExecutionError) {
        return stdout;
    }

    // Full Test: compact summary when all testcases pass.
    if (fullTest && passed === true && !hasExecutionError) {
        return [
            `✅ PASSED`,
            `Language: ${language.toUpperCase()}`,
            `Source: ${path.relative(root, source)}`,
            `Execution Time: ${durationMs.toFixed(2)} ms`,
            `Exit Code: ${exitCode ?? "N/A"}`
        ].join("\n");
    }

    const relativeSource = path.relative(root, source);

    const isExecutionError =
        status !== "SUCCESS" &&
        status !== "ACCEPTED" &&
        status !== "WRONG ANSWER";

    const errorDetails = [
        stderr,
        compileOutput
    ].filter(Boolean).join("\n").trim();

    const lines: string[] = [];

    // Put errors and their source locations first.
    if (isExecutionError || locations.length > 0) {
        lines.push(
            "========================================",
            "                 ERROR",
            "========================================"
        );

        if (locations.length > 0) {
            lines.push(
                "Source Locations:",
                ...locations,
                ""
            );
        }

        if (errorDetails) {
            lines.push(errorDetails);
        } else if (isExecutionError) {
            lines.push(status);
        }

        lines.push("");
    }

    lines.push(
        "========================================",
        "          CP RUNNER EXECUTION",
        "========================================",
        "",
        `Language       : ${language.toUpperCase()}`,
        `Source         : ${relativeSource}`,
        `Status         : ${
            isExecutionError
                ? `❌ ${status}`
                : status === "WRONG ANSWER"
                    ? "❌ WRONG ANSWER"
                    : status
        }`,
        `Execution Time : ${durationMs.toFixed(2)} ms`,
        `Exit Code      : ${exitCode ?? "N/A"}`,
    );

    if (passed !== undefined) {
        lines.push(
            `Test Result    : ${passed ? "PASSED" : "FAILED"}`
        );
    }

    lines.push(
        "",
        "========================================",
        "                OUTPUT",
        "========================================",
        stdout || "(No standard output)",
        "",
        "========================================",
        "             COMPILATION",
        "========================================",
        compileOutput || "No compilation step required.",
        "",
        "========================================",
        "                ERRORS",
        "========================================",
        stderr || "No standard error.",
        "",
        "========================================",
        "             END OF REPORT",
        "========================================",
        ""
    );

    return lines.join("\n");
}


export async function runCPProgram(
    root: string,
    context: vscode.ExtensionContext,
    fullTest: boolean
): Promise<ExecutionSummary> {
    const config = loadConfig(root);

    const language = getActiveLanguage(
        root,
        config,
        context
    );

    const source = resolveSource(
        root,
        config,
        language
    );

    if (!fs.existsSync(source)) {
        throw new Error(
            `Source file not found: ${source}\nRun Recreate Workspace Structure first.`
        );
    }

    await saveWorkspaceDocuments(root);

    const inputPath = getInputPath(root, config);
    const expectedPath = getExpectedPath(root, config);
    const outputPath = getOutputPath(root, config);

    const input = readFileOrEmpty(inputPath);

    const execution = await executeLanguage(
        root,
        config,
        language,
        source,
        input
    );

    const compileOutput = execution.compileResult
        ? [
            execution.compileResult.stdout,
            execution.compileResult.stderr
        ].filter(Boolean).join("\n")
        : "";

    const runResult = execution.runResult;

    const stdout = runResult?.stdout ?? "";
    const stderr = [
        execution.compileResult?.spawnError,
        execution.compileResult?.stderr,
        runResult?.spawnError,
        runResult?.stderr
    ].filter(Boolean).join("\n");

    const durationMs =
        (execution.compileResult?.durationMs ?? 0) +
        (runResult?.durationMs ?? 0);

    const compileFailed =
        execution.compileResult &&
        (
            execution.compileResult.exitCode !== 0 ||
            execution.compileResult.timedOut ||
            !!execution.compileResult.spawnError
        );

    const exitCode = compileFailed
        ? execution.compileResult!.exitCode
        : runResult?.exitCode ?? null;

    let passed: boolean | undefined;

    if (fullTest && execution.status === "SUCCESS") {
        const expected = readFileOrEmpty(expectedPath);

        passed =
            normalizeOutput(stdout, config) ===
            normalizeOutput(expected, config);
    }

    let status = execution.status;

    if (fullTest && execution.status === "SUCCESS") {
        status = passed ? "ACCEPTED" : "WRONG ANSWER";
    }

    const diagnosticText = [
        compileOutput,
        stderr
    ].filter(Boolean).join("\n");

    const locations = extractErrorLocations(
        diagnosticText
    );

    const report = createReport(
        root,
        source,
        language,
        status,
        compileOutput,
        stdout,
        stderr,
        durationMs,
        exitCode,
        locations,
        fullTest,
        passed
    );

    await writeOutputReport(outputPath, report);

    return {
        language,
        source,
        status,
        passed,
        report
    };
}
