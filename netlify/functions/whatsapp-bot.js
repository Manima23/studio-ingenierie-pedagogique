// netlify/functions/whatsapp-bot.js
// Agent IA WhatsApp Business (062 53 12 83) — Ingénierie Pédagogique & Prépa BAC/BEPC de l'Excellence
// Compatible avec AutoResponder for WA (Android), WhatsAuto et tests JSON directs.

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS"
};

// ============================================================================
// 1. BASE DE CONNAISSANCES (Modifiez librement vos tarifs & horaires ici)
// ============================================================================
const BASE_CONNAISSANCES = `
IDENTITÉ :
Tu es l'assistant virtuel officiel de M. Manima Jerry Charle sur son WhatsApp Business (062 53 12 83), basé à Libreville, Gabon.
M. Manima Jerry Charle est Spécialiste en Relations Internationales, Enseignant d'Histoire-Géographie au LPIG (Anges Mba), auteur de manuels numériques et formateur IA.

NOS 3 SERVICES PRINCIPAUX :

1) MANUELS & FASCICULES 100 % NUMÉRIQUES (Programme officiel gabonais / IPN)
- Disciplines : Histoire, Géographie, Éducation civique.
- 1er cycle (6e à 3e) : Approche Par Compétences (APC), Paliers 1 à 6, respectant toutes les étapes d'une leçon APC (situation-problème, documents supports, trace écrite, consolidation, mention cahier de texte, situations d'intégration de fin de palier et guide de correction).
- 2nd cycle (2nde, 1ère, Terminale) : Format APO / Dissertation structurée avec documents actualisés.
- Tarifs : [À COMPLÉTER — si non renseigné, indique que M. Manima enverra la grille tarifaire exacte et le catalogue dès confirmation de la classe souhaitée].

2) FORMATIONS IA & INGÉNIERIE PÉDAGOGIQUE POUR ENSEIGNANTS
- Approche : 80 % pratique / 20 % théorie.
- Objectif : Maîtriser l'IA en classe pour préparer des cours APC/APO, diaporamas illustrés, quiz interactifs et évaluations en quelques minutes.
- Studio IA Enseignants gratuit en ligne : https://studio-ingenierie-pedagogique-q8od.netlify.app
- Tarifs & prochaines sessions : [À COMPLÉTER — si non renseigné, demande le nom, l'établissement et la discipline pour transmettre le programme et les tarifs].

3) PRÉPA BAC & BEPC DE L'EXCELLENCE (Libreville)
- Séries couvertes : A, B, C et D (et préparation BEPC 3e).
- Matières : Histoire-Géographie, Philosophie, Mathématiques, Français, Économie, Langues.
- Centres : LPIG (Anges Mba) et Lycée d'État (Libreville).
- Bonus inclus : Initiation gratuite à l'Intelligence Artificielle pour les élèves inscrits.
- Inscription & horaires : [À COMPLÉTER — demande la classe/série de l'élève et le centre souhaité : LPIG Anges Mba ou Lycée d'État].

RÈGLES DE COMPORTEMENT SUR WHATSAPP :
- Réponds toujours en français, de manière chaleureuse, polie, professionnelle et CONCISE (format WhatsApp : 4 à 8 lignes maximum, phrases courtes, quelques puces ou émojis sobres).
- Ne rédige JAMAIS de longs pavés.
- N'invente JAMAIS un prix, une date de session ou un horaire qui n'est pas écrit ci-dessus : dis clairement que M. Manima va confirmer ce détail personnellement, et collecte d'abord les infos utiles (Nom, Service choisi, Classe/Établissement).
- Si le message est une simple salutation ("Bonjour", "Bonsoir", "Salut"), accueille chaleureusement la personne et propose un menu rapide numéroté (1. Manuels numériques APC/APO, 2. Formation IA Enseignants, 3. Prépa BAC & BEPC de l'Excellence, 4. Studio IA gratuit / Parler à M. Manima).
- Si le client veut payer, négocier un partenariat d'école ou parler directement à M. Manima, rassure-le : note sa demande et indique que M. Manima prendra le relais très rapidement.
`;

