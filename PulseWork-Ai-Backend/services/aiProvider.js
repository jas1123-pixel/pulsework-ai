const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const AI_TIMEOUT_MS = 30_000;

export class AIProviderError extends Error {
  constructor(message, status = 503, code = "provider_error") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function generateWithGemini({ prompt, systemInstruction, generationConfig }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AIProviderError("AI generation is not configured", 503, "not_configured");

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `${GEMINI_API_URL}/${encodeURIComponent(model)}:generateContent`;
  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    throw new AIProviderError(
      timedOut ? "AI generation timed out" : "AI service is unavailable",
      timedOut ? 504 : 502,
      timedOut ? "timeout" : "provider_unavailable"
    );
  }

  if (!response.ok) {
    console.warn(`Gemini request failed with status ${response.status}`);
    const code = response.status === 404
      ? "model_not_found"
      : response.status === 401 || response.status === 403
        ? "invalid_key"
        : response.status === 429 || response.status >= 500
          ? "provider_unavailable"
          : "provider_error";
    throw new AIProviderError(
      response.status === 401 || response.status === 403
        ? "Gemini rejected the API key. Check GEMINI_API_KEY."
        : response.status === 404
          ? "The configured Gemini model was not found. Check GEMINI_MODEL."
          : "Could not generate an AI response. Please try again later.",
      response.status === 429 || response.status >= 500 ? 503 : 502,
      code
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new AIProviderError("AI service returned an invalid response", 502, "invalid_response");
  }
  const text = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || "")
    .join("")
    .trim();
  if (!text) throw new AIProviderError("AI service returned an empty response", 502, "empty_response");
  return text;
}

