import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import QuickFact from '../src/models/QuickFact.js';
import { storeKnowledge } from '../src/services/memoryService.js';
import connectDB from '../src/config/db.js';

dotenv.config();

// ------------------------------------------------------------------
// 📝 MANUAL DATA INTERFACE
// ------------------------------------------------------------------
// Instructions:
// 1. Add your data inside the MANUAL_DATA array below.
// 2. Each item must have a 'title', 'content', and 'category'.
// 3. Save this file.
// 4. Run command: node scripts/add_manual_data.js
// ------------------------------------------------------------------

const MANUAL_DATA = [
    // {
    //     title: "Bus Route 5",
    //     content: "Bus Route 5 goes via Jaistambh Chowk -> Telibandha -> SSIPMT. Timing: 8:00 AM.",
    //     category: "TRANSPORT" 
    // },
    {
        title: "Test Manual Entry",
        content: "This is a test entry to verify the manual data injection system works.",
        category: "GENERAL"
    }
];

async function ingestManual() {
    try {
        console.log("🚀 Starting Manual Data Entry...");
        await connectDB();

        for (const item of MANUAL_DATA) {
            console.log(`\n📝 Processing: ${item.title}`);

            // 1. Add to QuickFact (for simple keyword lookups)
            try {
                await QuickFact.findOneAndUpdate(
                    { topic: item.title },
                    {
                        topic: item.title,
                        content: item.content,
                        keywords: item.keywords,
                        updated_by: 'ADMIN_SCRIPT'
                    },
                    { upsert: true, new: true }
                );
                console.log("   ✅ Saved to QuickFact (MongoDB)");
            } catch (e) {
                console.warn(`   ⚠️ QuickFact Error: ${e.message}`);
            }

            // 2. Add to Notice (for RAG Context)
            // We treat manual entries as 'Notices' with category 'GENERAL' or specific
            let notice = await Notice.findOne({ title: item.title });

            if (!notice) {
                notice = new Notice({
                    title: item.title,
                    content: item.content,
                    category: item.category || 'GENERAL',
                    source_link: 'MANUAL_ENTRY',
                    is_active: true
                });
            } else {
                notice.content = item.content;
                notice.category = item.category || 'GENERAL';
            }
            await notice.save();
            console.log("   ✅ Saved to 'Notice' Collection");

            // 3. Vectorize (Important for Chatbot to find it)
            const pineconeId = await storeKnowledge(item.content, item.category || 'GENERAL', {
                title: item.title,
                source: "MANUAL_ENTRY",
                mongo_id: notice._id.toString()
            });

            notice.pinecone_id = pineconeId;
            await notice.save();
            console.log(`   ✅ Indexed in Pinecone (ID: ${pineconeId})`);
        }

        console.log("\n✨ Manual Entry Complete!");
        process.exit(0);

    } catch (error) {
        console.error("Fatal Error:", error);
        process.exit(1);
    }
}

ingestManual();
