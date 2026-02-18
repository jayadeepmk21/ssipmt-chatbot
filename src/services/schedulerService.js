import cron from 'node-cron';
import { spawn } from 'child_process';
import path from 'path';

// Fix for __dirname in modules
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, '../../');

/**
 * Spawns a dedicated Node.js process to run a script.
 * This is safer than importing logic directly as it prevents memory leaks
 * in the main server process from long-running scraper jobs.
 */
function runScript(scriptName) {
    const scriptPath = path.join(PROJECT_ROOT, 'scripts', scriptName);
    console.log(`\n⏰ [Scheduler] Triggering Job: ${scriptName}`);

    // Spawn new node process
    const child = spawn('node', [scriptPath], {
        cwd: PROJECT_ROOT,
        stdio: 'inherit' // Pipe output to main console
    });

    child.on('error', (err) => {
        console.error(`❌ [Scheduler] Failed to start ${scriptName}:`, err);
    });

    child.on('close', (code) => {
        console.log(`✨ [Scheduler] Job ${scriptName} finished with code ${code}`);
    });
}

/**
 * Initializes all automated cron jobs.
 */
export const initScheduler = () => {
    console.log("⏳ [Scheduler] System Initialized. Jobs are set.");

    // Job 1: SSIPMT Scraper (Every 6 Hours)
    // Cron: "0 */6 * * *"
    cron.schedule('0 */6 * * *', () => {
        console.log("🔔 [Cron] Starting Scheduled SSIPMT Scrape...");
        runScript('ingest_ssipmt.js');
    });

    // Job 2: CSVTU Scraper (Every 6 Hours - Offset by 30 mins)
    // Cron: "30 */6 * * *"
    cron.schedule('30 */6 * * *', () => {
        console.log("🔔 [Cron] Starting Scheduled CSVTU Scrape...");
        runScript('ingest_csvtu.js');
    });

    // Job 3: Local Image Watcher (Every 1 Hour)
    // Scans 'temp' folder for manual drops if any
    cron.schedule('0 * * * *', () => {
        runScript('ingest_images.js');
    });
};
