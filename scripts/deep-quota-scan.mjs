import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function scanQuota() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;
    const genAI = new GoogleGenerativeAI(googleKey);

    const modelsRaw = fs.readFileSync('detected-models.txt', 'utf8');
    const models = modelsRaw.split('\n').filter(m => m.trim().length > 0);

    console.log(`Starting scan for ${models.length} models...\n`);

    for (const m of models) {
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const result = await model.generateContent("hi");
            console.log(`✅ ${m}: SUCCESS`);
        } catch (e) {
            const msg = e.message || "";
            if (msg.includes("429")) {
                const limitMatch = msg.match(/limit: (\d+)/);
                const limit = limitMatch ? limitMatch[1] : "unknown";
                console.log(`⚠️ ${m}: QUOTA - Limit: ${limit}`);
            } else if (msg.includes("404")) {
                console.log(`❌ ${m}: 404 NOT FOUND`);
            } else {
                console.log(`❌ ${m}: ERROR - ${msg.substring(0, 50)}...`);
            }
        }
    }
}

scanQuota();
