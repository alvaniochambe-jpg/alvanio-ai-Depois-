const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const OpenAI = require('openai');

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  if (req.url === '/api/chat' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => body += chunk);

    req.on('end', async () => {
      try {
        const data = JSON.parse(body);
        const response = await client.responses.create({
          model: 'gpt-4.1-mini',
          input: data.message
        });

        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8'
        });
        res.end(JSON.stringify({ reply: response.output_text }));
      } catch (error) {
        res.writeHead(500, {
          'Content-Type': 'application/json'
        });
        res.end(JSON.stringify({
          error: 'Erro ao responder. Verifica a configuração.'
        }));
      }
    });
    return;
  }

  const filePath = path.join(__dirname, 'index.html');

  fs.readFile(filePath, (error, content) => {
    if (error) {
      res.writeHead(404);
      return res.end('Página não encontrada');
    }

    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8'
    });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log('Alvanio AI iniciado!');
});