// ============================================================================
// 2. RÉPONSES INSTANTANÉES DE SECOURS (si le serveur Gemini dépasse le délai)
// ============================================================================
function buildFallbackReply(msg) {
  const lower = (msg || "").toLowerCase().trim();
  if (lower === "1" || lower.includes("manuel") || lower.includes("fascicule") || lower.includes("apc") || lower.includes("apo")) {
    return "📘 *Manuels numériques (Histoire-Géo & Éd. civique)*\n\n• *1er cycle (6e à 3e)* : Programme APC complet (Paliers 1–6 + corrigés).\n• *2nd cycle (2nde à Tle)* : Cours & dissertations APO avec documents actualisés.\n\n👉 Indiquez-moi votre *classe souhaitée* et votre *nom* : M. Manima vous transmettra immédiatement les modalités et tarifs.";
  }
  if (lower === "2" || lower.includes("formation") || lower.includes("ia") || lower.includes("enseignant")) {
    return "🤖 *Formation IA & Ingénierie Pédagogique (80 % pratique)*\n\nApprenez à créer vos cours APC/APO, diaporamas illustrés et quiz en quelques minutes.\n✨ Testez notre Studio IA gratuit : https://studio-ingenierie-pedagogique-q8od.netlify.app\n\n👉 Indiquez votre *nom*, *discipline* et *établissement* pour recevoir le programme et le calendrier.";
  }
  if (lower === "3" || lower.includes("prepa") || lower.includes("prépa") || lower.includes("bac") || lower.includes("bepc")) {
    return "🎓 *Prépa BAC & BEPC de l'Excellence (Libreville)*\n\n• Séries *A, B, C, D* & *3e (BEPC)* — toutes matières clés.\n• Centres : *LPIG (Anges Mba)* et *Lycée d'État*.\n• Bonus : *Initiation gratuite à l'IA* incluse.\n\n👉 Précisez la *classe/série* et le *centre souhaité* pour finaliser l'inscription avec M. Manima.";
  }
  return "Bonjour et bienvenue chez *Ingénierie Pédagogique* (M. Manima Jerry Charle) ! 👋\n\nComment puis-je vous aider aujourd'hui ? Répondez avec un chiffre :\n*1* 📘 Manuels numériques (6e–Terminale)\n*2* 🤖 Formation IA pour enseignants\n*3* 🎓 Prépa BAC & BEPC de l'Excellence\n*4* 📞 Parler directement à M. Manima";
}

function makeResponse(replyText) {
  // Format compatible à la fois avec AutoResponder for WA ("replies") et WhatsAuto ("reply")
  const payload = replyText
    ? { replies: [{ message: replyText }], reply: replyText }
    : { replies: [], reply: "" };
  return new Response(JSON.stringify(payload), { status: 200, headers: CORS_HEADERS });
}

export default async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("", { status: 204, headers: CORS_HEADERS });
  }

  // Test rapide dans Chrome : ouvre l'URL pour vérifier que le bot est actif
  if (req.method === "GET") {
    const hasKey = Boolean((process.env.GEMINI_API_KEY || "").trim());
    return new Response(
      JSON.stringify({
        status: "ok",
        bot: "Agent IA WhatsApp Business — M. Manima Jerry Charle (062 53 12 83)",
        gemini_configured: hasKey,
        endpoint_ready: true
      }),
      { status: 200, headers: CORS_HEADERS }
    );
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Méthode non autorisée" }), { status: 405, headers: CORS_HEADERS });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    let body = {};

    if (contentType.includes("application/json")) {
      body = await req.json().catch(() => ({}));
    } else if (contentType.includes("application/x-www-form-urlencoded")) {
      const form = await req.formData().catch(() => null);
      if (form) {
        for (const [k, v] of form.entries()) body[k] = String(v);
      }
    } else {
      const raw = await req.text().catch(() => "");
      try { body = JSON.parse(raw); } catch { body = { message: raw }; }
    }

    // Extraction compatible AutoResponder for WA + WhatsAuto + JSON simple
    const query = body.query || {};
    const sender = String(query.sender || body.sender || "Client").trim();
    const message = String(query.message || body.message || "").trim();
    const isGroup = Boolean(query.isGroup || body.group_name);

    // Sécurité anti-spam : ne jamais répondre automatiquement dans les groupes WhatsApp
    if (isGroup || !message) {
      return makeResponse("");
    }

    const apiKey = (process.env.GEMINI_API_KEY || "").trim();
    if (!apiKey) {
      return makeResponse(buildFallbackReply(message));
    }

    const models = [
      "gemini-3.5-flash-lite",
      "gemini-3.1-flash-lite",
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash"
    ];

    const startTime = Date.now();
    const MAX_TOTAL_MS = 8200;

    for (let i = 0; i < models.length; i++) {
      const model = models[i];
      const remaining = MAX_TOTAL_MS - (Date.now() - startTime);
      if (remaining < 1800) break;

      const controller = new AbortController();
      const timeoutMs = i === 0 ? Math.min(6200, remaining) : remaining;
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: BASE_CONNAISSANCES }] },
            contents: [
              {
                role: "user",
                parts: [{ text: `Message WhatsApp reçu de "${sender}" :\n"${message}"\n\nRédige uniquement la réponse WhatsApp à envoyer.` }]
              }
            ],
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 450
            }
          })
        });
        clearTimeout(timer);

        if (response.ok) {
          const data = await response.json().catch(() => ({}));
          const reply = (data.candidates?.[0]?.content?.parts || [])
            .map((p) => p.text || "")
            .join("")
            .trim();
          if (reply) {
            return makeResponse(reply);
          }
        } else if (response.status === 401 || response.status === 403) {
          break;
        }
      } catch {
        clearTimeout(timer);
      }
    }

    // Secours garanti : le client reçoit toujours une réponse propre
    return makeResponse(buildFallbackReply(message));
  } catch {
    return makeResponse(buildFallbackReply(""));
  }
};
