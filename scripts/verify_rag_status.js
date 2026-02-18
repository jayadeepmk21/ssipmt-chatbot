import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { handleChat } from '../src/controllers/chatController.js';
import connectDB from '../src/config/db.js';

dotenv.config();

// Mock Express Request/Response
const mockRequest = (query) => ({
    body: { userMessage: query }
});

const mockResponse = () => {
    const res = {};
    res.status = (code) => {
        res.statusCode = code;
        return res;
    };
    res.json = (data) => {
        res.data = data;
        return res;
    };
    return res;
};

const TEST_QUERIES = [
    { source: 'SSIPMT', query: "What are the scholarship policies at SSIPMT?" },
    { source: 'CSVTU', query: "Tell me about CSVTU admissions." },
    { source: 'AICTE', query: "What are the AICTE rules for student internships?" },
    { source: 'NAAC', query: "What is the NAAC accreditation process?" },
    { source: 'NBA', query: "Is the engineering program NBA accredited?" },
    { source: 'DTE', query: "How does DTE Chhattisgarh counseling work?" },
    { source: 'NSP', query: "How to apply for scholarships on the National Scholarship Portal?" }
];

async function verifyRAG() {
    console.log("🚀 Starting End-to-End RAG Verification...");
    console.log("------------------------------------------------");

    try {
        await connectDB();

        // We need to bypass the actual HTTP server and call the controller directly
        // Check if DB usage in controller works in standalone script

        for (const test of TEST_QUERIES) {
            console.log(`\n🔍 Testing Source: [${test.source}]`);
            console.log(`   Query: "${test.query}"`);

            const req = mockRequest(test.query);
            const res = mockResponse();

            await handleChat(req, res);

            if (res.data) {
                if (res.data.error) {
                    console.log(`   ❌ ERROR: ${res.data.error}`);
                } else {
                    const answer = res.data.answer;
                    const sources = res.data.sources || [];

                    console.log(`   ✅ AI Answer Length: ${answer.length} chars`);
                    console.log(`   📄 Sources Found: ${sources.length}`);
                    if (sources.length > 0) {
                        console.log(`   🏆 Top Source: ${sources[0].title} (${sources[0].category})`);
                    } else {
                        console.warn("   ⚠️ No Sources Retrieved (RAG might need data)");
                    }
                    // console.log(`   📝 Preview: ${answer.substring(0, 100)}...`);
                }
            } else {
                console.log("   ❌ No Data Returned");
            }
            console.log("------------------------------------------------");
        }

        console.log("\n✅ Verification Complete.");
        process.exit(0);

    } catch (error) {
        console.error("Fatal Error:", error);
        process.exit(1);
    }
}

verifyRAG();
