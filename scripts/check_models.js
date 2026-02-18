import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' }); // Adjust path to reach root .env

async function checkModels() {
    const key = process.env.GEMINI_API_KEY;
    console.log(`🔑 Key: ${key ? key.substring(0, 5) + '...' : 'MISSING'}`);

    if (!key) {
        console.error("No API KEY found!");
        return;
    }

    const genAI = new GoogleGenerativeAI(key);

    const candidates = [
        "gemini-1.5-flash",
        "gemini-1.5-flash-latest",
        "gemini-1.5-flash-001",
        "gemini-1.5-flash-002",
        "gemini-1.5-flash-8b",
        "gemini-2.0-flash",
        "gemini-2.0-flash-exp", // Experimental often has separate quotas
        "gemini-pro"
    ];

    console.log("\n🧪 Testing Models...");

    for (const modelName of candidates) {
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            // Generate a single token to be fast
            await model.generateContent({
                contents: [{ role: 'user', parts: [{ text: 'Hi' }] }],
                generationConfig: { maxOutputTokens: 1 }
            });
            console.log(`✅ ${modelName}:  WORKING`);
        } catch (error) {
            let status = "Unknown";
            if (error.status === 404) status = "NOT_FOUND";
            else if (error.status === 429) status = "RATE_LIMIT";
            else if (error.status === 503) status = "OVERLOADED";
            else status = error.message.split('\n')[0]; // First line of error

            console.log(`❌ ${modelName}:  ${status}`);
        }
    }
}

checkModels();
