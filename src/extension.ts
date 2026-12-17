import * as vscode from 'vscode';

import {
    promptAndInitializeWorkspace
} from "./workspace/initializer";

import {
    runWorkspaceRepair,
    regenerateTemplate
} from "./workspace/repair";

import {
    getCPWorkspaceRoot,
    openRememberedWorkspace
} from "./workspace/workspaceManager";

import {
    selectLanguage,
    setDefaultLanguage
} from "./languages/languageManager";

import {
    checkAllToolchains
} from "./toolchains/commands";

import {
    registerExecutionCommands
} from "./commands/executionCommands";

import {
    applyPendingWorkspaceLayout
} from "./workspace/layoutInitializer";

export function activate(
    context: vscode.ExtensionContext
) {

    // /*
    //  * QUICK RUN
    //  */

    // const quickRunCommand =
    //     vscode.commands.registerCommand(
    //         'cp-runner.quickRun',
    //         async () => {

    //             const root =
    //                 getCPRunnerRoot();

    //             if (!root) {
    //                 return;
    //             }

    //             const config =
    //                 loadConfig(root);

    //             try {

    //                 await vscode.window.withProgress(
    //                     {
    //                         location:
    //                             vscode.ProgressLocation.Notification,

    //                         title:
    //                             'CP Runner',

    //                         cancellable:
    //                             false
    //                     },

    //                     async (progress) => {

    //                         progress.report({
    //                             message:
    //                                 'Running...'
    //                         });

    //                         await saveCPFiles(root);

    //                         if (needsCompilation(root)) {
    //                             await compile(root);
    //                         }

    //                         const time =
    //                             await runProgram(root);

    //                         progress.report({
    //                             message:
    //                                 `✓ Completed in ${time.toFixed(2)} ms`
    //                         });

    //                         await new Promise(
    //                             resolve =>
    //                                 setTimeout(
    //                                     resolve,
    //                                     config.messageTimeoutMs
    //                                 )
    //                         );
    //                     }
    //                 );

    //             } catch (error) {

    //                 const message =
    //                     error instanceof Error
    //                         ? error.message
    //                         : String(error);

    //                 vscode.window.showErrorMessage(
    //                     `✗ CP Runner: ${message}`
    //                 );
    //             }
    //         }
    //     );


    // /*
    //  * FULL TEST
    //  */

    // const fullTestCommand =
    //     vscode.commands.registerCommand(
    //         'cp-runner.fullTest',
    //         async () => {

    //             const root =
    //                 getCPRunnerRoot();

    //             if (!root) {
    //                 return;
    //             }

    //             const config =
    //                 loadConfig(root);

    //             try {

    //                 await vscode.window.withProgress(
    //                     {
    //                         location:
    //                             vscode.ProgressLocation.Notification,

    //                         title:
    //                             'CP Runner',

    //                         cancellable:
    //                             false
    //                     },

    //                     async (progress) => {

    //                         progress.report({
    //                             message:
    //                                 'Testing...'
    //                         });

    //                         /*
    //                          * Save main.cpp,
    //                          * input.txt and expected.txt
    //                          */
    //                         await saveCPFiles(
    //                             root,
    //                             true
    //                         );

    //                         /*
    //                          * Compile only when required.
    //                          */
    //                         if (needsCompilation(root)) {

    //                             progress.report({
    //                                 message:
    //                                     'Compiling...'
    //                             });

    //                             await compile(root);
    //                         }

    //                         progress.report({
    //                             message:
    //                                 'Running tests...'
    //                         });

    //                         /*
    //                          * Entire input.txt is passed
    //                          * to the program ONCE.
    //                          */
    //                         const result =
    //                             await runFullTest(root);

    //                         if (result.passed) {

    //                             progress.report({
    //                                 message:
    //                                     `✅ All tests passed — ${result.executionTimeMs.toFixed(2)} ms`
    //                             });

    //                         } else {

    //                             progress.report({
    //                                 message:
    //                                     `❌ Wrong Answer — ${result.executionTimeMs.toFixed(2)} ms`
    //                             });
    //                         }

    //                         await new Promise(
    //                             resolve =>
    //                                 setTimeout(
    //                                     resolve,
    //                                     config.messageTimeoutMs
    //                                 )
    //                         );
    //                     }
    //                 );

    //             } catch (error) {

    //                 const message =
    //                     error instanceof Error
    //                         ? error.message
    //                         : String(error);

    //                 /*
    //                  * Compilation errors come here,
    //                  * as well as runtime/timeout errors.
    //                  */
    //                 vscode.window.showErrorMessage(
    //                     `❌ CP Runner: ${message}`
    //                 );
    //             }
    //         }
    //     );


    // context.subscriptions.push(
    //     quickRunCommand,
    //     fullTestCommand,
	// 	resetCommand
    // );

    const initializeWorkspaceCommand =
        vscode.commands.registerCommand(
            "cp-runner.initializeWorkspace",
            async () => {
                await promptAndInitializeWorkspace(context);
            }
        );

    const recreateWorkspaceCommand =
        vscode.commands.registerCommand(
            "cp-runner.recreateWorkspace",
            async () => {
                const root = await getCPWorkspaceRoot(context);

                if (!root) {
                    vscode.window.showWarningMessage(
                        "Open or initialize a CP Runner workspace first."
                    );
                    return;
                }

                await runWorkspaceRepair(root);
            }
        );

    const openWorkspaceCommand =
        vscode.commands.registerCommand(
            "cp-runner.openWorkspace",
            async () => {
                await openRememberedWorkspace(context);
            }
        );

    const regenerateTemplateCommand =
        vscode.commands.registerCommand(
            "cp-runner.regenerateTemplate",
            async () => {
                const root = await getCPWorkspaceRoot(context);

                if (!root) {
                    vscode.window.showWarningMessage(
                        "Open or initialize a CP Runner workspace first."
                    );
                    return;
                }

                const selected = await vscode.window.showQuickPick(
                    [
                        { label: "C++", value: "cpp" as const },
                        { label: "Python", value: "python" as const },
                        { label: "Java", value: "java" as const }
                    ],
                    {
                        placeHolder: "Choose the template to regenerate"
                    }
                );

                if (!selected) {
                    return;
                }

                await regenerateTemplate(root, selected.value);
            }
        );

    context.subscriptions.push(
        initializeWorkspaceCommand,
        recreateWorkspaceCommand,
        openWorkspaceCommand,
        regenerateTemplateCommand
    );


    const selectLanguageCommand =
        vscode.commands.registerCommand(
            "cp-runner.selectLanguage",
            async () => {
                await selectLanguage(context);
            }
        );

    const setDefaultLanguageCommand =
        vscode.commands.registerCommand(
            "cp-runner.setDefaultLanguage",
            async () => {
                await setDefaultLanguage(context);
            }
        );

    const checkToolchainsCommand =
        vscode.commands.registerCommand(
            "cp-runner.checkToolchains",
            async () => {
                await checkAllToolchains(context);
            }
        );

    context.subscriptions.push(
        selectLanguageCommand,
        setDefaultLanguageCommand,
        checkToolchainsCommand
    );

    registerExecutionCommands(context);
    
    // context.subscriptions.push(
    //     vscode.workspace.onDidChangeWorkspaceFolders(() => {
    //         void applyPendingWorkspaceLayout(context);
    //     })
    // );

    void applyPendingWorkspaceLayout(context);

}

export function deactivate() {}