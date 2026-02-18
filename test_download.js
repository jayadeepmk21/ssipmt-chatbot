import { downloadFile } from './src/utils/downloadHelper.js';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

(async () => {
    try {
        console.log("Testing Download Helper...");
        const testUrl = "https://ssipmt.edu.in/images/logo.png"; // SSIPMT Logo
        const filePath = await downloadFile(testUrl, "test_logo.png");

        console.log(`✅ Success! File saved at: ${filePath}`);

        // Verify file exists
        if (fs.existsSync(filePath)) {
            console.log("File exists on disk. Cleaning up...");
            fs.unlinkSync(filePath);
            console.log("Cleanup done.");
        } else {
            console.error("❌ File NOT found on disk!");
        }

    } catch (error) {
        console.error("❌ Test Failed:", error);
    }
})();
