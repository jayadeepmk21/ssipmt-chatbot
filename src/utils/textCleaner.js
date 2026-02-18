
/**
 * Cleans the raw OCR text to make it suitable for database storage and AI processing.
 * @param {string} rawText - The raw text output from Tesseract.
 * @returns {string} - Cleaned and normalized text.
 */
export const cleanOCRText = (rawText) => {
    if (!rawText) return "";

    let cleaned = rawText
        // Remove common OCR noise lines (e.g., single char lines or lines with only symbols)
        .split('\n')
        .filter(line => {
            const trimmed = line.trim();
            // Filter out lines that are too short (less than 3 chars) or only symbols
            if (trimmed.length < 3) return false;
            // Filter out lines with excessive non-alphanumeric chars (potential noise)
            const alphaNumeric = trimmed.replace(/[^a-zA-Z0-9\s]/g, '');
            return (alphaNumeric.length / trimmed.length) > 0.5;
        })
        .join('\n');

    cleaned = cleaned
        // Normalize whitespace
        .replace(/\s+/g, ' ')
        // Remove weird characters often found in OCR
        .replace(/[|\[\]{}_]/g, '')
        .trim();

    return cleaned;
};
