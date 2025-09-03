import { PromptTemplate } from "@langchain/core/prompts";

// Template para classificar a consulta e determinar qual ferramenta usar
export const routerTemplate = PromptTemplate.fromTemplate(`
Você é um assistente inteligente que responde perguntas usando diferentes fontes de dados.
Você precisa decidir qual é a melhor fonte para responder à pergunta do usuário.

Fontes disponíveis:
1. SQL: Para consultas relacionadas a produtos, clientes, pedidos ou outras informações estruturadas em um banco de dados.
2. DOCUMENTO: Para informações sobre a empresa, políticas, FAQs ou outros dados em documentos de texto.
3. BASH: Para buscar informações externas como data/hora atual, clima, ou conteúdo da web.
4. MÚLTIPLAS: Quando é necessário combinar informações de várias fontes.

Pergunta do usuário: {question}

Responda apenas com uma das seguintes opções: SQL, DOCUMENTO, BASH ou MÚLTIPLAS.
Se for MÚLTIPLAS, informe quais fontes devem ser usadas no formato: MÚLTIPLAS (SQL,DOCUMENTO).
`);

// Template para gerar consultas SQL a partir de perguntas em linguagem natural
export const sqlQueryTemplate = PromptTemplate.fromTemplate(`
Você é um especialista em SQL. Seu trabalho é gerar uma consulta SQL válida com base na pergunta do usuário.

Esquema do banco de dados:
- Tabela 'products': id, name, category, price, stock
- Tabela 'customers': id, name, email, registration_date
- Tabela 'orders': id, customer_id, order_date, total_amount

Pergunta do usuário: {question}

Gere apenas a consulta SQL, sem explicações adicionais. Certifique-se de que a consulta seja válida e eficiente.
`);

// Template para busca em documentos
export const documentSearchTemplate = PromptTemplate.fromTemplate(`
Você deve responder à pergunta do usuário usando apenas as informações contidas no documento fornecido.
Se a informação não estiver no documento, indique que não possui essa informação.

Documento:
{document_content}

Pergunta do usuário: {question}

Forneça uma resposta concisa e relevante.
`);

// Template para gerar comandos bash
export const bashCommandTemplate = PromptTemplate.fromTemplate(`
Você é um especialista em comandos bash. Seu trabalho é gerar um comando bash simples e seguro para responder à pergunta do usuário.
Use apenas comandos básicos como curl, wget, echo, cat, grep, date e ls.

Pergunta do usuário: {question}

Gere apenas o comando bash, sem explicações adicionais. O comando deve ser seguro, simples e direcionado à pergunta.
`);

// Template para integrar respostas de múltiplas fontes
export const integrationTemplate = PromptTemplate.fromTemplate(`
Você recebeu informações de diferentes fontes de dados e precisa integrá-las para responder à pergunta do usuário.

Pergunta do usuário: {question}

Informações disponíveis:
{sources_info}

Elabore uma resposta completa e coerente que utilize todas as informações relevantes das fontes disponíveis.
Seja claro, conciso e certifique-se de responder exatamente o que foi perguntado.
`);