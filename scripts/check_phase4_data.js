import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';

dotenv.config();

const check = async () => {
    try {
        await connectDB();
        console.log("Checking MongoDB for Phase 4 Data...");

        const pdfCount = await Notice.countDocuments({ file_type: 'PDF' });
        const imgCount = await Notice.countDocuments({ file_type: 'IMAGE' });

        console.log(`\n📊 Status Report:`);
        console.log(`   - PDFs Processed: ${pdfCount}`);
        console.log(`   - Images Processed: ${imgCount}`);

        if (pdfCount > 0 || imgCount > 0) {
            console.log("\n✅ Phase 4 Success: Pipeline is saving data!");
        } else {
            console.log("\n⚠️  No PDF/Image data found yet. Script might still be running or failed.");
        }

        process.exit(0);
    } catch (error) {
        console.error("Check failed:", error);
        process.exit(1);
    }
};

check();
