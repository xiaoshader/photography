
import { GoogleGenAI, Type } from "@google/genai";
import { PhotoAnalysis, AppLanguage } from "../types";

const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzePhoto = async (base64Image: string, lang: AppLanguage): Promise<PhotoAnalysis> => {
  const ai = getAI();
  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: base64Image.split(",")[1],
    },
  };

  const langInstruction = lang === 'zh' 
    ? "请用中文提供所有反馈、分析建议和灵感参考理由。" 
    : "Please provide all feedback, analysis, and inspiration reasons in English.";

  const prompt = `Analyze this photograph like a professional photography tutor.
  
  Evaluate:
  1. Color Balance & Style.
  2. Lighting & Exposure.
  3. Composition (Rule of thirds, leading lines).
  
  Use Google Search to find 3 REAL professional photography examples (from sites like Unsplash, Pexels, or 500px) that represent the 'Recommended Style' and 'Composition' you are suggesting.
  
  ${langInstruction}
  
  Return a JSON object including an 'inspirationImages' array with 'url', 'title', and 'reason'.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [imagePart, { text: prompt }] },
    config: {
      tools: [{ googleSearch: {} }],
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.NUMBER },
          composition: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              technique: { type: Type.STRING },
              croppingSuggestion: { type: Type.STRING },
            },
            required: ["score", "feedback", "technique", "croppingSuggestion"]
          },
          color: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              palette: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedStyle: { type: Type.STRING },
            },
            required: ["score", "feedback", "palette", "recommendedStyle"]
          },
          lighting: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.NUMBER },
              feedback: { type: Type.STRING },
              exposureIssues: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["score", "feedback", "exposureIssues"]
          },
          suggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          improvementPrompt: { type: Type.STRING },
          inspirationImages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                url: { type: Type.STRING },
                title: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ["url", "title", "reason"]
            }
          }
        },
        required: ["overallScore", "composition", "color", "lighting", "suggestions", "improvementPrompt", "inspirationImages"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
};

export const generateImprovedPhoto = async (
  baseImage: string, 
  instructionPrompt: string, 
  styleRef?: string | null,
  styleStrength: number = 50,
  isRefining: boolean = false
): Promise<string> => {
  const ai = getAI();
  const parts: any[] = [
    {
      inlineData: {
        mimeType: "image/jpeg",
        data: baseImage.split(",")[1],
      },
    }
  ];

  // Bolder instruction for refinement
  let systemInstruction = `STRICT FIDELITY TO SUBJECT: You are a high-end photo retoucher. 
  ${isRefining 
    ? 'CRITICAL: The user felt the previous result was too subtle. BOLDLY apply the following changes: ' + instructionPrompt 
    : 'Improve the original photo according to: ' + instructionPrompt}
  
  Rules:
  1. DO NOT add/remove objects.
  2. BOLDLY modify color grading, dynamic range, contrast, and depth.
  3. Ensure a professional cinematic or artistic look.`;

  if (styleRef) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: styleRef.split(",")[1],
      },
    });
    systemInstruction += ` USE THE SECOND IMAGE AS A MASTER STYLE REFERENCE. Style influence strength: ${styleStrength}%.`;
  }

  parts.push({ text: systemInstruction });

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: { parts: parts },
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("Failed to generate edit");
};
