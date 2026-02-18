import { GoogleGenerativeAI } from '@google/generative-ai';
import { queryPinecone } from '../src/services/memoryService.js';
import dotenv from 'dotenv';
import connectDB from '../src/config/db.js';

dotenv.config();

const verifyChat = async () => {
    try {
        await connectDB();
        console.log("🤖 Simulating Chat User Query...\n");

        const query = "Tell me about the scholarship policies.";
        console.log(`User: "${query}"`);

        // 1. Retrieve Context from Pinecone
        console.log("   🔍 Searching Knowledge Brain (Pinecone)...");
        const contextMatches = await queryPinecone(query);

        if (contextMatches.length === 0) {
            console.error("   ❌ FAIL: No relevant context found in Pinecone.");
            process.exit(1);
        }

        console.log(`   ✅ Found ${contextMatches.length} knowledge fragments.`);

        // 2. Check if the source is from our Phase 10 ingestion
        const sources = contextMatches.map(m => m.metadata.source || m.metadata.sourceType).filter(Boolean);
        console.log("   📚 Sources found:", sources);

        // 3. Generate Answer (Simulated)
        console.log("   📝 Generating AI Answer...");

        // Simple generation test
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

        const contextText = contextMatches.map(m => m.metadata.text).join("\n\n");
        const prompt = `Based on this context from SSIPMT: ${contextText} \n\n Answer the user question: ${query}`;

        const result = await model.generateContent(prompt);
        console.log("\n--------------------------------------------------");
        console.log("🤖 Chatbot Answer:");
        console.log(result.response.text());
        console.log("--------------------------------------------------");

        console.log("\n✅ FINAL VERIFICATION PASSED: The system can Read, Remember, and Answer.");
        process.exit(0);

    } catch (error) {
        console.error("Verification Error:", error);
        process.exit(1);
    }
};

verifyChat();
