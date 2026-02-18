import Notice from '../models/Notice.js';
import { storeKnowledge, purgeVectorStore } from '../services/memoryService.js';
import { processPdf } from '../utils/pdfProcessor.js';
import { extractEntities } from '../services/extractionService.js'; // Phase 6,7,8

// We reuse the categories defined in the Notice model schema if possible, or just validate against allowed string.
// Notice.js schema has: ['CSVTU', 'SSIPMT', 'DTE', 'AICTE', 'SCHOLARSHIP', 'PLACEMENT', 'GENERAL']
const KNOWLEDGE_CATEGORIES = ['CSVTU', 'SSIPMT', 'DTE', 'AICTE', 'SCHOLARSHIP', 'PLACEMENT', 'GENERAL', 'NAAC', 'NBA', 'TRANSPORT'];

/**
 * Controller to manually feed offline information into the system.
 * Adds data to MongoDB (Notices) and Vector Database (Pinecone).
 */
const addManualData = async (req, res) => {
    const { title, content, category, validTill } = req.body;

    // 1. Validation
    if (!content || !category || !title) {
        return res.status(400).json({
            error: "Missing required fields: title, content, and category are mandatory."
        });
    }

    let savedItem = null;

    try {
        // Step 0: Smart Extraction (AI Brain)
        console.log("🧠 Running Smart Entity Extraction...");
        const smartData = await extractEntities(content);
        console.log("   Entities found:", JSON.stringify(smartData));

        // Step A: Save to Primary DB (MongoDB - Notice Collection)
        // Check if exists
        let notice = await Notice.findOne({ title: title });

        if (notice) {
            notice.content = content;
            notice.category = category;
            notice.extractedData = smartData; // Update smart data
        } else {
            notice = new Notice({
                title,
                content,
                category,
                source_link: 'MANUAL_ENTRY', // Standardize this
                valid_until: validTill ? new Date(validTill) : undefined,
                is_active: true,
                extractedData: smartData // Phase 8
            });
        }

        savedItem = await notice.save();
        console.log(`Knowledge Item saved to MongoDB (Notice): ${savedItem._id}`);

        // Step B: Save to Vector DB (Pinecone)
        const pineconeId = await storeKnowledge(content, category, {
            title: savedItem.title,
            source: "MANUAL_ENTRY",
            mongo_id: savedItem._id.toString(),
            smart_tags: smartData.event_type // Store in metadata too
        });

        savedItem.pinecone_id = pineconeId;
        await savedItem.save();

        // 🟢 Phase 8: Smart Invalidation
        // New knowledge added, so old cache might be stale.
        await clearSemanticCache();

        // Response
        return res.status(201).json({
            message: "Knowledge Injected Successfully",
            data: {
                mongoId: savedItem._id,
                pineconeId: pineconeId,
                title: savedItem.title,
                smartData: smartData
            }
        });

    } catch (error) {
        console.error("Error in addManualData:", error);
        return res.status(500).json({
            error: "Failed to inject knowledge.",
            details: error.message
        });
    }
};

import { runManualSync, forceStopSync } from '../services/manualSyncService.js';

/**
 * Controller to handle PDF uploads, extraction, and vectorization.
 */
const uploadPdf = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No PDF file uploaded" });
        }

        const { category, title } = req.body;
        const filePath = req.file.path;

        if (!category || !title) {
            return res.status(400).json({ error: "Category and Title are required" });
        }

        // 1. Process PDF (Extract Text & Chunking)
        const result = await processPdf(filePath, category, title);

        // 2. Smart Extraction on Full Text
        console.log("🧠 Running Smart Entity Extraction on PDF...");
        const smartData = await extractEntities(result.fullText);

        // 3. Save to MongoDB (Notice Collection) - Critical for Smart Search
        const newNotice = await Notice.create({
            title: title || `PDF Upload: ${path.basename(filePath)}`,
            content: result.fullText,
            category: category,
            file_type: 'PDF',
            source_link: 'UPLOAD_PDF',
            extractedData: smartData,
            ocr_status: 'COMPLETED',
            pinecone_id: result.pdfId
        });

        console.log(`[PDF] Saved Smart Notice: ${newNotice._id}`);

        // 🟢 Phase 8: Smart Invalidation
        await clearSemanticCache();

        res.status(200).json({
            message: "PDF Processed and Stored Successfully",
            details: result,
            smartData: smartData
        });

    } catch (error) {
        console.error("Error in uploadPdf:", error);
        return res.status(500).json({
            error: "PDF Processing Failed",
            details: error.message
        });
    }
};

