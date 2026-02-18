import { GoogleGenerativeAI } from '@google/generative-ai';
import { initPinecone } from '../config/pineconeClient.js';

// Initialize Gemini

// Helper to get model instance (Lazy init to ensure env is loaded)
const getEmbeddingModel = () => {
    if (!process.env.GEMINI_API_KEY) {
        throw new Error("GEMINI_API_KEY is missing in environment variables");
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const modelName = "models/gemini-embedding-001";
    console.log(`🔌 Initializing Embedding Model: ${modelName} (Corrected)`);
    return genAI.getGenerativeModel({ model: modelName });
};

/**
 * Generates vector embeddings for a given text.
 * @param {string} text 
 * @returns {Promise<number[]>} Array of floating point numbers
 */
const generateVector = async (text) => {
    try {
        // Clean text: remove excessive newlines and trim
        const cleanText = text.replace(/\n+/g, ' ').trim();

        const model = getEmbeddingModel();
        // Request 768 dimensions to match existing Pinecone index
        const result = await model.embedContent({
            content: { role: "user", parts: [{ text: cleanText }] },
            outputDimensionality: 768
        });
        return result.embedding.values;
    } catch (error) {
        console.error("Error generating vector embeddings:", JSON.stringify(error, null, 2));
        if (error.response) {
            console.error("Error Response:", JSON.stringify(error.response, null, 2));
        }
        throw error;
    }

};

/**
 * Generates embeddings and stores the knowledge item in Pinecone.
 * @param {string} content The actual text content to vectorize and store.
 * @param {string} category The category of the knowledge (e.g., SSIPMT_INFO).
 * @param {object} metadata Additional metadata (title, source, date, etc.).
 * @returns {Promise<string>} The ID of the stored document in Pinecone.
 */
const storeKnowledge = async (content, category, metadata = {}) => {
    try {
        // 1. Generate Vector
        console.log("Generating embeddings...");
        const vector = await generateVector(content);

        // 2. Initialize Pinecone
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        // 3. Create Unique ID
        const docId = `doc_${Date.now()}_${Math.random().toString(36).substring(7)}`;

        // 4. Upsert to Pinecone
        // Crucial: Store the content in metadata for retrieval
        const upsertData = {
            id: docId,
            values: vector,
            metadata: {
                ...metadata,
                content: content, // Store text to retrieve later
                category: category,
                createdAt: new Date().toISOString()
            }
        };

        console.log(`Storing vector with ID: ${docId} to index: ${process.env.PINECONE_INDEX_NAME}`);
        await index.upsert([upsertData]);

        console.log("Successfully stored in Pinecone.");
        return docId;

    } catch (error) {
        console.error("Error storing knowledge in Pinecone:", error);
        throw error;
    }
};

/**
 * Queries Pinecone for relevant context based on a query string.
 * @param {string} query The user's question.
 * @param {number} topK Number of matches to return (default 5).
 * @returns {Promise<Array>} Array of matched metadata objects.
 */
const queryPinecone = async (query, topK = 5) => {
    try {
        console.log(`🧠 Querying Pinecone for: "${query}"`);

        // 1. Generate Query Vector
        const vector = await generateVector(query);

        // 2. Query Index
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

        const queryResponse = await index.query({
            vector: vector,
            topK: topK,
            includeMetadata: true
        });

        if (!queryResponse.matches || queryResponse.matches.length === 0) {
            console.log("   ⚠️ No matches found in Pinecone.");
            return [];
        }

        console.log(`   found ${queryResponse.matches.length} matches.`);
        return queryResponse.matches;

    } catch (error) {
        console.error("Error querying Pinecone:", error);
        return [];
    }
};

/**
 * Wipes the entire Pinecone index.
 */
const purgeVectorStore = async () => {
    try {
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);
        await index.deleteAll();
        console.log("🗑️ Pinecone Index Wiped.");
    } catch (error) {
        console.error("Error wiping Pinecone:", error);
        // Don't throw failure to prevent MongoDB purge rollback if Pinecone fails
    }
};

/**
 * Deletes a single vector from Pinecone by ID.
 * @param {string} pineconeId The ID of the vector to delete.
 */
const deleteVector = async (pineconeId) => {
    try {
        if (!pineconeId) return;
        const pinecone = await initPinecone();
        const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);
        await index.deleteOne(pineconeId);
        console.log(`🗑️ Deleted vector: ${pineconeId}`);
    } catch (error) {
        console.error("Error deleting individual vector:", error);
    }
};

export { generateVector, storeKnowledge, queryPinecone, purgeVectorStore, deleteVector };
