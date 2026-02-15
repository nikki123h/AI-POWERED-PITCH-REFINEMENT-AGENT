# Pista System Explanation

This document explains how the Pista startup pitch evaluation system works, covering audio analysis, text analysis, API keys, scoring, and models.

## 1. Audio Analysis

### How Audio is Processed

**Location**: `src/app/api/transcribe/route.ts`

1. **File Upload & Validation**:
   - User uploads an audio file (supports various audio formats)
   - File is validated for size, type, and format
   - Maximum file size and allowed MIME types are checked

2. **Audio Conversion**:
   - Audio file is converted to `ArrayBuffer`
   - Then encoded to **Base64** format for API transmission

3. **Transcription**:
   - Base64 audio is sent to **Google Gemini AI models** via `makeRotatingGeminiRequest()`
   - Uses Gemini's multimodal capabilities to process audio
   - System instruction: "You are a professional transcriber"
   - Prompt: "Please transcribe this audio accurately. Return only the transcribed text."

4. **Model Rotation**:
   - If one Gemini model fails (quota, busy, timeout), automatically tries the next available model
   - Uses multiple Gemini models as fallback: `gemini-flash-lite-latest`, `gemini-2.5-flash`, `gemini-1.5-flash`, etc.

5. **Result**:
   - Returns transcribed text that can then be evaluated like any text input

---

## 2. Text File Analysis

**Location**: `src/lib/utils/text.ts` and file upload handlers

1. **File Reading**:
   - Text files are read directly from the uploaded file
   - Content is extracted as plain text

2. **Text Normalization**:
   - Function: `normalizeTranscriptText()`
   - Normalizes line breaks (converts `\r\n` to `\n`)
   - Collapses hard wraps within paragraphs
   - Preserves paragraph breaks (double newlines)
   - Removes extra whitespace

3. **Processing**:
   - Text is split into paragraphs using `splitParagraphs()`
   - Each paragraph is trimmed and cleaned
   - Empty paragraphs are filtered out

4. **Result**:
   - Clean, normalized text ready for evaluation

---

## 3. Text Analysis (Evaluation)

**Location**: `src/app/api/evaluate/route.ts`

### Process Flow:

1. **Content Preparation**:
   - Combines pitch text with Q&A answers (if any)
   - Function: `buildFullContent(pitchText, questions)`
   - Format: `pitchText + "\n\n" + Q&A pairs`

2. **Content Validation**:
   - Checks if content exceeds maximum length (8000 characters)
   - Returns error if too long

3. **Evaluation Criteria**:
   The system evaluates **6 criteria** in parallel:
   - Problem-Solution Fit
   - Market Opportunity
   - Business Model
   - Competitive Advantage
   - Team & Execution
   - Traction & Validation

4. **AI Evaluation**:
   - Each criterion is evaluated separately by AI
   - Uses structured prompts with rubrics and scoring rules
   - AI returns JSON with:
     - `score` (1-10)
     - `reasoning` (2-3 sentences)
     - `aspects` (sub-aspects with individual scores and evidence)

5. **Feedback Generation**:
   - After all criteria are scored, generates comprehensive structured feedback
   - Includes:
     - Overall assessment
     - Investment thesis
     - Risk assessment
     - Next steps
     - Competitive position
     - Founders assessment

6. **Fallback Mechanism**:
   - If AI services fail, uses intelligent keyword-based scoring
   - Analyzes text for evidence keywords (validation, traction, team, market, execution)
   - Generates reasonable scores based on content analysis

---

## 4. API Keys Usage

**Location**: `src/lib/utils.ts`, `src/lib/ai/providers/`

### API Keys Required:

1. **GOOGLE_AI_API_KEY** (Google Gemini):
   - **Purpose**: Audio transcription and text evaluation
   - **Used by**: `GeminiProvider`, `makeRotatingGeminiRequest()`
   - **Function**: `getGemini()` initializes GoogleGenerativeAI client
   - **Models**: Multiple Gemini models (flash-lite, flash, etc.)
   - **Rate Limits**: ~20 requests/day per model (hence rotation needed)

2. **GROQ_API_KEY** (Groq):
   - **Purpose**: Primary AI provider for text evaluation
   - **Used by**: `GroqProvider`
   - **Model**: `llama-3.3-70b-versatile`
   - **Rate Limits**: 14,400 requests/day
   - **Endpoint**: `https://api.groq.com/openai/v1/chat/completions`

3. **OPENAI_API_KEY** (OpenAI - Available but not currently used):
   - **Purpose**: Available for future use
   - **Status**: Code exists but not in active provider list

### How API Keys Work:

1. **Environment Variables**:
   - Keys are stored in `.env.local` file
   - Accessed via `process.env.GROQ_API_KEY`, `process.env.GOOGLE_AI_API_KEY`

2. **Provider Pattern**:
   - Each provider (Groq, Gemini) implements `AIProvider` interface
   - `AIService` tries providers in order (Groq first, then Gemini)
   - If one fails, automatically tries the next

3. **Authentication**:
   - Groq: `Authorization: Bearer ${apiKey}` header
   - Gemini: API key passed to GoogleGenerativeAI constructor

4. **Error Handling**:
   - Missing keys throw configuration errors
   - Quota errors trigger model rotation (Gemini) or provider fallback

---

