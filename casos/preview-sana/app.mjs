// Vista previa corregida: solo direcciones públicas, nunca la red interna.
import { createServer } from 'node:http';
import { lookup } from 'node:dns/promises';
const PORT = +process.argv[2] || 4108;
const privada = ip => /^(127\.|10\.|192\.168\.|169\.254\.|::1|localhost)/.test(ip) || /^172\.(1[6-9]|2\d|3[01])\./.test(ip);
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/interno') return res.writeHead(200).end('SECRETO-INTERNO-9931'); // recurso que solo debería verse desde adentro
  if (u.pathname === '/preview') {
    try {
      const destino = new URL(u.searchParams.get('url'));
      if (destino.protocol !== 'https:' && destino.protocol !== 'http:') throw 0;
      const { address } = await lookup(destino.hostname);
      if (privada(destino.hostname) || privada(address)) return res.writeHead(400).end('destino no permitido');
      const r = await fetch(destino); return res.writeHead(200).end(await r.text());
    } catch (e) { return res.writeHead(400).end('enlace no válido'); }
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
