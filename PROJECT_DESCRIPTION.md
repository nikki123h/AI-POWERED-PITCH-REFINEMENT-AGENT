# Pista - Project Description

## Overview

**Pista** is an AI-powered startup pitch evaluation platform that provides entrepreneurs and founders with instant, comprehensive feedback on their business pitches. The system analyzes pitch content across multiple dimensions, offering structured scoring, detailed feedback, and actionable recommendations using advanced AI models.

## What It Does

Pista evaluates startup pitches submitted in three formats:
- **Direct Text Input**: Type or paste your pitch directly
- **Text File Upload**: Upload a document containing your pitch
- **Audio Recording**: Record or upload audio that gets automatically transcribed

The platform evaluates pitches across **6 key criteria**:
1. **Problem-Solution Fit** - How well the solution addresses the identified problem
2. **Market Opportunity** - Size and viability of the target market
3. **Business Model** - Revenue generation and monetization strategy
4. **Competitive Advantage** - Unique value proposition and defensibility
5. **Team & Execution** - Founder capabilities and execution plan
6. **Traction & Validation** - Evidence of market validation and early traction

## Key Features

### AI-Powered Evaluation
- Uses state-of-the-art AI models (Groq Llama 3.3 70B and Google Gemini) for intelligent analysis
- Provides evidence-based scoring with detailed reasoning
- Generates structured feedback covering investment thesis, risks, and next steps

### Comprehensive Feedback
- **Numerical Scores**: Each criterion receives a 1-10 score with color-coded visualization
- **Structured Assessment**: Overall assessment with key highlights and primary concerns
- **Investment Analysis**: Viability assessment, potential returns, and risk scoring
- **Actionable Recommendations**: Immediate actions and long-term recommendations
- **Follow-up Questions**: AI-generated questions investors might ask

### User Experience
- **Dashboard**: View all previous evaluations with search and filtering
- **Comparison**: Compare multiple pitches side-by-side
- **Export Options**: Download PDF reports or raw data for analysis
- **Favorites**: Save and organize important pitches
- **Workspace Support**: Personal and organizational workspaces

### Technical Capabilities
- **Multi-Provider AI**: Automatic fallback between AI providers for reliability
- **Model Rotation**: Rotates through multiple Gemini models to handle rate limits
- **Intelligent Fallback**: Keyword-based scoring when AI services are unavailable
- **Rate Limiting**: Built-in protection against API abuse
- **Real-time Processing**: Fast evaluation with progress tracking

## Technical Stack

- **Frontend**: Next.js 15, React 18, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, Convex (real-time database)
- **Authentication**: Clerk
- **AI Services**: 
  - Groq (Llama 3.3 70B Versatile) - Primary evaluation engine
  - Google Gemini (multiple models) - Transcription and backup evaluation
- **UI Components**: Radix UI, shadcn/ui
- **Data Visualization**: Recharts

## Target Users

1. **Entrepreneurs & Founders**: Get instant feedback on pitch quality before investor meetings
2. **Startup Accelerators**: Evaluate and compare multiple pitches efficiently
3. **Researchers**: Study automated pitch evaluation systems (built for bachelor thesis research)
4. **Investors**: Quick preliminary screening of pitch submissions

## Research Context

This application was developed to support academic research on automated pitch evaluation systems. The implementation emphasizes:
- **Transparent Methodology**: Version-controlled prompts and scoring rules
- **Reproducible Results**: Consistent evaluation criteria
- **Measurable Agreement**: Designed to compare with human evaluator assessments

## Unique Selling Points

1. **Strict VC-Style Evaluation**: Mimics real venture capitalist assessment criteria
2. **Evidence-Based Scoring**: Requires explicit evidence for higher scores (no assumptions)
3. **Multi-Modal Input**: Supports text, files, and audio
4. **Reliable Service**: Multi-provider architecture ensures availability
5. **Comprehensive Analysis**: Goes beyond simple scoring to provide investment-grade feedback

## Use Cases

- **Pre-Meeting Preparation**: Refine your pitch before investor presentations
- **Pitch Iteration**: Compare multiple versions to see improvements
- **Team Training**: Help team members understand what makes a strong pitch
- **Batch Evaluation**: Process multiple pitches for accelerator programs
- **Research**: Study patterns in pitch quality and evaluation consistency

## Evaluation Philosophy

Pista uses a **strict, evidence-based evaluation approach**:
- Most early-stage pitches score 2-4 (concept stage)
- Score 5+ requires explicit validation evidence
- Score 7+ requires metrics or traction data
- Missing information automatically scores ≤3
- No assumptions or "filling in the blanks"

This ensures realistic, actionable feedback that helps founders understand what's needed to improve their pitch quality.

---

**Version**: 2.1.0  
**License**: Private  
**Status**: Active Development

