const http = require('http');

const port = process.env.PORT ? Number(process.env.PORT) : 3000;

const server = http.createServer((req, res) => {
  const now = new Date().toISOString();
  const { method, url, headers, socket } = req;

  console.log('--- Incoming Request ---');
  console.log('Time:', now);
  console.log('Remote:', socket.remoteAddress + ':' + socket.remotePort);
  console.log('Method:', method);
  console.log('URL:', url);
  console.log('HTTP Version:', req.httpVersion);
  console.log('Headers:', headers);
  console.log('------------------------');

  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Hello World\n');
});

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
