import { GoogleGenerativeAI } from '@google/generative-ai';
import { Pinecone } from '@pinecone-database/pinecone';
import dotenv from 'dotenv';
dotenv.config();

// MOCKING THE MEMORY SERVICE AND CONTROLLER LOGIC
const initPinecone = async () => {
    const pc = new Pinecone({ apiKey: process.env.PINECONE_API_KEY });
    return pc;
};

const generateVector = async (text) => {
    console.log("Generating vector for:", text);
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "text-embedding-004" });
    const result = await model.embedContent(text);
    return result.embedding.values;
};

async function testFlow() {
    console.log("Starting Full Flow Test...");
    try {
        const userMessage = "exam schedule";

        // 1. Vectorize
        console.log("Step 1: Vectorizing...");
        const queryVector = await generateVector(userMessage);
        console.log("✅ Vector generated. Length:", queryVector.length);

        // 2. Pinecone Query
        console.log("Step 2: Querying Pinecone...");
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);
        const queryResponse = await index.query({
            vector: queryVector,
            topK: 5,
            includeMetadata: true
        });
        console.log(`✅ Pinecone Query Success. Matches: ${queryResponse.matches.length}`);

        // 3. Gemini Chat
        console.log("Step 3: Generating Content...");
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        const result = await model.generateContent("Hello?");
        console.log("✅ Gemini Content Success:", result.response.text());

    } catch (error) {
        console.error("❌ ERROR CAUGHT IN FLOW:", error);
        if (error.response) console.error("Response:", error.response);
    }
}

testFlow();
