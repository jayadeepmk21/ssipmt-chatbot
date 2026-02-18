import cron from 'node-cron';
import { exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Master Scheduler
 * Runs ingestion scripts automatically based on cron patterns.
 */

const TASKS = [
    {
        name: 'SSIPMT Ingest',
        file: 'ingest_ssipmt.js',
        schedule: '0 12,19 * * *' // 12:00 PM & 7:00 PM
    },
    {
        name: 'AICTE Ingest',
        file: 'ingest_aicte.js',
        schedule: '10 12,19 * * *' // 12:10 PM & 7:10 PM
    },
    {
        name: 'CSVTU Ingest',
        file: 'ingest_csvtu.js',
        schedule: '20 12,19 * * *' // 12:20 PM & 7:20 PM
    },
    {
        name: 'DTE Ingest',
        file: 'ingest_dte.js',
        schedule: '30 12,19 * * *' // 12:30 PM & 7:30 PM
    },
    {
        name: 'NSP Ingest',
        file: 'ingest_nsp.js',
        schedule: '40 12,19 * * *' // 12:40 PM & 7:40 PM
    },
    {
        name: 'NAAC Ingest',
        file: 'ingest_naac.js',
        schedule: '50 12,19 * * *' // 12:50 PM & 7:50 PM
    },
    {
        name: 'NBA Ingest',
        file: 'ingest_nba.js',
        schedule: '0 13,20 * * *' // 1:00 PM & 8:00 PM
    }
];

console.log(`
╔════════════════════════════════════╗
║    🕒 SSIPMT BOT AUTOMATION        ║
║    Status: ONLINE                  ║
╚════════════════════════════════════╝
`);

TASKS.forEach(task => {
    console.log(`📅 [Scheduled] ${task.name} -> Pattern: "${task.schedule}"`);

    cron.schedule(task.schedule, () => {
        console.log(`\n🚀 [${new Date().toLocaleTimeString()}] Starting Task: ${task.name}...`);

        // Quote the path to handle spaces in folder names
        const scriptPath = `"${path.join(__dirname, task.file)}"`;

        exec(`node ${scriptPath}`, (error, stdout, stderr) => {
            if (error) {
                console.error(`   ❌ CRITICAL FAILURE [${task.name}]:`, error.message);
                return;
            }

            // Log output summary
            const lines = stdout.trim().split('\n');
            const summary = lines.slice(-3).join('\n   '); // Last 3 lines

            console.log(`   ✅ SUCCESS [${task.name}]`);
            console.log(`   Output Summary:\n   ${summary}`);

            if (stderr) {
                console.warn(`   ⚠️  Warnings:\n   ${stderr.trim()}`);
            }
        });
    });
});

console.log("\nWaiting for next scheduled job...");

// Keep the process alive
setInterval(() => { }, 1000 * 60 * 60);
