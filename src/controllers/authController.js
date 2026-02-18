
import Admin from '../models/Admin.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// Login Controller
export const loginAdmin = async (req, res) => {
    try {
        const { username, password } = req.body;

        // 1. Check User
        const admin = await Admin.findOne({ username });
        if (!admin) {
            return res.status(401).json({ error: "Invalid Credentials" });
        }

        // 2. Check Password
        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json({ error: "Invalid Credentials" });
        }

        // 3. Generate Token
        const token = jwt.sign(
            { id: admin._id, role: admin.role, username: admin.username },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            message: "Login Successful",
            token,
            user: { username: admin.username, role: admin.role }
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ error: "Server Error" });
    }
};

// Quick Register (Only for initial setup or Super Admin)
export const registerAdmin = async (req, res) => {
    try {
        const { username, password } = req.body;

        // Check exists
        const exists = await Admin.findOne({ username });
        if (exists) return res.status(400).json({ error: "Admin already exists" });

        // Hash
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newAdmin = new Admin({
            username,
            password: hashedPassword
        });

        await newAdmin.save();
        res.status(201).json({ message: "Admin Created Successfully" });

    } catch (error) {
        console.error("Register Error:", error);
        res.status(500).json({ error: "Registration Failed" });
    }
};
