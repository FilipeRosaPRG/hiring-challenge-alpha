import fs from 'fs';
import path from 'path';

/**
 * Lista todos os arquivos em um diretório com uma extensão específica
 * @param {string} dir - Diretório a ser percorrido
 * @param {string} ext - Extensão de arquivo a ser filtrada
 * @returns {string[]} - Lista de caminhos de arquivo
 */
export function listFilesWithExtension(dir, ext) {
  if (!fs.existsSync(dir)) {
    console.warn(`Directory ${dir} does not exist`);
    return [];
  }

  try {
    return fs.readdirSync(dir)
      .filter(file => path.extname(file).toLowerCase() === ext.toLowerCase())
      .map(file => path.join(dir, file));
  } catch (error) {
    console.error(`Error reading directory ${dir}:`, error);
    return [];
  }
}

/**
 * Verifica se um comando bash é permitido com base na lista de comandos permitidos
 * @param {string} command - Comando bash a ser verificado
 * @param {string[]} allowedCommands - Lista de comandos permitidos
 * @returns {boolean} - Verdadeiro se o comando for seguro
 */
export function isSafeCommand(command, allowedCommands) {
  const commandName = command.trim().split(' ')[0];
  return allowedCommands.includes(commandName);
}