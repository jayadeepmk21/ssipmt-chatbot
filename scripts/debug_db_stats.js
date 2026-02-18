import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: '../.env' }); // Reaching root .env

async function checkDbStats() {
    try {
        const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/ssipmt_chatbot";
        console.log(`🔌 Connecting to: ${uri}`);

        await mongoose.connect(uri);
        console.log("✅ Connected.");

        // Get Database Stats
        const stats = await mongoose.connection.db.stats();

        const sizeMB = (stats.storageSize / (1024 * 1024)).toFixed(2);
        const dataSizeMB = (stats.dataSize / (1024 * 1024)).toFixed(2);

        console.log("\n📊 Database Storage Stats:");
        console.log(`   Database Name: ${stats.db}`);
        console.log(`   Collections:   ${stats.collections}`);
        console.log(`   Objects (Docs):${stats.objects}`);
        console.log(`   Data Size:     ${dataSizeMB} MB  (Actual Data)`);
        console.log(`   Storage Size:  ${sizeMB} MB      (Disk Space Used)`);

        if (stats.storageSize > 1024 * 1024 * 500) { // 500MB warning
            console.warn("\n⚠️  WARNING: Database is growing large (>500MB).");
        } else {
            console.log("\n✅ Database size is normal.");
        }

        process.exit(0);
    } catch (err) {
        console.error("Error:", err);
        process.exit(1);
    }
}

checkDbStats();
