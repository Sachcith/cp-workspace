
import { spawn } from "child_process";

import {
    CPRunnerConfig,
    LanguageId
} from "../config/types";

export interface ExecutableResult {
    available: boolean;
    command: string;
    version: string;
    error?: string;
}

export interface LanguageToolchainResult {
    language: LanguageId;
    available: boolean;
    compiler?: ExecutableResult;
    interpreter?: ExecutableResult;
    runtime?: ExecutableResult;
}

interface Candidate {
    command: string;
    args: string[];
}

function uniqueCandidates(
    candidates: Candidate[]
): Candidate[] {
    const seen = new Set<string>();

    return candidates.filter(candidate => {
        const key = candidate.command.toLowerCase();

        if (seen.has(key)) {
            return false;
        }

        seen.add(key);
        return true;
    });
}

function runVersionCommand(
    candidate: Candidate,
    timeoutMs = 5000
): Promise<ExecutableResult> {
    return new Promise(resolve => {
        let output = "";
        let errorOutput = "";
        let settled = false;

        let child;

        try {
            child = spawn(
                candidate.command,
                candidate.args,
                {
                    windowsHide: true,
                    shell: false
                }
            );
        } catch (error) {
            resolve({
                available: false,
                command: candidate.command,
                version: "",
                error: String(error)
            });
            return;
        }

        const finish = (result: ExecutableResult) => {
            if (settled) {
                return;
            }

            settled = true;
            clearTimeout(timer);
            resolve(result);
        };

        const timer = setTimeout(() => {
            child.kill();

            finish({
                available: false,
                command: candidate.command,
                version: "",
                error: "Version check timed out."
            });
        }, timeoutMs);

        child.stdout?.on("data", data => {
            output += data.toString();
        });

        child.stderr?.on("data", data => {
            errorOutput += data.toString();
        });

        child.on("error", error => {
            finish({
                available: false,
                command: candidate.command,
                version: "",
                error: error.message
            });
        });

        child.on("close", code => {
            const combined = (
                output + "\n" + errorOutput
            ).trim();

            if (code === 0) {
                finish({
                    available: true,
                    command: candidate.command,
                    version: combined || "Version available"
                });
            } else {
                finish({
                    available: false,
                    command: candidate.command,
                    version: "",
                    error: combined || `Exit code: ${code}`
                });
            }
        });
    });
}

async function detectExecutable(
    candidates: Candidate[]
): Promise<ExecutableResult> {
    for (const candidate of uniqueCandidates(candidates)) {
        const result = await runVersionCommand(candidate);

        if (result.available) {
            return result;
        }
    }

    return {
        available: false,
        command: candidates[0]?.command ?? "Unknown",
        version: "",
        error: "Executable not found or failed its version check."
    };
}

export async function detectCppToolchain(
    config: CPRunnerConfig
): Promise<LanguageToolchainResult> {
    const compiler = await detectExecutable([
        {
            command: config.languages.cpp.compiler || "g++",
            args: ["--version"]
        },
        {
            command: "g++",
            args: ["--version"]
        }
    ]);

    return {
        language: "cpp",
        available: compiler.available,
        compiler
    };
}

export async function detectPythonToolchain(
    config: CPRunnerConfig
): Promise<LanguageToolchainResult> {
    const configured =
        config.languages.python.interpreter || "python";

    const candidates: Candidate[] = [
        {
            command: configured,
            args: ["--version"]
        },
        {
            command: "python",
            args: ["--version"]
        },
        {
            command: "python3",
            args: ["--version"]
        },
        {
            command: "py",
            args: ["--version"]
        }
    ];

    const interpreter = await detectExecutable(candidates);

    return {
        language: "python",
        available: interpreter.available,
        interpreter
    };
}

export async function detectJavaToolchain(
    config: CPRunnerConfig
): Promise<LanguageToolchainResult> {
    const compilerCommand =
        config.languages.java.compiler || "javac";

    const runtimeCommand =
        config.languages.java.runtime || "java";

    const compiler = await detectExecutable([
        {
            command: compilerCommand,
            args: ["-version"]
        },
        {
            command: "javac",
            args: ["-version"]
        }
    ]);

    const runtime = await detectExecutable([
        {
            command: runtimeCommand,
            args: ["-version"]
        },
        {
            command: "java",
            args: ["-version"]
        }
    ]);

    return {
        language: "java",
        available: compiler.available && runtime.available,
        compiler,
        runtime
    };
}

export async function detectAllToolchains(
    config: CPRunnerConfig
): Promise<LanguageToolchainResult[]> {
    const cpp = await detectCppToolchain(config);
    const python = await detectPythonToolchain(config);
    const java = await detectJavaToolchain(config);

    return [cpp, python, java];
}

export async function detectToolchain(
    config: CPRunnerConfig,
    language: LanguageId
): Promise<LanguageToolchainResult> {
    switch (language) {
        case "cpp":
            return detectCppToolchain(config);

        case "python":
            return detectPythonToolchain(config);

        case "java":
            return detectJavaToolchain(config);
    }
}