/**
 * Stop the running sync process.
 */
const stopSyncProcess = async (req, res) => {
    forceStopSync();
    res.json({ message: 'Sync process termination signal sent.' });
};

/**
 * Triggers manual data sync and streams logs vs SSE.
 */
const triggerSync = async (req, res) => {
    // Set headers for SSE
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Helper to send JSON data
    const sendEvent = (data) => {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    try {
        await runManualSync(sendEvent);
    } catch (error) {
        sendEvent({ type: 'ERROR', message: `CRITICAL SYSTEM FAILURE: ${error.message}` });
    } finally {
        // Close connection when done
        res.end();
    }
};

/**
 * DANGER: Purges ALL data from MongoDB and Pinecone.
 */
const purgeAllData = async (req, res) => {
    try {
        console.log("⚠️ PURGE PROTOCOL INITIATED BY ADMIN");

        // 1. Delete all notices from MongoDB
        const mongoResult = await Notice.deleteMany({});
        console.log(`🗑️ Deleted ${mongoResult.deletedCount} documents from MongoDB.`);

        // 2. Delete all vectors from Pinecone
        // We'll call a service function for this to keep controller clean
        await purgeVectorStore();

        res.status(200).json({
            message: "System Format Complete. All Memories Wiped.",
            details: {
                mongoDeleted: mongoResult.deletedCount
            }
        });

    } catch (error) {
        console.error("❌ Purge Failed:", error);
        res.status(500).json({ error: "Purge Failed", details: error.message });
    }
};

import { clearSemanticCache } from '../services/cacheService.js';

/**
 * Controller to clear the smart memory cache.
 */
const clearCacheController = async (req, res) => {
    await clearSemanticCache();
    res.json({ message: "Smart Memory (Cache) Wiped Successfully" });
};

/**
 * MIGRATION TOOL: Upgrades old data with Smart Entities
 */
// Helper for rate limiting
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const reprocessSmartData = async (req, res) => {
    try {
        console.log("🔄 Starting Smart Data Migration...");
        const notices = await Notice.find({});
        let updatedCount = 0;

        // Get valid values from schema to prevent validation errors
        const validCategories = Notice.schema.path('category').enumValues;

        for (const [index, notice] of notices.entries()) {
            try {
                // Only update if missing extraction data
                if (!notice.extractedData || !notice.extractedData.event_type) {
                    console.log(`Processing [${index + 1}/${notices.length}]: ${notice.title}`);

                    // 🛑 RATE LIMITING: Wait 5 seconds between AI calls to respect Free Tier
                    await sleep(5000);

                    const smartData = await extractEntities(notice.content);

                    notice.extractedData = smartData;

                    // 🛡️ VALIDATION FIX: Check category before saving
                    if (!validCategories.includes(notice.category)) {
                        console.warn(`⚠️ Fixing Invalid Category: '${notice.category}' -> 'GENERAL'`);
                        notice.category = 'GENERAL';
                    }

                    await notice.save();
                    updatedCount++;
                }
            } catch (innerError) {
                console.error(`❌ Failed to process '${notice.title}':`, innerError.message);
                // Continue to next item -> Don't crash key migration
            }
        }

        await clearSemanticCache();

        console.log(`✅ Migration Complete. Upgraded ${updatedCount} documents.`);
        res.json({
            message: `Migration Successful. Upgraded ${updatedCount} notices.`,
            count: updatedCount
        });

    } catch (error) {
        console.error("Migration Fatal Error:", error);
        res.status(500).json({ error: "Migration Handled Error", details: error.message });
    }
};

/**
 * ADMIN: Get all knowledge with pagination and filters
 */
const getKnowledgeBase = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const filterType = req.query.type; // 'General', 'Exam', etc.

        let query = {};
        if (filterType) {
            query['extractedData.event_type'] = filterType;
        }

        const notices = await Notice.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Notice.countDocuments(query);

        res.json({
            data: notices,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error("Get Knowledge Error:", error);
        res.status(500).json({ error: "Failed to fetch knowledge" });
    }
};

/**
 * Force Re-Analyze a specific notice by ID
 */
const reprocessSingleItem = async (req, res) => {
    try {
        const { id } = req.params;
        const notice = await Notice.findById(id);

        if (!notice) return res.status(404).json({ error: "Notice not found" });

        const smartData = await extractEntities(notice.content);
        notice.extractedData = smartData;

        // Auto-correct category if needed
        const validCategories = Notice.schema.path('category').enumValues;
        if (!validCategories.includes(notice.category)) {
            notice.category = 'GENERAL';
        }

        await notice.save();
        await clearSemanticCache(); // Ensure cache is fresh

        res.json({ message: "Reprocessed Successfully", data: smartData });

    } catch (error) {
        console.error("Single Reprocess Failed:", error);
        res.status(500).json({ error: "Reprocess Failed" });
    }
};

/**
 * ADMIN: Advanced Knowledge Search (Phase 1)
 */
const getKnowledgeExplorerData = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const filterType = req.query.type;
        const search = req.query.search;
        const sortField = req.query.sort || 'createdAt';
        const sortOrder = req.query.order === 'asc' ? 1 : -1;

        let query = {};

        if (filterType && filterType !== 'All') {
            query['extractedData.event_type'] = filterType;
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: 'i' } },
                { content: { $regex: search, $options: 'i' } }
            ];
        }

        const notices = await Notice.find(query)
            .sort({ [sortField]: sortOrder })
            .skip(skip)
            .limit(limit);

        const total = await Notice.countDocuments(query);

        res.json({
            data: notices,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / limit)
            }
        });

    } catch (error) {
        console.error("Explorer Error:", error);
        res.status(500).json({ error: "Search Failed" });
    }
};

