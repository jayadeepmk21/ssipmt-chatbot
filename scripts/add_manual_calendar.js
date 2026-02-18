
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import { storeKnowledge } from '../services/memoryService.js';
import connectDB from '../src/config/db.js';

dotenv.config();

const CALENDAR_TEXT = `
SOURCE: SSIPMT Official Calendar 2026
CONTEXT: List of Holidays and Academic Events for Year 2026.

**SSIPMT HOLIDAY LIST 2026**

1. Chher Chhera: 3-Jan (Saturday/Sunday*)
2. Makar Sankranti: 14-Jan
3. Republic Day: 26-Jan
4. Maha Shivaratri: 15-Feb
5. Holi: 04-06 Mar
6. Bhakt Mata Karma Jayanti: 15-Mar
7. Cheti Chand: 20-Mar
8. Eid al-Fitr: 21-Mar
9. Ram Navami: 26-Mar
10. Mahavir Jayanti: 31-Mar
11. Good Friday: 3-Apr
12. Ambedkar Jayanti: 14-Apr
13. Buddha Purnima: 1-May
14. Id ul-Zuha (Bakrid): 27-May
15. Muharram: 26-Jun
16. Kabir Jayanti: 29-Jun
17. Vishwa Adivasi Divas: 9-Aug
18. Hareli: 12-Aug
19. Independence Day: 15-Aug
20. Eid-e-Milad-un-Nabi: 26-Aug
21. Raksha Bandhan: 28-Aug
22. Krishna Janmashtami: 4-Sep
23. Hartalika Teej: 14-Sep
24. Ganesh Chaturthi: 15-Sep
25. Gandhi Jayanti: 2-Oct
26. Maha Ashtami: 19-Oct
27. Maha Navami: 20-Oct
28. Dussehra (Vijay Dashami): 21-Oct
29. Chhattisgarh Foundation Day: 1-Nov
30. Diwali (Deepavali): 06-11 Nov
31. Chhath Pooja: 15-Nov
32. Guru Nanak Jayanti: 24-Nov
33. Guru Ghasidas Jayanti: 18-Dec
34. Christmas Day: 25-Dec

* Note: Dates marked with * coincide with 1st/3rd Saturday or Sunday.
# Note: State declared holidays subject to change.

This document serves as the official reference for college off-days in 2026.
`;

async function ingestCalendar() {
    console.log("📅 Ingesting SSIPMT 2026 Calendar...");

    try {
        await connectDB();

        // 1. Check if already exists
        let notice = await Notice.findOne({ title: "SSIPMT Academic Calendar 2026" });

        if (notice) {
            console.log("   -> Updating existing Calendar record.");
            notice.content = CALENDAR_TEXT;
            notice.is_active = true;
        } else {
            console.log("   -> Creating NEW Calendar record.");
            notice = new Notice({
                title: "SSIPMT Academic Calendar 2026",
                content: CALENDAR_TEXT,
                category: "SSIPMT",
                subcategory: "HOLIDAY_LIST",
                priority: "HIGH",
                is_active: true,
                source_link: "MANUAL_UPLOAD",
                date_published: new Date('2026-01-01')
            });
        }

        const savedNotice = await notice.save();
        console.log(`   ✅ Saved to MongoDB (ID: ${savedNotice._id})`);

        // 2. Vectorize (Teach the AI)
        console.log("   🧠 Teaching AI about 2026 Holidays...");
        const pineconeId = await storeKnowledge(CALENDAR_TEXT, "SSIPMT", {
            title: "SSIPMT Academic Calendar 2026",
            source: "MANUAL_UPLOAD",
            mongo_id: savedNotice._id.toString(),
            year: "2026"
        });

        notice.pinecone_id = pineconeId;
        await notice.save();
        console.log(`   ✅ Knowledge Indexed! (Pinecone ID: ${pineconeId})`);

        process.exit(0);

    } catch (e) {
        console.error("❌ Error:", e);
        process.exit(1);
    }
}

ingestCalendar();
