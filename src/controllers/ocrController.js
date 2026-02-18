
import Notice from '../models/Notice.js';
import { extractTextFromImage } from '../utils/ocrProcessor.js';
import { cleanOCRText } from '../utils/textCleaner.js';
import { storeKnowledge } from '../services/memoryService.js';
import { extractExpiryDate } from '../utils/dateExtractor.js';
import path from 'path';
import fs from 'fs/promises';

import { extractEntities } from '../services/extractionService.js';

/**
 * Core logic to process a specific image file:
 * 1. Extract Text (OCR)
 * 2. Clean Text
 * 3. Smart Entity Extraction (Gemini)
 * 4. Save to Database (MongoDB)
 * 5. Sync to Vector DB (Pinecone) for RAG
 * 6. Delete Local File (Cleanup)
 * @param {string} filePath - Absolute path to the image.
 * @param {string} category - Category tag (default: SSIPMT).
 * @returns {Promise<Object>} - Result object with status and db ID.
 */
export const processImageForOCR = async (filePath, category = 'SSIPMT') => {
    const fileName = path.basename(filePath);
    console.log(`[OCR Controller] Processing: ${fileName} (Category: ${category})`);

    try {
        // 1. OCR Extraction
        const rawText = await extractTextFromImage(filePath);

        // 2. Cleaning
        const cleanedText = cleanOCRText(rawText);

        if (!cleanedText || cleanedText.length < 10) {
            console.warn(`[OCR Controller] Warning: Low extracted text count for ${fileName}`);
        }

        // 2.5 Calculate Expiry (Legacy regex)
        const validUntil = extractExpiryDate(cleanedText);
        if (validUntil) {
            console.log(`   🗓️ Auto-Expiry Detected: ${validUntil.toISOString().split('T')[0]}`);
        }

        // 3. Smart Entity Extraction (Phase 6)
        console.log("[OCR] Running Smart Entity Extraction...");
        const smartData = await extractEntities(cleanedText);

        // 4. Database Entry
        const title = `OCR Capture: ${fileName}`;

        // Check if exists
        let notice = await Notice.findOne({ local_file_path: filePath });

        if (!notice) {
            notice = new Notice({
                title: title,
                content: cleanedText || "[NO TEXT EXTRACTED]",
                ocr_text: rawText,
                clean_text: cleanedText,
                category: category,
                file_type: 'IMAGE',
                local_file_path: filePath,
                ocr_status: 'COMPLETED',
                source_link: 'LOCAL_FILE',
                valid_until: validUntil || (smartData.event_date ? new Date(smartData.event_date) : undefined), // Smart override
                extractedData: smartData // Storing the smart JSON
            });
        } else {
            // Update existing
            notice.ocr_text = rawText;
            notice.clean_text = cleanedText;
            notice.ocr_status = 'COMPLETED';
            if (cleanedText) notice.content = cleanedText;
            // Update expiry if found
            if (validUntil) notice.valid_until = validUntil;
        }

        const savedNotice = await notice.save();
        console.log(`[OCR Controller] Saved to DB: ${savedNotice._id}`);

        // 4. Vector Storage (Pinecone)
        if (cleanedText && cleanedText.length > 20) {
            try {
                // We use the cleaned text for the embedding
                const pineconeId = await storeKnowledge(cleanedText, 'SSIPMT', {
                    title: title,
                    source: "OCR_IMAGE",
                    mongo_id: savedNotice._id.toString(),
                    filename: fileName
                });
                savedNotice.pinecone_id = pineconeId;
                await savedNotice.save();
                console.log(`[OCR Controller] Synced to Pinecone: ${pineconeId}`);
            } catch (pError) {
                console.error("[OCR Controller] Pinecone Sync Failed (Non-fatal):", pError.message);
            }
        }

        // 5. Safe Cleanup
        if (savedNotice._id) {
            try {
                await fs.unlink(filePath);
                console.log(`\n🗑️  Deleted processed image: ${fileName}\n`);
            } catch (delError) {
                console.error(`[OCR Controller] Failed to delete file ${fileName}:`, delError.message);
                // Non-fatal, but logged
            }
        }

        return { success: true, id: savedNotice._id, textPreview: cleanedText.substring(0, 50) };

    } catch (error) {
        console.error(`[OCR Controller] Error processing ${fileName}:`, error);

        // SAFE CLEANUP ON FAILURE: Delete the file to prevent pile-up
        try {
            await fs.unlink(filePath);
            console.log(`\n🗑️  Deleted failed image: ${fileName} (Cleanup on Error)\n`);
        } catch (cleanupError) {
            console.error(`[OCR Controller] Failed to delete failed file ${fileName}:`, cleanupError.message);
        }

        // Log failure to DB if possible
        try {
            await Notice.create({
                title: `FAILED OCR: ${fileName}`,
                content: "OCR Processing Failed",
                ocr_status: 'FAILED',
                local_file_path: filePath,
                category: 'GENERAL'
            });
        } catch (dbError) {
            console.error("Critical DB Error during failure logging:", dbError);
        }

        return { success: false, error: error.message };
    }
};

/**
 * Express Controller for Image Upload
 * Route: POST /api/admin/upload-image
 */
export const uploadImage = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No image file uploaded" });
        }

        const filePath = req.file.path;
        console.log(`[API] Image Upload Received: ${filePath}`);

        // Trigger OCR Logic (Wait for completion)
        const result = await processImageForOCR(filePath);

        if (result.success) {
            res.status(200).json({
                message: "Image Processed Successfully",
                id: result.id,
                preview: result.textPreview
            });
        } else {
            res.status(500).json({ error: "OCR Failed", details: result.error });
        }

    } catch (error) {
        console.error("[API] Image Upload Error:", error);
        res.status(500).json({ error: "Server Error", details: error.message });
    }
};
