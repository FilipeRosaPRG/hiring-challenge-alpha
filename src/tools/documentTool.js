import fs from 'fs/promises';
import path from 'path';
import { listFilesWithExtension } from '../utils/helpers.js';
import config from '../config.js';
import { documentSearchTemplate } from '../utils/promptTemplates.js';
import { llm } from '../utils/llmInstance.js';
import chalk from 'chalk';

/**
 * Ferramenta para buscar informações em documentos de texto
 */
export class DocumentTool {
  constructor() {
    this.docFiles = [];
    this.documents = {};
  }

  /**
   * Inicializa a ferramenta de documentos carregando todos os documentos disponíveis
   */
  async initialize() {
    // Lista todos os arquivos .txt no diretório de documentos
    this.docFiles = listFilesWithExtension(config.paths.documentsDir, '.txt');
    
    if (this.docFiles.length === 0) {
      console.warn(chalk.yellow('No document files found in', config.paths.documentsDir));
    } else {
      console.log(chalk.green(`Found ${this.docFiles.length} document(s):`));
      this.docFiles.forEach(doc => console.log(chalk.blue(`- ${doc}`)));
      
      // Carrega o conteúdo de cada documento
      for (const docPath of this.docFiles) {
        try {
          const content = await fs.readFile(docPath, 'utf8');
          this.documents[docPath] = content;
          console.log(chalk.green(`Loaded document: ${docPath} (${content.length} characters)`));
        } catch (error) {
          console.error(chalk.red(`Error loading document ${docPath}:`, error));
        }
      }
    }
    
    return this;
  }

  /**
   * Busca informações em todos os documentos carregados
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<object>} - Resultados da busca em documentos
   */
  async search(question) {
    const results = [];
    
    // Se não houver documentos, retorne vazio
    if (Object.keys(this.documents).length === 0) {
      return { error: 'No documents available' };
    }
    
    // Processa cada documento com o LLM
    for (const [docPath, content] of Object.entries(this.documents)) {
      try {
        const prompt = await documentSearchTemplate.format({
          document_content: content,
          question: question
        });
        
        const response = await llm.invoke(prompt);
        
        results.push({
          document: path.basename(docPath),
          content: response.content
        });
      } catch (error) {
        results.push({
          document: path.basename(docPath),
          error: `Error searching document: ${error.message}`
        });
      }
    }
    
    return results;
  }

  /**
   * Processa uma pergunta do usuário e retorna os resultados da busca em documentos
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<object>} - Resultados da busca ou erro
   */
  async process(question) {
    try {
      console.log(chalk.yellow('Document Tool processing question:', question));
      
      // Busca em todos os documentos
      const results = await this.search(question);
      
      return {
        type: 'document',
        results: results
      };
    } catch (error) {
      console.error(chalk.red('Error in Document Tool:', error));
      return {
        type: 'document',
        error: error.message
      };
    }
  }
}

export default DocumentTool;