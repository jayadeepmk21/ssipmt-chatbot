import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const key = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(key);

const candidates = [
    "gemini-2.0-flash",
    "gemini-flash-latest",
    "gemini-pro-latest",
    "gemini-1.5-flash"
];

async function verify() {
    console.log("-----------------------------------------");
    console.log("🧪 Verifying Models...");

    for (const modelName of candidates) {
        console.log(`\n👉 Testing: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            // Simple prompt
            const result = await model.generateContent("Hi");
            const response = await result.response;
            const text = response.text();
            console.log(`✅ SUCCESS! ${modelName} works.`);
            console.log(`   Response: ${text.substring(0, 30)}...`);

            // If we find a winner, we could stop, but let's test all to be sure which are safest.
        } catch (error) {
            console.error(`❌ FAILED: ${modelName}`);
            console.error(`   Error: ${error.message.split('[')[0]}`); // Keep it short
            if (error.status) console.error(`   Status: ${error.status}`);
        }
    }
    console.log("-----------------------------------------");
}

verify();
