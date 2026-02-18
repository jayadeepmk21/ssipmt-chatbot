
require('dotenv').config();
const mongoose = require('mongoose');
const Notice = require('../src/models/Notice');
const KnowledgeItem = require('../src/models/KnowledgeItem');
const QuickFact = require('../src/models/QuickFact');

async function countDocs() {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ssipmt_chatbot';
        console.log(`Connecting to ${mongoURI}...`);
        await mongoose.connect(mongoURI);
        console.log('Connected to DB');

        const noticeCount = await Notice.countDocuments();
        const knowledgeCount = await KnowledgeItem.countDocuments();
        const quickFactCount = await QuickFact.countDocuments();

        console.log(`\n--- DB COUNTS ---`);
        console.log(`Notices: ${noticeCount}`);
        console.log(`KnowledgeItems: ${knowledgeCount}`);
        console.log(`QuickFacts: ${quickFactCount}`);
        console.log(`-----------------`);

        // Also list a few titles to confirm what they are
        if (noticeCount > 0) {
            const notices = await Notice.find().select('title category date').limit(5);
            console.log('\nSample Notices:', notices);
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
    }
}

countDocs();
