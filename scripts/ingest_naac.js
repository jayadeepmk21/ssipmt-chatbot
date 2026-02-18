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
    { url: 'http://naac.gov.in/index.php/en/', category: 'NAAC', title: 'NAAC Official Website - Home' }, // Using HTTP/HTTPS generically
    { url: 'http://naac.gov.in/index.php/en/about-us/about-naac', category: 'NAAC', title: 'About NAAC Accreditation' },
    { url: 'http://naac.gov.in/index.php/en/assessment-accreditation/process', category: 'NAAC', title: 'NAAC Assessment Process' }
    // Note: NAAC site structure is often index.php based.
];

async function ingest() {
    try {
        console.log("🚀 Starting Phase 6 Ingestion: NAAC (Accreditation Authority)...");

        await connectDB();

        for (const target of TARGET_URLS) {
            console.log(`\n📄 Scraping: ${target.url}`);

            const axiosConfig = {
                headers: {
                    'User-Agent': getRandomUserAgent()
                },
                httpsAgent: new https.Agent({
                    rejectUnauthorized: false
                }),
                timeout: 30000
            };

            try {
                const { data } = await axios.get(target.url, axiosConfig);
                const $ = cheerio.load(data);

                // Cleanup standard CMS junk
                $('script, style, nav, footer, header, #header, #footer, .moduletable, .joomla-nav').remove();

                // Extract Text
                let cleanText = $('body').text()
                    .replace(/\s+/g, ' ')
                    .trim()
                    .substring(0, 12000);

                if (cleanText.length < 100) {
                    console.warn(`⚠️ Skipped (Too short): ${target.title}`);
                    continue;
                }

                // Append Context
                cleanText = `SOURCE: ${target.title} (${target.url})\nCONTEXT: National Assessment and Accreditation Council (Quality Assurance)\nNOTE: This data explains what NAAC grades (A++, A+, etc.) mean for an institution's quality.\n\n${cleanText}`;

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
                if (err.response && err.response.status === 404) {
                    console.log("   (Page not found - URL structure might have changed)");
                }
            }

            // Stealth Delay between pages
            const pause = Math.floor(Math.random() * (15000 - 5000 + 1)) + 5000;
            console.log(`   ⏳ Stealth Pause: ${pause / 1000}s...`);
            await new Promise(r => setTimeout(r, pause));
        }

        console.log("\n✨ Phase 6 Ingestion Complete!");
        process.exit(0);

    } catch (error) {
        console.error("Fatal Error:", error);
        process.exit(1);
    }
}

ingest();
