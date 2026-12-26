const $ = id => document.getElementById(id);
const CLAVE = 'jarvis.chat';
let historial = [];
try { historial = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch {}
let pendiente = false;

function estado(nombre, etiqueta) {
  $('nucleo').dataset.estado = nombre;
  $('estado').textContent = etiqueta;
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(historial.slice(-100))); return true; }
  catch { return false; }
}
function pintar(m) {
  const d = document.createElement('div');
  d.className = 'msg ' + m.quien;
  d.textContent = m.texto;
  $('chat').appendChild(d);
  $('chat').scrollTop = $('chat').scrollHeight;
}
function agregar(quien, texto, aviso) {
  const m = { quien, texto };
  if (aviso) m.aviso = true;   // los avisos de error no se envían a la IA
  historial.push(m); pintar(m);
  return guardar();
}
let ia = null;
try { ia = JSON.parse(localStorage.getItem('jarvis.ia')); } catch {}

async function preguntar(conexion, mensajes) {
  const r = await fetch(conexion.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Clave': conexion.clave },
    body: JSON.stringify({ mensajes }),
    signal: AbortSignal.timeout(40000)
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.texto) throw new Error(d.error || 'el servidor respondió ' + r.status);
  return d.texto;
}
async function enviar(texto) {
  texto = texto.trim();
  if (!texto || pendiente) return;
  pendiente = true;
  agregar('usuario', texto);
  $('entrada').value = '';
  estado('pensando', 'Procesando…');
  let respuesta = responder(texto), aviso = false;
  if (respuesta === null) {
    if (!ia) { respuesta = 'Aún no tengo IA conectada. Toque "Conectar IA".'; aviso = true; }
    else {
      try { respuesta = await preguntar(ia, historial.filter(m => !m.aviso).slice(-12)); }
      catch (e) { respuesta = 'No pude consultar la IA: ' + e.message; aviso = true; }
    }
  }
  const ok = agregar('jarvis', respuesta, aviso);
  pendiente = false;
  estado('listo', ok ? 'En línea' : 'En línea (no puedo guardar el chat)');
}
async function conectar() {
  if (pendiente) return;
  const url = prompt('Pegue la dirección de su Worker (termina en workers.dev)', ia?.url || 'https://jarvis-cerebro.sdopdop334.workers.dev')?.trim();
  if (!url) return;
  const clave = prompt('Escriba su clave de acceso (la que usted inventó, NO la de Gemini)')?.trim();
  if (!clave) return;
  const nueva = { url: url.startsWith('http') ? url : 'https://' + url, clave };
  pendiente = true;
  estado('pensando', 'Conectando…');
  try {
    const texto = await preguntar(nueva, [{ quien: 'usuario', texto: 'Preséntate en una frase.' }]);
    ia = nueva;
    try { localStorage.setItem('jarvis.ia', JSON.stringify(ia)); } catch {}
    agregar('jarvis', texto);
  } catch (e) {
    agregar('jarvis', 'No pude conectar con ' + nueva.url + ' : ' + e.message, true);
  }
  pendiente = false;
  estado('listo', 'En línea');
}
function saludar() {
  agregar('jarvis', 'Sistemas iniciados. Soy JARVIS. Escriba "ayuda" para conocer mis funciones.');
}

$('conectar').addEventListener('click', conectar);
$('form').addEventListener('submit', e => { e.preventDefault(); enviar($('entrada').value); });
$('herramientas').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.cmd) enviar(b.dataset.cmd);
  if (b.dataset.rellenar) { $('entrada').value = b.dataset.rellenar; $('entrada').focus(); }
});
$('borrar').addEventListener('click', () => {
  if (pendiente || !confirm('¿Borrar toda la conversación guardada?')) return;
  historial = []; $('chat').textContent = '';
  estado('listo', 'En línea');
  saludar();
});
function tic() { $('reloj').textContent = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }); }
tic(); setInterval(tic, 1000);

historial.length ? historial.forEach(pintar) : saludar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
