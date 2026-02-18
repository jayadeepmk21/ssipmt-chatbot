import axios from 'axios';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notice from '../src/models/Notice.js';
import { storeKnowledge } from '../src/services/memoryService.js';
import connectDB from '../src/config/db.js';
import https from 'https';
import { getRandomUserAgent } from '../src/utils/downloadHelper.js';

dotenv.config();

const TARGET_URLS = [
    { url: 'https://cgdteraipur.cgstate.gov.in/', category: 'DTE', title: 'DTE Chhattisgarh Official Website' },
    { url: 'https://cgdte.admissions.nic.in/', category: 'DTE_ADMISSION', title: 'CG DTE Online Counselling Portal' }
];

async function ingest() {
    try {
        console.log("🚀 Starting Phase 3 Ingestion: DTE Chhattisgarh...");

        await connectDB();

        // Government sites often have bad SSL certs or block bots
        // Config builder inside loop to use new agent per request, or just one per session? 
        // Let's use one per session here for DTE as it's small, or we can move it inside. 
        // Moving inside loop is better for rotation.

        for (const target of TARGET_URLS) {
            console.log(`\n📄 Scraping: ${target.url}`);

            const axiosConfig = {
                headers: {
                    'User-Agent': getRandomUserAgent()
                },
                httpsAgent: new https.Agent({
                    rejectUnauthorized: false // Ignore SSL errors for these legacy gov sites
                })
            };

            try {
                const { data } = await axios.get(target.url, axiosConfig);
                const $ = cheerio.load(data);

                // Aggressive cleanup for gov sites (often have huge menus)
                $('script, style, nav, footer, header, .menu, .sidebar, #header, #footer').remove();

                // Extract Text
                let cleanText = $('body').text()
                    .replace(/\s+/g, ' ')
                    .trim()
                    .substring(0, 10000);

                if (cleanText.length < 50) {
                    console.warn(`⚠️ Skipped (Too short): ${target.title}`);
                    continue;
                }

                // Append Context
                cleanText = `SOURCE: ${target.title} (${target.url})\nCONTEXT: Engineering Admission Process & Counseling Rules (CG PET/JEE)\n\n${cleanText}`;

                console.log(`   -> Extracted ${cleanText.length} chars.`);

                // Upsert Logic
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
                if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
                    console.log("   (Govt site might be down or blocking connection)");
                }
            }

            // Stealth Delay between pages
            const pause = Math.floor(Math.random() * (15000 - 5000 + 1)) + 5000;
            console.log(`   ⏳ Stealth Pause: ${pause / 1000}s...`);
            await new Promise(r => setTimeout(r, pause));
        }

        console.log("\n✨ Phase 3 Ingestion Complete!");
        process.exit(0);

    } catch (error) {
        console.error("Fatal Error:", error);
        process.exit(1);
    }
}

ingest();
