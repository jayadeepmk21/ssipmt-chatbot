import mongoose from 'mongoose';

const KNOWLEDGE_CATEGORIES = [
    'SSIPMT_INFO',
    'CSVTU_ACADEMICS',
    'DTE_ADMISSION',
    'AICTE_RULES',
    'ACCREDITATION',
    'PLACEMENT_CELL',
    'SCHOLARSHIPS',
    'STUDENT_HANDBOOK'
];

const knowledgeItemSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Title is required'],
        trim: true
    },
    content: {
        type: String,
        required: [true, 'Content is required']
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: {
            values: KNOWLEDGE_CATEGORIES,
            message: '{VALUE} is not a valid category'
        }
    },
    sourceType: {
        type: String,
        enum: ['MANUAL', 'SCRAPED', 'PDF'],
        default: 'MANUAL'
    },
    sourceLink: {
        type: String,
        trim: true
    },
    validTill: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const KnowledgeItem = mongoose.model('KnowledgeItem', knowledgeItemSchema);

export { KnowledgeItem, KNOWLEDGE_CATEGORIES };
