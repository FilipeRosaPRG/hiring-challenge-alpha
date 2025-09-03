import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import config from '../config.js';
import { listFilesWithExtension } from '../utils/helpers.js';
import { sqlQueryTemplate } from '../utils/promptTemplates.js';
import { llm } from '../utils/llmInstance.js';
import chalk from 'chalk';

/**
 * Ferramenta para consultar bancos de dados SQLite
 */
export class SQLiteTool {
  constructor() {
    this.databases = {};
    this.dbFiles = [];
  }

  /**
   * Inicializa a ferramenta SQLite carregando os bancos de dados disponíveis
   */
  async initialize() {
    // Lista todos os arquivos .db no diretório de SQLite
    this.dbFiles = listFilesWithExtension(config.paths.sqliteDir, '.db');
    
    if (this.dbFiles.length === 0) {
      console.warn(chalk.yellow('No SQLite database files found in', config.paths.sqliteDir));
    } else {
      console.log(chalk.green(`Found ${this.dbFiles.length} SQLite database(s):`));
      this.dbFiles.forEach(db => console.log(chalk.blue(`- ${db}`)));
    }
    
    return this;
  }

  /**
   * Conecta a um banco de dados SQLite
   * @param {string} dbPath - Caminho para o arquivo do banco de dados
   * @returns {Promise<object>} - Conexão com o banco de dados
   */
  async connectToDatabase(dbPath) {
    if (!this.databases[dbPath]) {
      try {
        this.databases[dbPath] = await open({
          filename: dbPath,
          driver: sqlite3.Database
        });
        console.log(chalk.green(`Connected to database: ${dbPath}`));
      } catch (error) {
        console.error(chalk.red(`Error connecting to database ${dbPath}:`, error));
        throw new Error(`Failed to connect to database: ${error.message}`);
      }
    }
    return this.databases[dbPath];
  }

  /**
   * Gera uma consulta SQL usando LLM com base na pergunta do usuário
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<string>} - Consulta SQL gerada
   */
  async generateSQLQuery(question) {
    try {
      const prompt = await sqlQueryTemplate.format({ question });
      const response = await llm.invoke(prompt);
      const sqlQuery = response.content;
      
      // Validação básica da consulta SQL
      if (!sqlQuery || !sqlQuery.toLowerCase().includes('select')) {
        throw new Error('Generated SQL query is invalid');
      }
      
      return sqlQuery;
    } catch (error) {
      console.error(chalk.red('Error generating SQL query:', error));
      throw new Error(`Failed to generate SQL query: ${error.message}`);
    }
  }

  /**
   * Executa uma consulta SQL em todos os bancos de dados disponíveis
   * @param {string} query - Consulta SQL a ser executada
   * @returns {Promise<Array>} - Resultados da consulta
   */
  async executeQuery(query) {
    const results = [];
    
    // Se não houver bancos de dados, retorne vazio
    if (this.dbFiles.length === 0) {
      return { error: 'No SQLite databases available' };
    }
    
    // Tenta executar a consulta em cada banco de dados
    for (const dbPath of this.dbFiles) {
      try {
        const db = await this.connectToDatabase(dbPath);
        const result = await db.all(query);
        results.push({
          database: dbPath,
          data: result
        });
      } catch (error) {
        results.push({
          database: dbPath,
          error: `Error executing query: ${error.message}`
        });
      }
    }
    
    return results;
  }

  /**
   * Processa uma pergunta do usuário e retorna os resultados do banco de dados
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<object>} - Resultados da consulta ou erro
   */
  async process(question) {
    try {
      console.log(chalk.yellow('SQLite Tool processing question:', question));
      
      // Gera a consulta SQL
      const sqlQuery = await this.generateSQLQuery(question);
      console.log(chalk.blue('Generated SQL query:', sqlQuery));
      
      // Executa a consulta em todos os bancos de dados
      const results = await this.executeQuery(sqlQuery);
      
      return {
        type: 'sql',
        query: sqlQuery,
        results: results
      };
    } catch (error) {
      console.error(chalk.red('Error in SQLite Tool:', error));
      return {
        type: 'sql',
        error: error.message
      };
    }
  }

  /**
   * Fecha todas as conexões de banco de dados
   */
  async cleanup() {
    for (const dbPath in this.databases) {
      try {
        await this.databases[dbPath].close();
        console.log(chalk.green(`Closed database connection: ${dbPath}`));
      } catch (error) {
        console.error(chalk.red(`Error closing database ${dbPath}:`, error));
      }
    }
  }
}

export default SQLiteTool;