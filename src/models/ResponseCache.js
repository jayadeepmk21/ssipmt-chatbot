
import mongoose from 'mongoose';

const ResponseCacheSchema = new mongoose.Schema({
    question: {
        type: String,
        required: true,
        trim: true
    },
    answer: {
        type: String,
        required: true
    },
    // We store the vector ID here to easily delete from Pinecone if needed
    pinecone_id: {
        type: String,
        required: true
    },
    // We store the original vector to avoid re-embedding (Optional, strictly not needed if in Pinecone)
    // but useful if we want to change DBs later. Skipping to save space.

    hits: {
        type: Number,
        default: 1
    },
    last_accessed: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

// TTL Index: Auto-delete documents after 24 hours (86400 seconds)
// This ensures "stale" answers don't stay forever.
ResponseCacheSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

const ResponseCache = mongoose.model('ResponseCache', ResponseCacheSchema);
export default ResponseCache;
