import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function verify() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;
    const genAI = new GoogleGenerativeAI(googleKey);

    const models = [
        "gemini-1.5-flash-8b",
        "gemini-1.5-flash",
        "gemini-1.5-pro",
        "gemini-1.0-pro"
    ];

    for (const m of models) {
        console.log(`--- Testing ${m} ---`);
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const result = await model.generateContent("hi");
            console.log(`✅ ${m}: SUCCESS - `, (await result.response).text().trim());
        } catch (e) {
            console.log(`❌ ${m}: FAILED - ${e.message}`);
        }
    }
}

verify();
