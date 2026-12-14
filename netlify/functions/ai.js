// netlify/functions/ai.js — Studio d'Ingénierie Pédagogique — Version 1000 (Édition Prestige)
// Optimisation anti-502 : timeout contrôlé, modèles Flash-Lite ultra-rapides, JSON strict et diagnostics clairs.

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS, GET"
};

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("", { status: 204, headers: CORS_HEADERS });
  }

  if (req.method === "GET") {
    const hasKey = Boolean((process.env.GEMINI_API_KEY || "").trim());
    return new Response(
      JSON.stringify({
        status: "ok",
        engine: "Studio Ingénierie Pédagogique v1000",
        configured: hasKey
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Méthode non autorisée" }),
      { status: 405, headers: CORS_HEADERS }
    );
  }

  try {
    const payload = await req.json();
    const {
      prompt,
      systemInstruction,
      expectJson = false,
      temperature = 0.65,
      maxOutputTokens = 4096
    } = payload || {};

    if (!prompt || typeof prompt !== "string") {
      return new Response(
        JSON.stringify({ error: "Le prompt est vide ou invalide." }),
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "Variable GEMINI_API_KEY absente dans Netlify (vérifiez l'orthographe avec les deux tirets bas _)."
        }),
        { status: 500, headers: CORS_HEADERS }
      );
    }

    // Priorité aux modèles Flash-Lite ultra-rapides (évite la limite de 10s sur Netlify gratuit)
    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash"
    ];

    const startTime = Date.now();
    const MAX_TOTAL_MS = 9000;
    let lastError = "Erreur inconnue de l'API Gemini";

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const elapsed = Date.now() - startTime;
      const remaining = MAX_TOTAL_MS - elapsed;
      if (remaining < 1800) {
        lastError = "Temps serveur Netlify presque écoulé (limite 10s) — réessayez avec un sujet plus concis.";
        break;
      }

      const body = {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: Number(temperature) || 0.65,
          maxOutputTokens: Math.min(Number(maxOutputTokens) || 4096, 8192)
        }
      };

      if (expectJson) {
        body.generationConfig.responseMimeType = "application/json";
      }

      if (systemInstruction && typeof systemInstruction === "string") {
        body.systemInstruction = {
          parts: [{ text: systemInstruction }]
        };
      }

      const controller = new AbortController();
      // Donne jusqu'à 7.8s au premier modèle, ou le temps restant aux suivants
      const timeoutMs = i === 0 ? Math.min(7800, remaining) : remaining;
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal
        });
        clearTimeout(timer);

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          const text = (data.candidates?.[0]?.content?.parts || [])
            .map((p) => p.text || "")
            .join("")
            .trim();

          if (text) {
            return new Response(
              JSON.stringify({ text, model }),
              { status: 200, headers: CORS_HEADERS }
            );
          }
          lastError = `Réponse vide du modèle ${model}`;
        } else {
          const apiMsg = data?.error?.message || `HTTP ${response.status}`;
          lastError = `${model}: ${apiMsg}`;
          // Si clé invalide, inutile de tester d'autres modèles
          if (response.status === 401 || response.status === 403 || /API_KEY_INVALID/i.test(apiMsg)) {
            break;
          }
        }
      } catch (err) {
        clearTimeout(timer);
        if (err.name === "AbortError") {
          lastError = `Délai dépassé sur ${model} (${Math.round(timeoutMs / 1000)}s)`;
        } else {
          lastError = `Erreur réseau sur ${model}: ${err.message}`;
        }
      }
    }

    return new Response(
      JSON.stringify({ error: lastError }),
      { status: 502, headers: CORS_HEADERS }
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: `Erreur serveur: ${e.message}` }),
      { status: 500, headers: CORS_HEADERS }
    );
  }
};
