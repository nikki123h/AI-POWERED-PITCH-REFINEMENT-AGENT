import { GoogleGenerativeAI, Part } from "@google/generative-ai";
import { getGemini } from "./utils";
import { backOff } from "exponential-backoff";
import { debugLog } from "./debug-logger";

// Confirmed working models for the current API key based on deep-quota-scan
export const SAFE_MODELS = [
    "gemini-flash-lite-latest",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash-lite-preview-09-2025",
    "gemini-robotics-er-1.5-preview",
    "gemini-2.5-flash",
    "gemini-flash-latest",
    "gemini-2.5-flash-preview-09-2025",
    "gemini-3-flash-preview",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
];

export interface GeminiRequestOptions {
    temperature?: number;
    systemInstruction?: string;
    maxRetriesPerModel?: number;
    initialModelIndex?: number;
    totalTimeoutMs?: number;
}

/**
 * Executes a Gemini request with automatic model rotation on quota or busy errors.
 */
export async function makeRotatingGeminiRequest(
    input: string | Part[],
    options: GeminiRequestOptions = {}
): Promise<{ text: string; modelName: string }> {
    const {
        temperature = 0.2,
        systemInstruction,
        maxRetriesPerModel = 1,
        initialModelIndex = 0,
        totalTimeoutMs = 55000
    } = options;

    const startTime = Date.now();
    const genAI = getGemini();

    // Try models starting from the initial index, then wrapping around
    for (let i = 0; i < SAFE_MODELS.length; i++) {
        const elapsed = Date.now() - startTime;
        if (elapsed >= totalTimeoutMs) {
            debugLog(`[AI-Rotation] Total timeout of ${totalTimeoutMs}ms reached. Aborting.`);
            throw new Error("Evaluation timed out. The AI is currently experiencing high latency. Please try again in a moment.");
        }

        const modelIndex = (initialModelIndex + i) % SAFE_MODELS.length;
        const modelName = SAFE_MODELS[modelIndex];
        debugLog(`[AI-Rotation] Attempting with model: ${modelName} (Attempt ${i + 1}/${SAFE_MODELS.length}, Elapsed: ${elapsed}ms)`);

        const model = genAI.getGenerativeModel({
            model: modelName,
            systemInstruction: systemInstruction,
        });

        try {
            const parts: Part[] = typeof input === 'string' ? [{ text: input }] : input;

            // Individual request timeout
            const timeoutMs = 30000;
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

            const result = await backOff(
                async () => {
                    const content = await model.generateContent(
                        {
                            contents: [{ role: "user", parts }],
                            generationConfig: {
                                temperature,
                            },
                        },
                        { signal: controller.signal }
                    );
                    clearTimeout(timeoutId);
                    return content.response.text();
                },
                {
                    numOfAttempts: maxRetriesPerModel + 1,
                    maxDelay: 5000,
                    startingDelay: 1000,
                    retry: (error: any) => {
                        const msg = error?.message || "";
                        debugLog(`[AI-Rotation] Retry check for ${modelName}: ${msg}`);
                        return msg.includes("429") || msg.includes("quota") || msg.includes("busy") || msg.includes("timeout") || error.name === 'AbortError';
                    },
                }
            );

            debugLog(`[AI-Rotation] Success with: ${modelName}`);
            return { text: result, modelName };
        } catch (error: any) {
            const msg = error?.message || "";
            const isQuotaError = msg.includes("429") || msg.includes("quota") || msg.includes("busy");
            const isNotFoundError = msg.includes("404");
            const isTimeoutError = msg.includes("timeout") || error.name === 'AbortError';

            if (isQuotaError || isNotFoundError || isTimeoutError) {
                debugLog(`[AI-Rotation] Model ${modelName} failed (${isQuotaError ? "Quota/Busy" : isTimeoutError ? "Timeout" : "Not Found"}), rotating...`);
                continue;
            }

            debugLog(`[AI-Rotation] Model ${modelName} failed with critical error: ${msg}`);
            throw error;
        }
    }

    throw new Error(
        "AI evaluation reached daily capacity across all available Gemini models. Please try again later."
    );
}
