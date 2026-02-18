// ---------------------------------------------------------
// ⚠️ SECURITY WARNING: This disables SSL certificate verification!
// This is necessary for local development if you are behind a corporate proxy
// or antivirus that intercepts SSL traffic.
// DO NOT USE THIS IN PRODUCTION!
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
// ---------------------------------------------------------

import dotenv from 'dotenv';
dotenv.config();

import app from './app.js';
import connectDB from './src/config/db.js';
import { initPinecone } from './src/config/pineconeClient.js';
import { initScheduler } from './src/services/schedulerService.js';
import { logAvailableModels } from './src/utils/debugGemini.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // Diagnostic: Log Models
        await logAvailableModels();

        // Connect to MongoDB
        await connectDB();
        console.log("MongoDB Connected");


        // Initialize Pinecone
        try {
            await initPinecone();
            console.log("Pinecone Client Initialized");
        } catch (err) {
            console.error("Failed to initialize Pinecone:", err.message);
        }

        // Start Scheduler (Automation)
        initScheduler();


        // Start Server
        app.listen(PORT, () => {
            console.log(`\n🚀 SSIPMT Bot Server running on Port ${PORT}`);
            console.log(`➜  Local:   http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Server failed to start:', error);
        process.exit(1);
    }
};

startServer();
