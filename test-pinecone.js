import { initPinecone } from './src/config/pineconeClient.js';
import dotenv from 'dotenv';
dotenv.config();

async function testPinecone() {
    console.log("-----------------------------------------");
    console.log("Testing Pinecone Connection...");
    try {
        const pinecone = await initPinecone();
        console.log("✅ Pinecone Client Initialized");

        const indexName = process.env.PINECONE_INDEX_NAME;
        console.log(`Checking Index: ${indexName}`);

        const index = pinecone.Index(indexName);
        const stats = await index.describeIndexStats();

        console.log("✅ Index found. Stats:", stats);
    } catch (error) {
        console.error("❌ Pinecone Test Failed:", error);
    }
    console.log("-----------------------------------------");
}

testPinecone();
