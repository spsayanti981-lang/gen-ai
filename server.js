require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const PORT = process.env.PORT || 3001;
const PROVIDER = (process.env.API_PROVIDER || "gemini").toLowerCase();
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";
const GROQ_API_KEY = process.env.GROQ_API_KEY || "";

app.post("/api/dm", async (req, res) => {
  const { system, userMessage } = req.body || {};
  if (!system || !userMessage) {
    return res.status(400).json({ error: "Missing system or userMessage in request body." });
  }

  try {
    let text;

    if (PROVIDER === "gemini") {
      if (!GEMINI_API_KEY) {
        return res.status(500).json({ error: "Server is missing GEMINI_API_KEY. Check your .env file." });
      }
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: userMessage }] }],
          systemInstruction: { parts: [{ text: system }] },
          generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
        })
      });

      if (!r.ok) {
        return res.status(r.status).json({ error: `Gemini API error (HTTP ${r.status}).` });
      }
      const data = await r.json();
      text = data && data.candidates && data.candidates[0] && data.candidates[0].content &&
             data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
             data.candidates[0].content.parts[0].text;
      if (!text) {
        return res.status(502).json({ error: "Gemini returned an empty or malformed payload." });
      }

    } else if (PROVIDER === "groq") {
      if (!GROQ_API_KEY) {
        return res.status(500).json({ error: "Server is missing GROQ_API_KEY. Check your .env file." });
      }
      const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: userMessage }
          ]
        })
      });

      if (!r.ok) {
        return res.status(r.status).json({ error: `Groq API error (HTTP ${r.status}).` });
      }
      const data = await r.json();
      text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!text) {
        return res.status(502).json({ error: "Groq returned an empty response." });
      }

    } else {
      return res.status(500).json({ error: `Unknown API_PROVIDER "${PROVIDER}" — set it to "gemini" or "groq" in .env.` });
    }

    res.json({ text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected server error while contacting the model." });
  }
});

app.get("/health", (req, res) => res.json({ ok: true, provider: PROVIDER }));

app.listen(PORT, () => {
  console.log(`Living Ledger DM proxy running on http://localhost:${PORT} (provider: ${PROVIDER})`);
});
