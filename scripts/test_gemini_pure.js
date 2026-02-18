import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

async function testGeminiPure() {
    const key = process.env.GEMINI_API_KEY;
    console.log(`\n🔑 Testing Key: ${key ? key.substring(0, 5) + '...' : 'MISSING'}`);

    if (!key) {
        console.error("❌ No API KEY found in .env");
        process.exit(1);
    }

    const genAI = new GoogleGenerativeAI(key);

    // Test multiple models
    const models = ["gemini-1.5-flash", "gemini-2.0-flash", "gemini-1.5-flash-8b"];

    for (const modelName of models) {
        console.log(`\n👉 Attempting: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Say 'Hello' if you can hear me.");
            const response = result.response.text();
            console.log(`✅ SUCCESS! Response: "${response.trim()}"`);
            return; // Exit on first success
        } catch (error) {
            console.error(`❌ FAILED (${modelName}):`);
            if (error.status === 429) console.error("   -> RATE LIMIT (429) - Quota Exceeded");
            else if (error.status === 404) console.error("   -> MODEL NOT FOUND (404) - Key doesn't support this model");
            else console.error(`   -> Error: ${error.message}`);
        }
    }
}

testGeminiPure();
