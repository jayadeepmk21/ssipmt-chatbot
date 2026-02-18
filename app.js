import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';

import adminRoutes from './src/routes/adminRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import noticeRoutes from './src/routes/noticeRoutes.js'; // Phase 10

import authRoutes from './src/routes/authRoutes.js';
import { authenticate } from './src/middleware/authMiddleware.js';

const app = express();

// 1. Middleware Setup
app.use(helmet());
app.use(morgan('dev'));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 2. Rate Limiting (Anti-Spam)
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later." }
});

// Apply rate limiting to all api routes
app.use('/api', limiter);

// 3. Route Integration
app.use('/api/auth', authRoutes);
app.use('/api/admin', authenticate, adminRoutes); // PROTECTED

app.use('/api/chat', chatRoutes);
app.use('/api/notices', noticeRoutes); // Phase 10

// Basic Health Check Route
app.get('/', (req, res) => {
    res.send('SSIPMT Chatbot Backend is running');
});

// DEBUG ROUTE: Check Gemini Connection & Models
app.get('/test-gemini', async (req, res) => {
    try {
        const key = process.env.GEMINI_API_KEY;
        if (!key) return res.json({ error: "❌ NO API KEY FOUND IN ENV" });

        const maskedKey = key.slice(0, 5) + "..." + key.slice(-4);

        // Fetch models via REST API to ensure no SDK magic hides them
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`);
        const data = await response.json();

        if (data.error) {
            return res.json({
                status: "❌ API Error",
                key: maskedKey,
                error: data.error
            });
        }

        const models = (data.models || [])
            .filter(m => m.supportedGenerationMethods.includes("generateContent"))
            .map(m => m.name.replace('models/', ''));

        res.json({
            status: "✅ Connection Successful",
            key: maskedKey,
            available_models: models,
            message: "Use one of these models in your configuration."
        });

    } catch (error) {
        res.json({ error: error.message, stack: error.stack });
    }
});

// 4. Global Error Handling
app.use((err, req, res, next) => {
    console.error("Unhandled Error:", err.stack);
    res.status(err.status || 500).json({
        error: "Internal Server Error",
        message: err.message || "Something went wrong on the server."
    });
});

export default app;
