/*
 * 中国联通自动签到脚本 (Surge)
 * 功能：
 *  - 支持多账号自动抓取与去重，通知仅展示「账号 1 / 账号 2」保护隐私
 *  - 支持抓取 loginxx.10010.com/mobileService/onLine.htm 自动续期登录态（长期免重抓）
 *  - 自动执行新版 28 天话费红包每日签到（sixPalaceGridTurntableLottery/signin/daySign）
 *  - 自动检查并领取「月签有礼」（连续 3 个月额外红包奖励）
 *  - 自动查询最新连签进度、话费红包余额与当前积分
 *  - 支持与「中国联通 · 净化与签到」App 内「净化设置」面板联动开关与清空账号
 */

const ACCOUNTS_KEY = "UNICOM_SIGN_ACCOUNTS_V1";
const PURE_SETTINGS_KEY = "UNICOM_PURE_SETTINGS";
const SIGNIN_REFERER = "https://img.client.10010.com/SigininApp/index.html";
const SIGNIN_ORIGIN = "https://img.client.10010.com";
const DEFAULT_WEB_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 unicom{version:iphone_c@13.0300}";
const DEFAULT_APP_UA =
  "ChinaUnicom4.x/13.3 (com.chinaunicom.mobilebusiness; build:77; iOS 18.7) Alamofire/4.7.3 unicom{version:iphone_c@13.0300}";

const NOTIFY_TITLE = "中国联通签到";

function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return null;
  }
}

function isPlainObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function toBool(v) {
  if (typeof v === "boolean") return v;
  const s = String(v).trim().toLowerCase();
  if (s === "true" || s === "1" || s === "yes") return true;
  if (s === "false" || s === "0" || s === "no") return false;
  return null;
}

function parseArgs(raw) {
  const opts = { enable: true, capture: true };
  if (typeof raw !== "string" || !raw.trim()) return opts;
  raw.split("&").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const k = decodeURIComponent(pair.slice(0, idx).trim()).toLowerCase();
    const v = toBool(decodeURIComponent(pair.slice(idx + 1).trim()));
    if (v === null) return;
    if (k === "enable" || k === "enablesign") opts.enable = v;
    else if (k === "capture" || k === "signcapture") opts.capture = v;
  });
  return opts;
}

function loadConfig() {
  const cfg = parseArgs(typeof $argument === "string" ? $argument : "");
  try {
    const raw = $persistentStore.read(PURE_SETTINGS_KEY);
    if (raw) {
      const saved = safeParse(raw);
      if (isPlainObj(saved)) {
        const en = toBool(saved.EnableSign);
        const cap = toBool(saved.SignCapture);
        if (en !== null) cfg.enable = en;
        if (cap !== null) cfg.capture = cap;
      }
    }
  } catch (e) {}
  return cfg;
}

function getHeaderValuesCI(headers, name) {
  const target = name.toLowerCase();
  const values = [];
  if (Array.isArray(headers)) {
    for (let i = 0; i < headers.length; i++) {
      const item = headers[i];
      if (!isPlainObj(item)) continue;
      const k = item.field !== undefined ? item.field : item.name !== undefined ? item.name : item.key;
      if (k && String(k).toLowerCase() === target && item.value !== undefined && item.value !== null) {
        values.push(String(item.value));
      }
    }
    return values;
  }
  if (isPlainObj(headers)) {
    const keys = Object.keys(headers);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i].toLowerCase() === target) {
        const val = headers[keys[i]];
        if (Array.isArray(val)) {
          val.forEach((v) => {
            if (v !== undefined && v !== null) values.push(String(v));
          });
        } else if (val !== undefined && val !== null) {
          values.push(String(val));
        }
      }
    }
  }
  return values;
}

function getHeaderCI(headers, name, sep) {
  const vals = getHeaderValuesCI(headers, name);
  if (vals.length === 0) return "";
  return sep !== undefined ? vals.join(sep) : vals[0];
}

function parseCookieToMap(cookieStr) {
  const map = {};
  if (typeof cookieStr !== "string" || !cookieStr.trim()) return map;
  cookieStr.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx <= 0) return;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) map[k] = v;
  });
  return map;
}

