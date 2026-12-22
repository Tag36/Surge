//2026/12/22  13:26
/*
@Name：PingMe 每日签到与视频奖励
@Author：TG@ZenMoFiShi
@Version：1.0.1
[rewrite_local]
^https:\/\/api\.pingmeapp\.net\/app\/(queryBalanceAndBonus|getProfile|getInviteCode|queryInviteInfo) url script-request-header https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pingme.js?v=1.0.1
^https:\/\/api\.pingmeapp\.net\/app\/getInviteCode url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pingme.js?v=1.0.1

[task_local]
25 8 * * * https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/pingme.js?v=1.0.1, tag=PingMe签到与5次视频, require-devices=18784FD7C73A, enabled=true

[MITM]
hostname = api.pingmeapp.net

*/

// === Surge 兼容层（将 QX API 适配至 Surge 官方 Scripting API）===
(function (g) {
  if (typeof g.$prefs === "undefined" && typeof g.$persistentStore !== "undefined") {
    g.$prefs = {
      valueForKey: function (key) {
        return g.$persistentStore.read(key);
      },
      setValueForKey: function (val, key) {
        return g.$persistentStore.write(val == null ? "" : String(val), key);
      },
      removeValueForKey: function (key) {
        return g.$persistentStore.write(null, key);
      }
    };
  }
  if (typeof g.$notify === "undefined" && typeof g.$notification !== "undefined") {
    g.$notify = function (title, subtitle, message) {
      g.$notification.post(String(title || ""), String(subtitle || ""), String(message || ""));
    };
  }
  if (typeof g.$task === "undefined" && typeof g.$httpClient !== "undefined") {
    g.$task = {
      fetch: function (opts) {
        return new Promise(function (resolve, reject) {
          var m = ((opts && opts.method) || "GET").toLowerCase();
          var extra = (opts && opts.opts) || {};
          var req = {
            url: opts.url,
            headers: Object.assign({}, (opts && opts.headers) || {}),
            timeout: opts && opts.timeout ? opts.timeout / 1000 : 30,
            "auto-cookie": false,
            "auto-redirect": extra.redirection !== false
          };
          if (extra.policy) {
            var p = String(extra.policy).trim();
            req.policy = p.toLowerCase() === "direct" ? "DIRECT" : p;
          }
          if (opts && opts.body !== undefined && opts.body !== null && m !== "get" && m !== "head") {
            req.body = opts.body;
          }
          var fn = g.$httpClient[m] || g.$httpClient.get;
          fn.call(g.$httpClient, req, function (err, resp, data) {
            if (err) return reject({ error: String(err) });
            resolve({
              statusCode: resp ? (resp.status || resp.statusCode || 0) : 0,
              headers: (resp && resp.headers) || {},
              body: data == null ? "" : String(data)
            });
          });
        });
      }
    };
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
// === Surge 兼容层结束 ===

function MD5(string) {
  function RotateLeft(lValue, iShiftBits) { return (lValue << iShiftBits) | (lValue >>> (32 - iShiftBits)); }
  function AddUnsigned(lX, lY) {
    const lX4 = lX & 0x40000000, lY4 = lY & 0x40000000, lX8 = lX & 0x80000000, lY8 = lY & 0x80000000;
    const lResult = (lX & 0x3FFFFFFF) + (lY & 0x3FFFFFFF);
    if (lX4 & lY4) return lResult ^ 0x80000000 ^ lX8 ^ lY8;
    if (lX4 | lY4) return (lResult & 0x40000000) ? (lResult ^ 0xC0000000 ^ lX8 ^ lY8) : (lResult ^ 0x40000000 ^ lX8 ^ lY8);
    return lResult ^ lX8 ^ lY8;
  }
  function F(x, y, z) { return (x & y) | ((~x) & z); }
  function G(x, y, z) { return (x & z) | (y & (~z)); }
  function H(x, y, z) { return x ^ y ^ z; }
  function I(x, y, z) { return y ^ (x | (~z)); }
  function FF(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(F(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function GG(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(G(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function HH(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(H(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function II(a, b, c, d, x, s, ac) { a = AddUnsigned(a, AddUnsigned(AddUnsigned(I(b, c, d), x), ac)); return AddUnsigned(RotateLeft(a, s), b); }
  function ConvertToWordArray(str) {
    const lMessageLength = str.length;
    const lNumberOfWords_temp1 = lMessageLength + 8;
    const lNumberOfWords_temp2 = (lNumberOfWords_temp1 - (lNumberOfWords_temp1 % 64)) / 64;
    const lNumberOfWords = (lNumberOfWords_temp2 + 1) * 16;
    const lWordArray = Array(lNumberOfWords - 1).fill(0);
    let lBytePosition = 0, lByteCount = 0;
    while (lByteCount < lMessageLength) {
      const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
      lBytePosition = (lByteCount % 4) * 8;
      lWordArray[lWordCount] |= str.charCodeAt(lByteCount) << lBytePosition;
      lByteCount++;
    }
    const lWordCount = (lByteCount - (lByteCount % 4)) / 4;
    lBytePosition = (lByteCount % 4) * 8;
    lWordArray[lWordCount] |= 0x80 << lBytePosition;
    lWordArray[lNumberOfWords - 2] = lMessageLength << 3;
    lWordArray[lNumberOfWords - 1] = lMessageLength >>> 29;
    return lWordArray;
  }
  function WordToHex(lValue) {
    let WordToHexValue = '';
    for (let lCount = 0; lCount <= 3; lCount++) {
      const lByte = (lValue >>> (lCount * 8)) & 255;
      const WordToHexValue_temp = '0' + lByte.toString(16);
      WordToHexValue += WordToHexValue_temp.substr(WordToHexValue_temp.length - 2, 2);
    }
    return WordToHexValue;
  }
  const x = ConvertToWordArray(string);
  let a = 0x67452301, b = 0xEFCDAB89, c = 0x98BADCFE, d = 0x10325476;
  const S11 = 7, S12 = 12, S13 = 17, S14 = 22, S21 = 5, S22 = 9, S23 = 14, S24 = 20;
  const S31 = 4, S32 = 11, S33 = 16, S34 = 23, S41 = 6, S42 = 10, S43 = 15, S44 = 21;
  for (let k = 0; k < x.length; k += 16) {
    const AA = a, BB = b, CC = c, DD = d;
    a = FF(a,b,c,d,x[k+0],S11,0xD76AA478); d = FF(d,a,b,c,x[k+1],S12,0xE8C7B756); c = FF(c,d,a,b,x[k+2],S13,0x242070DB); b = FF(b,c,d,a,x[k+3],S14,0xC1BDCEEE);
    a = FF(a,b,c,d,x[k+4],S11,0xF57C0FAF); d = FF(d,a,b,c,x[k+5],S12,0x4787C62A); c = FF(c,d,a,b,x[k+6],S13,0xA8304613); b = FF(b,c,d,a,x[k+7],S14,0xFD469501);
    a = FF(a,b,c,d,x[k+8],S11,0x698098D8); d = FF(d,a,b,c,x[k+9],S12,0x8B44F7AF); c = FF(c,d,a,b,x[k+10],S13,0xFFFF5BB1); b = FF(b,c,d,a,x[k+11],S14,0x895CD7BE);
    a = FF(a,b,c,d,x[k+12],S11,0x6B901122); d = FF(d,a,b,c,x[k+13],S12,0xFD987193); c = FF(c,d,a,b,x[k+14],S13,0xA679438E); b = FF(b,c,d,a,x[k+15],S14,0x49B40821);
    a = GG(a,b,c,d,x[k+1],S21,0xF61E2562); d = GG(d,a,b,c,x[k+6],S22,0xC040B340); c = GG(c,d,a,b,x[k+11],S23,0x265E5A51); b = GG(b,c,d,a,x[k+0],S24,0xE9B6C7AA);
    a = GG(a,b,c,d,x[k+5],S21,0xD62F105D); d = GG(d,a,b,c,x[k+10],S22,0x02441453); c = GG(c,d,a,b,x[k+15],S23,0xD8A1E681); b = GG(b,c,d,a,x[k+4],S24,0xE7D3FBC8);
    a = GG(a,b,c,d,x[k+9],S21,0x21E1CDE6); d = GG(d,a,b,c,x[k+14],S22,0xC33707D6); c = GG(c,d,a,b,x[k+3],S23,0xF4D50D87); b = GG(b,c,d,a,x[k+8],S24,0x455A14ED);
    a = GG(a,b,c,d,x[k+13],S21,0xA9E3E905); d = GG(d,a,b,c,x[k+2],S22,0xFCEFA3F8); c = GG(c,d,a,b,x[k+7],S23,0x676F02D9); b = GG(b,c,d,a,x[k+12],S24,0x8D2A4C8A);
    a = HH(a,b,c,d,x[k+5],S31,0xFFFA3942); d = HH(d,a,b,c,x[k+8],S32,0x8771F681); c = HH(c,d,a,b,x[k+11],S33,0x6D9D6122); b = HH(b,c,d,a,x[k+14],S34,0xFDE5380C);
    a = HH(a,b,c,d,x[k+1],S31,0xA4BEEA44); d = HH(d,a,b,c,x[k+4],S32,0x4BDECFA9); c = HH(c,d,a,b,x[k+7],S33,0xF6BB4B60); b = HH(b,c,d,a,x[k+10],S34,0xBEBFBC70);
    a = HH(a,b,c,d,x[k+13],S31,0x289B7EC6); d = HH(d,a,b,c,x[k+0],S32,0xEAA127FA); c = HH(c,d,a,b,x[k+3],S33,0xD4EF3085); b = HH(b,c,d,a,x[k+6],S34,0x04881D05);
    a = HH(a,b,c,d,x[k+9],S31,0xD9D4D039); d = HH(d,a,b,c,x[k+12],S32,0xE6DB99E5); c = HH(c,d,a,b,x[k+15],S33,0x1FA27CF8); b = HH(b,c,d,a,x[k+2],S34,0xC4AC5665);
    a = II(a,b,c,d,x[k+0],S41,0xF4292244); d = II(d,a,b,c,x[k+7],S42,0x432AFF97); c = II(c,d,a,b,x[k+14],S43,0xAB9423A7); b = II(b,c,d,a,x[k+5],S44,0xFC93A039);
    a = II(a,b,c,d,x[k+12],S41,0x655B59C3); d = II(d,a,b,c,x[k+3],S42,0x8F0CCC92); c = II(c,d,a,b,x[k+10],S43,0xFFEFF47D); b = II(b,c,d,a,x[k+1],S44,0x85845DD1);
    a = II(a,b,c,d,x[k+8],S41,0x6FA87E4F); d = II(d,a,b,c,x[k+15],S42,0xFE2CE6E0); c = II(c,d,a,b,x[k+6],S43,0xA3014314); b = II(b,c,d,a,x[k+13],S44,0x4E0811A1);
    a = II(a,b,c,d,x[k+4],S41,0xF7537E82); d = II(d,a,b,c,x[k+11],S42,0xBD3AF235); c = II(c,d,a,b,x[k+2],S43,0x2AD7D2BB); b = II(b,c,d,a,x[k+9],S44,0xEB86D391);
    a = AddUnsigned(a,AA); b = AddUnsigned(b,BB); c = AddUnsigned(c,CC); d = AddUnsigned(d,DD);
  }
  return (WordToHex(a) + WordToHex(b) + WordToHex(c) + WordToHex(d)).toLowerCase();
}


const PM_NAME = 'PingMe';
const PM_STORE = 'pingme_qx_accounts_v3';
const PM_INVITER = 'pingme_qx_inviter';
const PM_SECRET = '0fOiukQq7jXZV2GRi9LGlO';
const PM_HOST = 'https://api.pingmeapp.net/app/';
const PM_VIDEO_COUNT = 5;
const PM_VIDEO_GAP = 30000;
const pmIsRequest = typeof $request !== 'undefined' && !!$request;
const pmIsResponse = typeof $response !== 'undefined' && !!$response;

function pmDecode(value) {
  try { return decodeURIComponent(String(value || '')); } catch (_) { return String(value || ''); }
}
function pmParse(text) {
  const result = {};
  String(text || '').split('&').forEach(pair => {
    if (!pair) return;
    const i = pair.indexOf('=');
    if (i > 0) result[pair.slice(0, i)] = pair.slice(i + 1);
  });
  return result;
}
function pmCapture(request) {
  const url = String(request.url || '');
  const merged = {};
  if (url.indexOf('?') >= 0) {
    Object.assign(merged, pmParse(url.split('?')[1].split('#')[0]));
  }
  const body = String(request.body || '').trim();
  if (body) {
    if (body.charAt(0) === '{') {
      try {
        const obj = JSON.parse(body);
        if (obj && typeof obj === 'object') {
          Object.keys(obj).forEach(k => {
            if (obj[k] !== undefined && obj[k] !== null && typeof obj[k] !== 'object') {
              merged[k] = String(obj[k]);
            }
          });
        }
      } catch (_) {}
    } else {
      Object.assign(merged, pmParse(body));
    }
  }
  return merged;
}
function pmSignDate() {
  const d = new Date();
  const z = n => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${z(d.getUTCMonth() + 1)}-${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())}`;
}
function pmSigned(account, extra) {
  const p = {};
  Object.keys(account.raw).forEach(k => {
    if (k !== 'sign' && k !== 'signDate') p[k] = pmDecode(account.raw[k]);
  });
  Object.keys(extra || {}).forEach(k => { p[k] = extra[k]; });
  p.signDate = pmSignDate();
  const plain = Object.keys(p).sort().map(k => `${k}=${p[k]}`).join('&');
  p.sign = MD5(plain + PM_SECRET);
  return p;
}
function pmRandomIp() {
  const firstPool = [23, 38, 45, 52, 64, 72, 98, 104, 107, 138, 142, 154, 162, 173, 184, 198, 204, 209];
  const a = firstPool[Math.floor(Math.random() * firstPool.length)];
  const b = Math.floor(Math.random() * 250) + 1;
  const c = Math.floor(Math.random() * 250) + 1;
  const d = Math.floor(Math.random() * 250) + 1;
  return `${a}.${b}.${c}.${d}`;
}
function pmHeaders(account) {
  const h = {};
  Object.keys(account.headers || {}).forEach(k => {
    const lower = k.toLowerCase();
    if (['content-length', 'host', ':authority', ':method', ':path', ':scheme', 'cookie', 'x-forwarded-for', 'x-real-ip', 'client-ip', 'true-client-ip'].indexOf(lower) < 0) h[k] = account.headers[k];
  });
  h.Host = 'api.pingmeapp.net';
  h.Accept = 'application/json';
  if (!h['User-Agent'] && !h['user-agent']) h['User-Agent'] = account.ua || 'PingMe/1.9.4 Alamofire/5.11.2';
  const ip = (account && account._fakeIp) || pmRandomIp();
  h['X-Forwarded-For'] = ip;
  h['X-Real-IP'] = ip;
  h['Client-IP'] = ip;
  h['True-Client-IP'] = ip;
  return h;
}
function pmError(err) {
  return (err && (err.error || err.message)) || String(err || '未知错误');
}
function pmArgPolicy() {
  try {
    if (typeof $argument === 'undefined' || $argument == null) return '';
    let val = '';
    if (typeof $argument === 'object') {
      val = $argument.policy || '';
    } else {
      const raw = String($argument).trim();
      if (!raw) return '';
      if (raw.indexOf('=') >= 0) {
        const parsed = pmParse(raw);
        val = pmDecode(parsed.policy || '');
      } else {
        val = raw;
      }
    }
    val = String(val || '').trim();
    if (!val || val === '默认路由' || val === '{{{policy}}}' || val.toLowerCase() === 'default') return '';
    return val;
  } catch (_) { return ''; }
}
function pmUserPolicy() {
  try {
    const argPolicy = pmArgPolicy();
    if (argPolicy) return argPolicy;
    const env = (typeof $environment !== 'undefined' && $environment.variables) || {};
    const value = env.policy || $prefs.valueForKey('pingme_qx_policy') || '';
    const trimmed = String(value || '').trim();
    if (!trimmed || trimmed === '默认路由' || trimmed.toLowerCase() === 'default') return '';
    return trimmed;
  } catch (_) { return ''; }
}
function pmEffectivePolicy(account) {
  const userPolicy = pmUserPolicy();
  if (userPolicy) return userPolicy;
  if (account && account.policy === 'direct') return 'direct';
  return '';
}
function pmPolicyLabel(account) {
  const policy = pmEffectivePolicy(account);
  if (!policy) return '默认路由';
  if (policy.toLowerCase() === 'direct') return '直连';
  return `策略 ${policy}`;
}
function pmQuietMode() {
  try {
    if (typeof $argument === 'undefined' || $argument == null) return false;
    let val = '';
    if (typeof $argument === 'object') {
      val = $argument.quiet;
    } else {
      const raw = String($argument).trim();
      if (raw.indexOf('=') >= 0) val = pmDecode(pmParse(raw).quiet || '');
    }
    const s = String(val == null ? '' : val).trim().toLowerCase();
    return s === 'true' || s === '1' || s === 'yes';
  } catch (_) { return false; }
}
function pmVideoDelay() {
  return 35000 + Math.floor(Math.random() * 8000);
}
async function pmRequest(account, path, extra, retries) {
  const maxRetries = retries == null ? 3 : retries;
  const opts = { hints: false, redirection: true };
  const policy = pmEffectivePolicy(account);
  if (policy) opts.policy = policy;
  let lastErr = null;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const p = pmSigned(account, extra);
    const query = Object.keys(p).map(k => `${encodeURIComponent(k)}=${encodeURIComponent(p[k])}`).join('&');
    try {
      const resp = await $task.fetch({ url: PM_HOST + path + '?' + query, method: 'GET', headers: pmHeaders(account), opts });
      let obj;
      try { obj = JSON.parse(resp.body || '{}'); } catch (_) { throw new Error(`HTTP ${resp.statusCode}，响应不是 JSON`); }
      if (resp.statusCode !== 200) throw new Error(`HTTP ${resp.statusCode}`);
      if (obj.retcode !== undefined && obj.retcode !== 0) {
        const error = new Error(obj.retmsg || '业务请求失败');
        error.code = obj.retcode;
        throw error;
      }
      return obj.result !== undefined ? obj.result : obj;
    } catch (err) {
      lastErr = err;
      if ((err && err.code !== undefined) || attempt >= maxRetries) throw err;
      console.log(`[PingMe] ${path} 网络异常，3 秒后重试 (${attempt}/${maxRetries})：${pmError(err)}`);
      await pmSleep(3000);
    }
  }
  throw lastErr;
}
function pmLoad() {
  try { return JSON.parse($prefs.valueForKey(PM_STORE) || '{}'); } catch (_) { return {}; }
}
function pmSave(store) { $prefs.setValueForKey(JSON.stringify(store), PM_STORE); }
function pmSleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }
function pmNotify(title, body) { $notify(PM_NAME, title, body || ''); }
function pmAccountId(raw) { return MD5((raw.callpin || '') + '|' + (raw.uniquedeviceid || '')).slice(0, 12); }
function pmAmount(result, fallback) {
  if (result.bonus !== undefined) return result.bonus;
  if (result.checkinbonus !== undefined) return result.checkinbonus;
  if (result.videobonus !== undefined) return result.videobonus;
  return fallback;
}

async function pmBalance(id, account) {
  try {
    return await pmRequest(account, 'queryBalanceAndBonus');
  } catch (e) {
    if (e.code !== 100008 || pmUserPolicy() || account.policy === 'direct') throw e;
    account.policy = 'direct';
    const latest = pmLoad();
    if (latest[id]) {
      latest[id].policy = 'direct';
      pmSave(latest);
    }
    return pmRequest(account, 'queryBalanceAndBonus');
  }
}
async function pmExecute(id, account, index) {
  const label = account.label || id;
  const displayName = `账号 ${index + 1}`;
  account._fakeIp = pmRandomIp();
  const messages = [];
  const before = await pmBalance(id, account);
  const policyLabel = pmPolicyLabel(account);
  messages.push(`出口：${policyLabel}`);
  messages.push(`余额：${before.balance} Coins`);
  let checkInOK = false;
  let checkTag = '已签';
  if (before.isallowcheckin) {
    try {
      const result = await pmRequest(account, 'checkIn');
      checkInOK = true;
      checkTag = '签✓';
      messages.push(`签到：成功，+${pmAmount(result, before.checkinbonus)} Coins`);
    } catch (e) {
      checkTag = '签×';
      messages.push(`签到：${pmError(e)}`);
    }
  } else messages.push(`签到：${before.notallowcheckinreason || '今日已完成'}`);
  let videoOK = 0;
  let videoCoins = 0;
  let videoNote = '';
  for (let i = 1; i <= PM_VIDEO_COUNT; i++) {
    await pmSleep(i === 1 ? (2000 + Math.floor(Math.random() * 2000)) : pmVideoDelay());
    try {
      const result = await pmRequest(account, 'videoBonus');
      const amount = Number(pmAmount(result, before.videobonus)) || 0;
      videoOK++;
      videoCoins += amount;
      messages.push(`视频 ${i}/${PM_VIDEO_COUNT}：+${amount} Coins`);
    } catch (e) {
      const errMsg = pmError(e);
      if (/验证码|驗證碼/i.test(errMsg)) {
        videoNote = '·验证码';
        messages.push(`视频 ${i}/${PM_VIDEO_COUNT}：触发验证码风控，本轮停手等待下轮重试`);
      } else if (/次数过多|稍后再试|頻繁|频繁|too many|limit|上限/i.test(errMsg)) {
        videoNote = '·频控/上限';
        messages.push(`视频 ${i}/${PM_VIDEO_COUNT}：${errMsg}`);
      } else {
        videoNote = '·跳过';
        messages.push(`视频 ${i}/${PM_VIDEO_COUNT}：${errMsg}`);
      }
      break;
    }
  }
  messages.push(`视频合计：成功 ${videoOK}/${PM_VIDEO_COUNT}，+${videoCoins.toFixed(4)} Coins`);
  const code = $prefs.valueForKey(PM_INVITER) || '';
  if (before.canSetInviter && code) {
    try { await pmRequest(account, 'setInviter', { inviteCode: code }); messages.push('邀请码：回填成功'); }
    catch (e) { messages.push(`邀请码：${pmError(e)}`); }
  }
  const after = await pmRequest(account, 'queryBalanceAndBonus');
  const delta = Number(after.balance) - Number(before.balance);
  const deltaStr = Number.isFinite(delta) ? `${delta >= 0 ? '+' : ''}${delta.toFixed(4)}` : '+0.0000';
  messages.push(`最新余额：${after.balance} Coins（${deltaStr}）`);
  const logText = `${displayName}（${label}）\n${messages.join('\n')}`;
  const notifyText = `${displayName}\n${messages.join('\n')}`;
  const compact = `${displayName} [${checkTag}|视频${videoOK}/${PM_VIDEO_COUNT}${videoNote}] ${before.balance}→${after.balance} (${deltaStr})`;
  const gained = checkInOK || videoOK > 0 || (Number.isFinite(delta) && delta > 0);
  return { logText, notifyText, compact, gained, error: false, policyLabel };
}
async function pmTask() {
  const store = pmLoad();
  const ids = Object.keys(store);
  if (!ids.length) { pmNotify('需要重新获取 CK', '打开「我的」页，等待余额加载完成'); return; }
  const tasks = ids.map((id, idx) => (async () => {
    const account = store[id];
    if (idx > 0) await pmSleep(idx * 2500 + Math.floor(Math.random() * 1500));
    try {
      return await pmExecute(id, account, idx);
    } catch (e) {
      const label = account.label || id;
      const displayName = `账号 ${idx + 1}`;
      const policyLabel = pmPolicyLabel(account);
      const shortErr = e && e.code ? `retcode ${e.code}: ${pmError(e)}` : pmError(e);
      const reason = e && e.code
        ? `请求失败（retcode ${e.code}）：${pmError(e)}`
        : `网络请求失败：${pmError(e)}（检查 Surge/QX 运行状态与节点/策略，非 CK 失效）`;
      return {
        logText: `${displayName}（${label}）\n出口：${policyLabel}\n${reason}`,
        notifyText: `${displayName}\n出口：${policyLabel}\n${reason}`,
        compact: `${displayName} [异常] ${shortErr.slice(0, 40)}`,
        gained: false,
        error: true,
        policyLabel
      };
    }
  })());
  const results = await Promise.all(tasks);
  const anyGain = results.some(r => r.gained);
  const anyError = results.some(r => r.error);
  const fullLog = results.map(r => r.logText).join('\n——————\n');
  console.log(`[PingMe] 执行结果：\n${fullLog}`);
  const isManual = typeof $trigger !== 'undefined' && !!$trigger;
  if (!anyGain && !anyError && pmQuietMode() && !isManual) {
    console.log('[PingMe] 本轮无新增收益且处于静默模式，跳过系统通知');
    return;
  }
  let notifyBody = results.map(r => r.notifyText).join('\n——————\n');
  if (results.length > 1) {
    const policies = Array.from(new Set(results.map(r => r.policyLabel).filter(Boolean)));
    const header = policies.length === 1 ? `出口：${policies[0]}\n` : '';
    notifyBody = header + results.map(r => r.compact).join('\n');
  }
  pmNotify(`执行完成（${ids.length} 个账号）`, notifyBody);
}
if (pmIsResponse) {
  try {
    const obj = JSON.parse($response.body || '{}');
    const code = obj && obj.result && obj.result.inviteCode;
    if (code && $prefs.valueForKey(PM_INVITER) !== code) {
      $prefs.setValueForKey(code, PM_INVITER);
      pmNotify('邀请码已保存', '允许绑定邀请人的账号会在任务中自动回填');
    }
  } catch (e) { console.log(`[PingMe] 邀请码解析失败：${pmError(e)}`); }
  $done({});
} else if (pmIsRequest) {
  try {
    const raw = pmCapture($request);
    if (!raw.callpin || !raw.uniquedeviceid) {
      const keys = Object.keys(raw).join(', ') || '无';
      const method = ($request && $request.method) || 'GET';
      console.log(`[PingMe] CK 缺少必要参数，method=${method}，已捕获字段：${keys}`);
      throw new Error(`缺少账号或设备参数（${method}，已捕获字段：${keys}）`);
    }
    const headers = {};
    let ua = '';
    Object.keys($request.headers || {}).forEach(k => {
      headers[k] = $request.headers[k];
      if (k.toLowerCase() === 'user-agent') ua = $request.headers[k];
    });
    const store = pmLoad();
    const id = pmAccountId(raw);
    const old = store[id];
    const label = pmDecode(raw.email) || pmDecode(raw.phone || raw.account || raw.callpin || '') || id;
    const account = { raw, headers, ua, label, updatedAt: Date.now() };
    if (old && old.policy) account.policy = old.policy;
    store[id] = account;
    pmSave(store);
    if (!old) pmNotify('CK 已获取', `${account.label}\n账号数：${Object.keys(store).length}`);
    else console.log(`[PingMe] CK 已静默更新：${account.label}`);
  } catch (e) { pmNotify('CK 获取失败', pmError(e)); }
  $done({});
} else {
  pmTask().catch(e => pmNotify('任务异常', pmError(e))).then(() => $done(), () => $done());
}
