
import * as fs from "fs";
import * as path from "path";

export interface FileCreationResult {
    created: string[];
    existing: string[];
}

export function ensureDirectory(
    directory: string
): boolean {
    if (fs.existsSync(directory)) {
        if (!fs.statSync(directory).isDirectory()) {
            throw new Error(
                `Expected a directory, but found a file: ${directory}`
            );
        }

        return false;
    }

    fs.mkdirSync(directory, { recursive: true });
    return true;
}

export function ensureFile(
    filePath: string,
    content: string = ""
): boolean {
    ensureDirectory(path.dirname(filePath));

    if (fs.existsSync(filePath)) {
        if (!fs.statSync(filePath).isFile()) {
            throw new Error(
                `Expected a file, but found a directory: ${filePath}`
            );
        }

        return false;
    }

    // "wx" prevents accidental overwrites, including a race
    // where another process creates the file after our check.
    try {
        fs.writeFileSync(filePath, content, {
            encoding: "utf8",
            flag: "wx"
        });

        return true;
    } catch (error: any) {
        if (error?.code === "EEXIST") {
            return false;
        }

        throw error;
    }
}

export function copyFileIfMissing(
    source: string,
    destination: string
): boolean {
    if (!fs.existsSync(source)) {
        throw new Error(`Template does not exist: ${source}`);
    }

    ensureDirectory(path.dirname(destination));

    if (fs.existsSync(destination)) {
        return false;
    }

    try {
        fs.copyFileSync(
            source,
            destination,
            fs.constants.COPYFILE_EXCL
        );

        return true;
    } catch (error: any) {
        if (error?.code === "EEXIST") {
            return false;
        }

        throw error;
    }
}

export function overwriteFile(
    filePath: string,
    content: string
): void {
    ensureDirectory(path.dirname(filePath));

    fs.writeFileSync(filePath, content, "utf8");
}
