import { SAFE_MODELS } from "../gemini-rotation";

export const MODEL_VERSION = "gemini-flash-lite-latest";
export const PROMPT_VERSION = "criteria-v1.3"; // strict evidence gating
export const POLICY_VERSION = "scoring-policy-v3"; // brutally honest VC mode

// Model and generation configuration
// Rotating through many models to bypass the strict 20-request-per-day limit per model
export const FALLBACK_MODELS = SAFE_MODELS;
export const MODEL_NAME = FALLBACK_MODELS[0];
export const SCORING_TEMPERATURE = 0.3; // Slightly higher for more nuanced differentiation
export const FEEDBACK_TEMPERATURE = 0.7; // more creative for feedback

// Content limits used for prompt truncation
export const CONTENT_LIMITS = {
  evaluateChars: 8000,
  answersChars: 6000,
  questionsChars: 4000,
} as const;

// Prompt rubric and scoring rules (kept here for easy maintenance)
export const RUBRIC_ANCHORS = `Rubric anchors (be brutally honest):
1-2: Raw Idea - Missing core details, unclear problem, or unrealistic solution.
3-4: Concept Only - A logical idea but with ZERO validation, data, or evidence.
5-6: Researched/Vetted - Documented market research, expert team, or a low-fi prototype with user feedback.
7-8: Validated - Working MVP with early traction (users, revenue) and clear unit economics.
9-10: Scalable - Proven market-fit, defensible moat, and ready for rapid expansion.`;

export const SCORING_RULES = `Scoring rules:
- Be a CRITICAL VC. Most early-stage pitches should score between 2 and 4.
- Do not award a 5 or higher unless there is EXPLICIT evidence of validation (data, feedback, prototype).
- Evaluate ONLY what is provided; never assume or "fill in the blanks" for the user.
- A higher score (7+) MUST be justified by metrics or traction.
- If an aspect is not mentioned, it must score <= 3.
- Ensure the rationale explains why a higher score was NOT given.`;

export const SCORING_SYSTEM_PROMPT =
  "You are a top-tier Venture Capitalist known for being extremely picky and data-driven. Your goal is to separate high-potential validated businesses from mere ideas. Score strictly based on evidence provided.";
