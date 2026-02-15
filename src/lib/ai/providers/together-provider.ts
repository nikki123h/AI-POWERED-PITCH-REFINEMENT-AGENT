import { AIProvider, AIRequestOptions, AIResponse } from "../ai-service";

export class TogetherProvider implements AIProvider {
    name = "together" as const;

    async request(prompt: string, options: AIRequestOptions): Promise<AIResponse> {
        const apiKey = process.env.TOGETHER_API_KEY;
        if (!apiKey) {
            throw new Error("Together AI API key is not configured.");
        }

        const {
            temperature = 0.3,
            systemInstruction,
            model = "meta-llama/Meta-Llama-3.1-70B-Instruct-Turbo", // Fast and high-quality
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
            const response = await fetch("https://api.together.xyz/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    model,
                    messages,
                    temperature,
                    max_tokens: 4096,
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const error = await response.json().catch(() => ({}));
                throw new Error(`Together AI error: ${error.error?.message || response.statusText}`);
            }

            const data = await response.json();
            return {
                text: data.choices[0].message.content || "",
                modelName: model,
                provider: "together",
            };
        } catch (error: any) {
            if (error.name === 'AbortError') {
                throw new Error("Together AI request timed out");
            }
            throw error;
        }
    }
}
