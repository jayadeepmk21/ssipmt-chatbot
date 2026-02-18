
import Notice from '../models/Notice.js';

/**
 * Smart Search for Notices.
 * Uses the structured JSON layer (extractedData) for instant filtering.
 * Route: GET /api/notices/search
 */
export const searchNotices = async (req, res) => {
    try {
        const { type, date, audience, priority, q } = req.query;

        console.log("🔎 Smart Search Query:", req.query);

        // Build Mongo Query
        const query = { is_active: true };

        // 1. Text Search (Optional "q" param)
        if (q) {
            query.$text = { $search: q };
        }

        // 2. Structured Filters
        if (type) {
            // Case-insensitive match for Event Type
            query['extractedData.event_type'] = { $regex: new RegExp(type, 'i') };
        }

        if (date) {
            // Find events ON or AFTER this date
            query['extractedData.event_date'] = { $gte: new Date(date) };
        }

        if (priority) {
            query['extractedData.priority'] = { $regex: new RegExp(priority, 'i') };
        }

        if (audience) {
            // "audience" in DB is an Array. We check if at least one matches.
            query['extractedData.target_audience'] = { $regex: new RegExp(audience, 'i') };
        }

        // 3. Execution (Limit 20 for speed)
        const notices = await Notice.find(query)
            .sort({ 'extractedData.event_date': 1, createdAt: -1 }) // Closest events first
            .limit(20)
            .select('title content category extractedData source_link createdAt');

        // 4. Return
        res.json({
            count: notices.length,
            results: notices
        });

    } catch (error) {
        console.error("Smart Search Error:", error);
        res.status(500).json({ error: "Search Failed" });
    }
};

/**
 * Get distinct filters for UI Chips.
 */
export const getFilters = async (req, res) => {
    try {
        const types = await Notice.distinct('extractedData.event_type');
        res.json({ types: types.filter(t => t) });
    } catch (error) {
        res.status(500).json({ error: "Filter Fetch Failed" });
    }
};