function mapToCookieString(map) {
  return Object.keys(map)
    .filter((k) => k && map[k] !== undefined && map[k] !== null)
    .map((k) => `${k}=${map[k]}`)
    .join("; ");
}

function parseSetCookieHeader(setCookieVal) {
  const updates = {};
  if (!setCookieVal) return updates;
  const rawList = Array.isArray(setCookieVal) ? setCookieVal : [String(setCookieVal)];
  const list = [];
  rawList.forEach((item) => {
    String(item)
      .split(/,(?=\s*[A-Za-z0-9_.-]+=)/)
      .forEach((seg) => list.push(seg));
  });
  const skipAttrs = {
    path: 1,
    domain: 1,
    expires: 1,
    "max-age": 1,
    samesite: 1,
    httponly: 1,
    secure: 1,
    version: 1,
    comment: 1,
    priority: 1,
  };
  list.forEach((entry) => {
    const firstPart = String(entry).split(";")[0].trim();
    const idx = firstPart.indexOf("=");
    if (idx <= 0) return;
    const k = firstPart.slice(0, idx).trim();
    const v = firstPart.slice(idx + 1).trim();
    if (!k || skipAttrs[k.toLowerCase()]) return;
    updates[k] = v;
  });
  return updates;
}

function mergeCookies(baseStr, patchMapOrStr) {
  const base = parseCookieToMap(baseStr);
  const patch = typeof patchMapOrStr === "string" ? parseCookieToMap(patchMapOrStr) : patchMapOrStr || {};
  Object.keys(patch).forEach((k) => {
    if (patch[k] !== undefined && patch[k] !== null && patch[k] !== "") {
      base[k] = patch[k];
    }
  });
  return mapToCookieString(base);
}

function parseFormBody(bodyStr) {
  const params = {};
  if (typeof bodyStr !== "string" || !bodyStr) return params;
  bodyStr.split("&").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const k = pair.slice(0, idx).trim();
    const v = pair.slice(idx + 1);
    if (k) params[k] = v;
  });
  return params;
}

function extractUidInfo(cookieStr, formParams) {
  const ck = parseCookieToMap(cookieStr);
  // 仅使用稳定的账号级标识，避免使用每次续期都会变化的 c_id / ecs_acc 导致重复建号
  const accCandidates = [ck.c_mobile, ck.u_account, ck.TOKEN_UID];
  for (let i = 0; i < accCandidates.length; i++) {
    const val = String(accCandidates[i] || "").trim();
    if (val && val !== "null" && val !== "undefined") {
      return { uid: val, isFallback: false };
    }
  }
  const devCandidates = [
    formParams && formParams.deviceCode ? decodeURIComponent(formParams.deviceCode) : "",
    ck.d_deviceCode,
    ck.devicedId,
  ];
  for (let i = 0; i < devCandidates.length; i++) {
    const val = String(devCandidates[i] || "").trim();
    if (val && val !== "null" && val !== "undefined") {
      return { uid: "dev:" + val, isFallback: true };
    }
  }
  return { uid: "", isFallback: true };
}

function loadAccounts() {
  try {
    const raw = $persistentStore.read(ACCOUNTS_KEY);
    if (!raw) return [];
    const arr = safeParse(raw);
    if (!Array.isArray(arr)) return [];
    // 自动过滤 v1.0.0 未启用 full-header-mode 时产生的不完整旧记录
    return arr.filter((x) => isPlainObj(x) && x.v === 2 && (x.cookie || x.onlineBody));
  } catch (e) {
    return [];
  }
}

function saveAccounts(list) {
  try {
    return $persistentStore.write(JSON.stringify(list), ACCOUNTS_KEY);
  } catch (e) {
    return false;
  }
}

function formatBeijingTime() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 19).replace("T", " ");
}

