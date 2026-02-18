
import express from 'express';
import { loginAdmin, registerAdmin } from '../controllers/authController.js';

const router = express.Router();

router.post('/login', loginAdmin);
router.post('/register-initial-admin', registerAdmin); // Keep this open for now or protect later

export default router;
