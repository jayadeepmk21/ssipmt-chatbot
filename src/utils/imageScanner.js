
import fs from 'fs';
import path from 'path';

/**
 * Scans a directory for image files valid for OCR processing.
 * @param {string} dirPath - The directory to scan.
 * @returns {Array<string>} - List of absolute paths to valid image files.
 */
export const scanForImages = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        console.warn(`Scanning skipped: Directory ${dirPath} does not exist.`);
        return [];
    }

    const files = fs.readdirSync(dirPath);
    const validExtensions = ['.png', '.jpg', '.jpeg', '.bmp', '.tiff'];

    const imageFiles = files
        .filter(file => {
            const ext = path.extname(file).toLowerCase();
            return validExtensions.includes(ext);
        })
        .map(file => path.resolve(dirPath, file));

    return imageFiles;
};
