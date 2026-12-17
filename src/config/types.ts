
export type LanguageId = "cpp" | "python" | "java";

export interface LanguageConfig {
    source: string;
    template: string;

    // C++
    compiler?: string;
    standard?: string;
    optimization?: string;

    // Python
    interpreter?: string;

    // Java
    runtime?: string;

    flags: string[];
}

export interface CPRunnerConfig {
    version: number;
    defaultLanguage: LanguageId;

    workspace: {
        directories: {
            cpp: string;
            python: string;
            java: string;
            testcases: string;
            output: string;
            build: string;
        };
    };

    languages: {
        cpp: LanguageConfig;
        python: LanguageConfig;
        java: LanguageConfig;
    };

    testcases: {
        input: string;
        expected: string;
    };

    execution: {
        output: string;
        timeoutMs: number;
        messageTimeoutMs: number;
    };

    comparison: {
        ignoreTrailingWhitespace: boolean;
        ignoreLineEnding: boolean;
    };

    ui: {
        confirmReset?: boolean;
    };
}
