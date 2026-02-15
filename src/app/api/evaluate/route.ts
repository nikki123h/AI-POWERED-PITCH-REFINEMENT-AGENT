import { NextRequest, NextResponse } from "next/server";
import { GeminiConfigError } from "@/lib/utils";
import { withAuth, AuthenticatedRequest } from "@/lib/auth/api-auth";
import { withRateLimit, evaluationRateLimiter } from "@/lib/rate-limit/rate-limiter";
import { z } from "zod";
import {
  StructuredEvaluationData,
  StructuredEvaluation,
  StructuredFeedback
} from "@/lib/types/evaluation";
import { parseStructuredEvaluationResponse } from '@/lib/eval/parse'
import {
  PROMPT_VERSION,
  POLICY_VERSION,
  CONTENT_LIMITS,
  SCORING_TEMPERATURE,
  FEEDBACK_TEMPERATURE,
  RUBRIC_ANCHORS,
  SCORING_RULES,
  SCORING_SYSTEM_PROMPT,
} from "@/lib/constants/eval";
import { getAIService } from "@/lib/ai/ai-factory";
import { generateIntelligentFallbackScore, generateFallbackQuestions } from "@/lib/ai/fallback-scoring";

// export const runtime = "edge";
export const maxDuration = 60;

const RequestSchema = z.object({
  pitchText: z.string().min(1),
  questions: z.array(z.object({
    text: z.string(),
    answer: z.string()
  })).optional().default([])
});

// Helper to build full content from pitch + Q&A
function buildFullContent(pitchText: string, questions: Array<{ text: string; answer: string }>) {
  const qaText = questions
    .map(q => `Q: ${q.text}\nA: ${q.answer}`)
    .join('\n\n');
  return qaText ? `${pitchText}\n\n${qaText}` : pitchText;
}

async function evaluateCriterion(
  criterion: string,
  fullContent: string,
  initialModelIndex: number,
  totalTimeoutMs: number
): Promise<{ score: number; reasoning: string; aspects: Array<{ aspect: string; score: number; evidence: string }> }> {
  const prompt = `${SCORING_SYSTEM_PROMPT}

You are evaluating a startup pitch on the criterion: "${criterion}".

PITCH CONTENT:
${fullContent}

EVALUATION RUBRIC FOR "${criterion}":
${RUBRIC_ANCHORS[criterion as keyof typeof RUBRIC_ANCHORS] || "Evaluate based on evidence, clarity, and feasibility."}

SCORING RULES:
${SCORING_RULES.join('\n')}

Provide your evaluation in this EXACT JSON format:
{
  "score": <number 1-10>,
  "reasoning": "<2-3 sentences explaining the score>",
  "aspects": [
    {
      "aspect": "<specific sub-aspect evaluated>",
      "score": <number 1-10>,
      "evidence": "<specific evidence from pitch>"
    }
  ]
}`;

  try {
    const aiService = getAIService();
    const response = await aiService.request(prompt, {
      temperature: SCORING_TEMPERATURE,
      systemInstruction: SCORING_SYSTEM_PROMPT,
      initialModelIndex,
      totalTimeoutMs
    });

    const parsed = JSON.parse(response.text);
    return {
      score: Number(parsed.score) || 5,
      reasoning: parsed.reasoning || "",
      aspects: Array.isArray(parsed.aspects) ? parsed.aspects.map((a: any) => ({
        aspect: a.aspect || "",
        score: Number(a.score) || 5,
        evidence: a.evidence || ""
      })) : []
    };
  } catch (error: any) {
    console.error(`[Criterion ${criterion}] Evaluation failed:`, error.message);
    // Use intelligent fallback scoring
    const intelligentScore = generateIntelligentFallbackScore(fullContent, []);
    return {
      score: intelligentScore,
      reasoning: `Automated analysis based on content keywords and structure (Score: ${intelligentScore}/10)`,
      aspects: [{
        aspect: "Content Analysis",
        score: intelligentScore,
        evidence: "Keyword-based evaluation due to AI service unavailability"
      }]
    };
  }
}

