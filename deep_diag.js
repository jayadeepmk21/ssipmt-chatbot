import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const logFile = 'gemini_diag_log.txt';
const log = (msg) => {
    console.log(msg);
    fs.appendFileSync(logFile, msg + '\n');
};

const key = process.env.GEMINI_API_KEY;
log(`--------------------------------------------------`);
log(`Starting Deep Gemini Diagnosis at ${new Date().toISOString()}`);
log(`API Key Present: ${!!key}`);
log(`API Key Length: ${key ? key.length : 0}`);

if (!key) {
    log("❌ CRITICAL: GEMINI_API_KEY is missing!");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(key);

const modelsToTest = [
    "gemini-1.5-flash",
    "gemini-pro",
    "gemini-1.0-pro",
    "gemini-2.0-flash-exp"
];

async function runDiag() {
    for (const modelName of modelsToTest) {
        log(`\nTesting Model: [${modelName}]`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Return simply 'OK'");
            const response = result.response;
            const text = response.text();
            log(`✅ SUCCESS: ${modelName} responded: "${text.trim()}"`);
        } catch (error) {
            log(`❌ FAILURE: ${modelName}`);
            log(`   Error Name: ${error.name}`);
            log(`   Error Message: ${error.message}`);
            if (error.status) log(`   Status Code: ${error.status}`);
            if (error.statusText) log(`   Status Text: ${error.statusText}`);
            if (error.errorDetails) log(`   Details: ${JSON.stringify(error.errorDetails)}`);
        }
    }
    log(`\nDiagnosis Complete.`);
}

runDiag();
