function getEmbeddingProvider() {
  const preferred = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  const hasGemini = Boolean(process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.startsWith("your-"));
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.startsWith("your-"));

  if (preferred === "openai" && hasOpenAI) return "openai";
  if (preferred === "gemini" && hasGemini) return "gemini";
  if (hasGemini) return "gemini";
  if (hasOpenAI) return "openai";
  return null;
}

export function getEmbeddingDimension() {
  const provider = getEmbeddingProvider();
  return provider === "openai" ? 1536 : 768;
}

async function embedWithGemini(text) {
  const model = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content: { parts: [{ text }] },
      outputDimensionality: 768,
    }),
  });

  const data = await response.json().catch(() => null);
  if (!response.ok || !Array.isArray(data?.embedding?.values)) {
    throw new Error(data?.error?.message || `Gemini embedding failed (${response.status})`);
  }
  return data.embedding.values;
}

async function embedWithOpenAI(text) {
  const model = process.env.OPENAI_EMBEDDING_MODEL || "text-embedding-3-small";
  const response = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({ model, input: text }),
  });

  const data = await response.json().catch(() => null);
  const vector = data?.data?.[0]?.embedding;
  if (!response.ok || !Array.isArray(vector)) {
    throw new Error(data?.error?.message || `OpenAI embedding failed (${response.status})`);
  }
  return vector;
}

export async function generateEmbedding(text) {
  const provider = getEmbeddingProvider();
  if (!provider) {
    throw new Error("Configure GEMINI_API_KEY or OPENAI_API_KEY to generate document embeddings.");
  }
  return provider === "openai" ? embedWithOpenAI(text) : embedWithGemini(text);
}

export async function generateEmbeddings(texts) {
  const vectors = [];
  for (const text of texts) {
    vectors.push(await generateEmbedding(text));
  }
  return vectors;
}
