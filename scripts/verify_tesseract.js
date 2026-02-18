
import tesseract from "node-tesseract-ocr";
import path from "path";

// Test Image Path (User provided)
const TEST_IMAGE_PATH = "C:/Users/M K JAYADEEP/.gemini/antigravity/brain/b7ef454d-e554-4a60-a8f1-3c51f916e6ad/uploaded_media_1769498617362.png";

// Configuration for Tesseract
const config = {
    lang: "eng",
    oem: 1,
    psm: 3,
    // Use the absolute path if 'tesseract' is not in PATH
    binary: "C:\\Program Files\\Tesseract-OCR\\tesseract.exe"
};

console.log("Starting Tesseract Verification...");
console.log(`Using binary at: ${config.binary}`);
console.log(`Testing image: ${TEST_IMAGE_PATH}`);

tesseract
    .recognize(TEST_IMAGE_PATH, config)
    .then((text) => {
        console.log("\n--- OCR SUCCESS ---");
        console.log("Extracted Text Length:", text.length);
        console.log("Preview:", text.substring(0, 200).replace(/\n/g, " "));
        console.log("-------------------");
    })
    .catch((error) => {
        console.error("\n--- OCR FAILED ---");
        console.error(error.message);
        console.error("------------------");
    });
