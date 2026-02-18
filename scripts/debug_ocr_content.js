
import dotenv from 'dotenv';
dotenv.config();
import connectDB from '../src/config/db.js';
import Notice from '../src/models/Notice.js';

const run = async () => {
    await connectDB();
    // Fetch the most recent OCR capture
    const notice = await Notice.find({ title: { $regex: 'OCR Capture' } }).sort({ createdAt: -1 }).limit(1);

    if (notice && notice.length > 0) {
        console.log("---- FOUND DOC ----");
        console.log("ID:", notice[0]._id);
        console.log("Title:", notice[0].title);
        console.log("Content Length:", notice[0].content.length);
        console.log("Preview:", notice[0].content.substring(0, 500));
        console.log("-------------------");
    } else {
        console.log("No OCR documents found.");
    }
    process.exit(0);
};

run();
