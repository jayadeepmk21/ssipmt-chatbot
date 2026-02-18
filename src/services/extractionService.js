import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

// Initialize Gemini (Lazy load to keep env safe)
const getGenAI = () => new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Use a fallback list for robustness
const MODELS = ["gemini-1.5-flash", "gemini-2.0-flash-lite"];

/**
 * Extracts structured data from raw text using Gemini.
 * @param {string} text - The raw text content of the notice.
 * @returns {Promise<Object>} - The structured JSON object.
 */
export const extractEntities = async (text) => {
    let lastError = null;

    for (const modelName of MODELS) {
        try {
            const genAI = getGenAI();
            const model = genAI.getGenerativeModel({
                model: modelName,
                generationConfig: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: SchemaType.OBJECT,
                        properties: {
                            event_type: { type: SchemaType.STRING, description: "Type of event: Exam, Holiday, Scholarship, Placement, Notice, etc." },
                            event_date: { type: SchemaType.STRING, description: "ISO Date String (YYYY-MM-DD) if applicable. null if not found." },
                            target_audience: {
                                type: SchemaType.ARRAY,
                                items: { type: SchemaType.STRING },
                                description: "Who is this for? e.g., '3rd Year', 'CSE', 'All Faculties', 'Hostel Students'"
                            },
                            priority: { type: SchemaType.STRING, enum: ["High", "Medium", "Low"], description: "Importance level" },
                            summary_short: { type: SchemaType.STRING, description: "Ultra-short 10-word summary for cards" },
                            keywords: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING }, description: "Searchable keywords" }
                        }
                    }
                }
            });

            const prompt = `
            Analyze the following notice text and extract structured entities.
            Be precise. If no date is mentioned, use null.
            
            Notice Text:
            """${text.substring(0, 10000)}""" 
            `;

            const result = await model.generateContent(prompt);
            const response = result.response;
            const json = response.text();

            return JSON.parse(json);

        } catch (error) {
            console.warn(`Extraction Failed with ${modelName}:`, error.message);
            lastError = error;
            // Continue to next model
        }
    }

    // If all failed
    console.error("All Extraction Models Failed:", lastError);
    return {
        event_type: "General",
        target_audience: [],
        priority: "Medium",
        summary_short: "Analysis Failed"
    };
};
