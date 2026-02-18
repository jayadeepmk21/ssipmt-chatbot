import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '../../'); // Go up to root

const SCRIPTS = [
    { name: 'SSIPMT Ingest', file: 'scripts/ingest_ssipmt.js' },
    { name: 'AICTE Ingest', file: 'scripts/ingest_aicte.js' },
    { name: 'CSVTU Ingest', file: 'scripts/ingest_csvtu.js' },
    { name: 'DTE Ingest', file: 'scripts/ingest_dte.js' },
    { name: 'NSP Ingest', file: 'scripts/ingest_nsp.js' },
    { name: 'NAAC Ingest', file: 'scripts/ingest_naac.js' },
    { name: 'NBA Ingest', file: 'scripts/ingest_nba.js' }
];

let currentChild = null;
let isAborted = false;

export const forceStopSync = () => {
    if (currentChild) {
        try {
            currentChild.kill('SIGTERM');
        } catch (e) {
            console.error("Error killing process:", e);
        }
        currentChild = null;
    }
    isAborted = true;
    return true;
};

export const runManualSync = async (sendEvent) => {
    if (currentChild) {
        sendEvent({ type: 'ERROR', message: '⚠️ A sync process is already running.' });
        return;
    }

    isAborted = false;
    sendEvent({ type: 'START', message: 'Initiating Manual Sync Sequence...' });

    for (const task of SCRIPTS) {
        if (isAborted) {
            sendEvent({ type: 'ERROR', message: '⛔ Sync Process Stopped by User.' });
            break;
        }

        sendEvent({ type: 'SECTION_START', message: `Starting Task: ${task.name}` });

        try {
            await runScript(task.file, sendEvent);
            if (!isAborted) {
                sendEvent({ type: 'SECTION_END', message: `✅ Completed: ${task.name}` });
            }
        } catch (error) {
            if (isAborted) {
                sendEvent({ type: 'ERROR', message: `⛔ Task Aborted: ${task.name}` });
            } else {
                sendEvent({ type: 'ERROR', message: `❌ Failed: ${task.name} - ${error.message}` });
            }
        }
    }

    if (!isAborted) {
        sendEvent({ type: 'DONE', message: '✨ All Sync Tasks Completed.' });
    } else {
        sendEvent({ type: 'DONE', message: '⚠️ Sync Terminated.' });
    }

    currentChild = null; // Cleanup
};

const runScript = (scriptRelativePath, sendEvent) => {
    return new Promise((resolve, reject) => {
        const scriptPath = path.join(ROOT_DIR, scriptRelativePath);

        // Spawn the process
        currentChild = spawn('node', [scriptPath], { cwd: ROOT_DIR });

        currentChild.stdout.on('data', (data) => {
            const lines = data.toString().split('\n');
            lines.forEach(line => {
                if (line.trim()) sendEvent({ type: 'LOG', message: line.trim() });
            });
        });

        currentChild.stderr.on('data', (data) => {
            const lines = data.toString().split('\n');
            lines.forEach(line => {
                if (line.trim()) sendEvent({ type: 'WARN', message: line.trim() });
            });
        });

        currentChild.on('close', (code) => {
            currentChild = null;
            if (code === 0 || code === null) {
                resolve();
            } else {
                reject(new Error(`Process exited with code ${code}`));
            }
        });

        currentChild.on('error', (err) => {
            currentChild = null;
            reject(err);
        });
    });
};