async function generateWithOpenAI({ prompt, systemInstruction, generationConfig }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new AIProviderError("AI generation is not configured", 503, "not_configured");

  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  const requestBody = {
    model,
    instructions: systemInstruction,
    input: prompt,
    max_output_tokens: generationConfig.maxOutputTokens,
    ...(generationConfig.temperature !== undefined && { temperature: generationConfig.temperature }),
    ...(generationConfig.responseMimeType === "application/json" && {
      text: { format: { type: "json_object" } },
    }),
  };

  let response;
  try {
    response = await fetch(OPENAI_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    throw new AIProviderError(
      timedOut ? "AI generation timed out" : "AI service is unavailable",
      timedOut ? 504 : 502,
      timedOut ? "timeout" : "provider_unavailable"
    );
  }

  if (!response.ok) {
    console.warn(`OpenAI request failed with status ${response.status}`);
    let providerMessage = "";
    try {
      providerMessage = (await response.json()).error?.message || "";
    } catch {
      // Some upstream error responses are not JSON.
    }
    const code = response.status === 401 || response.status === 403
      ? "invalid_key"
      : response.status === 404
        ? "model_not_found"
        : response.status === 429 || response.status >= 500
          ? "provider_unavailable"
          : "bad_request";
    throw new AIProviderError(
      response.status === 401 || response.status === 403
        ? "OpenAI rejected the API key. Check OPENAI_API_KEY."
        : response.status === 404
          ? "The configured OpenAI model was not found. Check OPENAI_MODEL."
          : response.status === 400 && providerMessage
            ? `OpenAI rejected the request: ${providerMessage}`
            : "Could not generate an AI response. Please try again later.",
      response.status === 429 || response.status >= 500 ? 503 : 502,
      code
    );
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new AIProviderError("AI service returned an invalid response", 502, "invalid_response");
  }

  const text = result.output
    ?.flatMap((item) => item.type === "message" ? item.content || [] : [])
    .filter((content) => content.type === "output_text")
    .map((content) => content.text || "")
    .join("")
    .trim();
  if (!text) throw new AIProviderError("AI service returned an empty response", 502, "empty_response");
  return text;
}

function generateLocally({ prompt, generationConfig }) {
  if (generationConfig.responseMimeType === "application/json") {
    const titleMatch = prompt.match(/^Project title:\s*(.+)$/m);
    const dateMatch = prompt.match(/^Target date:\s*(.+)$/m);
    const sourceMatch = prompt.match(/Untrusted project or syllabus source:\s*\n([\s\S]*)$/);
    const projectTitle = titleMatch?.[1]?.trim() || "Project plan";
    const targetDateValue = dateMatch?.[1]?.trim();
    const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(targetDateValue || "")
      ? targetDateValue
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const source = sourceMatch?.[1]?.trim().toLowerCase() || "";

    const taskTemplates = [
      ["Define requirements", "Review the project brief and record goals, constraints, and acceptance criteria.", "High", 2],
      ["Create the implementation plan", "Break the work into milestones and identify the main deliverables.", "High", 4],
      ["Build the core solution", "Implement the primary features described in the project brief.", "High", 7],
      ["Test and validate", "Run focused checks for the main workflows and fix any discovered issues.", "Medium", 10],
      ["Prepare final delivery", "Review the completed work, document key usage steps, and complete handoff.", "Medium", 12],
    ];
    const tasks = taskTemplates.map(([title, description, priority, dayOffset]) => {
      const date = new Date(`${targetDate}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() - 14 + dayOffset);
      const dueDate = date.toISOString().slice(0, 10) <= targetDate
        ? date.toISOString().slice(0, 10)
        : targetDate;
      return {
        title,
        description: source.includes(title.toLowerCase())
          ? `${description} Use the supplied source to confirm scope.`
          : description,
        priority,
        dueDate,
        subtasks: [
          "Review the relevant requirements",
          "Complete the implementation",
          "Verify the result",
        ],
      };
    });

    return JSON.stringify({ projectTitle, tasks });
  }

  const titleMatch = prompt.match(/Task title:\s*(.+)$/m);
  const contextMatch = prompt.match(/Additional notes:\s*(.+)$/m);
  const title = titleMatch?.[1]?.trim() || "Complete the task";
  const context = contextMatch?.[1]?.trim();
  return context
    ? `Complete ${title} by following the provided notes: ${context}. Verify the result and document any important changes.`
    : `Complete ${title} by reviewing the requirements, implementing the necessary changes, and verifying the result is ready for use.`;
}

const providers = Object.freeze({
  gemini: generateWithGemini,
  openai: generateWithOpenAI,
  local: generateLocally,
});

export async function generateAIText(options) {
  const providerName = String(process.env.AI_PROVIDER || "openai").trim().toLowerCase();
  const provider = providers[providerName];
  if (!provider) throw new AIProviderError(`AI provider "${providerName}" is not supported`, 503);

  try {
    return await provider(options);
  } catch (error) {
    if (!(error instanceof AIProviderError)) throw error;
    const fallbackCodes = new Set([
      "not_configured",
      "invalid_key",
      "model_not_found",
      "provider_unavailable",
      "timeout",
      "empty_response",
      "invalid_response",
    ]);
    if (fallbackCodes.has(error.code)) {
      if (providerName !== "local") return generateLocally(options);
    }
    if (error.code === "not_configured") {
      const alternateName = providerName === "openai" ? "gemini" : "openai";
      const alternateKey = alternateName === "openai"
        ? process.env.OPENAI_API_KEY
        : process.env.GEMINI_API_KEY;
      if (alternateKey) {
        try {
          return await providers[alternateName](options);
        } catch (alternateError) {
          if (alternateError instanceof AIProviderError) return generateLocally(options);
          throw alternateError;
        }
      }
    }
    throw error;
  }
}

export function getAIProviderStatus() {
  const configuredProvider = String(process.env.AI_PROVIDER || "openai").trim().toLowerCase();
  if (configuredProvider === "local") return { status: "configured", provider: "local" };
  const openAIConfigured = Boolean(process.env.OPENAI_API_KEY);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const primaryConfigured = configuredProvider === "gemini" ? geminiConfigured : openAIConfigured;
  const alternateConfigured = configuredProvider === "gemini" ? openAIConfigured : geminiConfigured;

  if (!providers[configuredProvider]) {
    return { status: "unsupported", provider: configuredProvider };
  }
  if (primaryConfigured || alternateConfigured) {
    return {
      status: "configured",
      provider: primaryConfigured ? configuredProvider : (configuredProvider === "gemini" ? "openai" : "gemini"),
    };
  }
  return { status: "not_configured", provider: configuredProvider };
}