import { deleteVector } from '../services/memoryService.js';

/**
 * ADMIN: Delete a knowledge item (Phase 2)
 */
const deleteKnowledgeItem = async (req, res) => {
    try {
        const { id } = req.params;
        const notice = await Notice.findById(id);

        if (!notice) return res.status(404).json({ error: "Notice not found" });

        // 1. Delete from Vector DB (if linked)
        if (notice.pinecone_id) {
            await deleteVector(notice.pinecone_id);
        }

        // 2. Delete from MongoDB
        await Notice.findByIdAndDelete(id);

        // 3. Clear Cache to reflect changes
        await clearSemanticCache();

        res.json({ message: "Knowledge Deleted Successfully" });

    } catch (error) {
        console.error("Delete Error:", error);
        res.status(500).json({ error: "Delete Failed" });
    }
};

import { initPinecone } from '../config/pineconeClient.js';

/**
 * ADMIN: Get System Statistics (Phase 3)
 */
const getMemoryStats = async (req, res) => {
    try {
        const mongoCount = await Notice.countDocuments();

        let pineconeCount = 0;
        try {
            const pinecone = await initPinecone();
            const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);
            const stats = await index.describeIndexStats();
            pineconeCount = stats.totalRecordCount || 0;
        } catch (pcError) {
            console.warn("Pinecone Stat Error:", pcError.message);
        }

        res.json({
            mongoCount,
            pineconeCount,
            status: "Healthy"
        });
    } catch (error) {
        res.status(500).json({ error: "Stats Failed" });
    }
};

export { addManualData, uploadPdf, triggerSync, stopSyncProcess, purgeAllData, clearCacheController, reprocessSmartData, getKnowledgeBase, reprocessSingleItem, getKnowledgeExplorerData, deleteKnowledgeItem, getMemoryStats };
