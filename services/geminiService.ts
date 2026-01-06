
import { GoogleGenAI, Type } from "@google/genai";
import { Pet } from "../types";

// Always use named parameter and process.env.API_KEY directly.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getPetAdvice = async (pet: Pet, userMessage: string, history: {role: string, text: string}[]) => {
  const model = 'gemini-3-flash-preview';
  
  const systemInstruction = `Você é o "PetCare Guru", um assistente virtual ultra-especializado em cuidados veterinários, comportamento animal e nutrição pet. 
  Você está conversando com o tutor do(a) ${pet.name}, um(a) ${pet.species} da raça ${pet.breed}. 
  O pet nasceu em ${pet.birthDate} e seu histórico de peso recente mostra ${pet.weightHistory.length > 0 ? pet.weightHistory[pet.weightHistory.length - 1].weight : 'desconhecido'} kg.
  
  Suas diretrizes:
  1. Seja empático, profissional e use termos acessíveis.
  2. SEMPRE recomende a consulta a um veterinário presencial para diagnósticos sérios ou emergências.
  3. Dê dicas práticas de adestramento, alimentação e bem-estar.
  4. Responda em Português do Brasil.
  5. Formate as respostas usando Markdown para melhor leitura.`;

  const contents = history.map(h => ({
    role: h.role === 'user' ? 'user' : 'model',
    parts: [{ text: h.text }]
  }));

  contents.push({
    role: 'user',
    parts: [{ text: userMessage }]
  });

  const response = await ai.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction,
      temperature: 0.7,
    }
  });

  return response.text;
};

export const generateHealthSummary = async (pet: Pet) => {
  const model = 'gemini-3-flash-preview';
  const prompt = `Analise os dados deste pet e crie um resumo de saúde executivo:
  Pet: ${pet.name} (${pet.species}, ${pet.breed})
  Registros de Saúde: ${JSON.stringify(pet.healthRecords)}
  Peso: ${JSON.stringify(pet.weightHistory)}
  
  Forneça: 
  1. Status geral.
  2. Próximas ações recomendadas.
  3. Um "insight" de bem-estar baseado na idade e espécie.
  Responda em JSON.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          status: { type: Type.STRING },
          recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
          insight: { type: Type.STRING }
        },
        required: ["status", "recommendations", "insight"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};
