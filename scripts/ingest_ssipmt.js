
import axios from 'axios';
import * as cheerio from 'cheerio';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../src/config/db.js';
import Notice from '../src/models/Notice.js'; // Verification needed if this is correct model
import { processImageForOCR } from '../src/controllers/ocrController.js';
import { downloadFile, getRandomUserAgent } from '../src/utils/downloadHelper.js';
import path from 'path';
import fs from 'fs';

dotenv.config();

// --- CONFIGURATION ---
const TARGET_URLS = [
    {
        url: 'https://ssipmt.edu.in/notices.php',
        category: 'SSIPMT',
        type: 'NOTICE_BOARD'
    },
    {
        url: 'https://ssipmt.edu.in/training-placement.php',
        category: 'PLACEMENT',
        type: 'WEB_PAGE'
    }
];

const SLEEP_MS = 5000; // 5 seconds break between sites
const BATCH_SIZE = 10;
const TEMP_DIR = path.resolve('temp');

// --- MAIN FUNCTION ---
async function runScraper() {
    console.log("🚀 Starting Phase 1: SSIPMT Sequential Scraper...");

    try {
        await connectDB();
        console.log("✅ DB Connected");

        // Ensure temp dir exists
        if (!fs.existsSync(TEMP_DIR)) fs.mkdirSync(TEMP_DIR);

        // --- LOOP 1: SITE BY SITE ---
        for (const target of TARGET_URLS) {
            console.log(`\n🌍 Visiting: ${target.url} [${target.category}]`);

            try {
                // 1. Fetch HTML
                const { data } = await axios.get(target.url, {
                    headers: { 'User-Agent': getRandomUserAgent() },
                    timeout: 20000
                });
                const $ = cheerio.load(data);

                // 2. Discover Assets
                const links = [];
                $('a').each((_, el) => {
                    const href = $(el).attr('href');
                    const text = $(el).text().trim();
                    if (href && (href.toLowerCase().endsWith('.pdf') || href.toLowerCase().endsWith('.png') || href.toLowerCase().endsWith('.jpg') || href.toLowerCase().endsWith('.jpeg'))) {
                        const fullUrl = new URL(href, target.url).toString();
                        const title = text || path.basename(href);
                        links.push({ url: fullUrl, title, type: href.toLowerCase().endsWith('.pdf') ? 'PDF' : 'IMAGE' });
                    }
                });

                // Also Check for <img> tags directly
                $('img').each((_, el) => {
                    const src = $(el).attr('src');
                    if (src && (src.toLowerCase().endsWith('.png') || src.toLowerCase().endsWith('.jpg') || src.toLowerCase().endsWith('.jpeg'))) {
                        const fullUrl = new URL(src, target.url).toString();
                        const title = $(el).attr('alt') || path.basename(src);
                        links.push({ url: fullUrl, title, type: 'IMAGE' });
                    }
                });

                console.log(`   🔎 Found ${links.length} potential assets.`);

                let processedCount = 0;

                // 3. Sequential Process
                // 3. Sequential Process
                for (const link of links) {
                    let localPath = null;
                    try {
                        // Check DB first (Prevent Redownload)
                        const exists = await Notice.findOne({ source_link: link.url });
                        if (exists) {
                            console.log(`   ⏭️  Skipping (Already Indexed): ${link.title}`);
                            continue;
                        }

                        console.log(`   ⬇️  Downloading: ${link.title}`);
                        // Download
                        localPath = await downloadFile(link.url);

                        if (link.type === 'IMAGE') {
                            const result = await processImageForOCR(localPath); // Handles Delete internally
                            if (result.success) {
                                // Update source link to be the URL instead of local file
                                await Notice.findByIdAndUpdate(result.id, { source_link: link.url, category: target.category });
                                console.log(`   ✅ Indexed Image: ${link.title}`);
                            }
                        } else {
                            // Fallback for PDFs 
                            console.log(`   ⚠️ PDF support pending. Cleaning up: ${link.title}`);
                            // Cleanup handled in finally block
                        }

                        // Safety Brake
                        await new Promise(r => setTimeout(r, 2000));

                    } catch (err) {
                        console.error(`   ❌ Failed to process ${link.title}: ${err.message}`);
                    } finally {
                        // Robust Cleanup
                        if (localPath && fs.existsSync(localPath)) {
                            // Only delete if it wasn't an image (image controller handles its own deletion)
                            // OR if it WAS an image but the controller failed/didn't delete it.
                            // Simply checking existence is safe enough.
                            try {
                                fs.unlinkSync(localPath);
                                // console.log("   🧹 Cleanup success."); 
                            } catch (e) {
                                // Ignore cleanup errors (file might be gone)
                            }
                        }
                    }

                    // --- BATCHING LOGIC (10-10 Strategy) ---
                    processedCount++;
                    if (processedCount % BATCH_SIZE === 0) {
                        // Stealth Mode: Random delay between 20s and 50s
                        const minDelay = 20000;
                        const maxDelay = 50000;
                        const randomDelay = Math.floor(Math.random() * (maxDelay - minDelay + 1)) + minDelay;

                        console.log(`\n   🥷 Stealth Mode: Batch of ${BATCH_SIZE} completed. Taking a random break (${randomDelay / 1000}s)...`);
                        await new Promise(r => setTimeout(r, randomDelay));
                        console.log("   ▶️ Resuming work...\n");
                    }
                }

            } catch (err) {
                console.error(`   ❌ Failed to scrape ${target.url}: ${err.message}`);
            }

            console.log(`   ⏳ Resting for ${SLEEP_MS / 1000}s...`);
            await new Promise(r => setTimeout(r, SLEEP_MS));
        }

        console.log("\n✨ Scraper Run Complete.");
        process.exit(0);

    } catch (error) {
        console.error("🔥 Fatal Error:", error);
        process.exit(1);
    }
}

runScraper();

