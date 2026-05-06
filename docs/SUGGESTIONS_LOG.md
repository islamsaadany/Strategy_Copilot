# Feature Suggestions & Enhancement Log

This file tracks future enhancement ideas and implementation suggestions for the Strategy Formulation platform.

---

## Chat Interaction Enhancements

### Current Implementation (v1 - Enhanced Structured Flow)
**Status:** In Progress
**Date Added:** January 2026

The current implementation uses a sequential questionnaire with:
- Pre-defined questions for DESTEP (Macro) and Porter's 5 Forces (Micro)
- Industry-specific expanded explanations (instant, no API)
- "Skip question" option when user is stuck

**Flow:**
```
User sees question
    |
Doesn't understand --> Clicks "Help me understand"
    |
Shows industry-specific expanded explanation (instant, no API)
    |
Still confused --> Clicks "Explain differently"
    |
API generates alternative explanation
    |
Still stuck --> "Skip this question" button appears
```

---

### Future Enhancement: Hybrid Approach (v2)
**Status:** Planned
**Priority:** Medium

**Description:**
Detect "clarification signals" (keywords like "what?", "don't understand", "explain", "?") in user responses and only call AI when clarification is needed. Otherwise continue with structured questions.

**Benefits:**
- More natural conversation flow
- Moderate API usage
- Better user experience for confused users

**Implementation Notes:**
- Add clarification signal detection regex
- When detected, call AI to explain current question in context
- Track clarification attempts per question

---

### Future Enhancement: Real-time AI Responses (v3)
**Status:** Planned
**Priority:** Low (higher cost)

**Description:**
Every user message goes to the AI in real-time. AI understands context, detects confusion, questions, or off-topic responses and responds appropriately - clarifies, asks follow-ups, or proceeds to next topic.

**Benefits:**
- Most conversational experience
- AI can adapt questions based on user's industry/context
- Natural guidance toward covering all DESTEP/Porter's topics

**Drawbacks:**
- Higher API usage/cost (API call for each message)
- Slower response times
- May require rate limiting

**Implementation Notes:**
- Replace sequential question flow with AI-driven conversation
- AI prompt should include current progress through topics
- Need to track which topics have been adequately covered
- Consider using streaming for better UX

---

## Industry-Specific Customization

### Current Implementation: Pre-built Explanations per Industry
**Status:** In Progress
**Date Added:** January 2026

**Industries Supported (16):**
1. Technology
2. Healthcare
3. Financial Services
4. Manufacturing
5. Retail
6. Professional Services
7. Education
8. Real Estate
9. Energy
10. Transportation
11. Hospitality
12. Media & Entertainment
13. Agriculture
14. Construction
15. Telecommunications
16. Other (Generic/Fallback)

**Features:**
- Each question has industry-specific expanded explanations
- Examples tailored to the user's industry
- "Think about" prompts relevant to their business context

---

### Future Enhancement: Dynamic Question Customization
**Status:** Planned
**Priority:** High

**Description:**
Based on foundation section and company info, dynamically customize the base questions (not just explanations) to be more relevant to the user's specific situation.

**Example:**
- Generic: "What demographic trends are affecting your industry?"
- Healthcare customized: "What patient demographic trends are affecting your healthcare practice? Consider aging population, chronic disease prevalence, or insurance coverage changes."

**Implementation Notes:**
- Pull company info and industry from project settings
- Use AI to customize questions at session start (one-time call)
- Cache customized questions for the session

---

## Other Suggestions

### Conversation History Export
**Status:** Planned
**Priority:** Low

Export the full conversation history along with the generated analysis for documentation purposes.

### Progress Indicator Enhancement
**Status:** Planned
**Priority:** Low

Show which DESTEP/Porter's categories have been discussed vs. remaining, not just question numbers.

---

*Last Updated: January 2026*
