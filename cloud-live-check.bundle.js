// cloud-config.js
var CLOUD_ENDPOINT = "https://script.google.com/macros/s/AKfycbz5owxNaqzKTAnsEimIzDqSKvzpbdNa3cGVaOiFaPEStCJH43qszh9ZhelCwBg2djOE/exec";
var MODULE_ID = "VL_BIO_ANTIBIOTICS";

// cloud-bridge.js
var REQUEST_TIMEOUT = 45e3;
function identifier() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
}
function googleOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === "https:" && !url.port && (url.hostname === "script.google.com" || url.hostname === "script.googleusercontent.com" || /^[a-z0-9-]+-script\.googleusercontent\.com$/.test(url.hostname));
  } catch {
    return false;
  }
}
function frameOwnsSource(source, frameWindow) {
  if (!source || !frameWindow) return false;
  try {
    for (let depth = 0, current = source; depth < 5; depth++) {
      if (current === frameWindow) return true;
      if (!current.parent || current.parent === current) return false;
      current = current.parent;
    }
  } catch {
    return false;
  }
  return false;
}
function validEndpoint(endpoint) {
  try {
    const url = new URL(endpoint);
    return url.protocol === "https:" && url.hostname === "script.google.com" && !url.username && !url.password && !url.port && /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) && !url.search && !url.hash;
  } catch {
    return false;
  }
}
function createCloudBridge(endpoint, options = {}) {
  if (!validEndpoint(endpoint)) throw new Error("INVALID_VL4_ENDPOINT");
  const hostWindow = options.window || globalThis.window;
  const doc = options.document || globalThis.document;
  const timeoutMs = options.timeoutMs || REQUEST_TIMEOUT;
  if (!hostWindow || !doc || !/^https?:\/\//.test(hostWindow.location.origin)) {
    throw new Error("HTTP_HOST_REQUIRED");
  }
  const channel = identifier();
  const handshakeId = identifier();
  const pending = /* @__PURE__ */ new Map();
  let frame, frameSource, frameOrigin, connection, readyResolve, readyReject, readyTimer;
  let disposed = false, capabilities = [], collectorRevision = "unreported";
  function connectionInfo() {
    return {
      connected: Boolean(frameSource),
      collectorRevision,
      capabilities: capabilities.filter((value) => ["reflection-profile-v2", "grades-v1", "json-rpc-v1", "save-stages-v1", "storage-health-v1"].includes(value))
    };
  }
  function failPending(code) {
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(code));
    }
    pending.clear();
  }
  function resetConnection(code) {
    clearTimeout(readyTimer);
    failPending(code);
    frame?.remove();
    hostWindow.removeEventListener("message", onMessage);
    frame = frameSource = frameOrigin = connection = void 0;
  }
  function onMessage(event) {
    const message = event.data;
    if (disposed || !message || typeof message !== "object" || message.moduleId !== MODULE_ID || message.channel !== channel || !googleOrigin(event.origin)) return;
    if (message.type === "VL4_READY") {
      if (message.requestId !== handshakeId || frameSource || !frameOwnsSource(event.source, frame?.contentWindow)) return;
      capabilities = Array.isArray(message.capabilities) ? message.capabilities : [];
      collectorRevision = typeof message.collectorRevision === "string" && /^VL4_[A-Z0-9_]{1,64}$/.test(message.collectorRevision) ? message.collectorRevision : "unreported";
      frameSource = event.source;
      frameOrigin = event.origin;
      clearTimeout(readyTimer);
      readyResolve();
      return;
    }
    if (message.type !== "VL4_RESPONSE" || event.source !== frameSource || event.origin !== frameOrigin || typeof message.requestId !== "string") return;
    const entry = pending.get(message.requestId);
    if (!entry) return;
    pending.delete(message.requestId);
    clearTimeout(entry.timer);
    if (message.ok === true) entry.resolve(message.result);
    else {
      const code = message.code || "CLOUD_REQUEST_FAILED";
      entry.reject(new Error(code));
      if (["CLOUD_REQUEST_FAILED", "RPC_RESPONSE_INVALID", "SAVE_RPC_ERROR", "SAVE_RPC_SERVICE", "SAVE_RPC_AUTH_REQUIRED"].includes(code)) resetConnection("CLOUD_BRIDGE_RECONNECTED");
    }
  }
  function connect() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
      hostWindow.addEventListener("message", onMessage);
      frame = doc.createElement("iframe");
      frame.style.cssText = "position:fixed;left:-10000px;top:0;width:320px;height:240px;border:0;pointer-events:none;";
      frame.setAttribute?.("aria-hidden", "true");
      frame.tabIndex = -1;
      frame.title = "VL4 cloud transport";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.onerror = () => reject(new Error("CLOUD_BRIDGE_LOAD_FAILED"));
      const url = new URL(endpoint);
      url.searchParams.set("parentOrigin", hostWindow.location.origin);
      url.searchParams.set("channel", channel);
      url.searchParams.set("requestId", handshakeId);
      frame.src = url.href;
      (doc.body || doc.documentElement).appendChild(frame);
      readyTimer = setTimeout(() => reject(new Error("CLOUD_BRIDGE_TIMEOUT")), timeoutMs);
    }).catch((error) => {
      clearTimeout(readyTimer);
      frame?.remove();
      hostWindow.removeEventListener("message", onMessage);
      frame = frameSource = frameOrigin = connection = void 0;
      throw error;
    });
    return connection;
  }
  async function request(action, payload) {
    if (disposed) throw new Error("CLOUD_BRIDGE_DISPOSED");
    await connect();
    if (["recoveryLookup", "recoveryChoose", "recoverySubmit"].includes(action) && !capabilities.includes("reflection-profile-v2")) throw Error("RECOVERY_BACKEND_UPDATE_REQUIRED");
    if (action === "gradesImport" && !capabilities.includes("grades-v1")) throw Error("RECOVERY_BACKEND_UPDATE_REQUIRED");
    if (disposed) throw new Error("CLOUD_BRIDGE_DISPOSED");
    const requestId = identifier();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error("CLOUD_REQUEST_TIMEOUT"));
        resetConnection("CLOUD_BRIDGE_RECONNECTED");
      }, timeoutMs);
      pending.set(requestId, { resolve, reject, timer });
      try {
        frameSource.postMessage({
          type: "VL4_REQUEST",
          moduleId: MODULE_ID,
          channel,
          requestId,
          action,
          payload
        }, frameOrigin);
      } catch {
        pending.delete(requestId);
        clearTimeout(timer);
        reject(new Error("CLOUD_SEND_FAILED"));
        resetConnection("CLOUD_BRIDGE_RECONNECTED");
      }
    });
  }
  return {
    get diagnostics() {
      return connectionInfo();
    },
    async probe() {
      await connect();
      const info = connectionInfo();
      if (!capabilities.includes("json-rpc-v1")) return { ...info, rpc: "NOT_SUPPORTED", writeTest: "NOT_RUN" };
      const health = await request("health", {});
      if (!health || health.ok !== true || health.moduleId !== MODULE_ID || health.revision !== collectorRevision || health.writeTest !== "NOT_RUN") throw Error("COLLECTOR_HEALTH_INVALID");
      const storage = capabilities.includes("storage-health-v1") ? await request("storageHealth", {}) : null;
      return { ...info, rpc: "PASS", storage, writeTest: "NOT_RUN" };
    },
    recoveryLookup: (payload) => request("recoveryLookup", payload),
    recoveryChoose: (payload) => request("recoveryChoose", payload),
    recoverySubmit: (payload) => request("recoverySubmit", payload),
    gradesImport: (payload) => request("gradesImport", payload),
    save: (record) => request("save", { record }),
    list: ({ password, cursor, limit }) => request("list", { password, cursor, limit }),
    dispose() {
      disposed = true;
      clearTimeout(readyTimer);
      readyReject?.(new Error("CLOUD_BRIDGE_DISPOSED"));
      failPending("CLOUD_BRIDGE_DISPOSED");
      hostWindow.removeEventListener("message", onMessage);
      frame?.remove();
    }
  };
}

