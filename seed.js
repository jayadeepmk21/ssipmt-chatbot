import { storeKnowledge } from './src/services/memoryService.js';
import mongoose from 'mongoose';
import KnowledgeItem from './src/models/KnowledgeItem.js';
import dotenv from 'dotenv';
dotenv.config();

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ssipmt_chatbot';

async function seed() {
    console.log("🌱 Starting Seeding Process...");

    try {
        await mongoose.connect(MONGO_URI);
        console.log("✅ MongoDB Connected");

        const testData = {
            title: "About SSIPMT",
            content: "SSIPMT (Shri Shankaracharya Institute of Professional Management and Technology) is a premier engineering college in Raipur, Chhattisgarh. It offers B.Tech in CSE, IT, ETV, Mechanical, and Civil Engineering.",
            category: "SSIPMT_INFO",
            sourceType: "MANUAL"
        };

        // 1. Save to MongoDB
        const newItem = new KnowledgeItem(testData);
        const savedItem = await newItem.save();
        console.log("✅ Saved to MongoDB:", savedItem._id);

        // 2. Generate Vector & Save to Pinecone
        console.log("⏳ Generating Embedding & Storing in Pinecone...");
        const pineconeId = await storeKnowledge(testData.content, testData.category, {
            mongoId: savedItem._id.toString(),
            title: testData.title
        });
        console.log("✅ Successfully Processed. Pinecone ID:", pineconeId);

        console.log("\n🎉 SEEDING COMPLETE! Now the bot knows something.");
        process.exit(0);

    } catch (error) {
        console.error("❌ Seeding Failed:", error);
        process.exit(1);
    }
}

seed();
