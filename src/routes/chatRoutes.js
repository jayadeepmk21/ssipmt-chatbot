import express from 'express';
import { handleChat } from '../controllers/chatController.js';

const router = express.Router();

// Chat endpoint
router.post('/', handleChat);

export default router;
