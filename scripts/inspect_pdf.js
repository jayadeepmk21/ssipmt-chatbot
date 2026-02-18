
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);

try {
    const pdfLib = require('pdf-parse');
    const info = {
        type: typeof pdfLib,
        keys: Object.keys(pdfLib),
        defaultType: typeof pdfLib.default,
        defaultKeys: pdfLib.default ? Object.keys(pdfLib.default) : null,
        stringify: ''
    };

    try {
        info.stringify = JSON.stringify(pdfLib, null, 2);
    } catch (e) {
        info.stringify = "Circular or Error";
    }

    fs.writeFileSync('pdf_lib_info.txt', JSON.stringify(info, null, 2));
    console.log("Written to pdf_lib_info.txt");
} catch (e) {
    fs.writeFileSync('pdf_lib_info.txt', "Error: " + e.message);
}
