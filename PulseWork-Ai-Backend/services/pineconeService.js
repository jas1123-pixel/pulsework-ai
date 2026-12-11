import { Pinecone } from "@pinecone-database/pinecone";
import { getEmbeddingDimension } from "./embeddingService.js";

let pineconeClient = null;
let indexReadyPromise = null;

function getPineconeConfig() {
  const apiKey = (process.env.PINECONE_API_KEY || "").trim();
  const indexName = (process.env.PINECONE_INDEX_NAME || "pulsework-docs").trim();
  const cloud = (process.env.PINECONE_CLOUD || "aws").trim();
  const region = (process.env.PINECONE_REGION || "us-east-1").trim();
  return { apiKey, indexName, cloud, region };
}

function getClient() {
  const { apiKey } = getPineconeConfig();
  if (!apiKey || apiKey.startsWith("your-")) {
    throw new Error("PINECONE_API_KEY is not configured.");
  }
  if (!pineconeClient) {
    pineconeClient = new Pinecone({ apiKey });
  }
  return pineconeClient;
}

export async function ensurePineconeIndex(dimension = getEmbeddingDimension()) {
  const client = getClient();
  const { indexName, cloud, region } = getPineconeConfig();

  if (!indexReadyPromise) {
    indexReadyPromise = (async () => {
      const existing = await client.listIndexes();
      const found = existing?.indexes?.some((idx) => idx.name === indexName);
      if (!found) {
        await client.createIndex({
          name: indexName,
          dimension,
          metric: "cosine",
          spec: {
            serverless: { cloud, region },
          },
          waitUntilReady: true,
        });
      }
      return client.index(indexName);
    })().catch((err) => {
      indexReadyPromise = null;
      throw err;
    });
  }

  return indexReadyPromise;
}

export async function upsertDocumentChunks({ documentId, tenantId, filename, chunks, embeddings }) {
  const index = await ensurePineconeIndex(embeddings[0]?.length);
  const records = chunks.map((text, idx) => ({
    id: `${documentId}_chunk_${idx}`,
    values: embeddings[idx],
    metadata: {
      documentId: String(documentId),
      tenantId: String(tenantId),
      filename: String(filename),
      chunkIndex: idx,
      text,
    },
  }));

  const batchSize = 100;
  for (let i = 0; i < records.length; i += batchSize) {
    await index.upsert({ records: records.slice(i, i + batchSize) });
  }
  return records.length;
}

export async function queryDocumentChunks({ queryEmbedding, tenantId, documentId, topK = 5 }) {
  const index = await ensurePineconeIndex(queryEmbedding.length);
  const filter = {
    tenantId: { $eq: String(tenantId) },
  };
  if (documentId) {
    filter.documentId = { $eq: String(documentId) };
  }

  const result = await index.query({
    vector: queryEmbedding,
    topK,
    includeMetadata: true,
    filter,
  });

  return (result?.matches || []).map((match) => ({
    id: match.id,
    score: match.score,
    documentId: match.metadata?.documentId,
    filename: match.metadata?.filename,
    chunkIndex: match.metadata?.chunkIndex,
    text: match.metadata?.text || "",
  }));
}

export async function deleteDocumentVectors({ documentId, tenantId }) {
  const { apiKey } = getPineconeConfig();
  if (!apiKey || apiKey.startsWith("your-")) return;

  const index = await ensurePineconeIndex();
  await index.deleteMany({
    filter: {
      documentId: { $eq: String(documentId) },
      tenantId: { $eq: String(tenantId) },
    },
  });
}
