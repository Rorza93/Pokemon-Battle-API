//http://localhost:3000/
const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs");

const app = express();


// Read from promp.text
const systemPrompt = fs.readFileSync(path.join(__dirname, "prompt.text"),"utf8").trim();

app.use(cors());
app.use(express.json());

// Serve the GUI (battle-gui.html) from /public
app.use(express.static("public"));

app.post("/battle", async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY env var" });
  }

  const battleState = req.body;

  try {
    const openaiRes = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "gpt-5.1", // or another model you prefer
        reasoning_effort: "low",
        //temperature: 0.3,
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: JSON.stringify(battleState)
          }
        ]
      })
    });

    if (!openaiRes.ok) {
      const text = await openaiRes.text();
      return res.status(500).json({ error: "OpenAI error", details: text });
    }

    const data = await openaiRes.json();
    const rawText = (data.choices?.[0]?.message?.content || "").trim();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch (e) {
      parsed = { error: "Model returned non-JSON", raw: rawText };
    }

    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
