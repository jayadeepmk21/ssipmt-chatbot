import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';

dotenv.config();

const audit = async () => {
    try {
        await connectDB();
        console.log("🔍 Auditing Phase 6 Data Quality...\n");

        const notices = await Notice.find({ file_type: { $in: ['PDF', 'IMAGE'] } }).limit(5).sort({ createdAt: -1 });

        if (notices.length === 0) {
            console.log("⚠️  No PDF/Image notices found. Pipeline hasn't stored them yet.");
        } else {
            console.log(`✅ Found ${notices.length} recent rich notices:\n`);
            notices.forEach((n, i) => {
                console.log(`[${i + 1}] ${n.title} (${n.file_type})`);
                console.log(`    📅 Dates: ${n.extracted_dates.length > 0 ? n.extracted_dates : 'NONE (Missed Phase 5?)'}`);
                console.log(`    🔥 Priority: ${n.priority}`);
                console.log(`    📝 Summary: ${n.summary ? n.summary.substring(0, 50) + '...' : 'NONE'}`);
                console.log(`    ------------------------------------------------`);
            });
        }

        process.exit(0);
    } catch (error) {
        console.error("Audit Error:", error);
        process.exit(1);
    }
};

audit();
