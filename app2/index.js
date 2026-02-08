const http = require('http');

const port = process.env.PORT ? Number(process.env.PORT) : 3001;
const targetHost = process.env.TARGET_HOST || 'localhost';
const targetPort = process.env.TARGET_PORT ? Number(process.env.TARGET_PORT) : 3002;

const server = http.createServer((req, res) => {
  const now = new Date().toISOString();
  const { method, url, headers, socket } = req;
  const rewrittenUrl = url.replace('/abc/2.0/', '/');

  console.log('--- Incoming Request ---');
  console.log('Time:', now);
  console.log('Remote:', socket.remoteAddress + ':' + socket.remotePort);
  console.log('Method:', method);
  console.log('URL:', url);
  console.log('Rewritten URL:', rewrittenUrl);
  console.log('HTTP Version:', req.httpVersion);
  console.log('Headers:', headers);
  console.log('------------------------');

  const proxyReq = http.request(
    {
      host: targetHost,
      port: targetPort,
      method,
      path: rewrittenUrl,
      headers: { ...headers, host: `${targetHost}:${targetPort}` },
    },
    (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
      proxyRes.pipe(res);
    }
  );

  proxyReq.on('error', (err) => {
    console.error('Proxy error:', err.message);
    res.writeHead(502, { 'Content-Type': 'text/plain' });
    res.end('Bad Gateway\n');
  });

  req.pipe(proxyReq);
});

server.listen(port, () => {
  console.log(`Server listening on http://localhost:${port}`);
});
