import { useEffect, useState } from "react";
import axios from "axios";
import { FileText, Loader2, Send, Trash2, Upload } from "lucide-react";
import { API_URL, clearSession, getSession } from "@/data/api";
import { btn, card, heading } from "@/theme";

const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const session = getSession();
  if (session?.csrfToken) {
    config.headers["x-csrf-token"] = session.csrfToken;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      clearSession();
      window.dispatchEvent(new Event("pulsework:session-expired"));
    }
    const message = error?.response?.data?.message || error?.message || "Request failed";
    return Promise.reject(new Error(message));
  }
);

function DocumentQaPanel() {
  const [documents, setDocuments] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [sources, setSources] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiClient
      .get("/files")
      .then(({ data }) => {
        if (active) setDocuments(data?.files || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpload = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!selectedFile) {
      setError("Choose a PDF document to upload first.");
      return;
    }

    setError("");
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      const { data } = await apiClient.post("/files/upload", formData);
      if (data?.file) {
        setDocuments((current) => [data.file, ...current]);
        setSelectedDocId(data.file.id);
      }
      setSelectedFile(null);
      form.reset();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    setError("");
    try {
      await apiClient.delete(`/files/${id}`);
      setDocuments((current) => current.filter((doc) => doc.id !== id));
      if (selectedDocId === id) setSelectedDocId("");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAsk = async (event) => {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) {
      setError("Enter a question about your uploaded PDF.");
      return;
    }

    setError("");
    setAsking(true);
    setAnswer("");
    setSources([]);
    try {
      const { data } = await apiClient.post("/document-qa/ask", {
        question: trimmed,
        ...(selectedDocId ? { documentId: selectedDocId } : {}),
      });
      setAnswer(data?.answer || "");
      setSources(data?.sources || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  };

  return (
    <section className={`${card} mt-6 p-6`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className={`text-lg font-semibold ${heading}`}>Document Q&amp;A (RAG)</h2>
          <p className="text-xs text-mist/55">Upload a PDF document and ask questions answered from its content.</p>
        </div>
      </div>

      <form onSubmit={handleUpload} className="flex flex-wrap items-center gap-3">
        <input
          type="file"
          accept="application/pdf"
          onChange={(event) => setSelectedFile(event.target.files?.[0] || null)}
          className="min-w-0 flex-1 text-sm text-mist/70 file:mr-3 file:rounded-lg file:border-0 file:bg-mist/10 file:px-3 file:py-2 file:text-mist"
        />
        <button type="submit" disabled={uploading} className={`${btn.base} ${btn.primary} !px-4 !py-2 disabled:opacity-60`}>
          {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
          {uploading ? "Indexing PDF..." : "Upload PDF"}
        </button>
      </form>

      {documents.length > 0 && (
        <ul className="mt-4 divide-y divide-mist/10">
          {documents.map((doc) => (
            <li key={doc.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
              <button
                type="button"
                onClick={() => setSelectedDocId(selectedDocId === doc.id ? "" : doc.id)}
                className={`flex min-w-0 items-center gap-2 text-left ${selectedDocId === doc.id ? "font-semibold text-mist" : "text-mist/70 hover:text-mist"}`}
              >
                <FileText size={15} className="shrink-0" />
                <span className="truncate">{doc.originalName}</span>
                {doc.chunkCount ? <span className="shrink-0 text-xs text-mist/45">({doc.chunkCount} chunks)</span> : null}
              </button>
              <button type="button" onClick={() => handleDelete(doc.id)} aria-label={`Delete ${doc.originalName}`} className="text-red-300 hover:text-red-200">
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAsk} className="mt-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          <select
            value={selectedDocId}
            onChange={(event) => setSelectedDocId(event.target.value)}
            aria-label="Filter by document"
            className="rounded-xl border border-mist/15 bg-ink px-3 py-2 text-sm text-mist"
          >
            <option value="">All my PDFs</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>{doc.originalName}</option>
            ))}
          </select>
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask a question about your uploaded PDF..."
            className="min-w-0 flex-1 rounded-xl border border-mist/15 bg-ink px-4 py-2 text-sm text-mist placeholder:text-mist/40"
          />
          <button type="submit" disabled={asking} className={`${btn.base} ${btn.primary} !px-4 !py-2 disabled:opacity-60`}>
            {asking ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
            {asking ? "Thinking..." : "Ask"}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="mt-3 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}

      {answer && (
        <div className="mt-4 rounded-xl border border-mist/15 bg-ink-deep/60 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-mist/50">Answer</p>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-mist">{answer}</p>
          {sources.length > 0 && (
            <p className="mt-3 text-xs text-mist/45">
              Sources: {sources.map((s) => `${s.filename || "Document"} (chunk ${s.chunkIndex ?? 0})`).join(", ")}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default DocumentQaPanel;
