import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import OpenAI from "openai";
import path from "path";
import { fileURLToPath } from "url";

// dotenv reads the .env file and loads OPENAI_API_KEY, PORT into process.env
dotenv.config();

// __dirname doesn't exist by default in ES module syntax, so we rebuild it
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create the express "app" - this is our server object
const app = express();

// Middleware: code that runs on every request before it reaches our routes
app.use(cors());                        // allow the browser to call this server
app.use(express.json({ limit: "1mb" })); // parse incoming JSON request bodies
app.use(express.static(path.join(__dirname, "public"))); // serve index.html, style.css, script.js

// Create a client for talking to OpenAI, authenticated with our secret key
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// This is the endpoint the browser calls when the user clicks "Review Code"
app.post("/api/review", async (req, res) => {
  const { code, language } = req.body;

  // Basic validation - never trust input from the browser
  if (!code || typeof code !== "string" || code.trim().length === 0) {
    return res.status(400).json({ error: "No code was provided." });
  }
  if (code.length > 20000) {
    return res.status(400).json({ error: "Code is too long (max 20,000 characters)." });
  }

  // This is the instruction set that shapes how the AI reviews the code
  const systemPrompt = `You are a senior software engineer performing a code review.
Review the code the user submits and respond in this exact structure using Markdown:

## Summary
A 1-2 sentence overview of code quality.

## Issues
A bullet list of bugs, security problems, or logic errors. For each, say why it matters.
If there are none, say "No significant issues found."

## Suggestions
A bullet list of improvements: readability, performance, naming, structure.

## Corrected Code
If there are concrete fixes, show the corrected code in a fenced code block. Otherwise omit this section.

Be specific and reference line content, not just line numbers. Be concise - no filler.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Language: ${language || "unspecified"}\n\nCode:\n${code}` },
      ],
      temperature: 0.2, // low temperature = more consistent, less "creative" output
    });

    const review = completion.choices[0].message.content;
    res.json({ review });
  } catch (err) {
    console.error("OpenAI request failed:", err.message);
    res.status(500).json({ error: "Failed to get a review. Check your API key and try again." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Code review assistant running at http://localhost:${PORT}`);
});
