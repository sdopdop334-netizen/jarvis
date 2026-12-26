// Cerebro local de la etapa 1. En la etapa 2 se conectará aquí la IA.
const TRATO = 'señor'; // cambie cómo quiere que le llame JARVIS

function calcular(expr) {
  const t = expr.replace(/\s+/g, '');
  let i = 0;
  const come = c => (t[i] === c ? (i++, true) : false);
  function suma() {
    let v = producto();
    for (;;) {
      if (come('+')) v += producto();
      else if (come('-')) v -= producto();
      else return v;
    }
  }
  function producto() {
    let v = signo();
    for (;;) {
      if (come('*')) v *= signo();
      else if (come('/')) v /= signo();
      else return v;
    }
  }
  function signo() {
    if (come('-')) return -signo();
    if (come('√')) return Math.sqrt(signo());
    const base = primario();
    return come('^') ? base ** signo() : base;
  }
  function primario() {
    if (come('(')) {
      const v = suma();
      if (!come(')')) throw new Error('paréntesis');
      return v;
    }
    const m = /^(\d+\.?\d*|\.\d+)/.exec(t.slice(i));
    if (!m) throw new Error('número');
    i += m[0].length;
    return Number(m[0]);
  }
  const r = suma();
  if (i !== t.length || !Number.isFinite(r)) throw new Error('expresión');
  return r;
}

function aExpresion(texto) {
  return texto
    .replace(/^(jarvis[, ]*)?[¿]?(calcula|calcular|cu[aá]nto es|cu[aá]nto son)\s*/i, '')
    .replace(/[¿?=]/g, '')
    .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')   // 1,000 = mil
    .replace(/(\d),(\d)/g, '$1.$2')           // 2,5 = 2.5
    .replace(/(\d+(\.\d+)?)\s*(%|por ciento)\s*de\s*/gi, '($1/100)*')
    .replace(/ra[ií]z( cuadrada)? de/gi, '√')
    .replace(/elevado a( la)?/gi, '^')
    .replace(/dividido (entre|por)|entre|÷/gi, '/')
    .replace(/multiplicado por|por|×|(?<=\d\s*)x(?=\s*\d)/gi, '*')
    .replace(/m[aá]s/gi, '+')
    .replace(/menos/gi, '-')
    .trim();
}

function responder(texto, ahora = new Date()) {
  const limpio = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,]/g, '').trim().replace(/^(hola )?jarvis /, '');

  if (/^(hola|buenos dias|buenas tardes|buenas noches|jarvis|hola jarvis)$/.test(limpio))
    return `A sus órdenes, ${TRATO}. Sistemas básicos en línea; mi genialidad completa llega en la etapa 2.`;
  if (/^(que )?hora( es)?$/.test(limpio))
    return `Son las ${ahora.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}, ${TRATO}.`;
  if (/^(que )?(fecha|dia)( es)?( hoy)?$/.test(limpio))
    return `Hoy es ${ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`;
  if (/^(ayuda|que puedes hacer)$/.test(limpio))
    return 'Por ahora puedo:\n• decir la hora y la fecha\n• calcular: "calcula (12+8)*3", "15% de 240", "raíz de 81"\n• conservar esta conversación en su teléfono\n\nTodavía no tengo IA, voz, memoria de datos ni internet.';

  const expr = aExpresion(texto.trim());
  if (/\d/.test(expr) && /^[\d\s.+\-*/^()√]+$/.test(expr)) {
    try {
      return `Resultado: ${Number(calcular(expr).toPrecision(12))}`;
    } catch {
      return 'Esa operación no está definida o está incompleta. Revísela, por favor.';
    }
  }
  return `Aún no puedo responder eso, ${TRATO}: mi cerebro de IA se instala en la etapa 2. Escriba "ayuda" para ver lo que sí hago.`;
}

if (typeof module !== 'undefined') module.exports = { responder, calcular };
