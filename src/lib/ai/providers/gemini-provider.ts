import { makeRotatingGeminiRequest } from "../../gemini-rotation";
import { AIProvider, AIRequestOptions, AIResponse } from "../ai-service";

export class GeminiProvider implements AIProvider {
    name = "gemini" as const;

    async request(prompt: string, options: AIRequestOptions): Promise<AIResponse> {
        const { text, modelName } = await makeRotatingGeminiRequest(prompt, {
            temperature: options.temperature,
            systemInstruction: options.systemInstruction,
            totalTimeoutMs: options.totalTimeoutMs,
            initialModelIndex: options.initialModelIndex,
        });

        return {
            text,
            modelName,
            provider: "gemini",
        };
    }
}
