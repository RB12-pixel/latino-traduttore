// Funzione serverless di Vercel: fa da intermediario con l'API gratuita di Google Gemini.
// Se Google cambia nome al modello, modifica solo la riga MODELLO.
const MODELLO = "gemini-flash-lite-latest";
// La chiave API resta qui sul server (variabile d'ambiente), mai nel browser.

const LIMITE_PER_MINUTO = 10;   // richieste massime per visitatore al minuto
const MAX_MESSAGGI = 20;        // lunghezza massima della conversazione
const MAX_CARATTERI = 2000;     // lunghezza massima di ogni messaggio

const visite = new Map(); // limite semplice in memoria (vale per singola istanza)

function troppeRichieste(ip) {
  const ora = Date.now();
  const recenti = (visite.get(ip) || []).filter((t) => ora - t < 60_000);
  recenti.push(ora);
  visite.set(ip, recenti);
  return recenti.length > LIMITE_PER_MINUTO;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Metodo non consentito." });
  }

  const ip = (req.headers["x-forwarded-for"] || "").split(",")[0] || "anonimo";
  if (troppeRichieste(ip)) {
    return res.status(429).json({ error: "Troppe richieste, aspetta un minuto." });
  }

  const { system, messages } = req.body || {};
  const valido =
    typeof system === "string" && system.length <= MAX_CARATTERI &&
    Array.isArray(messages) && messages.length > 0 && messages.length <= MAX_MESSAGGI &&
    messages.every(
      (m) => ["user", "assistant"].includes(m.role) &&
             typeof m.content === "string" && m.content.length <= MAX_CARA  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELLO}:generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": process.env.GEMINI_API_KEY,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
          generationConfig: { maxOutputTokens: 800 },
        }),
      }
    );
    const data = await r.json();
    if (r.status === 429) {
      return res.status(429).json({ error: "Limite gratuito raggiunto, riprova tra poco." });
    }
    if (!r.ok) {
      console.error(data);
      return res.status(502).json({ error: "Il servizio IA non ha risposto, riprova." });
    }
    const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
    return res.status(200).json({ text: text || "Nessuna risposta, riprova." });
xt = data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n");
    return res.status(200).json({ text });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Errore del server, riprova." });
  }
}
