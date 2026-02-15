import OpenAI from "openai";
import { getOpenAI } from "../../utils";
import { AIProvider, AIRequestOptions, AIResponse } from "../ai-service";

export class OpenAIProvider implements AIProvider {
    name = "openai" as const;
    private client: OpenAI;

    constructor() {
        this.client = getOpenAI();
    }

    async request(prompt: string, options: AIRequestOptions): Promise<AIResponse> {
        const {
            temperature = 0.3,
            systemInstruction,
            model = "gpt-4o-mini", // Use mini as default for speed/cost
            totalTimeoutMs = 30000
        } = options;

        const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [];

        if (systemInstruction) {
            messages.push({ role: "system", content: systemInstruction });
        }

        messages.push({ role: "user", content: prompt });

        const response = await this.client.chat.completions.create({
            model,
            messages,
            temperature,
        }, {
            timeout: totalTimeoutMs
        });

        return {
            text: response.choices[0].message.content || "",
            modelName: model,
            provider: "openai",
        };
    }
}
