import { Pinecone } from '@pinecone-database/pinecone';

const initPinecone = async () => {
    try {
        const pc = new Pinecone({
            apiKey: process.env.PINECONE_API_KEY
        });

        // Optionally check if index exists or just return the client/index
        // For now, we just return the client instance as requested
        return pc;
    } catch (error) {
        console.error("Error initializing Pinecone Client:", error);
        throw error;
    }
};

export { initPinecone };
