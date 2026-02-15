import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function listModels() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;
    const genAI = new GoogleGenerativeAI(googleKey);

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${googleKey}`);
        const data = await response.json();
        if (data.models) {
            console.log("AVAILABLE MODELS:");
            data.models.forEach(m => {
                if (m.name.includes("gemini")) {
                    console.log(m.name);
                }
            });
        } else {
            console.log("No models found or error:", data);
        }
    } catch (e) {
        console.log("Error listing models:", e.message);
    }
}

listModels();
