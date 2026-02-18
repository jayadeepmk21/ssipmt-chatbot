
import express from 'express';
import { searchNotices, getFilters } from '../controllers/noticeController.js';

const router = express.Router();

// Public routes (No auth required for searching public notices)
router.get('/search', searchNotices);
router.get('/filters', getFilters);

export default router;
