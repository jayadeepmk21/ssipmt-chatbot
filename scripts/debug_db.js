import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const log = (msg) => {
    fs.appendFileSync('debug_out.txt', msg + '\n');
};

log("STARTING DEBUG");
log(`URI: ${process.env.MONGODB_URI ? 'DEFINED' : 'MISSING'}`);

const testConn = async () => {
    try {
        log("Attempting connect...");
        await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
        log("CONNECTED SUCCESS");

        const Notice = (await import('../src/models/Notice.js')).default;
        const count = await Notice.countDocuments();
        log(`COUNT: ${count}`);

        await mongoose.disconnect();
        process.exit(0);
    } catch (e) {
        log(`ERROR: ${e.message}`);
        process.exit(1);
    }
};
testConn();
