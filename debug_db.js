import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from './src/models/Notice.js';
import connectDB from './src/config/db.js';

dotenv.config();

async function checkData() {
    try {
        await connectDB();
        console.log("-----------------------------------------");
        console.log("📊 Database Diagnostic Report");
        console.log("-----------------------------------------");

        const count = await Notice.countDocuments();
        console.log(`\n✅ Total Documents in 'Notice' Collection: ${count}`);

        if (count > 0) {
            console.log("\n🔍 Sample Documents:");
            const samples = await Notice.find().select('title category').limit(3);
            samples.forEach(doc => {
                console.log(`   - [${doc.category}] ${doc.title}`);
            });
        } else {
            console.log("\n❌ DATABASE IS EMPTY!");
        }

        console.log("-----------------------------------------");
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkData();
