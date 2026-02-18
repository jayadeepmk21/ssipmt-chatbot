import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../');

// Configuration
const RECENT_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 Hours
const SIZE_THRESHOLD_BYTES = 10 * 1024 * 1024;   // 10 MB

function scanDir(dir, fileList = []) {
    try {
        const files = fs.readdirSync(dir);

        files.forEach(file => {
            if (file === 'node_modules' || file === '.git' || file === '.vscode') return;

            const filePath = path.join(dir, file);
            try {
                const stat = fs.statSync(filePath);

                if (stat.isDirectory()) {
                    scanDir(filePath, fileList);
                } else {
                    const isRecent = (Date.now() - stat.mtimeMs) < RECENT_THRESHOLD_MS;
                    const isLarge = stat.size > SIZE_THRESHOLD_BYTES;

                    if (isRecent || isLarge) {
                        fileList.push({
                            path: filePath,
                            relativePath: path.relative(PROJECT_ROOT, filePath),
                            sizeMB: (stat.size / (1024 * 1024)).toFixed(2),
                            mtime: new Date(stat.mtimeMs).toLocaleString(),
                            reason: []
                        });
                        if (isRecent) fileList[fileList.length - 1].reason.push("RECENT");
                        if (isLarge) fileList[fileList.length - 1].reason.push("LARGE");
                    }
                }
            } catch (e) {
                // Ignore access errors
            }
        });
    } catch (e) {
        console.error(`Skipping dir ${dir}: ${e.message}`);
    }
    return fileList;
}

console.log(`\n🔍 Scanning Project for Recent (>24h) or Large (>10MB) files...`);
console.log(`   Root: ${PROJECT_ROOT}`);

const results = scanDir(PROJECT_ROOT);

if (results.length === 0) {
    console.log("\n✅ No suspicious files found (No recent large downloads).");
} else {
    console.log(`\n⚠️  Found ${results.length} files:\n`);
    results.forEach(f => {
        console.log(`   📂 [${f.reason.join(', ')}] ${f.relativePath}`);
        console.log(`       Size: ${f.sizeMB} MB | Modified: ${f.mtime}`);
        console.log('--------------------------------------------------');
    });
}
