
import * as fs from "fs";
import * as path from "path";

import {
    CPRunnerConfig,
    LanguageId
} from "../config/types";

import {
    ExecutableResult,
    detectToolchain
} from "../toolchains/detector";

import { runProcess, ProcessResult } from "./processRunner";

import {
    getBuildDirectory,
    resolveWorkspacePath
} from "../workspace/paths";

export interface LanguageExecution {
    language: LanguageId;
    source: string;
    compileResult?: ProcessResult;
    runResult?: ProcessResult;
    status: string;
}

function executableArgs(
    flags: string[]
): string[] {
    return flags.filter(flag => typeof flag === "string");
}

function requireExecutable(
    result?: ExecutableResult
): string {
    if (!result?.available) {
        throw new Error(
            result?.error || "Required executable is unavailable."
        );
    }

    return result.command;
}

export async function executeCpp(
    root: string,
    config: CPRunnerConfig,
    source: string,
    input: string
): Promise<LanguageExecution> {
    const toolchain = await detectToolchain(config, "cpp");
    const compiler = requireExecutable(toolchain.compiler);

    const buildDirectory = getBuildDirectory(root, config);
    fs.mkdirSync(buildDirectory, { recursive: true });

    const executable = path.join(
        buildDirectory,
        process.platform === "win32"
            ? "cp_runner.exe"
            : "cp_runner"
    );

    const compileArgs = [
        source,
        `-std=${config.languages.cpp.standard || "c++17"}`,
        `-${config.languages.cpp.optimization || "O2"}`,
        ...executableArgs(config.languages.cpp.flags),
        "-o",
        executable
    ];

    const compileResult = await runProcess(
        compiler,
        compileArgs,
        "",
        30000,
        root
    );

    if (
        compileResult.spawnError ||
        compileResult.exitCode !== 0 ||
        compileResult.timedOut
    ) {
        return {
            language: "cpp",
            source,
            compileResult,
            status: compileResult.timedOut
                ? "COMPILATION TIMEOUT"
                : "COMPILATION ERROR"
        };
    }

    const runResult = await runProcess(
        executable,
        [],
        input,
        config.execution.timeoutMs,
        root
    );

    return {
        language: "cpp",
        source,
        compileResult,
        runResult,
        status: runResult.timedOut
            ? "TIME LIMIT EXCEEDED"
            : runResult.spawnError
                ? "EXECUTION ERROR"
                : runResult.exitCode === 0
                    ? "SUCCESS"
                    : "RUNTIME ERROR"
    };
}

export async function executePython(
    root: string,
    config: CPRunnerConfig,
    source: string,
    input: string
): Promise<LanguageExecution> {
    const toolchain = await detectToolchain(config, "python");
    const interpreter = requireExecutable(
        toolchain.interpreter
    );

    const args = [
        ...executableArgs(config.languages.python.flags),
        source
    ];

    const runResult = await runProcess(
        interpreter,
        args,
        input,
        config.execution.timeoutMs,
        path.dirname(source)
    );

    return {
        language: "python",
        source,
        runResult,
        status: runResult.timedOut
            ? "TIME LIMIT EXCEEDED"
            : runResult.spawnError
                ? "EXECUTION ERROR"
                : runResult.exitCode === 0
                    ? "SUCCESS"
                    : "RUNTIME ERROR"
    };
}

export async function executeJava(
    root: string,
    config: CPRunnerConfig,
    source: string,
    input: string
): Promise<LanguageExecution> {
    const toolchain = await detectToolchain(config, "java");

    const compiler = requireExecutable(toolchain.compiler);
    const runtime = requireExecutable(toolchain.runtime);

    const buildDirectory = getBuildDirectory(root, config);
    fs.mkdirSync(buildDirectory, { recursive: true });

    const sourceDirectory = path.dirname(source);

    // Compile all Java files in the source directory so that
    // simple helper classes can be used alongside the main class.
    const templatePath = path.resolve(
        root,
        config.languages.java.template
    );

    const javaFiles = fs.readdirSync(sourceDirectory)
        .filter(file => file.toLowerCase().endsWith(".java"))
        .map(file => path.join(sourceDirectory, file))
        .filter(file => path.resolve(file) !== templatePath);

    if (!javaFiles.includes(source)) {
        javaFiles.push(source);
    }

    const compileArgs = [
        ...executableArgs(config.languages.java.flags),
        "-d",
        buildDirectory,
        ...javaFiles
    ];

    const compileResult = await runProcess(
        compiler,
        compileArgs,
        "",
        30000,
        root
    );

    if (
        compileResult.spawnError ||
        compileResult.exitCode !== 0 ||
        compileResult.timedOut
    ) {
        return {
            language: "java",
            source,
            compileResult,
            status: compileResult.timedOut
                ? "COMPILATION TIMEOUT"
                : "COMPILATION ERROR"
        };
    }

    const mainClass = path.basename(source, ".java");

    const runResult = await runProcess(
        runtime,
        ["-cp", buildDirectory, mainClass],
        input,
        config.execution.timeoutMs,
        root
    );

    return {
        language: "java",
        source,
        compileResult,
        runResult,
        status: runResult.timedOut
            ? "TIME LIMIT EXCEEDED"
            : runResult.spawnError
                ? "EXECUTION ERROR"
                : runResult.exitCode === 0
                    ? "SUCCESS"
                    : "RUNTIME ERROR"
    };
}

export async function executeLanguage(
    root: string,
    config: CPRunnerConfig,
    language: LanguageId,
    source: string,
    input: string
): Promise<LanguageExecution> {
    switch (language) {
        case "cpp":
            return executeCpp(root, config, source, input);

        case "python":
            return executePython(root, config, source, input);

        case "java":
            return executeJava(root, config, source, input);
    }
}
