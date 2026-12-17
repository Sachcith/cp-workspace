
import { spawn } from "child_process";

export interface ProcessResult {
    command: string;
    args: string[];
    stdout: string;
    stderr: string;
    exitCode: number | null;
    timedOut: boolean;
    spawnError?: string;
    durationMs: number;
}

const MAX_OUTPUT_BYTES = 5 * 1024 * 1024;

export function runProcess(
    command: string,
    args: string[],
    input: string,
    timeoutMs: number,
    cwd: string
): Promise<ProcessResult> {
    return new Promise(resolve => {
        const start = Date.now();

        let stdout = "";
        let stderr = "";
        let outputBytes = 0;
        let timedOut = false;
        let outputLimitExceeded = false;
        let spawnError: string | undefined;
        let settled = false;

        let child: ReturnType<typeof spawn>;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const result = (): ProcessResult => ({
            command,
            args,
            stdout,
            stderr,
            exitCode,
            timedOut,
            spawnError,
            durationMs: Date.now() - start
        });

        let exitCode: number | null = null;

        const finish = () => {
            if (settled) {
                return;
            }

            settled = true;

            if (timer) {
                clearTimeout(timer);
            }

            resolve(result());
        };

        try {
            child = spawn(command, args, {
                cwd,
                windowsHide: true,
                shell: false,
                stdio: ["pipe", "pipe", "pipe"]
            });
        } catch (error) {
            spawnError = error instanceof Error
                ? error.message
                : String(error);

            finish();
            return;
        }

        const appendOutput = (
            target: "stdout" | "stderr",
            chunk: Buffer
        ) => {
            outputBytes += chunk.length;

            if (outputBytes > MAX_OUTPUT_BYTES) {
                if (!outputLimitExceeded) {
                    outputLimitExceeded = true;
                    stderr += "\n[CP Runner] Output limit exceeded (5 MB). Process terminated.\n";
                    child.kill();
                }
                return;
            }

            if (target === "stdout") {
                stdout += chunk.toString("utf8");
            } else {
                stderr += chunk.toString("utf8");
            }
        };

        child.stdout?.on("data", chunk => {
            appendOutput("stdout", Buffer.from(chunk));
        });

        child.stderr?.on("data", chunk => {
            appendOutput("stderr", Buffer.from(chunk));
        });

        child.on("error", error => {
            spawnError = error.message;
        });

        child.on("close", code => {
            exitCode = code;
            finish();
        });

        timer = setTimeout(() => {
            timedOut = true;
            stderr += "\n[CP Runner] Time limit exceeded.\n";
            child.kill();
        }, timeoutMs);

        child.stdin?.on("error", () => {
            // A process may exit before consuming all input.
            // The close event remains responsible for completion.
        });

        child.stdin?.end(input);
    });
}
