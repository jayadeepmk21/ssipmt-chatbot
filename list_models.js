// ---------------------------------------------------------
// ⚠️ SECURITY WARNING: SSL verification disabled for local dev
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
// ---------------------------------------------------------

import axios from 'axios';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOG_FILE = path.join(__dirname, 'models_dump.txt');

const API_KEY = process.env.GEMINI_API_KEY;

function log(msg) {
    try {
        fs.appendFileSync(LOG_FILE, msg + '\n');
        console.log(msg);
    } catch (e) {
        console.error("Log failed:", e);
    }
}

async function listModels() {
    // Clear log
    try { fs.writeFileSync(LOG_FILE, ''); } catch (e) { }

    log("---------------------------------------------------");
    log("🔍 Fetching available Gemini Models...");
    log(`Using Key: ${API_KEY ? API_KEY.substring(0, 10) + '...' : 'MISSING'}`);

    try {
        const response = await axios.get(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`
        );

        log("✅ API Connectivity: OK");
        const models = response.data.models || [];
        log(`Found ${models.length} models.`);

        // Log all models
        models.forEach(m => {
            log(`Model: ${m.name}`);
            log(`Methods: ${JSON.stringify(m.supportedGenerationMethods)}`);
            log("---");
        });

    } catch (error) {
        log("❌ Error fetching models:");
        log(error.message);
        if (error.response) {
            log(JSON.stringify(error.response.data, null, 2));
        }
    }
}

listModels();
