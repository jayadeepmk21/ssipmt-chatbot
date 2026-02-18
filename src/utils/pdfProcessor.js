import fs from 'fs';
import { storeKnowledge } from '../services/memoryService.js';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfLib = require('pdf-parse');
const PDFParse = pdfLib.PDFParse || pdfLib.default?.PDFParse || pdfLib;

/**
 * Splits text into chunks of approximately 1000 characters with overlap.
 * @param {string} text 
 * @param {number} chunkSize 
 * @param {number} overlap 
 * @returns {string[]}
 */
const chunkText = (text, chunkSize = 1000, overlap = 100) => {
    const chunks = [];
    if (!text) return chunks;
    const cleanText = text.replace(/\s+/g, ' ').trim();
    let start = 0;
    while (start < cleanText.length) {
        const end = Math.min(start + chunkSize, cleanText.length);
        chunks.push(cleanText.substring(start, end));
        if (end === cleanText.length) break;
        start += (chunkSize - overlap);
    }
    return chunks;
};

/**
 * Processes a PDF file: extracts text, chunks it, and stores in Vector DB.
 * Uses pdf-parse v2 API logic.
 */
const processPdf = async (filePath, category, title) => {
    let parser = null;
    try {
        console.log(`Starting PDF processing for file: ${filePath}`);

        // Step A: Read Text
        const dataBuffer = fs.readFileSync(filePath);

        // v2 Usage: new PDFParse({ data: buffer })
        parser = new PDFParse({ data: dataBuffer });
        const data = await parser.getText();
        const text = data.text;

        if (!text || text.trim().length === 0) {
            throw new Error("No text extracted from PDF. It might be an image-only PDF.");
        }

        console.log(`Extracted ${text.length} characters from PDF.`);

        // Step B: Chunking
        const chunks = chunkText(text);
        console.log(`Split text into ${chunks.length} chunks.`);

        // Step C: Storage Loop
        const pdfId = `pdf_${Date.now()}`;

        for (let i = 0; i < chunks.length; i++) {
            const chunkContent = chunks[i];
            const chunkMetadata = {
                title: `${title} (Part ${i + 1}/${chunks.length})`,
                sourceType: 'PDF',
                originalFile: title,
                chunkIndex: i,
                totalChunks: chunks.length,
                pdfId: pdfId
            };

            await storeKnowledge(chunkContent, category, chunkMetadata);
            console.log(`Stored chunk ${i + 1}/${chunks.length}`);
        }

        return {
            message: "PDF Processed Successfully",
            totalChunks: chunks.length,
            pdfId: pdfId,
            fullText: text
        };

    } catch (error) {
        console.error("Error processing PDF:", error);
        throw error;
    } finally {
        // Step D: Cleanup
        try {
            if (parser && typeof parser.destroy === 'function') {
                await parser.destroy();
            }
        } catch (destroyError) {
            console.warn("Failed to destroy parser instance:", destroyError.message);
        }

        try {
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
                console.log(`PDF file deleted: ${filePath}`);
            }
        } catch (cleanupError) {
            console.error("Failed to delete PDF file:", cleanupError);
        }
    }
};

export { processPdf };
