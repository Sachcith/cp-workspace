
import { CPRunnerConfig } from "./types";

export const DEFAULT_CONFIG: CPRunnerConfig = {
    version: 1,
    defaultLanguage: "cpp",

    workspace: {
        directories: {
            cpp: "cpp",
            python: "python",
            java: "java",
            testcases: "testcases",
            output: "output",
            build: "build"
        }
    },

    languages: {
        cpp: {
            source: "cpp/main.cpp",
            template: "cpp/template.cpp",
            compiler: "g++",
            standard: "c++17",
            optimization: "O2",
            flags: []
        },

        python: {
            source: "python/main.py",
            template: "python/template.py",
            interpreter: "python",
            flags: []
        },

        java: {
            source: "java/Main.java",
            template: "java/template.java",
            compiler: "javac",
            runtime: "java",
            flags: []
        }
    },

    testcases: {
        input: "testcases/input.txt",
        expected: "testcases/expected.txt"
    },

    execution: {
        output: "output/output.txt",
        timeoutMs: 2000,
        messageTimeoutMs: 800
    },

    comparison: {
        ignoreTrailingWhitespace: true,
        ignoreLineEnding: true
    },
    
    ui: {
        confirmReset: true
    },
};
