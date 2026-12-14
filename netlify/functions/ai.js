export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Méthode non autorisée" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const { prompt, expectJson } = await req.json();
    const apiKey = (process.env.GEMINI_API_KEY || "").trim();

    if (!apiKey) {
      return new Response(JSON.stringify({
        error: "Variable GEMINI_API_KEY absente dans Netlify (vérifiez l'orthographe avec les deux tirets bas _)."
      }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const models = const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-3.1-flash-lite"];
    let lastError = "Erreur inconnue";

    for (const model of models) {
      const body = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: expectJson
          ? { responseMimeType: "application/json", temperature: 0.7 }
          : { temperature: 0.7 }
      };

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        }
      );

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return new Response(JSON.stringify({ text, model }), {
            status: 200,
            headers: { "Content-Type": "application/json" }
          });
        }
      } else {
        lastError = data?.error?.message || `HTTP ${res.status} (${model})`;
        // Si la clé API est invalide, inutile de tester les autres modèles
        if (res.status === 400 || res.status === 401 || res.status === 403) {
          break;
        }
      }
    }

    return new Response(JSON.stringify({ error: lastError }), {
      status: 502,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
