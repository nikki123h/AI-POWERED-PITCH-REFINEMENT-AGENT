import { AIProvider, AIRequestOptions, AIResponse } from "../ai-service";

export class GroqProvider implements AIProvider {
    name = "groq" as const;

    async request(prompt: string, options: AIRequestOptions): Promise<AIResponse> {
        const apiKey = process.env.GROQ_API_KEY;
        if (!apiKey) {
            throw new Error("Groq API key is not configured.");
        }

        const {
            temperature = 0.3,
            systemInstruction,
            model = "llama-3.3-70b-versatile", // Updated to current model
            totalTimeoutMs = 30000
        } = options;

        const messages: Array<{ role: string; content: string }> = [];

        if (systemInstruction) {
            messages.push({ role: "system", content: systemInstruction });
        }

        messages.push({ role: "user", content: prompt });

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), totalTimeoutMs);

        try {
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model,
                    messages,
                    temperature,
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const error = await response.json().catch(() => ({}));
                throw new Error(`Groq API error: ${error.error?.message || response.statusText}`);
            }

            const data = await response.json();
            return {
                text: data.choices[0].message.content || "",
                modelName: model,
                provider: "groq",
            };
        } catch (error: any) {
            if (error.name === 'AbortError') {
                throw new Error("Groq request timed out");
            }
            throw error;
        }
    }
}
