import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

// Initialize the Gemini API client
// The API key must be provided via the environment variable API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Transcribes audio data using Gemini 2.5 Flash.
 * @param audioBase64 Base64 encoded audio string
 * @param mimeType MIME type of the audio (e.g., 'audio/mp3', 'audio/wav')
 * @returns The transcribed text
 */
export const transcribeAudio = async (audioBase64: string, mimeType: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: audioBase64
            }
          },
          {
            text: "Please transcribe this audio file verbatim. Identify speakers if distinct voices are detected. Format the output cleanly with paragraphs."
          }
        ]
      }
    });
    
    return response.text || "No transcription generated.";
  } catch (error) {
    console.error("Transcription error:", error);
    throw new Error("Failed to transcribe audio. Please try again.");
  }
};

/**
 * Analyzes the transcript using Gemini 3 Pro with Thinking Mode.
 * @param transcript The text to analyze
 * @returns AnalysisResult object containing summary, key points, etc.
 */
export const analyzeTranscript = async (transcript: string): Promise<AnalysisResult> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: `You are an expert analyst. Deeply analyze the following transcript. 
      
      Transcript:
      "${transcript}"
      
      Provide a structured JSON response with:
      1. A comprehensive summary.
      2. A list of key points discussed.
      3. The overall sentiment/tone.
      4. Potential action items or next steps implied in the text.`,
      config: {
        thinkingConfig: {
          thinkingBudget: 32768 // Maximum thinking budget for deep reasoning
        },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyPoints: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            sentiment: { type: Type.STRING },
            actionItems: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["summary", "keyPoints", "sentiment", "actionItems"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No analysis generated");

    return JSON.parse(jsonText) as AnalysisResult;
  } catch (error) {
    console.error("Analysis error:", error);
    throw new Error("Failed to analyze transcript using thinking mode.");
  }
};
