import { PDFParse } from "pdf-parse";
import File from "../model/File.js";
import { deleteCloudinaryAsset, uploadToCloudinary } from "../services/cloudinaryStorage.js";
import { chunkText } from "../services/textChunker.js";
import { generateEmbeddings } from "../services/embeddingService.js";
import { deleteDocumentVectors, upsertDocumentChunks } from "../services/pineconeService.js";
import { answerDocumentQuestion } from "../services/ragService.js";

function getTenantId(req) {
  return String(req.user?.tenantId || req.user?.id);
}

// POST /api/files/upload
export async function uploadDocument(req, res) {
  if (!req.file) {
    return res.status(400).json({ message: "Choose a PDF document to upload" });
  }

  const tenantId = getTenantId(req);
  const parser = new PDFParse({ data: req.file.buffer });
  const parsed = await parser.getText();
  const text = (parsed?.text || "").trim();

  if (!text) {
    return res.status(400).json({ message: "The uploaded PDF has no readable text." });
  }

  const chunks = chunkText(text);
  if (!chunks.length) {
    return res.status(400).json({ message: "Could not split the PDF into text chunks." });
  }

  const uploaded = await uploadToCloudinary(req.file.buffer, {
    folder: "pulsework-docs",
    resourceType: "raw",
  });

  let file;
  try {
    file = await File.create({
      originalName: req.file.originalname,
      filename: uploaded.public_id,
      mimetype: req.file.mimetype,
      size: uploaded.bytes,
      publicId: uploaded.public_id,
      resourceType: uploaded.resource_type,
      url: uploaded.secure_url,
      uploadedBy: req.user.id,
      tenantId,
      ragIndexed: false,
      chunkCount: chunks.length,
    });

    const embeddings = await generateEmbeddings(chunks);
    await upsertDocumentChunks({
      documentId: file.id,
      tenantId,
      filename: file.originalName,
      chunks,
      embeddings,
    });

    file.ragIndexed = true;
    await file.save();

    res.status(201).json({ file, chunksIndexed: chunks.length });
  } catch (error) {
    if (file?.id) {
      await File.deleteOne({ _id: file.id }).catch(() => {});
    }
    await deleteCloudinaryAsset(uploaded.public_id, uploaded.resource_type).catch(() => {});
    return res.status(502).json({ message: error.message || "Could not process and index PDF." });
  }
}

// GET /api/files
export async function listDocuments(req, res) {
  const tenantId = getTenantId(req);
  const files = await File.find({
    $or: [{ tenantId }, { uploadedBy: req.user.id }],
    mimetype: "application/pdf",
  }).sort({ createdAt: -1 });
  res.json({ files });
}

// DELETE /api/files/:id
export async function deleteDocument(req, res) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return res.status(404).json({ message: "Document not found" });
  }
  const tenantId = getTenantId(req);
  const file = await File.findOne({
    _id: req.params.id,
    $or: [{ tenantId }, { uploadedBy: req.user.id }],
  });
  if (!file) {
    return res.status(404).json({ message: "Document not found" });
  }

  await deleteDocumentVectors({ documentId: file.id, tenantId });
  if (file.publicId) {
    await deleteCloudinaryAsset(file.publicId, file.resourceType || "raw").catch(() => {});
  }
  await file.deleteOne();
  res.json({ message: "Document and vectors deleted" });
}

// POST /api/document-qa/ask
export async function askDocumentQuestion(req, res) {
  const question = String(req.body?.question || "").trim();
  const documentId = req.body?.documentId ? String(req.body.documentId).trim() : undefined;

  if (!question) {
    return res.status(400).json({ message: "Please enter a question." });
  }

  const tenantId = getTenantId(req);
  if (documentId) {
    if (!/^[a-f\d]{24}$/i.test(documentId)) {
      return res.status(404).json({ message: "Document not found" });
    }
    const doc = await File.findOne({
      _id: documentId,
      $or: [{ tenantId }, { uploadedBy: req.user.id }],
    });
    if (!doc) {
      return res.status(404).json({ message: "Document not found" });
    }
  }

  try {
    const result = await answerDocumentQuestion({ question, tenantId, documentId });
    res.json(result);
  } catch (error) {
    return res.status(502).json({ message: error.message || "Could not answer document question." });
  }
}
