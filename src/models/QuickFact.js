import mongoose from 'mongoose';

const QuickFactSchema = new mongoose.Schema({
    topic: {
        type: String,
        required: true,
        unique: true
    }, // e.g., "Library Timing"
    keywords: [{ type: String }], // e.g., ["library", "open", "close", "time"]
    content: {
        type: String,
        required: true
    }, // e.g., "The Central Library is open from 9:00 AM to 8:00 PM."
    last_updated: { type: Date, default: Date.now },
    updated_by: { type: String } // Admin name
});

// Text index for search
QuickFactSchema.index({ keywords: 'text', topic: 'text' });

const QuickFact = mongoose.model('QuickFact', QuickFactSchema);
export default QuickFact;
