
import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../src/config/db.js';
import { initPinecone } from '../src/config/pineconeClient.js';
import { scanForImages } from '../src/utils/imageScanner.js';
import { processImageForOCR } from '../src/controllers/ocrController.js';
import path from 'path';

const INGEST_DIR = path.resolve('temp'); // Defaulting to 'temp' directory in project root

const runIngest = async () => {
    console.log("🚀 Starting Image Ingestion Process...");

    try {
        // 1. Database Connection
        await connectDB();
        console.log("✅ MongoDB Connected");

        // 2. Pinecone Init (Ensure connection is ready)
        try {
            await initPinecone();
            console.log("✅ Pinecone Initialized");
        } catch (err) {
            console.warn("⚠️ Pinecone init warning:", err.message);
        }

        // 3. Scan for Images
        console.log(`\n📂 Scanning directory: ${INGEST_DIR}`);
        const images = scanForImages(INGEST_DIR);

        if (images.length === 0) {
            console.log("ℹ️  No images found to process.");
            process.exit(0);
        }

        console.log(`📸 Found ${images.length} images. Processing...\n`);

        // 4. Process Each Image
        let successCount = 0;
        let failCount = 0;

        for (const imagePath of images) {
            const result = await processImageForOCR(imagePath);

            if (result.success) {
                successCount++;
                console.log(`   ✅ Success: ${path.basename(imagePath)} (ID: ${result.id})`);
            } else {
                failCount++;
                console.log(`   ❌ Failed: ${path.basename(imagePath)} - ${result.error}`);
            }
        }

        console.log(`\n🏁 Ingestion Complete.`);
        console.log(`   Success: ${successCount}`);
        console.log(`   Failed: ${failCount}`);

        process.exit(0);

    } catch (error) {
        console.error("🔥 Fatal Error in Ingest Script:", error);
        process.exit(1);
    }
};

runIngest();
