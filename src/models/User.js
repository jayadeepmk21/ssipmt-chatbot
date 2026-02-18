import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    google_id: { type: String }, // For future Google Auth
    role: {
        type: String,
        enum: ['student', 'admin', 'faculty'],
        default: 'student'
    },
    branch: { type: String }, // e.g. "CSE"
    semester: { type: Number },
    preferences: {
        notifications_enabled: { type: Boolean, default: true }
    }
}, { timestamps: true });

const User = mongoose.model('User', UserSchema);
export default User;
