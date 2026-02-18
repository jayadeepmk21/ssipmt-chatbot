
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load Env
dotenv.config();

const LOG_FILE = path.resolve('db_count_result.txt');

function log(msg) {
    try {
        fs.appendFileSync(LOG_FILE, msg + '\n');
    } catch (e) {
        // silent
    }
}

async function run() {
    log("-------------------------");
    log("STARTING SUPER DEBUG");

    try {
        if (!process.env.MONGODB_URI) {
            log("ERROR: MONGODB_URI missing");
            process.exit(1);
        }

        log("Connecting to DB...");
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
        log("Connected!");

        // Dynamic Import model
        const Notice = (await import('../src/models/Notice.js')).default;

        const count = await Notice.countDocuments();
        log(`FINAL_COUNT: ${count}`);

        if (count > 0) {
            const last = await Notice.findOne().sort({ _id: -1 });
            log(`LAST_TITLE: ${last.title}`);
        }

        await mongoose.disconnect();
        process.exit(0);

    } catch (e) {
        log(`CRITICAL ERROR: ${e.message}`);
        console.error(e);
        process.exit(1);
    }
}

run();
