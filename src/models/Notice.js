import mongoose from 'mongoose';

const NoticeSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true
    },
    summary: {
        type: String
    },
    category: {
        type: String,
        enum: ['CSVTU', 'SSIPMT', 'DTE', 'AICTE', 'SCHOLARSHIP', 'PLACEMENT', 'GENERAL', 'PLACEMENT_CELL', 'ACCREDITATION', 'STUDENT_HANDBOOK', 'CSVTU_ACADEMICS', 'DTE_ADMISSION', 'AICTE_RULES', 'SSIPMT_INFO', 'NAAC', 'NBA', 'TRANSPORT'],
        required: true,
        index: true
    },
    subcategory: {
        type: String
    },
    // We store the EXTERNAL link if available (e.g. csvtu.ac.in/result.pdf)
    // We do NOT store the file buffer itself to save space, as per user plan.
    source_link: {
        type: String
    },
    date_published: {
        type: Date,
        default: Date.now
    },
    valid_until: {
        type: Date // For auto-cleanup logic later
    },
    // Link to the Vector DB ID to keep them in sync
    pinecone_id: {
        type: String
    },
    is_active: {
        type: Boolean,
        default: true
    },
    // --- Phase 1: Enhanced Metadata for AI Analysis ---
    extracted_dates: [{
        type: Date
    }],
    priority: {
        type: String,
        enum: ['HIGH', 'MEDIUM', 'LOW'],
        default: 'MEDIUM'
    },
    file_type: {
        type: String,
        enum: ['PDF', 'IMAGE', 'HTML', 'UNKNOWN'],
        default: 'HTML'
    },
    // --- OCR Processing Fields ---
    ocr_text: {
        type: String // Raw extracted text
    },
    clean_text: {
        type: String // Cleaned/Normalized text for RAG
    },
    ocr_status: {
        type: String,
        enum: ['PENDING', 'COMPLETED', 'FAILED'],
        default: 'PENDING'
    },
    local_file_path: {
        type: String // Path to local file (used before deletion)
    },
    // --- Phase 2: Smart JSON Layer ---
    extractedData: {
        event_date: { type: Date },
        event_type: {
            type: String,
            index: true // Faster Filtering
        },
        target_audience: [{ type: String }],
        keywords: [{ type: String }],
        summary_short: { type: String }
    }
}, { timestamps: true });

// Index for text search (fallback if Pinecone is down)
NoticeSchema.index({ title: 'text', content: 'text' });

const Notice = mongoose.model('Notice', NoticeSchema);
export default Notice;
