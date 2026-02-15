export interface AIRequestOptions {
    temperature?: number;
    systemInstruction?: string;
    totalTimeoutMs?: number;
    model?: string;
    initialModelIndex?: number;
}

export interface AIResponse {
    text: string;
    modelName: string;
    provider: "gemini" | "openai" | "anthropic" | "groq" | "together";
}

export interface AIProvider {
    name: "gemini" | "openai" | "anthropic" | "groq" | "together";
    request(prompt: string, options: AIRequestOptions): Promise<AIResponse>;
}

export class AIService {
    private providers: AIProvider[] = [];

    constructor(providers: AIProvider[]) {
        this.providers = providers;
    }

    async request(prompt: string, options: AIRequestOptions = {}): Promise<AIResponse> {
        const errors: string[] = [];

        for (let i = 0; i < this.providers.length; i++) {
            const provider = this.providers[i];
            try {
                console.log(`[AIService] Attempting provider ${i + 1}/${this.providers.length}: ${provider.name}`);
                const result = await provider.request(prompt, options);
                console.log(`[AIService] SUCCESS with provider: ${provider.name} (model: ${result.modelName})`);
                return result;
            } catch (error: any) {
                const errorMsg = error?.message || String(error);
                console.error(`[AIService] Provider ${provider.name} failed: ${errorMsg}`);
                errors.push(`${provider.name}: ${errorMsg}`);
                // Continue to next provider
            }
        }

        // All providers failed
        const failureMessage = `All AI providers exhausted. Errors: ${errors.join("; ")}`;
        console.error(`[AIService] ${failureMessage}`);
        throw new Error(failureMessage);
    }
}