function updateFormParam(bodyStr, key, newVal, encode) {
  if (typeof bodyStr !== "string" || !bodyStr || !key) return bodyStr;
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(^|&)${escapedKey}=[^&]*`);
  if (!re.test(bodyStr)) return bodyStr;
  const val = encode ? encodeURIComponent(String(newVal)) : String(newVal);
  return bodyStr.replace(re, `$1${key}=${val}`);
}

function refreshOnlineBodyReqtime(bodyStr) {
  if (typeof bodyStr !== "string" || !bodyStr) return bodyStr;
  const nowStr = formatBeijingTime();
  const shouldEncode = /reqtime=[^&]*%/.test(bodyStr);
  return updateFormParam(bodyStr, "reqtime", nowStr, shouldEncode);
}

function httpRequest(method, options) {
  return new Promise((resolve) => {
    const req = Object.assign({ timeout: 20, "auto-cookie": false, "full-header-mode": true }, options);
    const fn = method.toUpperCase() === "POST" ? $httpClient.post : $httpClient.get;
    fn(req, (err, resp, body) => {
      if (err) return resolve({ err: String(err), status: 0, headers: {}, body: "" });
      resolve({
        err: null,
        status: (resp && resp.status) || 0,
        headers: (resp && resp.headers) || {},
        body: body || "",
      });
    });
  });
}

function handleCapture(cfg) {
  if (!cfg.capture) return $done({});
  const url = ($request && $request.url) || "";
  const headers = ($request && $request.headers) || {};
  const cookie = getHeaderCI(headers, "Cookie", "; ");
  const ua = getHeaderCI(headers, "User-Agent");
  const body = ($request && $request.body) || "";
  const isOnline = /\/mobileService\/onLine\.htm(\?|$)/.test(url);

  if (isOnline && !/token_online=/.test(body)) {
    return $done({});
  }
  if (!isOnline && !cookie) {
    return $done({});
  }

  const formParams = isOnline ? parseFormBody(body) : {};
  const uidInfo = extractUidInfo(cookie, formParams);
  const uid = uidInfo.uid;
  if (!uid) return $done({});

  const ckMap = parseCookieToMap(cookie);
  const deviceCode =
    (formParams.deviceCode && decodeURIComponent(formParams.deviceCode)) ||
    ckMap.d_deviceCode ||
    ckMap.devicedId ||
    "";

  const accounts = loadAccounts();
  let idx = accounts.findIndex((a) => a.uid === uid);
  if (idx === -1 && deviceCode) {
    // 仅当某一方缺少账号级 UID（仅靠设备号兜底）时，才按 deviceCode 合并，避免同设备切换多账号互相覆盖
    idx = accounts.findIndex((a) => {
      if (!a.deviceCode || a.deviceCode !== deviceCode) return false;
      const existingIsFallback = !a.uid || String(a.uid).indexOf("dev:") === 0;
      return uidInfo.isFallback || existingIsFallback;
    });
  }
  let isNew = false;
  let upgradedOnline = false;

  if (idx === -1) {
    isNew = true;
    accounts.push({
      v: 2,
      uid,
      deviceCode,
      cookie: "",
      webUA: DEFAULT_WEB_UA,
      appUA: DEFAULT_APP_UA,
      onlineBody: "",
      updatedAt: Date.now(),
    });
    idx = accounts.length - 1;
  }

  const acc = accounts[idx];
  acc.v = 2;
  const prevHasOnline = Boolean(acc.onlineBody);
  const prevCookie = acc.cookie || "";
  if (!uidInfo.isFallback) {
    acc.uid = uid;
  } else if (!acc.uid) {
    acc.uid = uid;
  }
  if (deviceCode) acc.deviceCode = deviceCode;
  if (cookie) acc.cookie = mergeCookies(acc.cookie, cookie);
  if (isOnline) {
    acc.onlineBody = body;
    if (ua) acc.appUA = ua;
    if (!prevHasOnline) upgradedOnline = true;
  } else if (ua) {
    acc.webUA = ua;
  }
  acc.updatedAt = Date.now();

  const shouldNotify =
    isNew ||
    upgradedOnline ||
    (!isOnline && !prevCookie && Boolean(acc.cookie));

  saveAccounts(accounts);

  if (shouldNotify) {
    const label = `账号 ${idx + 1}`;
    const modeTip = acc.onlineBody ? "（已获取自动续期凭证）" : "（建议重启一次联通以补充自动续期凭证）";
    $notification.post(
      NOTIFY_TITLE,
      `${label}凭证${isNew ? "已保存" : "已升级"}`,
      `共 ${accounts.length} 个账号${modeTip}`
    );
  }
  return $done({});
}

function buildSignHeaders(acc, isPost) {
  const h = {
    Cookie: acc.cookie || "",
    "User-Agent": acc.webUA || DEFAULT_WEB_UA,
    Origin: SIGNIN_ORIGIN,
    Referer: SIGNIN_REFERER,
    Accept: "application/json, text/plain, */*",
  };
  if (isPost) {
    h["Content-Type"] = "application/x-www-form-urlencoded";
  }
  return h;
}

async function refreshSession(acc) {
  if (!acc.onlineBody) return { ok: false, skipped: true };
  const body = refreshOnlineBodyReqtime(acc.onlineBody);
  const res = await httpRequest("POST", {
    url: "https://loginxx.10010.com/mobileService/onLine.htm",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": acc.appUA || DEFAULT_APP_UA,
      Cookie: acc.cookie || "",
    },
    body,
  });
  if (res.err) return { ok: false, reason: res.err };

  const setCookieHeader = getHeaderValuesCI(res.headers, "Set-Cookie");
  const updates = parseSetCookieHeader(setCookieHeader);
  const json = safeParse(res.body);
  if (isPlainObj(json)) {
    if (json.ecs_token) updates.ecs_token = String(json.ecs_token);
    if (json.t3_token) updates.t3_token = String(json.t3_token);
    if (String(json.code) === "0" && json.token_online) {
      const shouldEncode = /token_online=[^&]*%/.test(acc.onlineBody);
      acc.onlineBody = updateFormParam(acc.onlineBody, "token_online", json.token_online, shouldEncode);
    }
  }
  if (Object.keys(updates).length > 0) {
    acc.cookie = mergeCookies(acc.cookie, updates);
    acc.updatedAt = Date.now();
    return { ok: true, refreshedKeys: Object.keys(updates).length };
  }
  if (isPlainObj(json) && String(json.code) !== "0") {
    return { ok: false, reason: json.dsc || json.msg || `code=${json.code}` };
  }
  return { ok: false, reason: "未返回新 Cookie" };
}

async function runAccount(acc, index) {
  const label = `账号 ${index + 1}`;
  const notes = [];

  // 1. 优先用 onLine.htm 自动续期
  const ref = await refreshSession(acc);
  if (!ref.ok && !ref.skipped) {
    console.log(`[${label}] 续期提示: ${ref.reason}`);
  }

  // 2. 查询连续签到状态
  const imei = encodeURIComponent(acc.deviceCode || "");
  const contUrl = `https://activity.10010.com/sixPalaceGridTurntableLottery/signin/getContinuous?taskId=&channel=shouye&imei=${imei}`;
  let contRes = await httpRequest("GET", { url: contUrl, headers: buildSignHeaders(acc, false) });
  if (contRes.err) {
    return `${label}：查询失败（${contRes.err}）`;
  }
  let contJson = safeParse(contRes.body);
  if (!isPlainObj(contJson) || contJson.code !== "0000" || !isPlainObj(contJson.data)) {
    const desc = (contJson && (contJson.desc || contJson.msg || contJson.code)) || `HTTP ${contRes.status}`;
    return `${label}：登录态可能失效（${desc}），请开启抓包并重进一次联通`;
  }

  let contData = contJson.data;
  const todaySigned = String(contData.todayIsSignIn || "").toLowerCase() === "y";

  // 3. 若未签到，执行每日签到
  if (!todaySigned) {
    const signRes = await httpRequest("POST", {
      url: "https://activity.10010.com/sixPalaceGridTurntableLottery/signin/daySign",
      headers: buildSignHeaders(acc, true),
      body: "channelFlag=&shareCl=&shareCode=",
    });
    const signJson = safeParse(signRes.body);
    if (!signRes.err && isPlainObj(signJson) && signJson.code === "0000") {
      const sd = signJson.data || {};
      const prizeText = [sd.prizeCount, sd.prizeName].filter(Boolean).join("") || "奖励已到账";
      notes.push(`签到成功（+${prizeText}）`);
      // 重新拉取最新连续天数
      const contRes2 = await httpRequest("GET", { url: contUrl, headers: buildSignHeaders(acc, false) });
      const contJson2 = safeParse(contRes2.body);
      if (isPlainObj(contJson2) && contJson2.code === "0000" && isPlainObj(contJson2.data)) {
        contData = contJson2.data;
      }
    } else {
      const msg = (signJson && (signJson.desc || signJson.msg || signJson.code)) || signRes.err || `HTTP ${signRes.status}`;
      notes.push(`签到失败（${msg}）`);
    }
  } else {
    notes.push("今日已签");
  }

  // 4. 自动检查并领取「月签有礼」（连续 3 个月额外话费红包）
  const monthRes = await httpRequest("GET", {
    url: "https://activity.10010.com/sixPalaceGridTurntableLottery/floor/getMonthSign",
    headers: buildSignHeaders(acc, false),
  });
  const monthJson = safeParse(monthRes.body);
  if (
    !monthRes.err &&
    isPlainObj(monthJson) &&
    monthJson.code === "0000" &&
    isPlainObj(monthJson.data) &&
    Array.isArray(monthJson.data.taskList)
  ) {
    const pending = monthJson.data.taskList.filter(
      (t) => isPlainObj(t) && String(t.taskStatus) === "1" && t.taskId && t.id
    );
    for (let i = 0; i < pending.length; i++) {
      const item = pending[i];
      const rewardUrl =
        `https://activity.10010.com/sixPalaceGridTurntableLottery/task/getTaskReward` +
        `?taskId=${encodeURIComponent(item.taskId)}&taskType=30&id=${encodeURIComponent(item.id)}`;
      const rwRes = await httpRequest("GET", { url: rewardUrl, headers: buildSignHeaders(acc, false) });
      const rwJson = safeParse(rwRes.body);
      const innerCode = rwJson && rwJson.data && rwJson.data.code;
      if (!rwRes.err && isPlainObj(rwJson) && rwJson.code === "0000" && (!innerCode || innerCode === "0000")) {
        notes.push(`月签${item.taskName || ""}已领`);
      }
    }
  }

  // 5. 查询话费红包余额与积分
  const [telRes, intRes] = await Promise.all([
    httpRequest("POST", {
      url: "https://act.10010.com/SigninApp/convert/getTelephone",
      headers: buildSignHeaders(acc, true),
      body: "",
    }),
    httpRequest("GET", {
      url: "https://activity.10010.com/sixPalaceGridTurntableLottery/signin/getIntegral",
      headers: buildSignHeaders(acc, false),
    }),
  ]);

  const telJson = safeParse(telRes.body);
  const intJson = safeParse(intRes.body);
  const days = contData.continueCountCur || contData.continueCount || "";
  if (days) {
    let dayText = `连签 ${days} 天`;
    if (contData.keepDays && contData.keepDesc) {
      dayText += `（再签 ${contData.keepDays} 天领 ${contData.keepDesc}）`;
    }
    notes.push(dayText);
  }
  if (isPlainObj(telJson) && telJson.status === "0000" && isPlainObj(telJson.data) && telJson.data.telephone !== undefined) {
    notes.push(`红包 ${telJson.data.telephone} 元`);
  }
  if (isPlainObj(intJson) && intJson.code === "0000" && isPlainObj(intJson.data) && intJson.data.integralTotal !== undefined) {
    notes.push(`积分 ${intJson.data.integralTotal}`);
  }

  return `${label}：${notes.join("｜")}`;
}

(async function main() {
  const cfg = loadConfig();

  // 抓包模式（http-request）
  if (typeof $request !== "undefined" && $request) {
    return handleCapture(cfg);
  }

  // 定时签到模式（cron）
  if (!cfg.enable) {
    console.log("中国联通自动签到已关闭，跳过本次运行");
    return $done();
  }

  const accounts = loadAccounts();
  if (accounts.length === 0) {
    $notification.post(
      NOTIFY_TITLE,
      "尚未获取账号凭证",
      "请确认开启「抓取签到凭证」后，打开中国联通 App 并进入一次「签到」页面"
    );
    return $done();
  }

  const lines = [];
  for (let i = 0; i < accounts.length; i++) {
    try {
      const line = await runAccount(accounts[i], i);
      lines.push(line);
      console.log(line);
    } catch (e) {
      const errLine = `账号 ${i + 1}：执行异常（${e && e.message ? e.message : String(e)}）`;
      lines.push(errLine);
      console.log(errLine);
    }
  }

  // 回写续期后的新 Cookie
  saveAccounts(accounts);

  $notification.post(NOTIFY_TITLE, `共处理 ${accounts.length} 个账号`, lines.join("\n"));
  return $done();
})();
