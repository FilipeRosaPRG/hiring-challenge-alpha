import { exec } from 'child_process';
import { promisify } from 'util';
import readline from 'readline';
import config from '../config.js';
import { bashCommandTemplate } from '../utils/promptTemplates.js';
import { llm } from '../utils/llmInstance.js';
import { isSafeCommand } from '../utils/helpers.js';
import chalk from 'chalk';

// Promisify exec para usar com async/await
const execPromise = promisify(exec);

/**
 * Ferramenta para executar comandos bash com aprovação do usuário
 */
export class BashTool {
  constructor() {
    this.allowedCommands = config.tools.allowedCommands || [];
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Inicializa a ferramenta Bash
   */
  async initialize() {
    console.log(chalk.green(`Bash Tool initialized with allowed commands: ${this.allowedCommands.join(', ')}`));
    return this;
  }

  /**
   * Gera um comando bash usando LLM com base na pergunta do usuário
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<string>} - Comando bash gerado
   */
  async generateBashCommand(question) {
    try {
      const prompt = await bashCommandTemplate.format({ question });
      const response = await llm.invoke(prompt);
      const command = response.content.trim();
      
      return command;
    } catch (error) {
      console.error(chalk.red('Error generating bash command:', error));
      throw new Error(`Failed to generate bash command: ${error.message}`);
    }
  }

  /**
   * Solicita aprovação do usuário para executar um comando bash
   * @param {string} command - Comando bash a ser aprovado
   * @returns {Promise<boolean>} - Verdadeiro se aprovado, falso caso contrário
   */
  async requestApproval(command) {
    return new Promise((resolve) => {
      this.rl.question(
        chalk.yellow(`\nDo you approve running the following bash command?\n`) +
        chalk.blue(`Command: ${command}\n`) +
        chalk.yellow(`(yes/no): `),
        (answer) => {
          const approved = answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y';
          if (approved) {
            console.log(chalk.green('Command approved'));
          } else {
            console.log(chalk.red('Command rejected'));
          }
          resolve(approved);
        }
      );
    });
  }

  /**
   * Executa um comando bash se aprovado pelo usuário e for seguro
   * @param {string} command - Comando bash a ser executado
   * @returns {Promise<object>} - Resultado da execução ou erro
   */
  async executeCommand(command) {
    // Verifica se o comando é permitido
    if (!isSafeCommand(command, this.allowedCommands)) {
      return {
        error: `Command not allowed. Only the following commands are permitted: ${this.allowedCommands.join(', ')}`
      };
    }
    
    // Solicita aprovação do usuário
    const approved = await this.requestApproval(command);
    if (!approved) {
      return {
        error: 'Command execution was not approved by user'
      };
    }
    
    // Executa o comando
    try {
      console.log(chalk.blue('Executing command:', command));
      const { stdout, stderr } = await execPromise(command);
      
      if (stderr) {
        console.warn(chalk.yellow('Command execution produced stderr:', stderr));
      }
      
      return {
        output: stdout,
        stderr: stderr || null
      };
    } catch (error) {
      console.error(chalk.red('Error executing command:', error));
      return {
        error: `Command execution failed: ${error.message}`
      };
    }
  }

  /**
   * Processa uma pergunta do usuário e retorna o resultado do comando bash
   * @param {string} question - Pergunta do usuário
   * @returns {Promise<object>} - Resultado do comando ou erro
   */
  async process(question) {
    try {
      console.log(chalk.yellow('Bash Tool processing question:', question));
      
      // Gera o comando bash
      const command = await this.generateBashCommand(question);
      console.log(chalk.blue('Generated bash command:', command));
      
      // Executa o comando se aprovado
      const result = await this.executeCommand(command);
      
      return {
        type: 'bash',
        command: command,
        ...result
      };
    } catch (error) {
      console.error(chalk.red('Error in Bash Tool:', error));
      return {
        type: 'bash',
        error: error.message
      };
    }
  }

  /**
   * Fecha a interface de leitura
   */
  cleanup() {
    this.rl.close();
  }
}

export default BashTool;