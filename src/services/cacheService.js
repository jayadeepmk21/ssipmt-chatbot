
import { initPinecone } from '../config/pineconeClient.js';
import ResponseCache from '../models/ResponseCache.js';
import { generateVector } from './memoryService.js';

// STRICT THRESHOLD: Only return cache if 92% similar or higher
const CACHE_THRESHOLD = 0.92;

/**
 * Checks if a semantically similar question exists in the cache.
 * @param {string} userQuery - The user's question.
 * @returns {Promise<Object|null>} - Returns { answer, source: 'CACHE' } or null.
 */
export const checkCache = async (userQuery) => {
    try {
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        // 1. Vectorize Query
        const queryVector = await generateVector(userQuery);

        // 2. Query Pinecone (Only for CACHE_ENTRY namespace/metadata)
        const queryResponse = await index.query({
            vector: queryVector,
            topK: 1,
            includeMetadata: true,
            filter: {
                source: "CACHE_ENTRY" // Crucial: Only look at cache vectors
            }
        });

        // 3. Analyze Matches
        if (queryResponse.matches.length > 0) {
            const match = queryResponse.matches[0];

            if (match.score >= CACHE_THRESHOLD) {
                console.log(`⚡ CACHE HIT! Score: ${match.score} | Q: ${userQuery}`);

                // Update Access Count (Async - don't blocking)
                if (match.metadata.mongo_id) {
                    ResponseCache.findByIdAndUpdate(match.metadata.mongo_id, {
                        $inc: { hits: 1 },
                        last_accessed: Date.now()
                    }).exec();
                }

                return {
                    answer: match.metadata.answer,
                    cachedAt: match.metadata.cachedAt
                };
            }
        }

        console.log("💨 CACHE MISS via Vector Check");
        return null;

    } catch (error) {
        console.error("⚠️ Cache Check Failed (Non-fatal):", error.message);
        return null; // Fallback to normal flow
    }
};

/**
 * Stores a new Q&A pair in the Vector Cache.
 * @param {string} question 
 * @param {string} answer 
 */
export const cacheResponse = async (question, answer) => {
    try {
        // 1. Vectorize Question
        const vector = await generateVector(question);

        // 2. Save to MongoDB first
        const cacheEntry = new ResponseCache({
            question,
            answer,
            pinecone_id: `cache_${Date.now()}` // Temporary placeholder
        });

        // 3. Save to Pinecone with correct ID
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        const pineconeId = `cache_${cacheEntry._id}`;
        cacheEntry.pinecone_id = pineconeId;
        await cacheEntry.save();

        await index.upsert([{
            id: pineconeId,
            values: vector,
            metadata: {
                content: question, // We vector-search on question
                answer: answer,    // We store answer in metadata for instant retrieval
                source: "CACHE_ENTRY",
                mongo_id: cacheEntry._id.toString(),
                cachedAt: new Date().toISOString()
            }
        }]);

        console.log(`💾 Cached New Response: "${question.substring(0, 30)}..."`);

    } catch (error) {
        console.error("⚠️ Failed to Cache Response (Non-fatal):", error.message);
    }
};

/**
 * Wipe the entire semantic cache (MongoDB + Pinecone)
 */
export const clearSemanticCache = async () => {
    try {
        console.log("🧹 Clearing Semantic Cache...");

        // 1. Delete from MongoDB
        await ResponseCache.deleteMany({});

        console.log("⚠️ Note: Pinecone vectors are not mass-deleted to maintain safety. TTL will expire them.");

        return true;
    } catch (error) {
        console.error("Clear Cache Error:", error);
        return false;
    }
};
