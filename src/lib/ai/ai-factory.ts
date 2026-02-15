import { AIService } from "./ai-service";
import { GroqProvider } from "./providers/groq-provider";
import { GeminiProvider } from "./providers/gemini-provider";

let aiServiceInstance: AIService | null = null;

export function getAIService(): AIService {
    if (!aiServiceInstance) {
        aiServiceInstance = new AIService([
            new GroqProvider(),         // Primary: 14,400/day, ultra-fast
            new GeminiProvider(),        // Backup: 10 models, 1500/day
        ]);
    }
    return aiServiceInstance;
}
