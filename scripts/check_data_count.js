import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';

dotenv.config();

async function checkData() {
    try {
        await connectDB();
        console.log("-----------------------------------------");
        console.log("📊 Database Diagnostic Report");
        console.log("-----------------------------------------");

        const count = await Notice.countDocuments();
        const output = [];
        output.push(`\n✅ Total Documents in 'Notice' Collection: ${count}`);

        if (count > 0) {
            output.push("\n🔍 Sample Documents:");
            const samples = await Notice.find().select('title category pinecone_id').limit(5);
            samples.forEach(doc => {
                output.push(`   - [${doc.category}] ${doc.title} (Pinecone ID: ${doc.pinecone_id ? 'Yes' : 'No'})`);
            });
        } else {
            output.push("\n❌ DATABASE IS EMPTY! Ingestion scripts failed or weren't run.");
        }

        const logContent = output.join('\n');
        console.log(logContent);

        // Write to file for Agent verification
        const fs = await import('fs');
        fs.writeFileSync('db_check_log.txt', logContent);

        console.log("-----------------------------------------");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkData();
