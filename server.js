
const http = require("node:http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
    return res.end("Alvânio AI está online!");
  }

  if (req.url === "/chat" && req.method === "POST") {
    if (!API_KEY) {
      res.writeHead(500);
      return res.end(JSON.stringify({ error: "Chave API não configurada." }));
    }

    let body = "";

    req.on("data", chunk => body += chunk);

    req.on("end", async () => {
      try {
        const data = JSON.parse(body);
        const message = data.message;

        if (!message) throw new Error("Mensagem vazia.");

        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${API_KEY}`
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            messages: [
              {
                role: "system",
                content: "Tu és o Alvânio AI, um assistente inteligente. Responde sempre em português claro."
              },
              {
                role: "user",
                content: message
              }
            ]
          })
        });

        const result = await response.json();

        if (!response.ok) {
          console.error("Erro OpenAI:", response.status, result);
          throw new Error("Falha na comunicação com a inteligência artificial.");
        }

        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({
          reply: result.choices[0].message.content
        }));

      } catch (error) {
        console.error("Erro no chat:", error.message);
        res.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ error: error.message }));
      }
    });

    return;
  }

  res.writeHead(404);
  res.end("Página não encontrada.");
});

server.listen(PORT, () => {
  console.log("Alvânio AI iniciado na porta " + PORT);
});
