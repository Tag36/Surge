/*
 * 网易云游戏每日签到（Surge 版）
 * - 支持多账号自动抓包与去重（按 JWT identity）
 * - 自动解码 n.cg.163.com 的 method=1 响应
 * - 支持模块参数 capture=true/false 开关抓包
 * - 隐私通知：仅显示 账号 1 / 账号 2 ...，不显示手机号与昵称
 */

const SCRIPT_NAME = "网易云游戏签到";
const STORE_KEY = "netease_cg_accounts";
const API_BASE = "https://n.cg.163.com/api/v2";
const DEFAULT_ORIGIN = "https://cg.163.com";
const DEFAULT_REFERER = "https://cg.163.com/?close=ncg";
const DEFAULT_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) NeteaseCloud.ios.plaform/3.0.54(245) NCGChannel(netease_apple)";

const CONFIG = {
  capture: true,
  notify: true,
};

(function applyArgs() {
  if (typeof $argument === "undefined" || $argument === null) return;
  const parseBool = function (v, def) {
    const s = String(v).trim().toLowerCase();
    if (s === "true" || s === "1" || s === "yes") return true;
    if (s === "false" || s === "0" || s === "no") return false;
    return def;
  };
  const applyKV = function (k, v) {
    if (v === undefined || v === null) return;
    const sv = String(v).trim();
    if (!sv || sv.indexOf("{{{") >= 0) return;
    if (k === "capture") CONFIG.capture = parseBool(sv, CONFIG.capture);
    else if (k === "notify") CONFIG.notify = parseBool(sv, CONFIG.notify);
  };
  try {
    if (typeof $argument === "object") {
      Object.keys($argument).forEach(function (k) {
        applyKV(k, $argument[k]);
      });
      return;
    }
    const raw = String($argument).trim();
    if (!raw) return;
    if (raw.charAt(0) === "{") {
      const obj = JSON.parse(raw);
      if (obj && typeof obj === "object") {
        Object.keys(obj).forEach(function (k) {
          applyKV(k, obj[k]);
        });
        return;
      }
    }
    raw.split("&").forEach(function (pair) {
      const eq = pair.indexOf("=");
      if (eq <= 0) return;
      const k = pair.slice(0, eq).trim();
      let v = pair.slice(eq + 1).trim();
      try {
        v = decodeURIComponent(v);
      } catch (e) {}
      applyKV(k, v);
    });
  } catch (e) {}
})();

// ───────────────────────── 编解码工具 ─────────────────────────

const B64_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_MAP = (function () {
  const m = new Int16Array(256);
  for (let i = 0; i < 256; i++) m[i] = -1;
  for (let i = 0; i < 64; i++) m[B64_CHARS.charCodeAt(i)] = i;
  return m;
})();

function base64ToBytes(str) {
  let s = String(str || "").replace(/[\s\r\n]+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!s.length) return null;
  while (s.length % 4 !== 0) s += "=";
  const pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  const out = new Uint8Array((s.length / 4) * 3 - pad);
  let p = 0;
  for (let i = 0; i < s.length; i += 4) {
    const a = B64_MAP[s.charCodeAt(i)];
    const b = B64_MAP[s.charCodeAt(i + 1)];
    const c = s.charCodeAt(i + 2) === 61 ? 0 : B64_MAP[s.charCodeAt(i + 2)];
    const d = s.charCodeAt(i + 3) === 61 ? 0 : B64_MAP[s.charCodeAt(i + 3)];
    if (a < 0 || b < 0 || c < 0 || d < 0) return null;
    const v = (a << 18) | (b << 12) | (c << 6) | d;
    if (p < out.length) out[p++] = (v >>> 16) & 255;
    if (p < out.length) out[p++] = (v >>> 8) & 255;
    if (p < out.length) out[p++] = v & 255;
  }
  return out;
}