// collector-version.js
var COLLECTOR_REVISION = "VL4_RPC_JSON_20261202_1";

// cloud-live-check.js
var $ = (id) => document.getElementById(id);
var active = 0;
var bridge;
$("expected").textContent = COLLECTOR_REVISION;
async function check() {
  const run = ++active;
  bridge?.dispose();
  const transport = createCloudBridge(CLOUD_ENDPOINT, { timeoutMs: 2e4 });
  bridge = transport;
  $("check").disabled = true;
  $("copy").disabled = true;
  $("report").textContent = "";
  $("status").textContent = "\u6B63\u5728\u6838\u5C0D Google \u7DDA\u4E0A\u7248\u672C\uFF0C\u4E0D\u6703\u905E\u4EA4\u5B78\u751F\u7B54\u6848\u2026\u2026 / Checking the live Google collector\u2026";
  let report;
  try {
    const result = await transport.probe();
    if (run !== active) return;
    const matches = result.collectorRevision === COLLECTOR_REVISION;
    report = { check: "VL4_LIVE_CHECK_1", expectedRevision: COLLECTOR_REVISION, reportedRevision: result.collectorRevision, versionMatches: matches, handshake: "PASS", rpc: result.rpc, capabilities: result.capabilities, storage: result.storage || null, saveTest: "NOT_RUN", studentAnswersRead: false };
    $("status").textContent = matches && result.rpc === "PASS" ? "\u7248\u672C\u4E00\u81F4\uFF0CGoogle JSON \u547C\u53EB\u53EF\u7528\uFF1B\u5BB9\u91CF\u53CA\u53EF\u7DE8\u8F2F\u72C0\u614B\u5217\u65BC\u4E0B\u65B9\uFF0C\u5C1A\u672A\u6E2C\u8A66\u5BEB\u5165\u3002 / Version matches; JSON RPC works. See allocation/edit checks below; no write was tested." : "Google \u5DF2\u9023\u7DDA\uFF0C\u4F46\u672A\u78BA\u8A8D\u76EE\u524D\u65B0\u7248\uFF1B\u8ACB\u628A\u4E0B\u65B9\u7D50\u679C\u8CBC\u56DE\u3002 / Google connected, but the expected revision is not confirmed. Copy the result below.";
  } catch (error) {
    if (run !== active) return;
    const info = transport.diagnostics, code = /^[A-Z][A-Z0-9_]{4,79}$/.test(error.message) ? error.message : "CHECK_FAILED";
    report = { check: "VL4_LIVE_CHECK_1", expectedRevision: COLLECTOR_REVISION, reportedRevision: info.collectorRevision, errorCode: code, capabilities: info.capabilities, saveTest: "NOT_RUN", studentAnswersRead: false };
    $("status").textContent = "\u9023\u7DDA\u6AA2\u67E5\u672A\u901A\u904E\uFF0C\u8ACB\u628A\u4E0B\u65B9\u7D50\u679C\u8CBC\u56DE\u3002 / The connection check did not pass. Copy the result below.";
  } finally {
    transport.dispose();
    if (run === active) $("check").disabled = false;
  }
  if (run !== active) return;
  $("report").textContent = "VL4_LIVE_RESULT " + JSON.stringify(report);
  $("copy").disabled = false;
}
$("check").onclick = check;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("report").textContent);
    $("copyStatus").textContent = "\u5DF2\u8907\u88FD / Copied";
  } catch {
    const selection = getSelection(), range = document.createRange();
    range.selectNodeContents($("report"));
    selection.removeAllRanges();
    selection.addRange(range);
    $("copyStatus").textContent = "\u5DF2\u9078\u53D6\uFF0C\u8ACB\u6309 Ctrl+C / Cmd+C\u3002 / Selected; press Ctrl+C / Cmd+C.";
  }
};
check();
