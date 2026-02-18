import { exec } from "child_process";
import path from "path";
import util from "util";

// Promisify exec
const execPromise = util.promisify(exec);

// Verified Absolute Path
const TESSERACT_BINARY = "C:\\Program Files\\Tesseract-OCR\\tesseract.exe";

/**
 * Extracts text from an image file using Tesseract OCR via CLI.
 * @param {string} imagePath - Absolute path to the image file.
 * @returns {Promise<string>} - The raw extracted text.
 */
export const extractTextFromImage = async (imagePath) => {
    try {
        console.log(`[OCR Process] Starting extraction for: ${imagePath}`);

        // Command: "C:\path\to\tesseract.exe" "C:\path\to\image.png" stdout -l eng
        // 'stdout' tells tesseract to print to standard output instead of a file
        const command = `"${TESSERACT_BINARY}" "${imagePath}" stdout -l eng --psm 3`;

        const { stdout, stderr } = await execPromise(command);

        if (stderr && stderr.toLowerCase().includes("error")) {
            // Tesseract prints info/warnings to stderr usually, so we only throw on explicit errors
            console.warn("[OCR Process] Tesseract stderr:", stderr);
        }

        const text = stdout.trim();
        console.log(`[OCR Process] Extraction successful, length: ${text.length}`);
        return text;

    } catch (error) {
        console.error(`[OCR Process] Failed for ${imagePath}:`, error.message);
        throw error;
    }
};
