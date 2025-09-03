import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import config from '../config.js';

// Cria uma instância do modelo Gemini
export const llm = new ChatGoogleGenerativeAI({
  apiKey: config.gemini.apiKey,
  modelName: config.llmModel,
  maxOutputTokens: 2048,
  temperature: 0.7,
});

// Função helper para fazer perguntas simples ao modelo
export async function askLLM(question) {
  try {
    const response = await llm.invoke(question);
    return response.content;
  } catch (error) {
    console.error("Error querying LLM:", error);
    return "Desculpe, houve um erro ao consultar o modelo.";
  }
}

export default llm;