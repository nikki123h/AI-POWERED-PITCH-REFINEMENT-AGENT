import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function verify() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;

    console.log("--- Testing Gemini ---");
    const genAI = new GoogleGenerativeAI(googleKey);
    const geminiModels = ["gemini-1.5-flash", "gemini-1.5-flash-8b", "gemini-flash-latest"];
    for (const m of geminiModels) {
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const result = await model.generateContent("hi");
            console.log(`✅ ${m}: SUCCESS`);
        } catch (e) {
            console.log(`❌ ${m}: FAILED - ${e.message}`);
        }
    }
}

verify();
