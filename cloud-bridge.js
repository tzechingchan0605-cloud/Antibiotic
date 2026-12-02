import { MODULE_ID } from './cloud-config.js';

const REQUEST_TIMEOUT = 45000;

function identifier() {
  const bytes = new Uint8Array(24);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
}

function googleOrigin(origin) {
  try {
    const url = new URL(origin);
    return url.protocol === 'https:' && !url.port && (
      url.hostname === 'script.google.com' || url.hostname === 'script.googleusercontent.com' ||
      /^[a-z0-9-]+-script\.googleusercontent\.com$/.test(url.hostname)
    );
  } catch { return false; }
}

// HtmlService has an inner sandbox frame. Verify that its WindowProxy belongs
// to our iframe, then pin that exact window and origin for every later reply.
export function frameOwnsSource(source, frameWindow) {
  if (!source || !frameWindow) return false;
  try {
    for (let depth = 0, current = source; depth < 5; depth++) {
      if (current === frameWindow) return true;
      if (!current.parent || current.parent === current) return false;
      current = current.parent;
    }
  } catch { return false; }
  return false;
}

export function validEndpoint(endpoint) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && url.hostname === 'script.google.com' &&
      !url.username && !url.password && !url.port &&
      /^\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url.pathname) && !url.search && !url.hash;
  } catch { return false; }
}

