import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse');

console.log('Type of pdfParse:', typeof pdfParse);
console.log('Is it a function?', typeof pdfParse === 'function');
console.log('Keys:', Object.keys(pdfParse));
console.log('pdfParse.default:', pdfParse.default);
