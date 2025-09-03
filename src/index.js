import chalk from 'chalk';
import MultiSourceAgent from './agent/index.js';
import CLI from './interface/cli.js';

/**
 * Função principal para iniciar o aplicativo
 */
async function main() {
  console.log(chalk.blue('Inicializando Multi-Source AI Agent...'));
  
  try {
    // Inicializar o agente
    const agent = await new MultiSourceAgent().initialize();
    console.log(chalk.green('Agente inicializado com sucesso!'));
    
    // Iniciar a interface de linha de comando
    const cli = new CLI(agent);
    await cli.start();
    
    // Configurar manipuladores para limpeza adequada ao encerrar
    process.on('SIGINT', async () => {
      console.log(chalk.yellow('\nEncerrando o aplicativo...'));
      await agent.cleanup();
      cli.close();
      process.exit(0);
    });
    
  } catch (error) {
    console.error(chalk.red('Erro ao inicializar o agente:'), error);
    process.exit(1);
  }
}

// Executar a função principal
main();