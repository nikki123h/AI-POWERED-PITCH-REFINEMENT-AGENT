import { GoogleGenerativeAI } from "@google/generative-ai";
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function verify() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;
    const anthropicKey = process.env.ANTHROPIC_API_KEY;

    console.log("--- Testing Gemini 1.5 Flash ---");
    const genAI = new GoogleGenerativeAI(googleKey);
    const geminiModels = ["gemini-1.5-flash", "gemini-1.5-flash-8b", "gemini-1.5-pro"];
    for (const m of geminiModels) {
        try {
            const model = genAI.getGenerativeModel({ model: m });
            const result = await model.generateContent("hi");
            console.log(`✅ ${m}: SUCCESS`);
        } catch (e) {
            console.log(`❌ ${m}: FAILED - ${e.message}`);
        }
    }

    console.log("\n--- Testing Anthropic ---");
    if (!anthropicKey) {
        console.log("Skipping Anthropic: ANTHROPIC_API_KEY not set");
    } else {
        try {
            const anthropic = new Anthropic({ apiKey: anthropicKey });
            const msg = await anthropic.messages.create({
                model: "claude-3-5-sonnet-20240620",
                max_tokens: 5,
                messages: [{ role: "user", content: "hi" }],
            });
            console.log(`✅ Anthropic: SUCCESS`);
        } catch (e) {
            console.log(`❌ Anthropic: FAILED - ${e.message}`);
        }
    }
}

verify();
