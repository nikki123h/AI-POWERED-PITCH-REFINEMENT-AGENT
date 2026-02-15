import fs from 'fs';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function listModels() {
    const googleKey = process.env.GOOGLE_AI_API_KEY;
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${googleKey}`);
        const data = await response.json();
        if (data.models) {
            const models = data.models
                .filter(m => m.name.includes("gemini"))
                .map(m => m.name.replace("models/", ""))
                .join("\n");
            fs.writeFileSync('detected-models.txt', models);
            console.log("Saved models to detected-models.txt");
        } else {
            console.log("No models found:", data);
        }
    } catch (e) {
        console.log("Error:", e.message);
    }
}

listModels();
