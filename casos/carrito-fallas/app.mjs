// Carrito: confía en el precio y el total que manda el navegador. FALLA: se paga lo que uno quiera.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4111;
const leer = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(JSON.parse(b || '{}'))); });
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/comprar' && req.method === 'POST') {
    const d = await leer(req);
    const total = d.total; // FALLA: el total viene del cliente, no del catálogo
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ cobrado: total }));
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
