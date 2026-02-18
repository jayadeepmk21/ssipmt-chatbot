
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import { initPinecone } from '../src/config/pineconeClient.js';
import connectDB from '../src/config/db.js';

dotenv.config();

/**
 * AUTO-ARCHIVAL SCRIPT ("Safai Wala")
 * 1. Checks for notices where valid_until < NOW.
 * 2. Marks them is_active = false.
 * 3. Deletes them from Pinecone (Vector DB) to save context window.
 */
async function archiveExpired() {
    console.log("🧹 Starting Auto-Archival Process...");

    try {
        await connectDB();
        const now = new Date();

        // Find Expired but Active notices
        const expiredNotices = await Notice.find({
            valid_until: { $lt: now },
            is_active: true
        });

        if (expiredNotices.length === 0) {
            console.log("✅ No expired notices found. System is clean.");
            process.exit(0);
        }

        console.log(`⚠️ Found ${expiredNotices.length} expired notices. Cleaning up...`);

        // Initialize Pinecone
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        let archivedCount = 0;

        for (const notice of expiredNotices) {
            console.log(`   Archive: [${notice.title}] (Expired: ${notice.valid_until.toISOString().split('T')[0]})`);

            // 1. Delete from Vector DB
            if (notice.pinecone_id) {
                try {
                    // Note: Pinecone delete requires ID or Filter. We use ID.
                    // Check if pinecone_id is actually the ID or if we need to query
                    // Assuming pinecone_id stores the Vector ID from ingestion
                    await index.deleteOne(notice.pinecone_id);
                    console.log("     -> Removed from Memory (Pinecone)");
                } catch (pe) {
                    console.warn(`     -> Vector Delete Failed: ${pe.message}`);
                }
            }

            // 2. Mark Inactive in Mongo
            notice.is_active = false;
            await notice.save();
            archivedCount++;
        }

        console.log(`\n✨ Cleanup Complete. Archived ${archivedCount} notices.`);
        process.exit(0);

    } catch (error) {
        console.error("🔥 Fatal Error:", error);
        process.exit(1);
    }
}

archiveExpired();
