import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- USER AGENT ROTATION ---
const USER_AGENTS = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Android 14; Mobile; rv:121.0) Gecko/121.0 Firefox/121.0',
    'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
];

/**
 * Returns a random User-Agent to mimic different devices.
 */
export const getRandomUserAgent = () => {
    return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
};

/**
 * Robustly downloads a file from a URL to the local temp directory.
 * - Handles directory creation.
 * - Adds a Random User-Agent header to avoid blocking.
 * - Returns absolute path to the saved file.
 * 
 * @param {string} url - The remote URL to download.
 * @param {string} originalFilename - Optional: preferred filename. If not provided, derived from timestamp.
 * @returns {Promise<string>} - Absolute path to the downloaded file.
 */
export const downloadFile = async (url, originalFilename = null) => {
    let filePath = null;
    try {
        // 1. Setup Temp Directory
        const projectRoot = path.resolve(__dirname, '../../');
        const tempDir = path.join(projectRoot, 'temp');

        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        // 2. Generate Safe Filename
        let filename;
        if (originalFilename) {
            filename = originalFilename.replace(/[^a-zA-Z0-9.\-_]/g, '_');
            filename = `${Date.now()}_${filename}`;
        } else {
            const ext = path.extname(url).split('?')[0] || '.bin';
            filename = `download_${Date.now()}${ext}`;
        }

        filePath = path.join(tempDir, filename);
        console.log(`⬇️ Downloading: ${url} -> ${filename}`);

        // 3. Download Stream
        const response = await axios({
            url: url,
            method: 'GET',
            responseType: 'stream',
            headers: {
                'User-Agent': getRandomUserAgent(),
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
            },
            timeout: 15000
        });

        // 4. Save to Disk
        const writer = fs.createWriteStream(filePath);

        return new Promise((resolve, reject) => {
            response.data.pipe(writer);
            let error = null;

            writer.on('error', (err) => {
                error = err;
                writer.close();
                // Attempt cleanup on write error
                try { fs.unlinkSync(filePath); } catch (e) { }
                reject(err);
            });

            writer.on('close', () => {
                if (!error) {
                    resolve(filePath);
                }
            });
        });

    } catch (error) {
        console.error(`❌ Download Failed [${url}]:`, error.message);

        // Cleanup partial file if it was created
        if (filePath && fs.existsSync(filePath)) {
            try {
                fs.unlinkSync(filePath);
                console.log(`   🧹 Cleaned up partial file: ${path.basename(filePath)}`);
            } catch (cleanupErr) {
                // Ignore
            }
        }

        throw error;
    }
};
