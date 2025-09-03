import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { StateGraph } from "@langchain/langgraph";
import { END, StateSerializer } from "@langchain/langgraph/lib/index.js";
import { routerTemplate, integrationTemplate } from '../utils/promptTemplates.js';
import { llm } from '../utils/llmInstance.js';
import chalk from 'chalk';

/**
 * Cria o grafo de decisão do agente usando LangGraph
 * @param {Object} tools - Objeto contendo as ferramentas disponíveis
 * @returns {StateGraph} - Grafo configurado
 */
export function createAgentGraph(tools) {
  // Definir a estrutura do estado do grafo
  const stateSchema = {
    // Pergunta atual do usuário
    question: {
      type: "string"
    },
    // Qual ferramenta usar (resultado do roteamento)
    tool_name: {
      type: "string",
      enum: ["sql", "document", "bash", "multiple", null],
      default: null
    },
    // Ferramentas secundárias para uso combinado
    secondary_tools: {
      type: "array",
      items: {
        type: "string",
        enum: ["sql", "document", "bash"]
      },
      default: []
    },
    // Resultado das ferramentas executadas
    results: {
      type: "object",
      default: {}
    },
    // Resposta final para o usuário
    final_answer: {
      type: "string",
      default: ""
    }
  };

  // Criar um grafo vazio com a estrutura de estado definida
  const graph = new StateGraph({
    channels: stateSchema,
    serializer: new StateSerializer()
  });

  // Nó 1: Router - Determina qual ferramenta usar
  const routerNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.yellow('\nRouter processing question:', state.question));
      return { question: state.question };
    },
    ChatPromptTemplate.fromTemplate(routerTemplate.template),
    llm,
    async (result) => {
      const routerDecision = result.content.trim().toUpperCase();
      console.log(chalk.green('Router decision:', routerDecision));
      
      // Processar o resultado do router
      let toolName = null;
      let secondaryTools = [];
      
      if (routerDecision.startsWith("MÚLTIPLAS") || routerDecision.startsWith("MULTIPLAS") || routerDecision.startsWith("MULTIPLE")) {
        toolName = "multiple";
        
        // Extrair ferramentas entre parênteses: MÚLTIPLAS (SQL,DOCUMENTO)
        const match = routerDecision.match(/\((.*?)\)/);
        if (match && match[1]) {
          const tools = match[1].split(',').map(t => {
            const normalizedTool = t.trim().toUpperCase();
            if (normalizedTool === "SQL") return "sql";
            if (normalizedTool === "DOCUMENTO" || normalizedTool === "DOCUMENT") return "document";
            if (normalizedTool === "BASH") return "bash";
            return null;
          }).filter(Boolean);
          
          secondaryTools = tools;
        }
      } else if (routerDecision.includes("SQL")) {
        toolName = "sql";
      } else if (routerDecision.includes("DOCUMENTO") || routerDecision.includes("DOCUMENT")) {
        toolName = "document";
      } else if (routerDecision.includes("BASH")) {
        toolName = "bash";
      }
      
      return {
        tool_name: toolName,
        secondary_tools: secondaryTools
      };
    }
  ]);
  
  // Nó 2: SQL Tool Executor
  const sqlToolNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.blue('\nExecuting SQL tool for question:', state.question));
      const result = await tools.sqlTool.process(state.question);
      return { results: { ...state.results, sql: result } };
    }
  ]);

  // Nó 3: Document Tool Executor
  const documentToolNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.blue('\nExecuting Document tool for question:', state.question));
      const result = await tools.documentTool.process(state.question);
      return { results: { ...state.results, document: result } };
    }
  ]);

  // Nó 4: Bash Tool Executor
  const bashToolNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.blue('\nExecuting Bash tool for question:', state.question));
      const result = await tools.bashTool.process(state.question);
      return { results: { ...state.results, bash: result } };
    }
  ]);

  // Nó 5: Multiple Tools Executor
  const multipleToolsNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.blue('\nExecuting Multiple tools for question:', state.question));
      const results = { ...state.results };
      
      // Executar cada ferramenta secundária
      for (const tool of state.secondary_tools) {
        if (tool === "sql") {
          results.sql = await tools.sqlTool.process(state.question);
        } else if (tool === "document") {
          results.document = await tools.documentTool.process(state.question);
        } else if (tool === "bash") {
          results.bash = await tools.bashTool.process(state.question);
        }
      }
      
      return { results };
    }
  ]);

  // Nó 6: Response Generator - Cria a resposta final
  const responseGeneratorNode = RunnableSequence.from([
    async (state) => {
      console.log(chalk.magenta('\nGenerating final response'));
      
      // Formatar as informações de todas as fontes
      let sourcesInfo = "";
      
      // Adicionar resultados SQL
      if (state.results.sql) {
        const sqlResults = state.results.sql;
        
        sourcesInfo += "=== SQL RESULTS ===\n";
        if (sqlResults.error) {
          sourcesInfo += `Error: ${sqlResults.error}\n`;
        } else if (sqlResults.results) {
          sourcesInfo += `Query: ${sqlResults.query}\n`;
          sqlResults.results.forEach((result, index) => {
            sourcesInfo += `Database ${index + 1}: ${result.database}\n`;
            if (result.error) {
              sourcesInfo += `  Error: ${result.error}\n`;
            } else if (result.data) {
              sourcesInfo += `  Data: ${JSON.stringify(result.data, null, 2)}\n`;
            }
          });
        }
        sourcesInfo += "\n";
      }
      
      // Adicionar resultados de documentos
      if (state.results.document) {
        const docResults = state.results.document;
        
        sourcesInfo += "=== DOCUMENT RESULTS ===\n";
        if (docResults.error) {
          sourcesInfo += `Error: ${docResults.error}\n`;
        } else if (docResults.results) {
          docResults.results.forEach((result, index) => {
            sourcesInfo += `Document ${index + 1}: ${result.document}\n`;
            if (result.error) {
              sourcesInfo += `  Error: ${result.error}\n`;
            } else if (result.content) {
              sourcesInfo += `  Content: ${result.content}\n`;
            }
          });
        }
        sourcesInfo += "\n";
      }
      
      // Adicionar resultados bash
      if (state.results.bash) {
        const bashResults = state.results.bash;
        
        sourcesInfo += "=== BASH RESULTS ===\n";
        sourcesInfo += `Command: ${bashResults.command}\n`;
        if (bashResults.error) {
          sourcesInfo += `Error: ${bashResults.error}\n`;
        } else if (bashResults.output) {
          sourcesInfo += `Output: ${bashResults.output}\n`;
          if (bashResults.stderr) {
            sourcesInfo += `Stderr: ${bashResults.stderr}\n`;
          }
        }
        sourcesInfo += "\n";
      }
      
      // Se não houver resultados, retornar mensagem de erro
      if (!sourcesInfo) {
        return {
          final_answer: "Desculpe, não consegui encontrar informações para responder à sua pergunta."
        };
      }
      
      // Formatar o prompt para integrar as respostas
      const prompt = await integrationTemplate.format({
        question: state.question,
        sources_info: sourcesInfo
      });
      
      // Gerar a resposta final usando LLM
      const response = await llm.invoke(prompt);
      
      return {
        final_answer: response.content
      };
    }
  ]);

  // Adicionar nós ao grafo
  graph.addNode("router", routerNode);
  graph.addNode("sql_tool", sqlToolNode);
  graph.addNode("document_tool", documentToolNode);
  graph.addNode("bash_tool", bashToolNode);
  graph.addNode("multiple_tools", multipleToolsNode);
  graph.addNode("response_generator", responseGeneratorNode);

  // Definir as transições entre os nós (fluxo do grafo)
  
  // Roteamento com base na decisão
  graph.addEdge("router", "sql_tool", (state) => state.tool_name === "sql");
  graph.addEdge("router", "document_tool", (state) => state.tool_name === "document");
  graph.addEdge("router", "bash_tool", (state) => state.tool_name === "bash");
  graph.addEdge("router", "multiple_tools", (state) => state.tool_name === "multiple");
  
  // Todas as ferramentas prosseguem para o gerador de resposta
  graph.addEdge("sql_tool", "response_generator");
  graph.addEdge("document_tool", "response_generator");
  graph.addEdge("bash_tool", "response_generator");
  graph.addEdge("multiple_tools", "response_generator");
  
  // O gerador de resposta é o ponto final
  graph.addEdge("response_generator", END);

  // Definir o ponto de entrada do grafo
  graph.setEntryPoint("router");

  // Retornar o grafo configurado
  return graph.compile();
}