
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';
import fs from 'fs';

const LOG_FILE = 'verify_log.txt';
function log(msg) {
    console.log(msg);
    fs.appendFileSync(LOG_FILE, msg + '\n');
}

dotenv.config();

async function verify() {
    log("🔍 Verifying Calendar Data...");
    try {
        await connectDB();
        const notice = await Notice.findOne({ title: "SSIPMT Academic Calendar 2026" });

        if (notice) {
            log("✅ FOUND: Calendar is in the database.");
            log(`   ID: ${notice._id}`);
            log(`   Active: ${notice.is_active}`);
            log(`   Pinecone ID: ${notice.pinecone_id}`);

            if (notice.content && notice.content.includes("Makar Sankranti")) {
                log("✅ CONTENT CHECK: Passed");
                process.exit(0);
            } else {
                log("❌ CONTENT CHECK: Failed (Content missing or incorrect)");
                process.exit(1);
            }
        } else {
            log("❌ NOT FOUND: Calendar is NOT in the database.");
            process.exit(1);
        }
    } catch (e) {
        log("❌ Error: " + e.message);
        process.exit(1);
    }
}

verify();
