import readline from 'readline';
import chalk from 'chalk';

/**
 * Interface de linha de comando para o agente
 */
export class CLI {
  constructor(agent) {
    this.agent = agent;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  /**
   * Exibe uma mensagem de boas-vindas e instruções
   */
  displayWelcome() {
    console.log(chalk.blue('================================================='));
    console.log(chalk.blue('|') + chalk.green('        MULTI-SOURCE AI AGENT ASSISTANT        ') + chalk.blue('|'));
    console.log(chalk.blue('================================================='));
    console.log(chalk.yellow('\nEu posso responder perguntas usando:'));
    console.log(chalk.green('1. Bancos de dados SQLite'));
    console.log(chalk.green('2. Documentos de texto'));
    console.log(chalk.green('3. Comandos bash (com sua aprovação)'));
    console.log(chalk.yellow('\nExemplos de perguntas:'));
    console.log(chalk.italic('- "Quantos produtos temos em estoque?"'));
    console.log(chalk.italic('- "Qual é a nossa política de devolução?"'));
    console.log(chalk.italic('- "Que horas são agora em UTC?"'));
    console.log(chalk.italic('- "Quem são nossos principais clientes e que produtos eles compram?"\n'));
    console.log(chalk.blue('Digite "sair" ou "exit" para encerrar.\n'));
  }

  /**
   * Inicia o loop de conversação
   */
  async start() {
    this.displayWelcome();
    this.promptUser();
  }

  /**
   * Solicita uma pergunta ao usuário
   */
  promptUser() {
    this.rl.question(chalk.green('\n> Sua pergunta: '), async (question) => {
      // Verificar se o usuário deseja sair
      if (question.toLowerCase() === 'sair' || question.toLowerCase() === 'exit') {
        console.log(chalk.blue('\nEncerrando o assistente. Até logo!'));
        this.rl.close();
        process.exit(0);
        return;
      }
      
      // Processar a pergunta usando o agente
      try {
        console.log(chalk.yellow('\nProcessando sua pergunta...'));
        
        // Chamar o agente para processar a pergunta
        const result = await this.agent.invoke({
          question: question
        });
        
        // Mostrar a resposta formatada
        console.log(chalk.blue('\n=== RESPOSTA ==='));
        console.log(result.final_answer);
        
      } catch (error) {
        console.error(chalk.red('\nErro ao processar a pergunta:'), error);
        console.log(chalk.red('Desculpe, ocorreu um erro ao processar sua pergunta.'));
      }
      
      // Continuar o loop de conversação
      this.promptUser();
    });
  }

  /**
   * Fecha a interface de linha de comando
   */
  close() {
    this.rl.close();
  }
}

export default CLI;