import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '../.env.local') });

async function testAnthropic() {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    console.log("Testing Anthropic with key starting with:", apiKey ? apiKey.substring(0, 7) : "MISSING");

    if (!apiKey) return;

    try {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json',
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 10,
                messages: [{ role: 'user', content: 'hi' }]
            })
        });

        const data = await response.json();
        if (response.ok) {
            console.log("✅ Anthropic SUCCESS:", data.content[0].text);
        } else {
            console.log("❌ Anthropic FAILED:", data.error ? data.error.message : data);
        }
    } catch (e) {
        console.log("❌ Error calling Anthropic:", e.message);
    }
}

testAnthropic();
