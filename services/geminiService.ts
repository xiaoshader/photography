
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { PhotoAnalysis, AppLanguage } from "../types";

/**
 * Safer access to process.env.API_KEY to prevent ReferenceErrors in strict browser environments.
 */
const getApiKey = () => {
  try {
    return process?.env?.API_KEY || "";
  } catch (e) {
    return "";
  }
};

/**
 * Robustly extract and parse JSON from the model response.
 * Handles cases where the model wraps JSON in markdown or adds prefix/suffix text.
 */
const robustJsonParse = (text: string): any => {
  if (!text) throw new Error("EMPTY_MODEL_RESPONSE");
  
  try {
    return JSON.parse(text.trim());
  } catch (e) {
    const firstOpen = text.indexOf('{');
    const lastClose = text.lastIndexOf('}');
    
    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
      const jsonStr = text.substring(firstOpen, lastClose + 1);
      try {
        return JSON.parse(jsonStr);
      } catch (e2) {
        console.error("Partial JSON match failed to parse:", jsonStr, e2);
      }
    }
  }
  throw new Error("FAILED_TO_PARSE_JSON_FROM_AI_RESPONSE");
};

export const analyzePhoto = async (base64Image: string, lang: AppLanguage, usePro: boolean): Promise<PhotoAnalysis> => {
  if (!base64Image) throw new Error("IMAGE_DATA_MISSING");

  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  
  const imageData = base64Image.includes(',') ? base64Image.split(",")[1] : base64Image;
  const imagePart = {
    inlineData: {
      mimeType: "image/jpeg",
      data: imageData,
    },
  };

  const modelName = usePro ? 'gemini-3-pro-preview' : 'gemini-3-flash-preview';
  const isZh = lang === 'zh';
  
  const systemInstruction = isZh 
    ? "你是一位世界顶级的摄影导师。请分析图片并返回符合架构的 JSON 数据。严禁输出任何 Markdown 格式以外的说明。" 
    : "You are a world-class photography tutor. Analyze the photo and return a JSON matching the requested schema. No conversational filler.";

  const prompt = `Please analyze this photograph and provide expert feedback.
  Output language: ${isZh ? 'Chinese' : 'English'}.
  
  Include:
  1. Overall score (0-100).
  2. Composition analysis (score, technique used, and cropping suggestions).
  3. Color analysis (score, feedback, 5-color hex palette, and recommended style).
  4. Lighting analysis (score, feedback, and exposure issues).
  5. 3 Actionable suggestions.
  6. A descriptive prompt for AI image generation to improve this photo.
  7. 3 Real-world photography inspirations or reference links.`;

  try {
    const result: GenerateContentResponse = await ai.models.generateContent({
      model: modelName,
      contents: { parts: [imagePart, { text: prompt }] },
      config: {
        tools: usePro ? [{ googleSearch: {} }] : [],
        responseMimeType: "application/json",
        systemInstruction: systemInstruction,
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

    const responseText = result.text;
    if (!responseText) throw new Error("AI_RETURNED_EMPTY_TEXT");

    const analysis = robustJsonParse(responseText) as PhotoAnalysis;

    if (usePro && result.candidates?.[0]?.groundingMetadata?.groundingChunks) {
      const searchRefs = result.candidates[0].groundingMetadata.groundingChunks
        .filter(chunk => chunk.web)
        .map(chunk => ({
          url: chunk.web?.uri || "",
          title: chunk.web?.title || "Web Reference",
          reason: isZh ? "来自实时搜索的专业摄影参考。" : "Professional photography reference from live search."
        }))
        .filter(ref => ref.url);

      if (searchRefs.length > 0) {
        analysis.inspirationImages = [...analysis.inspirationImages, ...searchRefs].slice(0, 6);
      }
    }

    return analysis;
  } catch (error: any) {
    console.error("Analysis Error:", error);
    if (error.message?.includes("entity was not found") || error.status === 404) {
      throw new Error("API_KEY_OR_PROJECT_NOT_FOUND");
    }
    throw error;
  }
};

export const generateImprovedPhoto = async (
  baseImage: string, 
  instructionPrompt: string, 
  isCreative: boolean = false,
  styleRef?: string | null,
  styleStrength: number = 50
): Promise<string> => {
  const apiKey = getApiKey();
  const ai = new GoogleGenAI({ apiKey });
  
  const imageData = baseImage.includes(',') ? baseImage.split(",")[1] : baseImage;
  const parts: any[] = [
    { inlineData: { mimeType: "image/jpeg", data: imageData } }
  ];

  let promptText = "";
  if (isCreative) {
    promptText = `As a world-class creative visual artist, remaster this image with high artistic freedom. 
    Task: ${instructionPrompt}. 
    Feel free to add artistic elements, change atmosphere significantly, and reimagine the composition creatively. 
    Maintain only the core essence of the scene.`;
  } else {
    promptText = `As a professional technical photo editor, perform a high-fidelity adjustment on this image. 
    Task: ${instructionPrompt}. 
    STRICT RULES: 
    1. Do NOT add any new objects, characters, or elements. 
    2. Maintain the EXACT identity of people and objects. 
    3. Focus ONLY on color grading, exposure balance, contrast, and noise reduction. 
    4. Preserve the original composition perfectly. 
    5. No magic transformations or 'hallucinations'. 
    This is a technical enhancement of a real photo.`;
  }
  
  if (styleRef) {
    const styleData = styleRef.includes(',') ? styleRef.split(",")[1] : styleRef;
    parts.push({
      inlineData: { mimeType: "image/jpeg", data: styleData },
    });
    promptText += ` Reference the color palette and lighting mood of the second image with ${styleStrength}% intensity.`;
  }

  parts.push({ text: promptText });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: parts },
    });

    const imagePart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (imagePart?.inlineData?.data) {
      return `data:image/png;base64,${imagePart.inlineData.data}`;
    }
    throw new Error("NO_IMAGE_DATA_IN_RESPONSE");
  } catch (error) {
    console.error("Generation Error:", error);
    throw error;
  }
};
