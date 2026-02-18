import axios from 'axios';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import { storeKnowledge } from '../src/services/memoryService.js';
import connectDB from '../src/config/db.js';
import https from 'https';

dotenv.config();

const TARGET_URLS = [
    { url: 'https://scholarships.gov.in/', category: 'SCHOLARSHIP', title: 'National Scholarship Portal (NSP) - Home' },
    // Specific scheme pages or about pages if easily accessible. NSP is often a SPA (Single Page App) or dynamic.
    // We will try to fetch the home page content which usually lists schemes.
];

async function ingest() {
    try {
        console.log("🚀 Starting Phase 8 Ingestion: National Scholarship Portal (NSP)...");

        await connectDB();

        const axiosConfig = {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            httpsAgent: new https.Agent({
                rejectUnauthorized: false
            }),
            timeout: 30000
        };

        for (const target of TARGET_URLS) {
            console.log(`\n📄 Scraping: ${target.url}`);

            try {
                const { data } = await axios.get(target.url, axiosConfig);
                const $ = cheerio.load(data);

                // Cleanup
                $('script, style, nav, footer, header, .menu, #header, #footer').remove();

                // Extract Text
                let cleanText = $('body').text()
                    .replace(/\s+/g, ' ')
                    .trim()
                    .substring(0, 15000);

                if (cleanText.length < 100) {
                    console.warn(`⚠️ Skipped (Too short): ${target.title}`);
                    continue;
                }

                // Append Context
                cleanText = `SOURCE: ${target.title} (${target.url})\nCONTEXT: Central Government Scholarship Schemes (NSP)\nNOTE: This data contains general rules for scholarships like Post-Matric, Merit-cum-Means, etc. Deadlines here are illustrative.\n\n${cleanText}`;

                console.log(`   -> Extracted ${cleanText.length} chars.`);

                // Upsert
                let notice = await Notice.findOne({ source_link: target.url });

                if (notice) {
                    console.log("   -> Usage: Updating existing record.");
                    notice.content = cleanText;
                    notice.title = target.title;
                    notice.category = target.category;
                } else {
                    console.log("   -> Usage: Creating new record.");
                    notice = new Notice({
                        title: target.title,
                        content: cleanText,
                        category: target.category,
                        source_link: target.url,
                        is_active: true
                    });
                }

                await notice.save();
                console.log(`   ✅ Saved to MongoDB`);

                // Vectorize
                const pineconeId = await storeKnowledge(cleanText, target.category, {
                    title: target.title,
                    source: target.url,
                    mongo_id: notice._id.toString()
                });

                notice.pinecone_id = pineconeId;
                await notice.save();
                console.log(`   ✅ Indexed in Pinecone`);

            } catch (err) {
                console.error(`❌ Failed to process ${target.url}:`, err.message);
            }
        }

        console.log("\n✨ Phase 8 Ingestion Complete!");
        process.exit(0);

    } catch (error) {
        console.error("Fatal Error:", error);
        process.exit(1);
    }
}

ingest();
