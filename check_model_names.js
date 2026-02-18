
import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const key = process.env.GEMINI_API_KEY;
if (!key) {
    console.error("Key missing!");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(key);

async function listModels() {
    console.log("Fetching available models...");
    try {
        const modelManager = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        // NOTE: The SDK doesn't have a direct 'listModels' method exposed easily on the instance 
        // in some versions without using the generic REST endpoint wrapper, 
        // but let's try a direct test of the most likely candidates with a different approach
        // or just use the failure logs we already have.
        // ACTUALLY, checking SDK docs, we might not be able to list models easily with just this SDK 
        // if it doesn't expose the ModelService. 
        // Let's try to just test the specific string "models/gemini-1.5-flash" vs "gemini-1.5-flash".

        const candidates = [
            "gemini-1.5-flash",
            "models/gemini-1.5-flash",
            "gemini-1.5-flash-latest",
            "gemini-pro",
            "models/gemini-pro"
        ];

        for (const m of candidates) {
            process.stdout.write(`Testing ${m}: `);
            try {
                const model = genAI.getGenerativeModel({ model: m });
                await model.generateContent("Hi");
                console.log("✅ WORKS");
            } catch (e) {
                console.log(`❌ FAIL (${e.status || e.message})`);
            }
        }

    } catch (error) {
        console.error("Fatal Error:", error);
    }
}

listModels();
