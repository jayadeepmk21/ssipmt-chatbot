import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TEMP_DIR = path.resolve(__dirname, '../temp');

console.log(`🧹 Cleaning up cleanup directory: ${TEMP_DIR}`);

if (fs.existsSync(TEMP_DIR)) {
    try {
        const files = fs.readdirSync(TEMP_DIR);
        if (files.length === 0) {
            console.log("✅ Directory is already empty.");
        } else {
            console.log(`Found ${files.length} files. Deleting...`);
            files.forEach(file => {
                const curPath = path.join(TEMP_DIR, file);
                try {
                    fs.unlinkSync(curPath);
                    console.log(`   Deleted: ${file}`);
                } catch (e) {
                    console.error(`   Failed to delete ${file}:`, e.message);
                }
            });
            console.log("✨ Cleanup Complete.");
        }
    } catch (err) {
        console.error("Error reading temp dir:", err);
    }
} else {
    console.log("✅ Temp directory does not exist.");
}
