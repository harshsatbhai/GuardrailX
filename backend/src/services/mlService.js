const axios = require("axios");
const FormData = require("form-data");

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://ml-service:8000";

// 15s, not 5s: classification is normally sub-second once the model is
// warm, but on real hardware (antivirus scanning, first-connection TCP
// overhead, general Windows overhead vs. a dev sandbox) 5s was too tight
// and caused false timeouts even when the ML service was working fine.
// On Render Free the ML service sleeps when idle and needs ~1-2 min to wake,
// so the timeout is configurable (ML_TIMEOUT_MS, e.g. 120000 on Render).
const ML_TIMEOUT_MS = Number(process.env.ML_TIMEOUT_MS || 15000);
const client = axios.create({ baseURL: ML_SERVICE_URL, timeout: ML_TIMEOUT_MS });

// Multimodal calls get their own client with a longer timeout — OCR/frame
// sampling/transcription genuinely take longer than a plain text classify.
const multimodalClient = axios.create({ baseURL: ML_SERVICE_URL, timeout: Math.max(45000, ML_TIMEOUT_MS) });

async function classifyPrompt(text, domain) {
  const { data } = await client.post("/classify", { text, domain: domain || null });
  return data; // { label, risk_score, action, attack_type, finance_signals? }
}

async function classifyMultimodal(fileBuffer, filename, mimetype, modality, domain) {
  // modality: "image" | "audio" | "video" | "document"
  const form = new FormData();
  form.append("file", fileBuffer, { filename, contentType: mimetype });
  if (domain) form.append("domain", domain);
  const { data } = await multimodalClient.post(`/classify/${modality}`, form, {
    headers: form.getHeaders(),
  });
  return data; // { label, risk_score, action, attack_type, extracted_text, ... }
}

async function filterLlmResponse(text, domain) {
  const { data } = await client.post("/filter", { text, domain: domain || null });
  return data; // { filtered_text, redactions }
}

async function checkHealth() {
  try {
    const { data } = await axios.get(`${ML_SERVICE_URL}/health`, { timeout: 4000 });
    return data;
  } catch (e) {
    return { status: "unreachable", model_loaded: false };
  }
}

// Fire-and-forget request that wakes a sleeping ML service (Render Free)
// so it is ready by the time the first real prompt arrives.
function wakeMlService() {
  axios
    .get(`${ML_SERVICE_URL}/health`, { timeout: Math.max(ML_TIMEOUT_MS, 120000) })
    .then(() => console.log("[ml] ML service is awake"))
    .catch((e) => console.warn("[ml] wake-up ping failed:", e.message));
}

module.exports = { classifyPrompt, classifyMultimodal, filterLlmResponse, checkHealth, wakeMlService };
