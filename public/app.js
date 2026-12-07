const promptInput = document.getElementById("prompt");
const sendButton = document.getElementById("send");
const messages = document.getElementById("messages");
const welcome = document.getElementById("welcome");

function addMessage(author, content, type = "") {
  welcome.style.display = "none";

  const box = document.createElement("div");
  box.className = `message ${type}`;

  const title = document.createElement("strong");
  title.textContent = author;

  const text = document.createElement("div");
  text.textContent = content;

  box.append(title, text);
  messages.appendChild(box);
  box.scrollIntoView({ behavior: "smooth" });

  return { box, text };
}

async function updateStatus() {
  const label = document.getElementById("connection");

  try {
    const response = await fetch("/api/status");
    const data = await response.json();

    label.textContent = data.ai
      ? "● IA local conectada"
      : "○ IA local desconectada";
  } catch {
    label.textContent = "Servidor indisponível";
  }
}

async function sendMessage() {
  const message = promptInput.value.trim();

  if (!message || sendButton.disabled) return;

  addMessage("Você", message, "user");
  promptInput.value = "";
  sendButton.disabled = true;
  sendButton.textContent = "Trabalhando...";

  const loading = addMessage(
    "NicolasManus",
    "Os agentes estão trabalhando na sua tarefa..."
  );

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Erro na execução.");
    }

    loading.box.remove();

    for (const agent of data.agents) {
      addMessage(agent.agent, agent.answer);
    }

    addMessage("Nicolas Manager — Resultado final", data.answer);
  } catch (error) {
    loading.text.textContent = error.message;
  } finally {
    sendButton.disabled = false;
    sendButton.textContent = "Executar ↗";
    updateStatus();
  }
}

function suggest(value) {
  promptInput.value = value;
  promptInput.focus();
}

function clearChat() {
  messages.replaceChildren();
  welcome.style.display = "block";
  promptInput.value = "";
}

promptInput.addEventListener("keydown", event => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    sendMessage();
  }
});

updateStatus();
