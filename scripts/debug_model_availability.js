import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;

async function checkModels() {
    console.log("Checking models with key ending in: ..." + (API_KEY ? API_KEY.slice(-4) : 'NONE'));
    const genAI = new GoogleGenerativeAI(API_KEY);
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        console.log("Attempting to get model metadata...");

        // There isn't a direct "list models" in the SDK for client instance easily, 
        // effectively we test generation or use the rest API. 
        // But let's try to generate a tiny content to see if 1.5-flash works specifically here.

        const result = await model.generateContent("Hello");
        console.log("Gemini 1.5 Flash is WORKING. Response:", result.response.text());

    } catch (error) {
        console.error("Gemini 1.5 Flash FAILED:", error.message);

        console.log("Trying gemini-1.5-flash-001...");
        try {
            const model2 = genAI.getGenerativeModel({ model: "gemini-1.5-flash-001" });
            const result2 = await model2.generateContent("Hello");
            console.log("Gemini 1.5 Flash 001 is WORKING. Response:", result2.response.text());
        } catch (err2) {
            console.error("Gemini 1.5 Flash 001 FAILED:", err2.message);
        }

        console.log("Trying gemini-pro...");
        try {
            const model3 = genAI.getGenerativeModel({ model: "gemini-pro" });
            const result3 = await model3.generateContent("Hello");
            console.log("Gemini Pro is WORKING. Response:", result3.response.text());
        } catch (err3) {
            console.error("Gemini Pro FAILED:", err3.message);
        }
    }
}

checkModels();
