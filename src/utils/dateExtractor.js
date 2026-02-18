
/**
 * Utility to extract potential "Expiry Dates" or "Event Dates" from text.
 * Helps in auto-archiving old notices.
 */

// Regex for common Indian date formats:
// DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY
// 15th Aug 2024, 15 August 2024
const DATE_PATTERNS = [
    /\b(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})\b/g, // 25/12/2023
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/gi, // 25th Dec 2023
    /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\s+,?\s*(\d{4})\b/gi // Dec 25, 2023
];

const MONTH_MAP = {
    'jan': 0, 'feb': 1, 'mar': 2, 'apr': 3, 'may': 4, 'jun': 5,
    'jul': 6, 'aug': 7, 'sep': 8, 'oct': 9, 'nov': 10, 'dec': 11
};

export const extractExpiryDate = (text) => {
    if (!text) return null;

    let datesFound = [];
    const today = new Date();

    // 1. Scan for all patterns
    DATE_PATTERNS.forEach(regex => {
        let match;
        while ((match = regex.exec(text)) !== null) {
            try {
                let d, m, y;
                // Parse Logic
                if (match[3] && match[3].length === 4) { // Patterns with Year at end
                    y = parseInt(match[3]);
                    if (match[2].length > 2) { // Month Name
                        m = MONTH_MAP[match[2].substring(0, 3).toLowerCase()];
                        d = parseInt(match[1]);
                    } else { // Numeric Month
                        m = parseInt(match[2]) - 1; // JS months are 0-indexed
                        d = parseInt(match[1]);
                    }
                }

                const dateObj = new Date(y, m, d);
                // Basic Validation: Date should be valid and not ancient (e.g. before 2020)
                if (!isNaN(dateObj.getTime()) && y >= 2020 && y <= 2030) {
                    datesFound.push(dateObj);
                }
            } catch (e) {
                // Ignore parse errors
            }
        }
    });

    if (datesFound.length === 0) return null;

    // 2. heuristic: The *Last* date mentioned is usually the Event Date / Deadline
    // Sort dates ascending
    datesFound.sort((a, b) => a - b);
    const lastDate = datesFound[datesFound.length - 1];

    // 3. Add Buffer (e.g., Keep notice valid for 2 days after the event)
    const validUntil = new Date(lastDate);
    validUntil.setDate(validUntil.getDate() + 2);

    return validUntil;
};
