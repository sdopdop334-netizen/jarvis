const ORIGEN = 'https://sdopdop334-netizen.github.io';
const MODELOS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const PERSONA = 'Eres JARVIS, asistente personal. Hablas español de México, eres educado, inteligente, eficiente y con un toque de humor. Llamas "señor" al usuario. Respondes breve y claro, en texto simple sin Markdown, salvo que pidan más detalle. No tienes internet ni puedes controlar el teléfono: si te piden algo así, dilo con honestidad.';

export default {
  async fetch(request, env) {
    const cab = {
      'Access-Control-Allow-Origin': ORIGEN,
      'Access-Control-Allow-Headers': 'Content-Type, X-Clave',
      'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };
    const json = (datos, status = 200) => Response.json(datos, { status, headers: cab });
    if (request.method === 'OPTIONS') return new Response(null, { headers: cab });
    if (request.method === 'GET')
      return json({ cerebro: 'en línea', claveGemini: !!env.GEMINI_API_KEY, claveAcceso: !!env.CLAVE_ACCESO });
    if (request.method !== 'POST') return json({ error: 'Método no permitido' }, 405);
    if (!env.GEMINI_API_KEY || !env.CLAVE_ACCESO) return json({ error: 'Faltan los secretos en Cloudflare' }, 500);
    if ((request.headers.get('X-Clave') || '').trim() !== env.CLAVE_ACCESO.trim()) return json({ error: 'Clave de acceso incorrecta' }, 401);

    let mensajes;
    try { ({ mensajes } = await request.json()); } catch {}
    if (!Array.isArray(mensajes) || !mensajes.length) return json({ error: 'Mensaje vacío' }, 400);
    const contents = mensajes.slice(-12).map(m => ({
      role: m.quien === 'usuario' ? 'user' : 'model',
      parts: [{ text: String(m.texto).slice(0, 4000) }]
    }));
    while (contents.length && contents[0].role !== 'user') contents.shift();

    let fallo = 'sin respuesta';
    for (const modelo of MODELOS) try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY.trim() },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: PERSONA }] }, contents })
      });
      const d = await r.json().catch(() => ({}));
      const texto = d.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('').trim();
      if (r.ok && texto) return json({ texto });
      fallo = `${r.status} ${d.error?.message || 'respuesta vacía'}`;
    } catch {
      // no se muestra el detalle: podría incluir la clave
      fallo = 'no se pudo llamar; revise que GEMINI_API_KEY esté bien pegada';
    }
    return json({ error: 'Gemini: ' + fallo }, 502);
  }
};
