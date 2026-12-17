# CP Workspace

**A simple, structured competitive programming environment inside Visual Studio Code.**

CP Workspace helps you manage and execute competitive programming solutions in **C++, Python, and Java** without repeatedly configuring files and execution commands.

It provides automatic language detection, workspace initialization, template management, toolchain detection, quick execution, and testcase comparison.

## Features

- **Multi-language support:** C++, Python, and Java.
- **Workspace initialization:** Automatically creates the required folders, source files, templates, and testcase files.
- **Workspace repair:** Recreates missing files and directories without overwriting existing content.
- **Separate language environments:** Maintain independent source files and templates for each supported language.
- **Automatic language detection:** Detects the language based on the active source file.
- **Manual language selection:** Override automatic detection whenever required.
- **Configurable default language:** Set your preferred default programming language.
- **Toolchain detection:** Checks whether the required compilers and interpreters are available.
- **Quick Run:** Execute your solution and view its output instantly.
- **Full Test:** Compare program output against expected output using testcases.
- **Execution reports:** View execution time, exit code, compilation diagnostics, runtime errors, and test results.
- **Template management:** Restore source files from their corresponding templates.
- **Customizable configuration:** Configure workspace directories, file paths, and execution preferences.

## Supported Languages

| Language | Required Toolchain |
|---|---|
| C++ | g++ |
| Python | Python 3 |
| Java | JDK (javac and java) |

Make sure the required compiler or interpreter is installed and accessible through your system PATH.

## Getting Started

### 1. Install

Install **CP Workspace** from the Visual Studio Code Marketplace.

### 2. Initialize Your Workspace

1. Open Visual Studio Code.
2. Press `Ctrl + Shift + P`.
3. Search for `CP Runner: Initialize Workspace`.
4. Select the directory where you want your competitive programming workspace.

CP Workspace will automatically create the required workspace structure.

### 3. Start Coding

Open the source file corresponding to your preferred language:

- `cpp/main.cpp`
- `python/main.py`
- `java/Main.java`

Write your solution and use the execution commands or keyboard shortcuts to run it.

## Workspace Structure

The default workspace looks like this:

```text
CPWorkspace/
│
├── config.json
│
├── cpp/
│   ├── main.cpp
│   └── template.cpp
│
├── python/
│   ├── main.py
│   └── template.py
│
├── java/
│   ├── Main.java
│   └── template.java
│
├── testcases/
│   ├── input.txt
│   └── expected.txt
│
├── output/
│   └── output.txt
│
└── build/
```

## Running Your Solutions

### Quick Run

`Ctrl + '`

Runs the active solution.

- Compiles the program when necessary.
- Executes it using the configured input.
- Displays only standard output when execution succeeds.
- Displays a detailed report when compilation or runtime errors occur.

### Full Test

`Ctrl + Enter`

Runs your solution against the configured testcases.

1. Place your input in `testcases/input.txt`.
2. Place the expected output in `testcases/expected.txt`.
3. Execute Full Test.

CP Workspace compares the actual output with the expected output and reports whether the test passed or failed.

The execution report includes:

- Execution status.
- Programming language and source file.
- Execution time.
- Exit code.
- Actual program output.
- Compilation information.
- Runtime errors and source locations when available.

The output is written to `output/output.txt`.

## Keyboard Shortcuts

| Shortcut | Command | Description |
|---|---|---|
| `Ctrl + '` | Quick Run | Runs the active solution. |
| `Ctrl + Enter` | Full Test | Runs and compares the solution against expected output. |
| `Ctrl + Shift + Backspace` | Reset | Restores the source file from its template. |
| `Ctrl + Shift + Delete` | Clear Testcases | Clears input and expected output files. |
| `Ctrl + Shift + R` | Recreate Workspace Structure | Repairs missing workspace files and directories while preserving existing content. |
| `Ctrl + Shift + O` | Open Workspace | Opens the configured CP Workspace workspace. |

All other CP Runner commands are available through the VS Code Command Palette.

*Note: Shortcuts may vary depending on your operating system or existing keyboard shortcut conflicts.*

## Available Commands

Press `Ctrl + Shift + P` and search for `CP Runner` to access the following commands.

| Command | Description |
|---|---|
| CP Runner: Initialize Workspace | Creates a new CP Workspace workspace. |
| CP Runner: Recreate Workspace Structure | Repairs missing workspace files and directories while preserving existing content. |
| CP Runner: Regenerate Template | Regenerates a source file using its language template. Requires confirmation before overwriting. |
| CP Runner: Open Workspace | Opens the configured CP Workspace workspace. |
| CP Runner: Select Language | Manually selects the programming language. |
| CP Runner: Set Default Language | Changes the default programming language. |
| CP Runner: Show Detected Language | Displays the language detected for the active file. |
| CP Runner: Check Toolchains | Checks the availability of supported compilers and interpreters. |
| CP Runner: Quick Run | Executes the active solution. |
| CP Runner: Full Test | Runs the solution against configured testcases. |
| CP Runner: Reset | Restores the source file from its template. |
| CP Runner: Clear Testcases | Clears the input and expected output files. |

## Configuration

CP Workspace uses `config.json` in the workspace root.

It allows you to customize:

- Default programming language.
- Workspace directory names.
- Source and template file paths.
- Language-specific execution settings.
- Testcase file paths.
- Output and build directories.
- Execution preferences.
- User interface preferences.

### Reset Confirmation

You can control whether resetting a source file requires confirmation:

```json
"ui": {
    "confirmReset": true
}
```

- `true`: Ask before resetting.
- `false`: Reset without asking.
- If omitted, confirmation is enabled by default.

Regenerating a template always requires confirmation before overwriting existing source content.

## Requirements

- Visual Studio Code.
- g++ for C++ execution.
- Python 3 for Python execution.
- JDK for Java execution (`javac` and `java`).

Ensure the required toolchains are installed and available through your system PATH.

## Feedback and Contributions

Found a bug or have an idea for improvement?

Contributions, suggestions, and bug reports are welcome.

**GitHub Repository:** https://github.com/Sachcith/cp-workspace

Report issues or contribute through the GitHub repository.
