// Config Management Script

// Selectable Gemini models. Keep in sync with the #settings-model <select> in panel.html.
const GEMINI_MODELS = [
  { id: "gemini-4-carbon", label: "Gemini 4 Carbon" },
  { id: "gemini-4-neon", label: "Gemini 4 Neon" },
  { id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen" },
  { id: "gemini-4-argon", label: "Gemini 4 Argon" },
  { id: "gemini-3.8-flash", label: "Gemini 3.8 Flash" },
  { id: "gemini-3.6-flash", label: "Gemini 3.6 Flash" },
  { id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite" }
];

const DEFAULT_MODEL = "gemini-3.6-flash";

// Previously selectable models that are deprecated or superseded, mapped to their replacements.
const LEGACY_MODEL_MIGRATIONS = {
  "gemini-3.5-flash": "gemini-3.6-flash", // Deprecated; the API routes it to 3.6 Flash
  "gemini-3.1-flash-lite": "gemini-3.5-flash-lite",
  "gemini-3.1-pro-preview": "gemini-4-argon"
};

function getModelLabel(modelId) {
  const model = GEMINI_MODELS.find(m => m.id === modelId);
  return model ? model.label : modelId;
}

let config = {
  apiKey: "",
  model: DEFAULT_MODEL,
  maxRpm: 1000,
  maxTpm: 1000000,
  baseUrl: "https://mwg-cf.rviscomi-555.workers.dev/",
  baselineTarget: "widely-available",
  capInteraction: true,
  capLogs: true,
  capPreview: true,
  capOverride: true,
  capScreenshot: true,
  capScripting: true,
  capNetwork: true
};

async function loadConfig() {
  const data = await chrome.storage.local.get([
    "apiKey", "model", "maxRpm", "maxTpm", "baseUrl", "baselineTarget",
    "capInteraction", "capLogs", "capPreview", "capOverride", "capScreenshot",
    "capScripting", "capNetwork"
  ]);

  if (data.maxRpm) config.maxRpm = data.maxRpm;
  if (data.maxTpm) config.maxTpm = data.maxTpm;

  if (data.apiKey) {
    config.apiKey = data.apiKey;
    document.getElementById("settings-api-key").value = data.apiKey;
  }
  if (data.model) {
    if (LEGACY_MODEL_MIGRATIONS[data.model]) {
      data.model = LEGACY_MODEL_MIGRATIONS[data.model];
      await chrome.storage.local.set({ model: data.model });
    }
    config.model = data.model;
    document.getElementById("settings-model").value = data.model;
  }
  if (data.baseUrl) {
    // Migrate legacy raw GitHub baseUrl to the Worker API URL
    if (data.baseUrl.includes("raw.githubusercontent.com")) {
      data.baseUrl = "https://mwg-cf.rviscomi-555.workers.dev/";
      await chrome.storage.local.set({ baseUrl: data.baseUrl });
    }
    config.baseUrl = data.baseUrl;
    document.getElementById("settings-url").value = data.baseUrl;
  }
  if (data.baselineTarget) {
    config.baselineTarget = data.baselineTarget;
    document.getElementById("settings-baseline").value = data.baselineTarget;
  }

  // Capabilities (default to true if undefined)
  config.capInteraction = data.capInteraction !== false;
  config.capLogs = data.capLogs !== false;
  config.capPreview = data.capPreview !== false;
  config.capOverride = data.capOverride !== false;
  config.capScreenshot = data.capScreenshot !== false;
  config.capScripting = data.capScripting !== false;
  config.capNetwork = data.capNetwork !== false;

  document.getElementById("settings-cap-interaction").checked = config.capInteraction;
  document.getElementById("settings-cap-logs").checked = config.capLogs;
  document.getElementById("settings-cap-preview").checked = config.capPreview;
  document.getElementById("settings-cap-override").checked = config.capOverride;
  document.getElementById("settings-cap-screenshot").checked = config.capScreenshot;
  document.getElementById("settings-cap-scripting").checked = config.capScripting;
  document.getElementById("settings-cap-network").checked = config.capNetwork;
}

async function saveConfig(event) {
  if (event) event.preventDefault();
  const apiKey = document.getElementById("settings-api-key").value.trim();
  const model = document.getElementById("settings-model").value;
  const baselineTarget = document.getElementById("settings-baseline").value;
  let baseUrl = document.getElementById("settings-url").value.trim();
  const capInteraction = document.getElementById("settings-cap-interaction").checked;
  const capLogs = document.getElementById("settings-cap-logs").checked;
  const capPreview = document.getElementById("settings-cap-preview").checked;
  const capOverride = document.getElementById("settings-cap-override").checked;
  const capScreenshot = document.getElementById("settings-cap-screenshot").checked;
  const capScripting = document.getElementById("settings-cap-scripting").checked;
  const capNetwork = document.getElementById("settings-cap-network").checked;

  if (!baseUrl.endsWith("/")) baseUrl += "/";

  config = {
    apiKey, model, maxRpm: config.maxRpm, maxTpm: config.maxTpm, baseUrl, baselineTarget,
    capInteraction, capLogs, capPreview, capOverride, capScreenshot, capScripting, capNetwork
  };
  await chrome.storage.local.set(config);
  showToast("Settings saved successfully!", "success");
  await loadUseCases(true); // force reload use cases with the new URL
}
