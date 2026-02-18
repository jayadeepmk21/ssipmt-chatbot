// ---------------------------------------------------------
// ⚠️ SECURITY WARNING: SSL verification disabled for local dev
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
// ---------------------------------------------------------

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Hardcode absolute path for safety
const LOG_FILE = "d:/code/PROJECTS/Ai Chat Bot/ChatBOT/final_embed_test.log";
const API_KEY = process.env.GEMINI_API_KEY;

function log(msg) {
    try {
        fs.appendFileSync(LOG_FILE, msg + '\n');
        console.log(msg);
    } catch (e) {
        console.error("LOGGING FAILED", e);
    }
}

async function testEmbedding(modelName) {
    log(`Testing model: ${modelName}...`);
    try {
        const genAI = new GoogleGenerativeAI(API_KEY);
        // Explicitly use the model name passed
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.embedContent("Hello world");
        log(`✅ SUCCESS: ${modelName} works!`);
        return true;
    } catch (error) {
        log(`❌ FAILED: ${modelName} - ${error.message}`);
        return false;
    }
}

async function run() {
    // Clear previous log
    try { fs.writeFileSync(LOG_FILE, ''); } catch (e) { }

    log("Starting embedding model test...");
    log(`API Key present: ${!!API_KEY}`);

    // Try likely candidates
    await testEmbedding("text-embedding-004");
    await testEmbedding("embedding-001");
    // Some keys only work with the 'models/' prefix
    await testEmbedding("models/text-embedding-004");
    await testEmbedding("models/embedding-001");
}

run();
