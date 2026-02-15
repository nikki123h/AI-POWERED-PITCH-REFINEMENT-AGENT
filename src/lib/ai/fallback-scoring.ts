/**
 * Intelligent fallback scoring when AI providers are unavailable
 * Analyzes pitch content for evidence of validation, traction, and quality
 */
export function generateIntelligentFallbackScore(text: string, questions: Array<{ text: string; answer: string }> = []) {
    const fullText = `${text} ${questions.map(q => `${q.text} ${q.answer}`).join(' ')}`.toLowerCase();

    let score = 3; // Base score for "Concept Only"
    const evidence = {
        validation: 0,
        traction: 0,
        team: 0,
        market: 0,
        execution: 0
    };

    // Evidence of Validation (+0-2 points)
    const validationKeywords = ['prototype', 'mvp', 'beta', 'pilot', 'tested', 'feedback', 'survey', 'interview', 'validation', 'proof of concept'];
    evidence.validation = validationKeywords.filter(kw => fullText.includes(kw)).length;
    if (evidence.validation >= 3) score += 2;
    else if (evidence.validation >= 1) score += 1;

    // Evidence of Traction (+0-2 points)
    const tractionKeywords = ['users', 'customers', 'revenue', 'sales', 'growth', 'traction', 'adoption', 'paying', 'subscribers', 'downloads'];
    const hasNumbers = /\d+\s*(users|customers|revenue|sales|downloads|subscribers)/i.test(fullText);
    evidence.traction = tractionKeywords.filter(kw => fullText.includes(kw)).length;
    if (hasNumbers && evidence.traction >= 2) score += 2;
    else if (evidence.traction >= 2) score += 1;

    // Evidence of Strong Team (+0-1 point)
    const teamKeywords = ['founder', 'ceo', 'cto', 'experience', 'years', 'expert', 'background', 'worked at', 'previously', 'phd', 'mba'];
    evidence.team = teamKeywords.filter(kw => fullText.includes(kw)).length;
    if (evidence.team >= 3) score += 1;

    // Evidence of Market Research (+0-1 point)
    const marketKeywords = ['market size', 'tam', 'sam', 'competition', 'competitors', 'market research', 'industry', 'target market', 'addressable market'];
    evidence.market = marketKeywords.filter(kw => fullText.includes(kw)).length;
    if (evidence.market >= 2) score += 1;

    // Evidence of Execution Plan (+0-1 point)
    const executionKeywords = ['roadmap', 'milestone', 'timeline', 'plan', 'strategy', 'go-to-market', 'gtm', 'launch', 'scaling'];
    evidence.execution = executionKeywords.filter(kw => fullText.includes(kw)).length;
    if (evidence.execution >= 2) score += 1;

    // Penalize very short pitches
    const wordCount = fullText.split(/\s+/).length;
    if (wordCount < 50) score = Math.max(2, score - 1);

    // Cap at realistic range
    return Math.min(8, Math.max(2, score));
}

/**
 * Generate contextual follow-up questions based on missing information
 */
export function generateFallbackQuestions(text: string): string[] {
    const fullText = text.toLowerCase();
    const questions: string[] = [];

    // Check for missing validation
    if (!/(prototype|mvp|beta|tested|validation|feedback)/i.test(fullText)) {
        questions.push("Have you validated this idea with potential customers? What feedback did you receive?");
    }

    // Check for missing traction
    if (!/(users|customers|revenue|sales|traction)/i.test(fullText)) {
        questions.push("Do you have any early users or customers? What traction have you achieved so far?");
    }

    // Check for missing team info
    if (!/(founder|team|experience|background|ceo|cto)/i.test(fullText)) {
        questions.push("Tell us about your founding team. What relevant experience do you bring to this venture?");
    }

    // Check for missing market info
    if (!/(market|competition|competitors|industry|tam|sam)/i.test(fullText)) {
        questions.push("What is the market size and who are your main competitors?");
    }

    // Check for missing business model
    if (!/(revenue|monetize|pricing|business model|subscription|saas)/i.test(fullText)) {
        questions.push("How do you plan to generate revenue? What is your business model?");
    }

    // Return top 3 most relevant questions
    return questions.slice(0, 3);
}
