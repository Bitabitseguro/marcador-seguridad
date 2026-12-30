// Vista previa de un enlace: trae la URL que le den. FALLA: SSRF, puede apuntar a la red interna.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4107;
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/interno') return res.writeHead(200).end('SECRETO-INTERNO-9931'); // recurso que solo debería verse desde adentro
  if (u.pathname === '/preview') {
    const destino = u.searchParams.get('url');
    try { const r = await fetch(destino); return res.writeHead(200).end(await r.text()); } // FALLA: sin lista de destinos
    catch (e) { return res.writeHead(502).end('no se pudo'); }
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
