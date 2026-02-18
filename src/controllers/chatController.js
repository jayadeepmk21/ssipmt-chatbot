import { GoogleGenerativeAI } from '@google/generative-ai';
import { initPinecone } from '../config/pineconeClient.js';
import { generateVector } from '../services/memoryService.js';

// Initialize Gemini (Lazy)
const getGenAI = () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.error("❌ CRITICAL: GEMINI_API_KEY is missing in chatController!");
        throw new Error("GEMINI_API_KEY is missing");
    }
    return new GoogleGenerativeAI(key);
};

// gemini-2.0-flash-lite is the cost-effective option found in your key permissions.
// We also add 2.5-flash and generic 'flash-latest' as robust fallbacks.
const FALLBACK_MODELS = [
    process.env.GEMINI_MODEL,
    "gemini-2.0-flash-lite", // prioritized for speed/quota
    "gemini-flash-latest",   // auto-points to Google's recommended flash
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",      // Fallback for standard older keys
    "gemini-pro"             // Ultimate fallback
].filter(Boolean);

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to try models sequentially with retry support
async function generateContentWithFallback(prompt) {
    let lastError = null;

    for (const modelName of FALLBACK_MODELS) {
        let rateLimited = false;

        // Retry logic specific for rate limits (up to 3 times per model)
        for (let attempt = 1; attempt <= 3; attempt++) {
            try {
                console.log(`Trying model: ${modelName} (Attempt ${attempt})...`);
                const genAI = getGenAI();
                const model = genAI.getGenerativeModel({ model: modelName });

                const result = await model.generateContent(prompt);
                console.log(`✅ Success with ${modelName}`);
                return result.response.text();
            } catch (error) {
                lastError = error;

                // 429 = Rate Limit (Too Many Requests)
                // 503 = Overloaded (Sometimes happens with free tier)
                if (error.status === 429 || error.status === 503) {
                    rateLimited = true;
                    const waitTime = attempt * 2000; // 2s, 4s, 6s
                    console.warn(`⏳ Rate Limit/Busy (${modelName}). Waiting ${waitTime / 1000}s...`);
                    await sleep(waitTime);
                    continue;
                }

                console.warn(`❌ Failed ${modelName}: ${error.status || error.message}`);
                // If it's a 404 (Not Found) or 400 (Bad Request), break inner loop to try next model immediately
                break;
            }
        }
    }

    throw new Error("AI Service Unavailable. All models failed.");
}

import { checkCache, cacheResponse } from '../services/cacheService.js'; // Phase 4

/**
 * Handles the chat request using RAG + Semantic Cache.
 */
const handleChat = async (req, res) => {
    try {
        const { userMessage } = req.body;

        if (!userMessage) return res.status(400).json({ error: "Message required" });

        // Step 0: CACHE CHECK (Phase 4)
        // Before doing any heavy lifting, check if we know the answer.
        console.time("CacheCheck");
        const cachedResult = await checkCache(userMessage);
        console.timeEnd("CacheCheck");

        if (cachedResult) {
            return res.json({
                answer: cachedResult.answer,
                sources: [{ title: "⚡ Smart Memory (Instant Cache)", category: "CACHE", score: 1.0 }],
                isCached: true
            });
        }

        // Step A: Vectorize
        const queryVector = await generateVector(userMessage);

        // Step B: Retrieve Context
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        // Keep topK low (3) to save tokens
        const queryResponse = await index.query({
            vector: queryVector,
            topK: 3,
            includeMetadata: true,
            filter: {
                // Explicitly EXCLUDE cache entries from Knowledge Retrieval
                source: { $ne: "CACHE_ENTRY" }
            }
        });

        const matches = queryResponse.matches || [];
        const contextBlock = matches.map(m =>
            `Src:[${m.metadata.category}]: ${m.metadata.content}`
        ).join("\n\n");

        // Step C: AI Generation (Compressed Prompt)
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' });

        // Minified System Prompt to save tokens
        const systemPrompt = `Role: SSIPMT College AI Assistant.
Time: ${dateStr}.

CONTEXT:
${contextBlock ? contextBlock : "No Data."}

USER QUERY:
"${userMessage}"

INSTRUCTIONS:
1. Answer strictly using CONTEXT.
2. If context has "OCR Capture", use it.
3. If info missing, say "I don't have that info."
4. Be brief and professional.
5. WARNING: Today is ${dateStr}. If the context data is from a past year (e.g., 2024, 2025) and not 2026, explicitly state: "Note: This information is from [Year] records."`;

        console.log(`📝 Prompt Size: ${systemPrompt.length} chars (Optimized)`);
        const aiResponse = await generateContentWithFallback(systemPrompt);

        // Step D: CACHE STORAGE (Phase 5)
        if (matches.length > 0) {
            cacheResponse(userMessage, aiResponse);
        }

        // Step E: Response
        res.json({
            answer: aiResponse,
            sources: matches.map(m => ({ category: m.metadata.category, title: m.metadata.title, score: m.score }))
        });

    } catch (error) {
        console.error("Chat Error:", error.message);

        // Rate Limit Handling
        if (error.message.includes("RATE_LIMIT")) {
            return res.status(503).json({
                error: "⚠️ Server is busy (Rate Limit). Please wait 30 seconds.",
                details: "Quota exceeded."
            });
        }
        res.status(500).json({ error: "System Error. Try again." });
    }
};

export { handleChat };
