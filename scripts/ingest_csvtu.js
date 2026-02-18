
import axios from 'axios';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../src/config/db.js';
import Notice from '../src/models/Notice.js';
import { processImageForOCR } from '../src/controllers/ocrController.js';
import { downloadFile, getRandomUserAgent } from '../src/utils/downloadHelper.js';
import path from 'path';
import fs from 'fs';

dotenv.config();

// --- CONFIGURATION ---
const TARGET_URLS = [
    {
        url: 'https://csvtu.ac.in/ew/notifications/',
        category: 'CSVTU_NOTICE',
        type: 'WEB_LIST'
    },
    {
        url: 'https://csvtu.ac.in/ew/admissions/',
        category: 'CSVTU_ADMISSION',
        type: 'WEB_PAGE'
    }
];

const SLEEP_MS = 6000; // 6 seconds break between sites (University site might be slower)
const BATCH_SIZE = 10;
const TEMP_DIR = path.resolve('temp');

// --- MAIN FUNCTION ---
async function runCsvtuScraper() {
    console.log("🚀 Starting Phase 7: CSVTU Sequential Scraper...");

    try {
        await connectDB();
        console.log("✅ DB Connected");

        if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR);

        // --- LOOP: SITE BY SITE ---
        for (const target of TARGET_URLS) {
            console.log(`\n🌍 Visiting: ${target.url} [${target.category}]`);

            try {
                // 1. Fetch HTML
                const { data } = await axios.get(target.url, {
                    headers: {
                        'User-Agent': getRandomUserAgent()
                    },
                    timeout: 25000 // Higher timeout for university site
                });
                const $ = cheerio.load(data);

                // 2. Discover Assets (Focus on PDFs and Images)
                const links = [];

                // A. Check Anchor Tags
                $('a').each((_, el) => {
                    const href = $(el).attr('href');
                    const text = $(el).text().trim();
                    if (href && (href.toLowerCase().endsWith('.pdf') || href.toLowerCase().endsWith('.png') || href.toLowerCase().endsWith('.jpg') || href.toLowerCase().endsWith('.jpeg'))) {
                        try {
                            const fullUrl = new URL(href, target.url).toString();
                            const title = text || path.basename(href);
                            links.push({ url: fullUrl, title, type: href.toLowerCase().endsWith('.pdf') ? 'PDF' : 'IMAGE' });
                        } catch (e) {
                            // Ignore invalid URLs
                        }
                    }
                });

                // B. Check Images directly
                $('img').each((_, el) => {
                    const src = $(el).attr('src');
                    if (src && (src.toLowerCase().endsWith('.png') || src.toLowerCase().endsWith('.jpg') || src.toLowerCase().endsWith('.jpeg'))) {
                        try {
                            const fullUrl = new URL(src, target.url).toString();
                            const title = $(el).attr('alt') || path.basename(src);
                            links.push({ url: fullUrl, title, type: 'IMAGE' });
                        } catch (e) { }
                    }
                });

                console.log(`   🔎 Found ${links.length} potential assets.`);

                // 3. Sequential Process (One-by-One)
                // 3. Sequential Process (One-by-One)
                let processedCount = 0;
                for (const link of links) {
                    let localPath = null;
                    try {
                        // Check DB first
                        const exists = await Notice.findOne({ source_link: link.url });
                        if (exists) {
                            console.log(`   ⏭️  Skipping (Already Indexed): ${link.title}`);
                            continue;
                        }

                        console.log(`   ⬇️  Downloading: ${link.title}`);

                        localPath = await downloadFile(link.url);

                        if (link.type === 'IMAGE') {
                            const result = await processImageForOCR(localPath); // Auto-Deletes file
                            if (result.success) {
                                // Update metadata
                                await Notice.findByIdAndUpdate(result.id, {
                                    source_link: link.url,
                                    category: target.category,
                                    title: "CSVTU: " + link.title
                                });
                                console.log(`   ✅ Indexed CSVTU Image: ${link.title}`);
                            }
                        } else {
                            // Fallback for PDFs
                            console.log(`   ⚠️ CSVTU PDF found (Pending PDF Parser). Cleanup: ${link.title}`);
                            // Cleanup in finally block
                        }
                    } catch (dlErr) {
                        console.error(`   ❌ Download/Process Error: ${dlErr.message}`);
                    } finally {
                        // Robust Cleanup
                        if (localPath && fs.existsSync(localPath)) {
                            try {
                                fs.unlinkSync(localPath);
                            } catch (e) { }
                        }
                    }

                    // --- BATCHING & STEALTH LOGIC ---
                    processedCount++;
                    if (processedCount % BATCH_SIZE === 0) {
                        // Stealth Mode: Random delay between 20s and 50s
                        const minDelay = 20000;
                        const maxDelay = 50000;
                        const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;

                        console.log(`\n   🥷 Stealth Mode: Batch of ${BATCH_SIZE} completed. Taking a random break (${randomDelay / 1000}s)...`);
                        await new Promise(r => setTimeout(r, randomDelay));
                        console.log("   ▶️ Resuming work...\n");
                    } else {
                        // Standard small break between individual items
                        await new Promise(r => setTimeout(r, 3000));
                    }
                }

            } catch (err) {
                console.error(`   ❌ Failed to scrape ${target.url}: ${err.message}`);
            }

            console.log(`   ⏳ Resting for ${SLEEP_MS / 1000}s...`);
            await new Promise(r => setTimeout(r, SLEEP_MS));
        }

        console.log("\n✨ CSVTU Scraper Run Complete.");
        process.exit(0);

    } catch (error) {
        console.error("🔥 Fatal Error:", error);
        process.exit(1);
    }
}

runCsvtuScraper();

