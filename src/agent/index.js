import { createAgentGraph } from './graph.js';
import SQLiteTool from '../tools/sqliteTool.js';
import DocumentTool from '../tools/documentTool.js';
import BashTool from '../tools/bashTool.js';

/**
 * Classe principal do Agente Multi-Source
 */
export class MultiSourceAgent {
  constructor() {
    this.sqlTool = new SQLiteTool();
    this.documentTool = new DocumentTool();
    this.bashTool = new BashTool();
    this.graph = null;
  }

  /**
   * Inicializa o agente e suas ferramentas
   */
  async initialize() {
    // Inicializar todas as ferramentas
    await this.sqlTool.initialize();
    await this.documentTool.initialize();
    await this.bashTool.initialize();
    
    // Criar o grafo do agente
    this.graph = createAgentGraph({
      sqlTool: this.sqlTool,
      documentTool: this.documentTool,
      bashTool: this.bashTool
    });
    
    return this;
  }

  /**
   * Processa uma pergunta e retorna a resposta
   * @param {Object} input - Objeto contendo a pergunta do usuário
   * @returns {Promise<Object>} - Objeto contendo a resposta final
   */
  async invoke(input) {
    if (!this.graph) {
      throw new Error('Agent not initialized. Call initialize() first.');
    }
    
    return await this.graph.invoke(input);
  }

  /**
   * Limpa recursos do agente
   */
  async cleanup() {
    if (this.sqlTool) {
      await this.sqlTool.cleanup();
    }
    
    if (this.bashTool) {
      this.bashTool.cleanup();
    }
  }
}

export default MultiSourceAgent;