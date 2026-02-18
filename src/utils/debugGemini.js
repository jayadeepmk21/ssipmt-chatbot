import axios from 'axios';

export const logAvailableModels = async () => {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
        console.log("⚠️ NO GEMINI_API_KEY FOUND");
        return;
    }

    console.log("\n---------------------------------------------------");
    console.log("🔍 DIAGNOSTIC: Checking available Gemini Models...");
    try {
        const response = await axios.get(
            `https://generativelanguage.googleapis.com/v1beta/models?key=${key}`
        );

        const models = response.data.models || [];

        const chatModels = models.filter(m => m.supportedGenerationMethods.includes("generateContent"));
        const embedModels = models.filter(m => m.supportedGenerationMethods.includes("embedContent"));

        console.log("📋 AVAILABLE CHAT MODELS:");
        console.log(chatModels.map(m => m.name.replace('models/', '')).join('\n'));

        console.log("\n📋 AVAILABLE EMBEDDING MODELS:");
        console.log(embedModels.map(m => m.name.replace('models/', '')).join('\n'));
        console.log("---------------------------------------------------\n");
    } catch (error) {
        console.error("❌ Failed to fetch models:", error.message);
        if (error.response) console.error("Details:", error.response.data);
    }
};
