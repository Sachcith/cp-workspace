
import * as fs from "fs";
import * as path from "path";
import { CPRunnerConfig, LanguageId } from "./types";
import { DEFAULT_CONFIG } from "./defaults";

function mergeConfig(
    defaults: any,
    userConfig: any
): any {
    if (
        defaults === null ||
        typeof defaults !== "object" ||
        Array.isArray(defaults)
    ) {
        return userConfig === undefined ? defaults : userConfig;
    }

    const result: any = { ...defaults };

    if (
        userConfig === null ||
        typeof userConfig !== "object" ||
        Array.isArray(userConfig)
    ) {
        return result;
    }

    for (const key of Object.keys(userConfig)) {
        if (
            key in defaults &&
            defaults[key] !== null &&
            typeof defaults[key] === "object" &&
            !Array.isArray(defaults[key])
        ) {
            result[key] = mergeConfig(
                defaults[key],
                userConfig[key]
            );
        } else {
            result[key] = userConfig[key];
        }
    }

    return result;
}

export function getConfigPath(root: string): string {
    return path.join(root, "config.json");
}

export function loadConfig(root: string): CPRunnerConfig {
    const configPath = getConfigPath(root);

    if (!fs.existsSync(configPath)) {
        return structuredClone(DEFAULT_CONFIG);
    }

    try {
        const raw = fs.readFileSync(configPath, "utf8");
        const parsed = JSON.parse(raw);

        const config = mergeConfig(
            DEFAULT_CONFIG,
            parsed
        ) as CPRunnerConfig;

        validateConfig(config);

        return config;
    } catch (error) {
        throw new Error(
            `Unable to load CP Runner config: ${
                error instanceof Error
                    ? error.message
                    : String(error)
            }`
        );
    }
}

export function saveConfig(
    root: string,
    config: CPRunnerConfig
): void {
    validateConfig(config);

    const configPath = getConfigPath(root);

    fs.writeFileSync(
        configPath,
        JSON.stringify(config, null, 4),
        "utf8"
    );
}

export function validateConfig(
    config: CPRunnerConfig
): void {
    const languages: LanguageId[] = [
        "cpp",
        "python",
        "java"
    ];

    if (!languages.includes(config.defaultLanguage)) {
        throw new Error(
            `Invalid defaultLanguage: ${config.defaultLanguage}`
        );
    }

    for (const language of languages) {
        const item = config.languages[language];

        if (!item.source || !item.template) {
            throw new Error(
                `Missing source or template path for ${language}`
            );
        }

        if (!Array.isArray(item.flags)) {
            throw new Error(
                `flags must be an array for ${language}`
            );
        }
    }

    if (
        !Number.isFinite(config.execution.timeoutMs) ||
        config.execution.timeoutMs <= 0
    ) {
        throw new Error("timeoutMs must be a positive number");
    }
}
