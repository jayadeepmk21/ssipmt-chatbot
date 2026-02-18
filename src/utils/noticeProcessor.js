import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { fileURLToPath } from 'url';

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper to get model instance (Lazy init to ensure env is loaded)
const getGeminiModel = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing in environment variables");
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    return genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
};

/**
 * Helper to strip markdown code blocks and parse JSON
 * @param {string} text 
 * @returns {object} Parsed JSON
 */
const parseGeminiJSON = (text) => {
    try {
        // Remove markdown code blocks (```json ... ``` or just ``` ... ```)
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanText);
    } catch (error) {
        console.error("Failed to parse Gemini JSON response:", text);
        throw new Error("Invalid JSON format received from AI");
    }
};

/**
 * Downloads image, processes with Gemini, cleans up temp file.
 * @param {string} imageUrl 
 * @returns {Promise<object>} Extracted data
 */
/**
 * Processes a local image file with Gemini Vision.
 * @param {string} filePath - Absolute path to the local image.
 * @returns {Promise<object>} Extracted data (text, summary, dates).
 */
const processLocalImage = async (filePath) => {
    try {
        console.log(`🤖 Gemini Vision Processing: ${path.basename(filePath)}`);

        // Step 1: Read file
        const fileBuffer = fs.readFileSync(filePath);

        // Step 2: Prepare for Gemini
        const fileData = {
            inlineData: {
                data: fileBuffer.toString("base64"),
                mimeType: "image/jpeg", // Basic assumption, Gemini handles most common types
            },
        };

        const prompt = `Analyze this college notice. Extract the following in JSON format: 
        { 
            'full_text': 'Complete text content', 
            'summary': 'Concise 2-line summary', 
            'important_dates': ['YYYY-MM-DD'], 
            'priority': 'HIGH/MEDIUM/LOW',
            'category_hint': 'One of [ACADEMICS, SCHOLARSHIP, PLACEMENT, EXAM, GENERAL]' 
        }`;

        const model = getGeminiModel();
        const result = await model.generateContent([prompt, fileData]);
        const responseText = result.response.text();

        return parseGeminiJSON(responseText);

    } catch (error) {
        console.error("Gemini Vision Error:", error);
        throw error;
    }
    // Note: Deletion is handled by the caller (Master Pipeline)
};

/**
 * Analyzes raw text (e.g. from PDF) using Gemini to extract structured metadata.
 * @param {string} text - The raw text extracted from the document.
 * @returns {Promise<object>} JSON with summary, dates, priority.
 */
const analyzeTextMetadata = async (text) => {
    try {
        console.log(`🧠 Gemini Text Analysis (${text.length} chars)...`);

        // Truncate if too long for a single prompt, though Gemini 2.0 Flash has large context.
        // 30k chars is a safe simple limit for metadata extraction.
        const safeText = text.substring(0, 30000);

        const prompt = `Analyze this college notice text. Extract the following in JSON format: 
        { 
            'summary': 'Concise 2-line summary', 
            'important_dates': ['YYYY-MM-DD'], 
            'priority': 'HIGH/MEDIUM/LOW',
            'category_hint': 'One of [ACADEMICS, SCHOLARSHIP, PLACEMENT, EXAM, GENERAL]' 
        }
        
        Notice Text:
        """
        ${safeText}
        """`;

        const model = getGeminiModel();
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        return parseGeminiJSON(responseText);

    } catch (error) {
        console.error("Gemini Text Analysis Error:", error);
        // Fallback to empty defaults
        return { summary: "Analysis Failed", important_dates: [], priority: 'MEDIUM', category_hint: 'GENERAL' };
    }
};

/**
 * Downloads image, processes with Gemini, cleans up temp file.
 * @deprecated Use processLocalImage with downloadHelper instead for better control.
 */
const processNoticeFromUrl = async (imageUrl) => {
    // ... (Legacy code can remain or be updated to use downloadHelper + processLocalImage)
    // For now, leaving as is to avoid breaking legacy calls, but new pipeline sees processLocalImage.
    const tempDir = path.join(process.cwd(), 'temp');
    // ... existing implementation ...
    // To save space in this view, I'm not rewriting the whole legacy function unless asked.
    // But I will verify the exports.

    // (Actual legacy implementation hidden for brevity in this replace block, 
    // assuming I am mostly adding the new function)
    /* 
       Actually, since I'm using replace_file_content with range, I need to be careful.
       I will replace the whole processNoticeFromUrl with the new functions
       to ensure clean code.
    */

    const timestamp = Date.now();
    const filename = `legacy_notice_${timestamp}.jpg`;
    const filePath = path.join(tempDir, filename);

    try {
        if (!fs.existsSync(tempDir)) fs.mkdirSync(tempDir, { recursive: true });

        const response = await axios({ url: imageUrl, method: 'GET', responseType: 'arraybuffer' });
        fs.writeFileSync(filePath, response.data);

        const result = await processLocalImage(filePath);
        return result;

    } catch (error) {
        throw error;
    } finally {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
};

export { processNoticeFromUrl, processLocalImage, analyzeTextMetadata };
