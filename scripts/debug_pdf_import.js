
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

try {
    const pdfLib = require('pdf-parse');
    console.log('Type of pdfLib:', typeof pdfLib);
    console.log('Is pdfLib a function?', typeof pdfLib === 'function');
    console.log('pdfLib keys:', Object.keys(pdfLib));
    if (typeof pdfLib === 'object') {
        console.log('pdfLib.default:', pdfLib.default);
        console.log('Type of pdfLib.default:', typeof pdfLib.default);
    }
} catch (e) {
    console.error('Import failed:', e);
}
