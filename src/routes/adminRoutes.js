import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { addManualData, uploadPdf } from '../controllers/adminController.js';
import { uploadImage } from '../controllers/ocrController.js';

const router = express.Router();

// Configuration for Multer (Temp Storage)
const tempDir = path.join(process.cwd(), 'temp');
if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, tempDir);
    },
    filename: function (req, file, cb) {
        cb(null, `upload_${Date.now()}_${file.originalname}`);
    }
});

const upload = multer({ storage: storage });

// Route to manually teach the bot new information
router.post('/teach', addManualData);

// Route to upload PDF for vectorization
router.post('/upload-pdf', upload.single('file'), uploadPdf);

// Route to upload Image for OCR
router.post('/upload-image', upload.single('file'), uploadImage);

import { triggerSync, stopSyncProcess } from '../controllers/adminController.js';
// Route to trigger manual sync (SSE Stream)
router.get('/sync-stream', triggerSync);
// Route to stop manual sync
router.post('/stop-sync', stopSyncProcess);

import { purgeAllData, clearCacheController } from '../controllers/adminController.js';
import { authenticate } from '../middleware/authMiddleware.js';

// DANGER: Purge System Data (Protected)
router.delete('/purge-data', authenticate, purgeAllData);

// Maintenance: Clear Smart Cache
router.delete('/cache', authenticate, clearCacheController);

// Inspector
import { reprocessSmartData, reprocessSingleItem, getKnowledgeExplorerData, deleteKnowledgeItem, getMemoryStats } from '../controllers/adminController.js';
router.post('/upgrade-db', authenticate, reprocessSmartData);
router.post('/reprocess/:id', authenticate, reprocessSingleItem);

router.get('/knowledge', authenticate, getKnowledgeExplorerData);
router.get('/knowledge/stats', authenticate, getMemoryStats);
router.delete('/knowledge/:id', authenticate, deleteKnowledgeItem);

export default router;
