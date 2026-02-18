
import axios from 'axios';

const PORT = process.env.PORT || 5000;
const API_URL = `http://localhost:${PORT}/api/chat`;

const question = process.argv[2];

if (!question) {
    console.error("❌ Please provide a question in quotes.");
    console.error('Usage: node scripts/ask_bot.js "What is in the notice?"');
    process.exit(1);
}

const ask = async () => {
    try {
        console.log(`\n💬 Asking Bot: "${question}"...`);
        const response = await axios.post(API_URL, { userMessage: question });

        console.log("\n🤖 Bot Answer:");
        console.log("------------------------------------------------");
        console.log(response.data.answer);
        console.log("------------------------------------------------");

        if (response.data.sources && response.data.sources.length > 0) {
            console.log("\n📚 Sources Used:");
            response.data.sources.forEach(src => {
                console.log(`- [${src.category}] ${src.title} (Score: ${src.score.toFixed(4)})`);
            });
        }
    } catch (error) {
        if (error.code === 'ECONNREFUSED') {
            console.error("\n❌ Error: Server is not running!");
            console.error("👉 Run 'npm run dev' in another terminal first.");
        } else {
            console.error("\n❌ Error:", error.response ? error.response.data : error.message);
        }
    }
};

ask();
