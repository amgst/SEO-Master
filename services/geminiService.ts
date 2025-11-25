import { GoogleGenAI, Type } from "@google/genai";
import { AuditReport, AuditStatus } from "../types";

// Initialize Gemini Client
// We use a getter to ensure we pick up the key if it's set later (though usually env is static)
const getAiClient = () => {
  const apiKey = process.env.API_KEY || ''; 
  return new GoogleGenAI({ apiKey });
};

export const generateSeoAudit = async (url: string): Promise<AuditReport> => {
  const ai = getAiClient();
  
  // We cannot use responseSchema with tools (googleSearch), so we define the schema in the prompt
  const schemaDescription = `
  {
    "url": "string",
    "overallScore": number (0-100),
    "sections": {
      "meta": { 
        "title": "Meta Tags", 
        "score": number, 
        "items": [ 
          { 
            "id": "string", 
            "label": "string", 
            "value": "string", 
            "status": "PASS" | "WARNING" | "ERROR", 
            "description": "string", 
            "recommendation": "string" 
          } 
        ] 
      },
      "content": { "title": "Content", "score": number, "items": [...] },
      "performance": { "title": "Performance", "score": number, "items": [...] },
      "links": { "title": "Links", "score": number, "items": [...] }
    }
  }
  `;

  const prompt = `
    Analyze the SEO performance for the following website URL: ${url}.
    
    Use Google Search to find real information about this website if possible (title, description, content keywords, page speed insights).
    If you cannot browse the live site deep enough, simulate a realistic audit based on the industry and URL structure. 
    Critique typical SEO failures.
    
    Return ONLY a raw JSON object matching the schema below. Do NOT use markdown code blocks.
    
    Schema Structure:
    ${schemaDescription}
    
    Evaluate:
    1. Meta Tags (Title, Description) - Check lengths and keywords.
    2. Content (Headings H1, Word Count, Keywords).
    3. Performance (Simulated Load Time, Page Size).
    4. Links (Internal/External counts, Broken links simulation).

    Ensure "status" is one of: PASS, WARNING, ERROR.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // Use grounding to get real info
        // responseMimeType and responseSchema are NOT supported when using tools
      }
    });

    let jsonText = response.text || "{}";
    
    // Clean up if the model returns markdown code blocks despite instructions
    jsonText = jsonText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    const parsedData = JSON.parse(jsonText);
    
    // Extract sources from grounding metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = groundingChunks
      .map(chunk => chunk.web)
      .filter(web => web?.uri && web?.title)
      .map(web => ({ title: web!.title!, uri: web!.uri! }));

    // Add timestamp and sources
    return {
      ...parsedData,
      timestamp: new Date().toISOString(),
      sources
    } as AuditReport;

  } catch (error) {
    console.error("Audit generation failed:", error);
    throw error;
  }
};

export const generateOptimizationSuggestion = async (fieldLabel: string, currentValue: string, contextUrl: string): Promise<string[]> => {
  const ai = getAiClient();
  const prompt = `
    The user wants to optimize the SEO field "${fieldLabel}" for the website "${contextUrl}".
    Current value: "${currentValue}".
    
    Generate 3 distinct, SEO-optimized alternatives. 
    Focus on keyword relevance, click-through rate, and correct length.
    Return only the 3 suggestions as a JSON array of strings.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Suggestion generation failed:", error);
    return [];
  }
};