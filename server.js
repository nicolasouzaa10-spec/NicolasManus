const http = require("http");
const fs = require("fs");
const path = require("path");
const { runAgents } = require("./agents/manager");

const PORT = 3000;
const HOST = "127.0.0.1";
const PUBLIC = path.join(__dirname, "public");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

function send(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8"
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 100000) {
        reject(new Error("Requisição muito grande"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch {
        reject(new Error("JSON inválido"));
      }
    });
    req.on("error", reject);
  });
}

async function checkAI() {
  const base = process.env.AI_URL || "http://127.0.0.1:8080";
  try {
    const response = await fetch(`${base}/v1/models`, {
      signal: AbortSignal.timeout(3000)
    });
    return response.ok;
  } catch {
    return false;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${HOST}:${PORT}`);

  if (req.method === "GET" && url.pathname === "/api/status") {
    return send(res, 200, {
      name: "NicolasManus",
      version: "0.1.0",
      server: "online",
      ai: await checkAI(),
      engine: "llama.cpp compatible API"
    });
  }

  if (req.method === "POST" && url.pathname === "/api/chat") {
    try {
      const body = await readBody(req);
      const message = String(body.message || "").trim();

      if (!message) {
        return send(res, 400, { error: "Digite uma tarefa." });
      }

      if (message.length > 5000) {
        return send(res, 400, { error: "Limite de 5000 caracteres." });
      }

      const result = await runAgents(message);
      return send(res, 200, result);
    } catch (error) {
      return send(res, 500, { error: error.message });
    }
  }

  if (req.method === "GET") {
    const requested = url.pathname === "/"
      ? "index.html"
      : decodeURIComponent(url.pathname.slice(1));

    const file = path.resolve(PUBLIC, requested);

    if (!file.startsWith(PUBLIC + path.sep)) {
      return send(res, 403, { error: "Acesso negado." });
    }

    fs.readFile(file, (error, content) => {
      if (error) {
        res.writeHead(404);
        return res.end("Arquivo não encontrado");
      }

      res.writeHead(200, {
        "Content-Type": MIME[path.extname(file)] || "application/octet-stream"
      });
      res.end(content);
    });
    return;
  }

  send(res, 404, { error: "Rota não encontrada." });
});

server.listen(PORT, HOST, () => {
  console.log("");
  console.log("================================");
  console.log("       NICOLASMANUS v0.1.0");
  console.log("================================");
  console.log(`Painel: http://${HOST}:${PORT}`);
  console.log("Servidor iniciado!");
  console.log("");
});