async function generateStructuredFeedback(
  fullContent: string,
  totalTimeoutMs: number
): Promise<{ feedback: StructuredFeedback; modelName: string }> {
  const prompt = `${SCORING_SYSTEM_PROMPT}

Analyze this startup pitch and provide brutally honest, evidence-based feedback.

PITCH CONTENT:
${fullContent}

Provide your feedback in this EXACT JSON format:
{
  "overallAssessment": {
    "summary": "<2-3 sentences>",
    "keyHighlights": ["<highlight 1>", "<highlight 2>"],
    "primaryConcerns": ["<concern 1>", "<concern 2>"]
  },
  "investmentThesis": {
    "viability": "<Strong|Moderate|Weak>",
    "reasoning": "<why>",
    "potentialReturns": "<assessment>"
  },
  "riskAssessment": {
    "majorRisks": [
      {
        "risk": "<risk description>",
        "severity": "<High|Medium|Low>",
        "mitigation": "<how to address>"
      }
    ],
    "riskScore": <number 1-10>
  },
  "nextSteps": {
    "immediateActions": ["<action 1>", "<action 2>"],
    "longTermRecommendations": ["<recommendation 1>"],
    "followUpQuestions": ["<question 1>", "<question 2>"]
  },
  "competitivePosition": {
    "strengths": ["<strength 1>"],
    "weaknesses": ["<weakness 1>"],
    "marketOpportunity": "<assessment>"
  },
  "foundersAssessment": {
    "teamStrengths": ["<strength 1>"],
    "experienceGaps": ["<gap 1>"],
    "executionCapability": "<Excellent|Good|Fair|Poor>"
  }
}`;

  try {
    const aiService = getAIService();
    const response = await aiService.request(prompt, {
      temperature: FEEDBACK_TEMPERATURE,
      systemInstruction: SCORING_SYSTEM_PROMPT,
      totalTimeoutMs
    });

    const rawData = JSON.parse(response.text);
    const modelName = response.modelName;

    function mapToLiteral<T extends string>(value: any, allowed: readonly T[], fallback: T): T {
      return allowed.includes(value as T) ? (value as T) : fallback;
    }

    const feedback: StructuredFeedback = {
      overallAssessment: {
        summary: rawData.overallAssessment?.summary || "",
        keyHighlights: Array.isArray(rawData.overallAssessment?.keyHighlights) ? rawData.overallAssessment.keyHighlights : [],
        primaryConcerns: Array.isArray(rawData.overallAssessment?.primaryConcerns) ? rawData.overallAssessment.primaryConcerns : []
      },
      investmentThesis: {
        viability: mapToLiteral(rawData.investmentThesis?.viability, ["Strong", "Moderate", "Weak"] as const, "Moderate"),
        reasoning: rawData.investmentThesis?.reasoning || "",
        potentialReturns: rawData.investmentThesis?.potentialReturns || ""
      },
      riskAssessment: {
        majorRisks: Array.isArray(rawData.riskAssessment?.majorRisks) ? rawData.riskAssessment.majorRisks.map((r: any) => ({
          risk: r.risk || "",
          severity: mapToLiteral(r.severity, ["High", "Medium", "Low"] as const, "Medium"),
          mitigation: r.mitigation || ""
        })) : [],
        riskScore: Number(rawData.riskAssessment?.riskScore) || 5
      },
      nextSteps: {
        immediateActions: Array.isArray(rawData.nextSteps?.immediateActions) ? rawData.nextSteps.immediateActions : [],
        longTermRecommendations: Array.isArray(rawData.nextSteps?.longTermRecommendations) ? rawData.nextSteps.longTermRecommendations : [],
        followUpQuestions: Array.isArray(rawData.nextSteps?.followUpQuestions) ? rawData.nextSteps.followUpQuestions : []
      },
      competitivePosition: {
        strengths: Array.isArray(rawData.competitivePosition?.strengths) ? rawData.competitivePosition.strengths : [],
        weaknesses: Array.isArray(rawData.competitivePosition?.weaknesses) ? rawData.competitivePosition.weaknesses : [],
        marketOpportunity: rawData.competitivePosition?.marketOpportunity || ""
      },
      foundersAssessment: {
        teamStrengths: Array.isArray(rawData.foundersAssessment?.teamStrengths) ? rawData.foundersAssessment.teamStrengths : [],
        experienceGaps: Array.isArray(rawData.foundersAssessment?.experienceGaps) ? rawData.foundersAssessment.experienceGaps : [],
        executionCapability: mapToLiteral(rawData.foundersAssessment?.executionCapability, ["Excellent", "Good", "Fair", "Poor"] as const, "Good")
      }
    };

    return { feedback, modelName };
  } catch (error) {
    console.log("[Fallback] Using intelligent keyword-based evaluation");
    const intelligentScore = generateIntelligentFallbackScore(fullContent, []);

    return {
      feedback: {
        overallAssessment: {
          summary: `This pitch shows ${intelligentScore >= 6 ? 'good' : intelligentScore >= 4 ? 'moderate' : 'early-stage'} development (Score: ${intelligentScore}/10). ${intelligentScore >= 6 ? 'Evidence of validation and traction detected.' : intelligentScore >= 4 ? 'Some validation indicators present, but more evidence needed.' : 'Concept requires significant validation and development.'}`,
          keyHighlights: [
            intelligentScore >= 5 ? "Clear problem identification" : "Problem statement needs refinement",
            intelligentScore >= 6 ? "Evidence of market validation" : "Market validation in progress"
          ],
          primaryConcerns: generateFallbackQuestions(fullContent).map(q => q.replace('?', ''))
        },
        investmentThesis: {
          viability: intelligentScore >= 6 ? "Moderate" : "Weak",
          reasoning: intelligentScore >= 6 ? "Shows promise with some validation" : "Requires more evidence and traction",
          potentialReturns: intelligentScore >= 6 ? "Moderate potential" : "High risk, early stage"
        },
        riskAssessment: {
          majorRisks: [
            { risk: "Market validation incomplete", severity: "High", mitigation: "Conduct customer interviews" },
            { risk: "Traction metrics unclear", severity: "Medium", mitigation: "Define and track KPIs" }
          ],
          riskScore: 10 - intelligentScore
        },
        nextSteps: {
          immediateActions: [
            intelligentScore < 5 ? "Validate problem-solution fit with 20+ customer interviews" : "Scale user acquisition",
            "Build MVP or prototype if not done",
            "Document key metrics and traction"
          ],
          longTermRecommendations: [
            "Establish clear unit economics",
            "Build defensible competitive moat",
            "Assemble experienced founding team"
          ],
          followUpQuestions: generateFallbackQuestions(fullContent)
        },
        competitivePosition: {
          strengths: [intelligentScore >= 5 ? "Clear value proposition" : "Concept has potential"],
          weaknesses: ["Needs more market validation", "Traction metrics unclear"],
          marketOpportunity: intelligentScore >= 5 ? "Moderate opportunity identified" : "Market opportunity needs validation"
        },
        foundersAssessment: {
          teamStrengths: ["Engaged in evaluation process"],
          experienceGaps: ["Team background needs more detail"],
          executionCapability: intelligentScore >= 5 ? "Good" : "Fair"
        }
      },
      modelName: "intelligent-fallback"
    };
  }
}