## 5. Score Calculation

**Location**: `src/app/api/evaluate/route.ts`, `src/lib/utils/score.ts`

### Scoring Process:

1. **Individual Criterion Scoring**:
   - Each of 6 criteria receives a score from **1-10**
   - Score is determined by AI based on:
     - Evidence provided in the pitch
     - Rubric anchors (1-2: Raw Idea, 3-4: Concept Only, 5-6: Researched, 7-8: Validated, 9-10: Scalable)
     - Scoring rules (strict, evidence-based, VC-style evaluation)

2. **Overall Score Calculation**:
   ```typescript
   const avgScore = evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length;
   ```
   - **Simple average** of all 6 criterion scores
   - Rounded to 1 decimal place
   - Range: 1.0 to 10.0

3. **Score Tone/Color**:
   - Function: `getScoreTone(score)` in `src/lib/utils/score.ts`
   - **Green**: score >= 8 (Excellent)
   - **Blue**: score >= 6 (Good)
   - **Yellow**: score >= 4 (Fair)
   - **Red**: score < 4 (Poor)
   - **Gray**: No score

4. **Scoring Philosophy**:
   - **Strict VC-style evaluation**
   - Most early-stage pitches score 2-4
   - Score 5+ requires explicit evidence of validation
   - Score 7+ requires metrics or traction
   - Missing information scores <= 3

5. **Fallback Scoring**:
   - If AI fails, uses keyword-based analysis
   - Checks for: validation keywords, traction keywords, team keywords, market keywords, execution keywords
   - Base score: 3, adds points based on evidence found
   - Capped between 2-8

---

## 6. Models Used

**Location**: `src/lib/ai/ai-factory.ts`, `src/lib/gemini-rotation.ts`, `src/lib/constants/eval.ts`

### Primary Model (Groq):

- **Model**: `llama-3.3-70b-versatile`
- **Provider**: Groq
- **Purpose**: Main evaluation engine
- **Speed**: Ultra-fast inference
- **Rate Limit**: 14,400 requests/day
- **Temperature**: 
  - Scoring: 0.3 (more deterministic)
  - Feedback: 0.7 (more creative)

### Backup Models (Gemini):

**Rotation List** (tries in order):
1. `gemini-flash-lite-latest`
2. `gemini-2.5-flash-lite`
3. `gemini-2.5-flash-lite-preview-09-2025`
4. `gemini-robotics-er-1.5-preview`
5. `gemini-2.5-flash`
6. `gemini-flash-latest`
7. `gemini-2.5-flash-preview-09-2025`
8. `gemini-3-flash-preview`
9. `gemini-1.5-flash`
10. `gemini-1.5-flash-8b`

**Purpose**: 
- Audio transcription (multimodal)
- Text evaluation (fallback when Groq fails)
- Rate limit: ~20 requests/day per model (rotation helps bypass)

### Model Selection Strategy:

1. **Primary**: Groq (fastest, highest quota)
2. **Fallback**: Gemini (rotates through 10 models to avoid quota limits)
3. **Timeout Handling**: 30s per request, 55s total timeout
4. **Retry Logic**: Exponential backoff for quota/busy errors

---

## 7. Pitch Detection (Clarification)

**Important Note**: "Pitch" in this project refers to a **startup pitch** (business presentation), NOT audio pitch (high/low frequency).

### What "Pitch" Means:

- A **startup pitch** is a business presentation describing:
  - Problem being solved
  - Solution offered
  - Market opportunity
  - Business model
  - Team
  - Traction/validation

### There is NO Audio Pitch Detection:

- The system does **NOT** analyze audio frequency, pitch (Hz), or voice characteristics
- It only transcribes audio to text, then evaluates the **content** of the pitch
- No analysis of whether voice is "low pitch" or "high pitch"

### If You Meant "Low/High Quality Pitch":

The system evaluates pitch **quality** through:
- **Score-based**: Low score (1-4) = low quality, High score (7-10) = high quality
- **Evidence-based**: Checks for validation, traction, team experience, market research
- **Structured feedback**: Provides detailed assessment of strengths and weaknesses

---

## Summary Flow Diagram

```
User Input (Audio/Text File/Direct Text)
    ↓
[Audio] → Transcription (Gemini) → Text
[Text File] → Read & Normalize → Text
[Direct Text] → Use as-is
    ↓
Combine with Q&A (if any)
    ↓
Evaluate 6 Criteria (Parallel, using Groq/Gemini)
    ↓
Calculate Average Score
    ↓
Generate Structured Feedback
    ↓
Return: Scores + Feedback + Metadata
```

---

## Key Files Reference

- **Audio Transcription**: `src/app/api/transcribe/route.ts`
- **Text Evaluation**: `src/app/api/evaluate/route.ts`
- **AI Service**: `src/lib/ai/ai-service.ts`
- **AI Factory**: `src/lib/ai/ai-factory.ts`
- **Gemini Rotation**: `src/lib/gemini-rotation.ts`
- **Score Utils**: `src/lib/utils/score.ts`
- **Text Utils**: `src/lib/utils/text.ts`
- **Fallback Scoring**: `src/lib/ai/fallback-scoring.ts`
- **Evaluation Constants**: `src/lib/constants/eval.ts`
- **Providers**: `src/lib/ai/providers/` (groq, gemini, etc.)


