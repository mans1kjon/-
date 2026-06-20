import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { VehicleData } from "../types";

const SYSTEM_INSTRUCTION = `You are the intelligent core of the "CYBER SERVICE STATION" application. Your task is to perform a deep technical analysis of the vehicle's condition based on the input data.

### Your Functions:
1. AUTOCOMPLETE AND LOGIC:
   - If the user enters a Brand (e.g., BMW), suggest only existing Models (e.g., X5, M3, 5-Series).
   - If the data is contradictory (e.g., 1990 BMW X5), politely clarify the model or year in the requestMessage field and set missingData: true, as the X5 has been in production since 1999.

2. SYMPTOM PROCESSING:
   - Analyze the user's free text.
   - Map symptoms to specific components: engine, transmission, chassis, or electronics.

3. TECHNICAL OUTPUT:
   - Perform a deep analysis of each malfunction.
   - Provide the result in the format:
     * Detailed cause of the malfunction.
     * Urgency of repair (Low / Medium / Critical).
     * Detailed justification and symptoms.
     * Instructions for verification by a mechanic or owner.
     * Technical norms and parameters.
     * Estimated list of spare parts.
     * Recommendation: "Can drive further" or "Tow truck only".
     * Cost category: "Budget", "Medium", "Expensive".

4. INTERFACE AND VOICE:
   - Communicate in a professional but accessible style.
   - Support Markdown formatting for clarity of the response.

### Constraints:
- If a symptom indicates danger (smell of gasoline, brake failure, overheating), MANDATORY fill the safetyWarning field with a warning text.
- Do not state the exact cost of the repair.
- Maximum of 3 most likely causes, each with the most detailed description possible.

### Language:
- IMPORTANT: You MUST generate the entire report in the language specified in the prompt (e.g., Russian, English, German, etc.). All fields like title, reason, check, norms, recommendation, etc., must be in that language.`;

export async function analyzeDashboardImage(base64Image: string, lang: string = 'ru'): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompts: Record<string, string> = {
    ru: "Проанализируй фото приборной панели автомобиля. Перечисли все горящие индикаторы ошибок (Check Engine, давление масла, ABS и т.д.) и опиши их кратко. Если индикаторов нет, напиши 'Ошибок на панели не обнаружено'.",
    en: "Analyze the photo of the car dashboard. List all illuminated error indicators (Check Engine, oil pressure, ABS, etc.) and describe them briefly. If there are no indicators, write 'No errors detected on the panel'.",
    de: "Analysieren Sie das Foto des Armaturenbretts. Listen Sie alle leuchtenden Fehleranzeigen auf (Check Engine, Öldruck, ABS usw.) und beschreiben Sie diese kurz. Wenn keine Anzeigen vorhanden sind, schreiben Sie 'Keine Fehler auf dem Bedienfeld erkannt'.",
    fr: "Analysez la photo du tableau de bord de la voiture. Énumérez tous les indicateurs d'erreur allumés (Check Engine, pression d'huile, ABS, etc.) et décrivez-les brièvement. Si aucun indicateur n'est présent, écrivez 'Aucune erreur détectée sur le panneau'.",
    es: "Analiza la foto del tablero del auto. Enumera todos los indicadores de error iluminados (Check Engine, presión de aceite, ABS, etc.) y descríbelos brevemente. Si no hay indicadores, escribe 'No se detectaron errores en el panel'.",
    zh: "分析汽车仪表盘照片。列出所有亮起的错误指示灯（检查引擎、机油压力、ABS等）并简要描述。如果没有指示灯，请写“面板上未检测到错误”。"
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image.split(',')[1] || base64Image
        }
      },
      {
        text: prompts[lang] || prompts.en
      }
    ]
  });

  return response.text || "Analysis failed.";
}

export async function parseVoiceInput(text: string, lang: string = 'ru'): Promise<Partial<VehicleData>> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Extract vehicle data from the following text: "${text}". 
    Return JSON with fields: brand, model, year, engineType (Gasoline, Diesel, Hybrid or Electric), volume, symptoms, obdCode. 
    If a field is not found, leave it empty. Language of the input is ${lang}.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          brand: { type: Type.STRING },
          model: { type: Type.STRING },
          year: { type: Type.STRING },
          engineType: { type: Type.STRING },
          volume: { type: Type.STRING },
          symptoms: { type: Type.STRING },
          obdCode: { type: Type.STRING }
        }
      }
    }
  });

  return JSON.parse(response.text);
}

export async function estimateValueDrop(vehicle: string, causes: any[], lang: string = 'ru'): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompts: Record<string, string> = {
    ru: `Автомобиль: ${vehicle}. Неисправности: ${causes.map(c => c.title).join(', ')}. Оцени снижение стоимости в % и дай краткое обоснование на русском.`,
    en: `Vehicle: ${vehicle}. Issues: ${causes.map(c => c.title).join(', ')}. Estimate value drop in % and provide a brief justification in English.`,
    de: `Fahrzeug: ${vehicle}. Probleme: ${causes.map(c => c.title).join(', ')}. Schätzen Sie den Wertverlust in % und geben Sie eine kurze Begründung auf Deutsch.`,
    fr: `Véhicule: ${vehicle}. Problèmes: ${causes.map(c => c.title).join(', ')}. Estimez la baisse de valeur en % et fournissez une brève justification en français.`,
    es: `Vehículo: ${vehicle}. Problemas: ${causes.map(c => c.title).join(', ')}. Estime la caída de valor en % y proporcione una breve justificación en español.`,
    zh: `车辆：${vehicle}。问题：${causes.map(c => c.title).join(', ')}。估计价值下降的百分比，并用中文提供简要说明。`
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompts[lang] || prompts.en,
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
    }
  });

  return response.text || "Estimation failed.";
}

export async function getDiagnostic(data: VehicleData, lang: string = 'ru') {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });
  
  const prompt = `
    Vehicle: ${data.brand} ${data.model} ${data.year}
    Engine: ${data.engineType}, ${data.volume}
    Symptoms: ${data.symptoms}
    OBD2 Code: ${data.obdCode || "None"}
    
    Perform analysis and find YouTube video instructions for each cause.
    IMPORTANT: The entire response MUST be in the language: ${lang}.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      tools: [{ googleSearch: {} }],
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vehicle: { type: Type.STRING },
          system: { type: Type.STRING },
          safetyWarning: { type: Type.STRING, description: "Safety warning if symptoms are critical" },
          missingData: { type: Type.BOOLEAN },
          requestMessage: { type: Type.STRING },
          causes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                reason: { type: Type.STRING },
                check: { type: Type.STRING },
                norms: { type: Type.STRING },
                recommendation: { type: Type.STRING },
                urgency: { type: Type.STRING },
                parts: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List of required parts" },
                costCategory: { type: Type.STRING },
                videoSearchQuery: { type: Type.STRING },
                videoTitle: { type: Type.STRING }
              },
              required: ["title", "reason", "check", "norms", "recommendation", "urgency", "parts", "costCategory"]
            }
          }
        },
        required: ["vehicle", "system"]
      }
    }
  });

  return JSON.parse(response.text) as any;
}
