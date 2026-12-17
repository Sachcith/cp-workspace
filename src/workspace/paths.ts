
import * as path from "path";
import { CPRunnerConfig, LanguageId } from "../config/types";

export function resolveWorkspacePath(
    root: string,
    configuredPath: string
): string {
    if (path.isAbsolute(configuredPath)) {
        return path.normalize(configuredPath);
    }

    return path.resolve(root, configuredPath);
}

export function getSourcePath(
    root: string,
    config: CPRunnerConfig,
    language: LanguageId
): string {
    return resolveWorkspacePath(
        root,
        config.languages[language].source
    );
}

export function getTemplatePath(
    root: string,
    config: CPRunnerConfig,
    language: LanguageId
): string {
    return resolveWorkspacePath(
        root,
        config.languages[language].template
    );
}

export function getInputPath(
    root: string,
    config: CPRunnerConfig
): string {
    return resolveWorkspacePath(
        root,
        config.testcases.input
    );
}

export function getExpectedPath(
    root: string,
    config: CPRunnerConfig
): string {
    return resolveWorkspacePath(
        root,
        config.testcases.expected
    );
}

export function getOutputPath(
    root: string,
    config: CPRunnerConfig
): string {
    return resolveWorkspacePath(
        root,
        config.execution.output
    );
}

export function getBuildDirectory(
    root: string,
    config: CPRunnerConfig
): string {
    return resolveWorkspacePath(
        root,
        config.workspace.directories.build
    );
}
