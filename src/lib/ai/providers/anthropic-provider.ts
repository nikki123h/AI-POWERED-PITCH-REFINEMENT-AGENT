import { AIProvider, AIRequestOptions, AIResponse } from "../ai-service";

export class AnthropicProvider implements AIProvider {
    name = "anthropic" as const;

    async request(prompt: string, options: AIRequestOptions): Promise<AIResponse> {
        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey) {
            throw new Error("Anthropic API key is not configured.");
        }

        const {
            temperature = 0.3,
            systemInstruction,
            model = "claude-3-5-sonnet-20240620",
            totalTimeoutMs = 30000
        } = options;

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), totalTimeoutMs);

        try {
            const response = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: {
                    "x-api-key": apiKey,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                body: JSON.stringify({
                    model,
                    max_tokens: 4096,
                    system: systemInstruction,
                    messages: [{ role: "user", content: prompt }],
                    temperature,
                }),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const error = await response.json();
                throw new Error(`Anthropic API error: ${error.error?.message || response.statusText}`);
            }

            const data = await response.json();
            return {
                text: data.content[0].text || "",
                modelName: model,
                provider: "anthropic",
            };
        } catch (error: any) {
            if (error.name === 'AbortError') {
                throw new Error("Anthropic request timed out");
            }
            throw error;
        }
    }
}
