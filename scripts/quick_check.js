import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import connectDB from '../src/config/db.js';

dotenv.config();

const run = async () => {
    try {
        await connectDB();
        const count = await Notice.countDocuments();
        console.log(`COUNT:${count}`);

        if (count > 0) {
            const lastOne = await Notice.findOne().sort({ _id: -1 });
            console.log(`LAST_ENTRY:${lastOne.title}`);
        }
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};
run();
