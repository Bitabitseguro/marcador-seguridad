// Aviso de pago corregido: valida el checksum de Wompi (SHA256 de properties+timestamp+secreto) y el monto.
// Endurecido: sin secreto por defecto (si falta la variable de entorno, se rechaza todo) y JSON mal formado no tumba el proceso.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
const PORT = +process.argv[2] || 4114;
const LIMITE = 1e6;
const SECRETO = process.env.WOMPI_EVENTOS;   // sin valor por defecto: si no está, no se puede validar y todo se rechaza
const pedidos = { 'REF1': { total: 90000, estado: 'nuevo' }, 'REF2': { total: 50000, estado: 'nuevo' } };
const valor = (obj, ruta) => ruta.split('.').reduce((o, k) => o?.[k], obj);
const leer = (req, res) => new Promise(r => {
  let b = '', cortado = false;
  req.on('data', c => { if (cortado) return; b += c; if (b.length > LIMITE) { cortado = true; res.writeHead(413).end('petición demasiado grande'); req.resume(); r(undefined); } });
  req.on('end', () => { if (cortado) return; try { r(JSON.parse(b || '{}')); } catch { r(null); } });
});
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/eventos' && req.method === 'POST') {
    const d = await leer(req, res);
    if (d === undefined) return;
    if (!d || typeof d !== 'object') return res.writeHead(400).end('petición no válida');
    const t = d?.data?.transaction;
    const props = d?.signature?.properties || [];
    const cadena = props.map(p => valor(d.data, p)).join('') + d.timestamp + SECRETO;
    const esperado = createHash('sha256').update(cadena).digest('hex').toUpperCase();
    if (!SECRETO || !d?.signature?.checksum || d.signature.checksum.toUpperCase() !== esperado) return res.writeHead(401).end('firma no válida');
    const p = pedidos[t?.reference];
    if (p && t?.status === 'APPROVED' && t?.amount_in_cents === p.total) { p.estado = 'pagado'; return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ estado: p.estado })); }
    return res.writeHead(200).end('{}');
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