export function createCloudBridge(endpoint, options = {}) {
  if (!validEndpoint(endpoint)) throw new Error('INVALID_VL4_ENDPOINT');
  const hostWindow = options.window || globalThis.window;
  const doc = options.document || globalThis.document;
  const timeoutMs = options.timeoutMs || REQUEST_TIMEOUT;
  if (!hostWindow || !doc || !/^https?:\/\//.test(hostWindow.location.origin)) {
    throw new Error('HTTP_HOST_REQUIRED');
  }
  const channel = identifier();
  const handshakeId = identifier();
  const pending = new Map();
  let frame, frameSource, frameOrigin, connection, readyResolve, readyReject, readyTimer;
  let disposed = false, capabilities=[], collectorRevision='unreported';
  function connectionInfo(){return {connected:Boolean(frameSource),collectorRevision,
    capabilities:capabilities.filter(value=>['reflection-profile-v2','grades-v1','json-rpc-v1','save-stages-v1','storage-health-v1'].includes(value))};}

  function failPending(code) {
    for (const entry of pending.values()) {
      clearTimeout(entry.timer);
      entry.reject(new Error(code));
    }
    pending.clear();
  }

  function resetConnection(code) {
    clearTimeout(readyTimer);failPending(code);frame?.remove();hostWindow.removeEventListener('message',onMessage);
    frame=frameSource=frameOrigin=connection=undefined;
  }

  function onMessage(event) {
    const message = event.data;
    if (disposed || !message || typeof message !== 'object' ||
      message.moduleId !== MODULE_ID || message.channel !== channel ||
      !googleOrigin(event.origin)) return;
    if (message.type === 'VL4_READY') {
      if (message.requestId !== handshakeId || frameSource ||
        !frameOwnsSource(event.source, frame?.contentWindow)) return;
      capabilities=Array.isArray(message.capabilities)?message.capabilities:[];
      collectorRevision=typeof message.collectorRevision==='string'&&/^VL4_[A-Z0-9_]{1,64}$/.test(message.collectorRevision)?message.collectorRevision:'unreported';
      frameSource = event.source;
      frameOrigin = event.origin;
      clearTimeout(readyTimer);
      readyResolve();
      return;
    }
    if (message.type !== 'VL4_RESPONSE' || event.source !== frameSource ||
      event.origin !== frameOrigin || typeof message.requestId !== 'string') return;
    const entry = pending.get(message.requestId);
    if (!entry) return;
    pending.delete(message.requestId);
    clearTimeout(entry.timer);
    if (message.ok === true) entry.resolve(message.result);
    else {
      const code=message.code || 'CLOUD_REQUEST_FAILED';
      entry.reject(new Error(code));
      // A Google RPC/bootstrap failure can belong to this loaded frame rather
      // than to the record. Retry through a new frame instead of keeping an
      // expired or superseded Google connection indefinitely.
      if(['CLOUD_REQUEST_FAILED','RPC_RESPONSE_INVALID','SAVE_RPC_ERROR','SAVE_RPC_SERVICE','SAVE_RPC_AUTH_REQUIRED'].includes(code))resetConnection('CLOUD_BRIDGE_RECONNECTED');
    }
  }

  function connect() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      readyResolve = resolve;
      readyReject = reject;
      hostWindow.addEventListener('message', onMessage);
      frame = doc.createElement('iframe');
      // Keep Google's bootstrap frame rendered, as in VL2, including on Safari.
      // It stays outside the viewport and never captures input.
      frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:320px;height:240px;border:0;pointer-events:none;';
      frame.setAttribute?.('aria-hidden','true');
      frame.tabIndex = -1;
      frame.title = 'VL4 cloud transport';
      // Match the working VL1 browser policy; requests to Google carry only the
      // public site origin, without student answers or credentials in the URL.
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.onerror = () => reject(new Error('CLOUD_BRIDGE_LOAD_FAILED'));
      const url = new URL(endpoint);
      url.searchParams.set('parentOrigin', hostWindow.location.origin);
      url.searchParams.set('channel', channel);
      url.searchParams.set('requestId', handshakeId);
      frame.src = url.href;
      (doc.body || doc.documentElement).appendChild(frame);
      readyTimer = setTimeout(() => reject(new Error('CLOUD_BRIDGE_TIMEOUT')), timeoutMs);
    }).catch(error => {
      clearTimeout(readyTimer);
      frame?.remove();
      hostWindow.removeEventListener('message', onMessage);
      frame = frameSource = frameOrigin = connection = undefined;
      throw error;
    });
    return connection;
  }

  async function request(action, payload) {
    if (disposed) throw new Error('CLOUD_BRIDGE_DISPOSED');
    await connect();
    if(['recoveryLookup','recoveryChoose','recoverySubmit'].includes(action)&&!capabilities.includes('reflection-profile-v2'))throw Error('RECOVERY_BACKEND_UPDATE_REQUIRED');
    if(action==='gradesImport'&&!capabilities.includes('grades-v1'))throw Error('RECOVERY_BACKEND_UPDATE_REQUIRED');
    if (disposed) throw new Error('CLOUD_BRIDGE_DISPOSED');
    const requestId = identifier();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(requestId);
        reject(new Error('CLOUD_REQUEST_TIMEOUT'));resetConnection('CLOUD_BRIDGE_RECONNECTED');
      }, timeoutMs);
      pending.set(requestId, { resolve, reject, timer });
      try {
        frameSource.postMessage({ type: 'VL4_REQUEST', moduleId: MODULE_ID,
          channel, requestId, action, payload }, frameOrigin);
      } catch {
        pending.delete(requestId);
        clearTimeout(timer);
        reject(new Error('CLOUD_SEND_FAILED'));resetConnection('CLOUD_BRIDGE_RECONNECTED');
      }
    });
  }

  return {
    get diagnostics(){return connectionInfo();},
    async probe(){
      await connect();const info=connectionInfo();
      if(!capabilities.includes('json-rpc-v1'))return {...info,rpc:'NOT_SUPPORTED',writeTest:'NOT_RUN'};
      const health=await request('health',{});
      if(!health||health.ok!==true||health.moduleId!==MODULE_ID||health.revision!==collectorRevision||health.writeTest!=='NOT_RUN')throw Error('COLLECTOR_HEALTH_INVALID');
      const storage=capabilities.includes('storage-health-v1')?await request('storageHealth',{}):null;
      return {...info,rpc:'PASS',storage,writeTest:'NOT_RUN'};
    },
    recoveryLookup: payload=>request('recoveryLookup',payload),
    recoveryChoose: payload=>request('recoveryChoose',payload),
    recoverySubmit: payload=>request('recoverySubmit',payload),
    gradesImport: payload=>request('gradesImport',payload),
    save: record => request('save', { record }),
    list: ({ password, cursor, limit }) => request('list', { password, cursor, limit }),
    dispose() {
      disposed = true;
      clearTimeout(readyTimer);
      readyReject?.(new Error('CLOUD_BRIDGE_DISPOSED'));
      failPending('CLOUD_BRIDGE_DISPOSED');
      hostWindow.removeEventListener('message', onMessage);
      frame?.remove();
    }
  };
}
