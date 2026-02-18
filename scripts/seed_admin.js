
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import Admin from '../src/models/Admin.js';
import connectDB from '../src/config/db.js';

dotenv.config();

const seedAdmin = async () => {
    try {
        await connectDB();

        const username = 'admin';
        const password = 'SSIPMT@2026#Secure'; // Strong password

        // Check if exists
        let adminUser = await Admin.findOne({ username });

        // Hash
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        if (adminUser) {
            console.log("⚠️  Admin user exists. Updating password...");
            adminUser.password = hashedPassword;
            adminUser.role = 'SUPER_ADMIN'; // Ensure role
            await adminUser.save();
        } else {
            adminUser = new Admin({
                username,
                password: hashedPassword,
                role: 'SUPER_ADMIN'
            });
            await adminUser.save();
        }
        console.log("✅ Default Admin Updated/Created!");
        console.log(`👤 Username: ${username}`);
        console.log("🔑 Password: [HIDDEN] (Check implementation plan if needed)");
        console.log("⚠️  Password has been secured.");

        process.exit(0);

    } catch (error) {
        console.error("❌ Error seeding admin:", error);
        process.exit(1);
    }
};

seedAdmin();
