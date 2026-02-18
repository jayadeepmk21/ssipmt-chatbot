
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env from root
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

// Import models dynamically or define minimal schemas if models rely on other things
// But importing should be fine if paths are correct.
// Using dynamic import to avoid issues if models have top-level awaits or issues
const importModel = async (relativePath) => {
    try {
        const module = await import(path.join(__dirname, relativePath));
        return module.default;
    } catch (err) {
        console.error(`Failed to import ${relativePath}:`, err.message);
        return null;
    }
};

async function countDocs() {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ssipmt_chatbot';
        console.log(`Connecting to ${mongoURI}...`);

        await mongoose.connect(mongoURI);
        console.log('Connected to DB');

        const Notice = await importModel('../src/models/Notice.js');
        const KnowledgeItem = await importModel('../src/models/KnowledgeItem.js');

        // QuickFact might fail if file doesn't exist? Check file list - exists.
        const QuickFact = await importModel('../src/models/QuickFact.js');

        if (Notice) {
            const count = await Notice.countDocuments();
            console.log(`Notice Count: ${count}`);
            if (count > 0) {
                const samples = await Notice.find().select('title date').limit(3);
                console.log('Sample Notices:', samples);
            }
        } else {
            console.log('Notice model not found');
        }

        if (KnowledgeItem) {
            const count = await KnowledgeItem.countDocuments();
            console.log(`KnowledgeItem Count: ${count}`);
        } else {
            console.log('KnowledgeItem model not found');
        }

        if (QuickFact) {
            const count = await QuickFact.countDocuments();
            console.log(`QuickFact Count: ${count}`);
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
        // Force exit to ensure script finishes
        process.exit(0);
    }
}

countDocs();
