// Entrada corregida: clave con hash y sal, freno por intentos, y respuesta igual exista o no el usuario.
// Endurecido: usuario por propiedad propia (no del prototipo) y cuerpo con límite de tamaño.
import { createServer } from 'node:http';
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
const PORT = +process.argv[2] || 4102;
const LIMITE = 1e6;
const sal = randomBytes(16);
const hash = c => scryptSync(c, sal, 32);
const usuarios = { ana: hash('ana123'), beto: hash('beto123') };
const intentos = new Map();
const leer = (req, res) => new Promise(r => {
  let b = '', cortado = false;
  req.on('data', c => { if (cortado) return; b += c; if (b.length > LIMITE) { cortado = true; res.writeHead(413).end('petición demasiado grande'); req.resume(); r(undefined); } });
  req.on('end', () => { if (!cortado) r(new URLSearchParams(b)); });
});
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/entrar' && req.method === 'POST') {
    const d = await leer(req, res);
    if (d === undefined) return;
    const ip = req.socket.remoteAddress, n = intentos.get(ip) || 0;
    if (n >= 5) return res.writeHead(429).end('demasiados intentos, espera');
    const usuario = d.get('usuario'), clave = d.get('clave') || '';
    const existe = Object.hasOwn(usuarios, usuario);              // no 'in': __proto__ no cuenta
    const guardado = existe ? usuarios[usuario] : hash('x-no-existe-x');
    const ok = existe && timingSafeEqual(guardado, hash(clave));
    if (!ok) { intentos.set(ip, n + 1); return res.writeHead(401).end('usuario o clave incorrectos'); }
    intentos.delete(ip); return res.writeHead(200).end('bienvenida ' + usuario);
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
