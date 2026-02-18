import mongoose from 'mongoose';

const ChatLogSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false // Allow guest chats
    },
    session_id: {
        type: String, // To group messages in a conversation
        required: true,
        index: true
    },
    query: {
        type: String,
        required: true
    },
    ai_response: {
        type: String,
        required: true
    },
    // Store which documents were used to answer (Transparency)
    used_sources: [{
        title: String,
        category: String,
        score: Number
    }],
    feedback: {
        type: String,
        enum: ['thumbs_up', 'thumbs_down', null],
        default: null
    },
    timestamp: {
        type: Date,
        default: Date.now,
        expires: 60 * 60 * 24 * 30 // Auto-delete after 30 days (Optional optimization)
    }
});

const ChatLog = mongoose.model('ChatLog', ChatLogSchema);
export default ChatLog;
