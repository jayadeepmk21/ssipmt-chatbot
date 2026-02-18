import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

async function test() {
    console.log("-----------------------------------------");
    console.log("Testing Gemini API Key...");

    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.error("❌ ERROR: No GEMINI_API_KEY found in .env");
        return;
    }

    console.log(`Key loaded: ${key.substring(0, 5)}...${key.substring(key.length - 4)} [Length: ${key.length}]`);

    const genAI = new GoogleGenerativeAI(key);

    // Test 1: Simple Generation (Chat)
    console.log("\nAttempting Test 1: Chat Generation (gemini-1.5-flash)...");
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Say 'Hello from Gemini'");
        console.log("✅ Success! Response:", result.response.text());
    } catch (error) {
        console.error("❌ Test 1 Failed:", error.message);
    }

    // Test 2: Embedding (Vector)
    console.log("\nAttempting Test 2: Embeddings (text-embedding-004)...");
    try {
        const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
        const result = await model.embedContent("Hello world");
        console.log("✅ Success! Embedding generated (First 3 values):", result.embedding.values.slice(0, 3));
    } catch (error) {
        console.error("❌ Test 2 Failed:", error.message);
    }
    console.log("-----------------------------------------");
}

test();