function utf8Decode(bytes) {
  const parts = [];
  let cur = [];
  let i = 0;
  const n = bytes.length;
  while (i < n) {
    const c = bytes[i++];
    let u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (bytes[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else u = ((c & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    if (u > 0xffff) {
      u -= 0x10000;
      cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023));
    } else {
      cur.push(u);
    }
    if (cur.length >= 4096) {
      parts.push(String.fromCharCode.apply(null, cur));
      cur = [];
    }
  }
  if (cur.length) parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}

function decodeCgBody(rawBody, headers) {
  if (rawBody === undefined || rawBody === null) return { data: null, text: "" };
  const raw = String(rawBody).trim();
  if (!raw) return { data: null, text: "" };

  // 1) 明文 JSON 优先
  if (raw.charAt(0) === "{" || raw.charAt(0) === "[") {
    try {
      return { data: JSON.parse(raw), text: raw };
    } catch (e) {}
  }

  // 2) n.cg.163.com method=1：Base64 后每字节 +0x18 (mod 256)
  const ct = String(getHeader(headers, "content-type") || "").toLowerCase();
  const maybeMethod1 = ct.indexOf("method=1") >= 0 || /^[A-Za-z0-9+/=\s]+$/.test(raw);
  if (maybeMethod1) {
    const bytes = base64ToBytes(raw);
    if (bytes && bytes.length) {
      const shifted = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) shifted[i] = (bytes[i] + 0x18) & 0xff;
      const text = utf8Decode(shifted).trim();
      try {
        return { data: JSON.parse(text), text: text };
      } catch (e) {
        return { data: null, text: text };
      }
    }
  }

  return { data: null, text: raw };
}

function extractJwtUid(authHeader) {
  const s = String(authHeader || "").replace(/^Bearer\s+/i, "").trim();
  const parts = s.split(".");
  if (parts.length < 2) return "";
  try {
    const bytes = base64ToBytes(parts[1]);
    if (!bytes) return "";
    const payload = JSON.parse(utf8Decode(bytes));
    if (payload && payload.identity !== undefined && payload.identity !== null) {
      return String(payload.identity);
    }
    if (payload && payload.sub !== undefined && payload.sub !== null) {
      return String(payload.sub);
    }
  } catch (e) {}
  return "";
}

// ───────────────────────── 基础工具 ─────────────────────────

function getHeader(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  const target = String(name || "").toLowerCase();
  const keys = Object.keys(headers);
  for (let i = 0; i < keys.length; i++) {
    if (keys[i].toLowerCase() === target) return headers[keys[i]];
  }
  return "";
}

function storeRead(key) {
  try {
    if (typeof $persistentStore !== "undefined") return $persistentStore.read(key) || "";
    if (typeof $prefs !== "undefined") return $prefs.valueForKey(key) || "";
  } catch (e) {}
  return "";
}

function storeWrite(val, key) {
  try {
    if (typeof $persistentStore !== "undefined") return $persistentStore.write(val, key);
    if (typeof $prefs !== "undefined") return $prefs.setValueForKey(val, key);
  } catch (e) {}
  return false;
}

function notify(title, subtitle, body) {
  if (!CONFIG.notify) return;
  try {
    if (typeof $notification !== "undefined") $notification.post(title, subtitle || "", body || "");
    else if (typeof $notify !== "undefined") $notify(title, subtitle || "", body || "");
  } catch (e) {}
}

function sleep(ms) {
  return new Promise(function (resolve) {
    setTimeout(resolve, ms);
  });
}

function httpRequest(method, url, headers, body) {
  const m = String(method || "GET").toUpperCase();
  if (typeof $task !== "undefined") {
    const opts = { url: url, method: m, headers: headers || {}, timeout: 20000 };
    if (body !== undefined) opts.body = body;
    return $task.fetch(opts).then(function (r) {
      return {
        status: (r && (r.statusCode || r.status)) || 0,
        headers: (r && r.headers) || {},
        body: (r && r.body) || "",
      };
    });
  }
  return new Promise(function (resolve, reject) {
    const req = {
      url: url,
      headers: headers || {},
      timeout: 20,
      "auto-cookie": false,
    };
    if (body !== undefined) req.body = body;
    const cb = function (err, resp, data) {
      if (err) return reject(new Error(String(err)));
      resolve({
        status: (resp && (resp.status || resp.statusCode)) || 0,
        headers: (resp && resp.headers) || {},
        body: data === undefined || data === null ? "" : String(data),
      });
    };
    if (m === "POST") $httpClient.post(req, cb);
    else $httpClient.get(req, cb);
  });
}

function loadAccounts() {
  const raw = storeRead(STORE_KEY);
  if (!raw) return [];
  try {
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.filter(function (a) {
      return a && typeof a === "object" && a.authorization;
    });
  } catch (e) {
    return [];
  }
}

function fmtMinutes(sec) {
  const n = Number(sec || 0);
  if (!isFinite(n) || n <= 0) return "0分钟";
  const mins = n / 60;
  return (Math.abs(mins - Math.round(mins)) < 0.01 ? String(Math.round(mins)) : mins.toFixed(1)) + "分钟";
}

function buildApiHeaders(acc) {
  return {
    Accept: "application/json, text/plain, */*",
    Authorization: acc.authorization,
    "X-Platform": acc.xPlatform || "9",
    "X-Channel": acc.xChannel || "netease_apple",
    "X-Ver": acc.xVer || "3054",
    "X-Source-Type": acc.xSourceType || "netease_apple",
    Origin: DEFAULT_ORIGIN,
    Referer: DEFAULT_REFERER,
    "User-Agent": acc.ua || DEFAULT_UA,
    "Accept-Language": "zh-CN,zh-Hans;q=0.9",
  };
}

// ───────────────────────── 抓包逻辑 ─────────────────────────

function handleCapture() {
  if (!CONFIG.capture) return;
  const h = ($request && $request.headers) || {};
  const auth = String(getHeader(h, "authorization") || "").trim();
  if (!auth || !/^Bearer\s+/i.test(auth)) return;

  const uid = extractJwtUid(auth);
  const info = {
    uid: uid,
    authorization: auth,
    xPlatform: String(getHeader(h, "x-platform") || "9"),
    xChannel: String(getHeader(h, "x-channel") || "netease_apple"),
    xVer: String(getHeader(h, "x-ver") || "3054"),
    xSourceType: String(getHeader(h, "x-source-type") || "netease_apple"),
    ua: String(getHeader(h, "user-agent") || DEFAULT_UA),
    updatedAt: Date.now(),
  };

  const list = loadAccounts();
  let idx = -1;
  if (uid) {
    for (let i = 0; i < list.length; i++) {
      if (String(list[i].uid || "") === uid) {
        idx = i;
        break;
      }
    }
  }
  if (idx < 0) {
    for (let i = 0; i < list.length; i++) {
      if (String(list[i].authorization || "") === auth) {
        idx = i;
        break;
      }
    }
  }

  const prevAuth = idx >= 0 ? String(list[idx].authorization || "") : "";
  let slot = idx;
  if (idx >= 0) {
    list[idx] = Object.assign({}, list[idx], info);
  } else {
    slot = list.length;
    list.push(info);
  }

  storeWrite(JSON.stringify(list), STORE_KEY);
  const label = "账号 " + (slot + 1);
  console.log("[" + SCRIPT_NAME + "] 抓包保存 " + label + "（共 " + list.length + " 个账号）");
  if (prevAuth !== auth) {
    notify(
      SCRIPT_NAME,
      "登录态已保存 ✅ " + label,
      "共保存 " + list.length + " 个账号，可前往模块参数将 capture 设为 false 关闭抓包"
    );
  }
}

// ───────────────────────── 签到逻辑 ─────────────────────────

async function fetchUserMe(acc) {
  const r = await httpRequest("GET", API_BASE + "/users/@me", buildApiHeaders(acc));
  const decoded = decodeCgBody(r.body, r.headers);
  return { status: r.status, data: decoded.data, text: decoded.text };
}

async function postSignToday(acc) {
  const r = await httpRequest("POST", API_BASE + "/sign-today", buildApiHeaders(acc), "");
  const decoded = decodeCgBody(r.body, r.headers);
  return { status: r.status, data: decoded.data, text: decoded.text };
}

function summarizeAwards(arr) {
  if (!Array.isArray(arr) || !arr.length) return "";
  const items = [];
  arr.forEach(function (a) {
    if (!a || typeof a !== "object") return;
    if (a.title) items.push(String(a.title).replace(/：/g, " "));
    else if (a.sign_msg) items.push(String(a.sign_msg));
  });
  return items.join("、");
}

async function processAccount(acc, index) {
  const label = "账号 " + index;
  const me1 = await fetchUserMe(acc);
  if (me1.status === 401 || me1.status === 403) {
    console.log("[" + SCRIPT_NAME + "] " + label + " 登录态失效 HTTP " + me1.status);
    return { ok: false, line: label + "：登录态失效，请开启抓包后重新打开网易云游戏" };
  }
  if (me1.status < 200 || me1.status >= 300 || !me1.data || typeof me1.data !== "object") {
    console.log("[" + SCRIPT_NAME + "] " + label + " 查询失败 HTTP " + me1.status + " " + String(me1.text || "").slice(0, 120));
    return { ok: false, line: label + "：查询账号信息失败 (HTTP " + me1.status + ")" };
  }

  const timeLine = function (u) {
    const mobileLeft = fmtMinutes(u.free_time_left);
    const pcLeft = fmtMinutes(u.pc_free_time_left);
    return "手游 " + mobileLeft + " / 端游 " + pcLeft;
  };

  if (me1.data.sign_today === true) {
    const line = label + "：今日已签到（" + timeLine(me1.data) + "）";
    console.log("[" + SCRIPT_NAME + "] " + line);
    return { ok: true, line: line };
  }

  await sleep(600);
  const res = await postSignToday(acc);
  if (res.status === 401 || res.status === 403) {
    return { ok: false, line: label + "：登录态失效，请重新抓包" };
  }

  let signedOk = false;
  let awardSummary = "";
  let errMsg = "";

  if (res.status >= 200 && res.status < 300) {
    if (Array.isArray(res.data)) {
      const okItems = res.data.filter(function (x) {
        return x && Number(x.sign_code) === 0;
      });
      if (okItems.length > 0 || res.data.length > 0) {
        signedOk = true;
        awardSummary = summarizeAwards(okItems.length ? okItems : res.data);
      }
    } else if (res.data && typeof res.data === "object") {
      const msg = String(res.data.message || res.data.msg || res.data.sign_msg || "");
      if (/已签|already/i.test(msg)) {
        signedOk = true;
        awardSummary = "今日已签到";
      } else if (Number(res.data.sign_code) === 0 || Number(res.data.code) === 0) {
        signedOk = true;
        awardSummary = msg || "签到成功";
      } else {
        errMsg = msg || JSON.stringify(res.data).slice(0, 100);
      }
    } else {
      errMsg = String(res.text || "").slice(0, 100) || "响应解析失败";
    }
  } else {
    const msg = (res.data && (res.data.message || res.data.msg || res.data.detail)) || res.text || "";
    if (/已签|already/i.test(String(msg))) {
      signedOk = true;
      awardSummary = "今日已签到";
    } else {
      errMsg = "HTTP " + res.status + (msg ? " " + String(msg).slice(0, 80) : "");
    }
  }

  await sleep(500);
  const me2 = await fetchUserMe(acc);
  const finalUser = me2.data && typeof me2.data === "object" ? me2.data : me1.data;

  if (signedOk || finalUser.sign_today === true) {
    const prefix = awardSummary && awardSummary !== "今日已签到" ? "签到成功 · " + awardSummary : "今日已签到";
    const line = label + "：" + prefix + "（" + timeLine(finalUser) + "）";
    console.log("[" + SCRIPT_NAME + "] " + line);
    return { ok: true, line: line };
  }

  const failLine = label + "：签到失败（" + (errMsg || "未知错误") + "）";
  console.log("[" + SCRIPT_NAME + "] " + failLine);
  return { ok: false, line: failLine };
}

async function runTasks() {
  const accounts = loadAccounts();
  if (!accounts.length) {
    console.log("[" + SCRIPT_NAME + "] 未找到已保存账号，请开启抓包后打开网易云游戏 App");
    notify(SCRIPT_NAME, "未获取到登录态", "请确认模块 capture=true 且开启 MITM 后，打开网易云游戏 App");
    return;
  }

  const results = [];
  for (let i = 0; i < accounts.length; i++) {
    try {
      results.push(await processAccount(accounts[i], i + 1));
    } catch (e) {
      const msg = (e && e.message) || String(e);
      console.log("[" + SCRIPT_NAME + "] 账号 " + (i + 1) + " 异常: " + msg);
      results.push({ ok: false, line: "账号 " + (i + 1) + "：执行异常（" + msg + "）" });
    }
    if (i < accounts.length - 1) await sleep(1500);
  }

  const okCount = results.filter(function (r) { return r.ok; }).length;
  const failCount = results.length - okCount;
  const subtitle = "共 " + results.length + " 个账号 · 成功 " + okCount + " · 失败 " + failCount;
  const body = results.map(function (r) { return r.line; }).join("\n");
  console.log("[" + SCRIPT_NAME + "] " + subtitle + "\n" + body);
  notify(SCRIPT_NAME, subtitle, body);
}

// ───────────────────────── 入口 ─────────────────────────

!(async () => {
  if (typeof $request !== "undefined") {
    handleCapture();
  } else {
    await runTasks();
  }
})()
  .catch(function (e) {
    console.log("[" + SCRIPT_NAME + "] 脚本异常: " + ((e && e.stack) || e));
  })
  .finally(function () {
    if (typeof $done === "function") $done(typeof $request !== "undefined" ? {} : undefined);
  });
