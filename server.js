
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_CHAT_MODEL || 'gpt-4.1-mini';

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  res.setHeader('Access-Control-Allow-Origin', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }

  if (url.pathname === '/api/health' && req.method === 'GET') {
    res.writeHead(200, {
      'Content-Type': 'application/json'
    });
    return res.end(JSON.stringify({
      ok: true,
      configured: Boolean(API_KEY)
    }));
  }

  if (url.pathname === '/api/chat' && req.method === 'POST') {
    if (!API_KEY) {
      res.writeHead(500, {
        'Content-Type': 'application/json'
      });
      return res.end(JSON.stringify({
        error: 'Chave da OpenAI não configurada.'
      }));
    }

    try {
      let body = '';

      for await (const chunk of req) {
        body += chunk;
        if (body.length > 100000) {
          throw new Error('Mensagem demasiado grande.');
        }
      }

      const data = JSON.parse(body);
      const message = String(data.message || '').trim();

      if (!message) {
        res.writeHead(400, {
          'Content-Type': 'application/json'
        });
        return res.end(JSON.stringify({
          error: 'Escreve uma mensagem.'
        }));
      }

      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${API_KEY}`
          },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              {
                role: 'system',
                content: 'És o Alvânio AI, um assistente inteligente. Responde sempre em português, de forma clara e útil.'
              },
              {
                role: 'user',
                content: message
              }
            ]
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        console.error('Erro OpenAI:', result);
        throw new Error(
          result.error?.message || 'Erro na API da OpenAI.'
        );
      }

      const reply =
        result.choices?.[0]?.message?.content ||
        'Não consegui gerar uma resposta.';

      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8'
      });

      return res.end(JSON.stringify({ reply }));

    } catch (error) {
      console.error('Erro no chat:', error);

      res.writeHead(500, {
        'Content-Type': 'application/json; charset=utf-8'
      });

      return res.end(JSON.stringify({
        error: error.message || 'Erro interno do servidor.'
      }));
    }
  }

  if (req.method === 'GET') {
    const filePath = path.join(__dirname, 'index.html');

    if (fs.existsSync(filePath)) {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8'
      });
      return fs.createReadStream(filePath).pipe(res);
    }
  }

  res.writeHead(404, {
    'Content-Type': 'application/json'
  });

  res.end(JSON.stringify({
    error: 'Página não encontrada.'
  }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('Alvanio AI iniciado na porta ' + PORT);
});