async function handleEvaluate(req: AuthenticatedRequest): Promise<NextResponse> {
  const startTime = Date.now();
  const serverDeadlineMs = (maxDuration - 5) * 1000;

  try {
    const body = await req.json();
    const { pitchText, questions } = RequestSchema.parse(body);

    console.log(`[Evaluate] Starting evaluation for user ${req.userId}`);

    const fullContent = buildFullContent(pitchText, questions);

    if (fullContent.length > CONTENT_LIMITS.maxTotalChars) {
      return NextResponse.json(
        { error: `Content exceeds maximum length of ${CONTENT_LIMITS.maxTotalChars} characters` },
        { status: 400 }
      );
    }

    const criteria = [
      "Problem-Solution Fit",
      "Market Opportunity",
      "Business Model",
      "Competitive Advantage",
      "Team & Execution",
      "Traction & Validation"
    ];

    const elapsedMs = Date.now() - startTime;
    const remainingMs = serverDeadlineMs - elapsedMs;
    const perCriterionTimeout = Math.floor(remainingMs / (criteria.length + 1));

    console.log(`[Evaluate] Evaluating ${criteria.length} criteria in parallel`);

    const evaluationPromises = criteria.map((criterion, index) =>
      evaluateCriterion(criterion, fullContent, index, perCriterionTimeout)
    );

    const evaluationResults = await Promise.all(evaluationPromises);

    const evaluations: StructuredEvaluation[] = criteria.map((criterion, index) => ({
      criterion,
      ...evaluationResults[index]
    }));

    const avgScore = evaluations.reduce((sum, e) => sum + e.score, 0) / evaluations.length;

    const elapsedAfterCriteria = Date.now() - startTime;
    const remainingForFeedback = serverDeadlineMs - elapsedAfterCriteria;

    const { feedback, modelName } = await generateStructuredFeedback(fullContent, remainingForFeedback);

    const result: StructuredEvaluationData = {
      evaluations,
      overallScore: Number(avgScore.toFixed(1)),
      feedback,
      metadata: {
        promptVersion: PROMPT_VERSION,
        policyVersion: POLICY_VERSION,
        modelName,
        timestamp: new Date().toISOString()
      }
    };

    console.log(`[Evaluate] Completed in ${Date.now() - startTime}ms`);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[Evaluate] Error:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid request data", details: error.errors },
        { status: 400 }
      );
    }

    if (error instanceof GeminiConfigError) {
      return NextResponse.json(
        { error: "AI service configuration error" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Evaluation failed", message: error.message },
      { status: 500 }
    );
  }
}

export const POST = withRateLimit(
  evaluationRateLimiter,
  withAuth(handleEvaluate)
);
