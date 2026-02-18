import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const key = process.env.GEMINI_API_KEY;
if (!key) {
    console.error("No key found");
    process.exit(1);
}

const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`;

async function getModels() {
    console.log(`Querying: ${url.replace(key, 'HIDDEN_KEY')}`);
    try {
        const response = await axios.get(url);
        console.log("✅ API Response Code:", response.status);
        console.log("AVAILABLE MODELS:");
        response.data.models.forEach(m => {
            if (m.name.includes("gemini")) {
                console.log(`- ${m.name} (Supported: ${m.supportedGenerationMethods})`);
            }
        });
    } catch (error) {
        console.error("❌ Failed to list models:");
        if (error.response) {
            console.error(`Status: ${error.response.status}`);
            console.error(`Data:`, error.response.data);
        } else {
            console.error(error.message);
        }
    }
}

getModels();
