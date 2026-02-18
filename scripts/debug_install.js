
import fs from 'fs';
import path from 'path';

const modulePath = path.resolve('node_modules', 'node-tesseract-ocr');
const statusFile = path.resolve('install_status.txt');

try {
    if (fs.existsSync(modulePath)) {
        fs.writeFileSync(statusFile, 'INSTALLED');
    } else {
        fs.writeFileSync(statusFile, 'MISSING');
    }
} catch (error) {
    fs.writeFileSync(statusFile, `ERROR: ${error.message}`);
}
