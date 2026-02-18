
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';
import fs from 'fs';

dotenv.config();

async function check() {
    try {
        await connectDB();
        const count = await Notice.countDocuments();
        const msg = `\n📄 REAL DB COUNT: ${count}`;
        console.log(msg);
        fs.writeFileSync('quick_count_output.txt', msg);

        const latest = await Notice.find().sort({ _id: -1 }).limit(3);
        console.log("Latest Titles:");
        let titleMsg = "\nLatest Titles:\n";
        latest.forEach(n => {
            console.log(` - ${n.title}`);
            titleMsg += ` - ${n.title}\n`;
        });
        fs.appendFileSync('quick_count_output.txt', titleMsg);

        process.exit();
    } catch (e) {
        console.error(e);
        fs.writeFileSync('quick_count_output.txt', `Error: ${e.message}`);
        process.exit(1);
    }
}
check();
