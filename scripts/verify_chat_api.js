import axios from 'axios';

const API_URL = 'http://localhost:5001/api/chat';

async function testChat() {
    console.log("🧪 Testing Chat API...");
    try {
        const response = await axios.post(API_URL, {
            userMessage: "Hello, tell me about the college."
        });

        if (response.status === 200 && response.data.answer) {
            console.log("✅ Chat API working!");
            console.log("🤖 AI Response:", response.data.answer);
            console.log("📄 Sources:", response.data.sources ? response.data.sources.length : 0);
        } else {
            console.error("⚠️ Unexpected response:", response.status, response.data);
        }
    } catch (error) {
        if (error.response) {
            console.error(`❌ API Error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
        } else {
            console.error("❌ Network Error:", error.message);
        }
    }
}

testChat();
