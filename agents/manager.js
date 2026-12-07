const AI_URL = process.env.AI_URL || "http://127.0.0.1:8080";
const MODEL = process.env.AI_MODEL || "local-model";

const agents = [
  {
    name: "Nicolas Research",
    role: "Pesquisa e organização de informações",
    instruction: "Investigue a tarefa com raciocínio cuidadoso. Separe fatos, hipóteses e informações que precisam ser verificadas."
  },
  {
    name: "Nicolas Analyst",
    role: "Análise e planejamento",
    instruction: "Analise a tarefa, identifique problemas, requisitos e proponha um plano organizado."
  },
  {
    name: "Nicolas Coder",
    role: "Programação e soluções técnicas",
    instruction: "Examine a tarefa pelo lado técnico. Sugira soluções práticas, código quando necessário e possíveis erros."
  }
];

async function askAI(system, message) {
  const response = await fetch(`${AI_URL}/v1/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    signal: AbortSignal.timeout(180000),
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.4,
      max_tokens: 700,
      messages: [
        { role: "system", content: system },
        { role: "user", content: message }
      ]
    })
  });

  if (!response.ok) {
    throw new Error(
      `Motor de IA respondeu com erro HTTP ${response.status}.`
    );
  }

  const data = await response.json();
  const answer = data.choices?.[0]?.message?.content;

  if (!answer) {
    throw new Error("O modelo não retornou uma resposta.");
  }

  return answer;
}

async function runAgents(task) {
  const results = [];

  for (const agent of agents) {
    const answer = await askAI(
      `Você é ${agent.name}, especialista em ${agent.role}. ${agent.instruction} Seja claro e objetivo. Não invente pesquisas realizadas nem ações executadas.`,
      task
    );

    results.push({
      agent: agent.name,
      role: agent.role,
      answer
    });
  }

  const combined = results.map(item =>
    `${item.agent}:\n${item.answer}`
  ).join("\n\n");

  const finalAnswer = await askAI(
    "Você é Nicolas Manager, coordenador de uma equipe de agentes de IA. Combine as análises, elimine repetições e entregue uma resposta útil em português. Não afirme que ações externas foram executadas se isso não aconteceu.",
    `Tarefa original:\n${task}\n\nRelatórios dos agentes:\n${combined}`
  );

  return {
    success: true,
    task,
    manager: "Nicolas Manager",
    agents: results,
    answer: finalAnswer
  };
}

module.exports = { runAgents };
