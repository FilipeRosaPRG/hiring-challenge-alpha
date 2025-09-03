import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carregar variáveis de ambiente
dotenv.config();

// Verificar se a chave da API está definida
if (!process.env.GOOGLE_API_KEY) {
  console.error('Error: GOOGLE_API_KEY is not set in .env file');
  process.exit(1);
}

// Configurações do projeto
const config = {
  // Modelo LLM a ser usado (Gemini)
  llmModel: process.env.GEMINI_MODEL || 'gemini-pro',
  
  // Configuração do Google Gemini
  gemini: {
    apiKey: process.env.GOOGLE_API_KEY
  },
  
  // Caminhos para os diretórios de dados
  paths: {
    sqliteDir: path.resolve(__dirname, '../data/sqlite'),
    documentsDir: path.resolve(__dirname, '../data/documents')
  },
  
  // Configuração de ferramentas
  tools: {
    // Lista de comandos bash permitidos para segurança
    allowedBashCommands: ['curl', 'wget', 'echo', 'cat', 'grep', 'date', 'ls']
  }
};

export default config;