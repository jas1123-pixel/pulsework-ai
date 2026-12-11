import { generateEmbedding } from "./embeddingService.js";
import { queryDocumentChunks } from "./pineconeService.js";

function getAnswerProvider() {
  const preferred = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith("your-"));
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith("your-"));

  if (preferred === "openai" && hasOpenAI) return "openai";
  if (preferred === "gemini" && hasGemini) return "gemini";
  if (hasGemini) return "gemini";
  if (hasOpenAI) return "openai";
  return null;
}

async function generateAnswerWithGemini(prompt) {
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
    }),
  });
  const data = await response.json().catch(() => null);
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!response.ok || !text) {
    throw new Error(data?.error?.message || `Gemini request failed (${response.status})`);
  }
  return text.trim();
}

async function generateAnswerWithOpenAI(prompt) {
  const model = (process.env.OPENAI_MODEL || "gpt-4.1-mini").trim();
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "Answer questions strictly using the provided document excerpts." },
        { role: "user", content: prompt },
      ],
    }),
  });
  const data = await response.json().catch(() => null);
  const text = data?.choices?.[0]?.message?.content;
  if (!response.ok || !text) {
    throw new Error(data?.error?.message || `OpenAI request failed (${response.status})`);
  }
  return text.trim();
}

export async function answerDocumentQuestion({ question, tenantId, documentId }) {
  const queryEmbedding = await generateEmbedding(question);
  const matches = await queryDocumentChunks({
    queryEmbedding,
    tenantId,
    documentId,
    topK: 5,
  });

  if (!matches.length) {
    return {
      answer: "No relevant content was found in your uploaded documents for this question.",
      sources: [],
    };
  }

  const context = matches
    .map((m, i) => `[${i + 1}] (${m.filename || "Document"}, chunk ${m.chunkIndex ?? 0}):\n${m.text}`)
    .join("\n\n");

  const prompt = [
    "You are a helpful assistant answering questions about uploaded PDF documents.",
    "Use ONLY the document excerpts below. If the answer is not in the excerpts, say so clearly.",
    "",
    "Document Excerpts:",
    context,
    "",
    `Question: ${question}`,
  ].join("\n");

  const provider = getAnswerProvider();
  if (!provider) {
    throw new Error("Configure GEMINI_API_KEY or OPENAI_API_KEY to answer document questions.");
  }

  const answer = provider === "openai"
    ? await generateAnswerWithOpenAI(prompt)
    : await generateAnswerWithGemini(prompt);

  return {
    answer,
    sources: matches.map((m) => ({
      documentId: m.documentId,
      filename: m.filename,
      chunkIndex: m.chunkIndex,
      score: m.score,
    })),
  };
}
