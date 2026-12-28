//2026/12/19
/*
@Name：中国移动 App 净化
@Author：TG@ZenMoFiShi
@Version：1.0.0
[rewrite_local]
^https:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/(DN\/init\/getNavigation|DN\/bottomNavigationService\/getNavigationInfo|DN\/homePage\/getTopAreaList|DN\/multipleInterfaces\/aggregationData|DN\/myPageNew\/getMyPageNew|DN\/mypage\/getMyPageWaterFall|SHS\/codeTable\/getHomeCodeTableList|SHS\/codeTable\/getPointConfiqUration|DH\/toast\/august\/getToast|DH\/message_query\/index\/getLatestPushMsg|DH\/msg\/ph\/unReadTotal|DN\/searchWord\/getSearchWordInfo)(\?|$) url script-response-body https://raw.githubusercontent.com/ZenmoFeiShi/Qx/refs/heads/main/cmcc-ad-clean.js?v=1.0.0
^https:\/\/res\.app\.coc\.10086\.cn\/zmfs\/blank\.png url reject-img
^https:\/\/res\.app\.coc\.10086\.cn\/zmfs\/blank\.html url reject-200
^https?:\/\/client\.app\.coc\.10086\.cn\/biz-orange\/DN\/init\/startInit url reject

[MITM]
hostname = client.app.coc.10086.cn, res.app.coc.10086.cn
*/

var CM_KEYS = {
  "14": ["52595630684356316c5632354b59564a", "566a465351315a74566b517852546c51"],
  "2": ["47533756656c6b4a6c35495431757751", "39373931303237333431373131383139"],
  "1": ["555669633036747058674d4e6941706d", "39373931303237333431373131383139"]
};
var CM_SETTINGS_KEY = "CMCC_PURE_SETTINGS";
var CM_SETTINGS_URL = "https://h.app.coc.10086.cn/cmccpure/settings";
var CM_ICON_URL = "https://h.app.coc.10086.cn/cmccpure/icon.png";
var CM_COMM_SEL_URL = "https://h.app.coc.10086.cn/cmccpure/comm_sel.png";
var CM_COMM_UNSEL_URL = "https://h.app.coc.10086.cn/cmccpure/comm_unsel.png";

function cmHex(s) {
  var o = new Uint8Array(s.length / 2);
  for (var i = 0; i < o.length; i++) o[i] = parseInt(s.substr(i * 2, 2), 16);
  return o;
}

var CM_AES = (function () {
  var S = new Uint8Array(256), I = new Uint8Array(256), d = new Uint8Array(256);
  var i, x = 0, xi = 0;
  for (i = 0; i < 256; i++) d[i] = i < 128 ? i << 1 : (i << 1) ^ 0x11b;
  for (i = 0; i < 256; i++) {
    var s = xi ^ (xi << 1) ^ (xi << 2) ^ (xi << 3) ^ (xi << 4);
    s = (s >>> 8) ^ (s & 255) ^ 0x63;
    S[x] = s;
    I[s] = x;
    var x2 = d[x], x4 = d[x2], x8 = d[x4];
    if (!x) { x = xi = 1; } else { x = x2 ^ d[d[d[x8 ^ x2]]]; xi ^= d[d[xi]]; }
  }
  var T = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  var U = [new Uint32Array(256), new Uint32Array(256), new Uint32Array(256), new Uint32Array(256)];
  for (i = 0; i < 256; i++) {
    var a = S[i], a2 = d[a], a3 = a2 ^ a;
    var t = ((a2 << 24) | (a << 16) | (a << 8) | a3) >>> 0;
    T[0][i] = t; T[1][i] = ((t >>> 8) | (t << 24)) >>> 0; T[2][i] = ((t >>> 16) | (t << 16)) >>> 0; T[3][i] = ((t >>> 24) | (t << 8)) >>> 0;
    var b = I[i], b2 = d[b], b4 = d[b2], b8 = d[b4];
    var m9 = b8 ^ b, mb = b8 ^ b2 ^ b, md = b8 ^ b4 ^ b, me = b8 ^ b4 ^ b2;
    var u = ((me << 24) | (m9 << 16) | (md << 8) | mb) >>> 0;
    U[0][i] = u; U[1][i] = ((u >>> 8) | (u << 24)) >>> 0; U[2][i] = ((u >>> 16) | (u << 16)) >>> 0; U[3][i] = ((u >>> 24) | (u << 8)) >>> 0;
  }
  function expand(k) {
    var w = new Uint32Array(44), r = 1;
    for (var n = 0; n < 4; n++) w[n] = ((k[n * 4] << 24) | (k[n * 4 + 1] << 16) | (k[n * 4 + 2] << 8) | k[n * 4 + 3]) >>> 0;
    for (n = 4; n < 44; n++) {
      var v = w[n - 1];
      if (n % 4 === 0) {
        v = ((S[(v >>> 16) & 255] << 24) | (S[(v >>> 8) & 255] << 16) | (S[v & 255] << 8) | S[v >>> 24]) ^ (r << 24);
        r = d[r] & 255;
      }
      w[n] = (w[n - 4] ^ v) >>> 0;
    }
    return w;
  }
  function invExpand(w) {
    var o = new Uint32Array(44);
    for (var r = 0; r <= 10; r++) {
      for (var c = 0; c < 4; c++) {
        var v = w[(10 - r) * 4 + c];
        o[r * 4 + c] = (r === 0 || r === 10) ? v : (U[0][S[v >>> 24]] ^ U[1][S[(v >>> 16) & 255]] ^ U[2][S[(v >>> 8) & 255]] ^ U[3][S[v & 255]]) >>> 0;
      }
    }
    return o;
  }
  function be(b, p) { return ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0; }
  function put(b, p, v) { b[p] = v >>> 24; b[p + 1] = (v >>> 16) & 255; b[p + 2] = (v >>> 8) & 255; b[p + 3] = v & 255; }
  function encrypt(pt, key, iv) {
    var w = expand(key), pad = 16 - (pt.length % 16), n = pt.length + pad, out = new Uint8Array(n);
    out.set(pt);
    for (var i = pt.length; i < n; i++) out[i] = pad;
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var T0 = T[0], T1 = T[1], T2 = T[2], T3 = T[3];
    for (var p = 0; p < n; p += 16) {
      var a = (be(out, p) ^ c0 ^ w[0]) >>> 0, b = (be(out, p + 4) ^ c1 ^ w[1]) >>> 0, c = (be(out, p + 8) ^ c2 ^ w[2]) >>> 0, e = (be(out, p + 12) ^ c3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = T0[a >>> 24] ^ T1[(b >>> 16) & 255] ^ T2[(c >>> 8) & 255] ^ T3[e & 255] ^ w[k++];
        var b1 = T0[b >>> 24] ^ T1[(c >>> 16) & 255] ^ T2[(e >>> 8) & 255] ^ T3[a & 255] ^ w[k++];
        var c1x = T0[c >>> 24] ^ T1[(e >>> 16) & 255] ^ T2[(a >>> 8) & 255] ^ T3[b & 255] ^ w[k++];
        var e1 = T0[e >>> 24] ^ T1[(a >>> 16) & 255] ^ T2[(b >>> 8) & 255] ^ T3[c & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      c0 = (((S[a >>> 24] << 24) | (S[(b >>> 16) & 255] << 16) | (S[(c >>> 8) & 255] << 8) | S[e & 255]) ^ w[k++]) >>> 0;
      c1 = (((S[b >>> 24] << 24) | (S[(c >>> 16) & 255] << 16) | (S[(e >>> 8) & 255] << 8) | S[a & 255]) ^ w[k++]) >>> 0;
      c2 = (((S[c >>> 24] << 24) | (S[(e >>> 16) & 255] << 16) | (S[(a >>> 8) & 255] << 8) | S[b & 255]) ^ w[k++]) >>> 0;
      c3 = (((S[e >>> 24] << 24) | (S[(a >>> 16) & 255] << 16) | (S[(b >>> 8) & 255] << 8) | S[c & 255]) ^ w[k++]) >>> 0;
      put(out, p, c0); put(out, p + 4, c1); put(out, p + 8, c2); put(out, p + 12, c3);
    }
    return out;
  }
  function decrypt(ct, key, iv) {
    if (!ct.length || ct.length % 16) return null;
    var w = invExpand(expand(key)), out = new Uint8Array(ct.length);
    var c0 = be(iv, 0), c1 = be(iv, 4), c2 = be(iv, 8), c3 = be(iv, 12);
    var U0 = U[0], U1 = U[1], U2 = U[2], U3 = U[3];
    for (var p = 0; p < ct.length; p += 16) {
      var n0 = be(ct, p), n1 = be(ct, p + 4), n2 = be(ct, p + 8), n3 = be(ct, p + 12);
      var a = (n0 ^ w[0]) >>> 0, b = (n1 ^ w[1]) >>> 0, c = (n2 ^ w[2]) >>> 0, e = (n3 ^ w[3]) >>> 0;
      var k = 4;
      for (var r = 1; r < 10; r++) {
        var a1 = U0[a >>> 24] ^ U1[(e >>> 16) & 255] ^ U2[(c >>> 8) & 255] ^ U3[b & 255] ^ w[k++];
        var b1 = U0[b >>> 24] ^ U1[(a >>> 16) & 255] ^ U2[(e >>> 8) & 255] ^ U3[c & 255] ^ w[k++];
        var c1x = U0[c >>> 24] ^ U1[(b >>> 16) & 255] ^ U2[(a >>> 8) & 255] ^ U3[e & 255] ^ w[k++];
        var e1 = U0[e >>> 24] ^ U1[(c >>> 16) & 255] ^ U2[(b >>> 8) & 255] ^ U3[a & 255] ^ w[k++];
        a = a1 >>> 0; b = b1 >>> 0; c = c1x >>> 0; e = e1 >>> 0;
      }
      var o0 = ((I[a >>> 24] << 24) | (I[(e >>> 16) & 255] << 16) | (I[(c >>> 8) & 255] << 8) | I[b & 255]) ^ w[k++];
      var o1 = ((I[b >>> 24] << 24) | (I[(a >>> 16) & 255] << 16) | (I[(e >>> 8) & 255] << 8) | I[c & 255]) ^ w[k++];
      var o2 = ((I[c >>> 24] << 24) | (I[(b >>> 16) & 255] << 16) | (I[(a >>> 8) & 255] << 8) | I[e & 255]) ^ w[k++];
      var o3 = ((I[e >>> 24] << 24) | (I[(c >>> 16) & 255] << 16) | (I[(b >>> 8) & 255] << 8) | I[a & 255]) ^ w[k++];
      put(out, p, (o0 ^ c0) >>> 0); put(out, p + 4, (o1 ^ c1) >>> 0); put(out, p + 8, (o2 ^ c2) >>> 0); put(out, p + 12, (o3 ^ c3) >>> 0);
      c0 = n0; c1 = n1; c2 = n2; c3 = n3;
    }
    var pad = out[out.length - 1];
    if (pad < 1 || pad > 16) return null;
    for (var q = out.length - pad; q < out.length; q++) if (out[q] !== pad) return null;
    return out.subarray(0, out.length - pad);
  }
  return { encrypt: encrypt, decrypt: decrypt };
})();

var CM_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function cmB64Dec(s) {
  s = s.replace(/\s+/g, "");
  if (!s.length || s.length % 4 || !/^[A-Za-z0-9+\/]+={0,2}$/.test(s)) return null;
  var map = cmB64Dec.m;
  if (!map) { map = cmB64Dec.m = new Uint8Array(256); for (var i = 0; i < 64; i++) map[CM_B64.charCodeAt(i)] = i; }
  var pad = s.charAt(s.length - 1) === "=" ? (s.charAt(s.length - 2) === "=" ? 2 : 1) : 0;
  var n = s.length / 4 * 3 - pad, o = new Uint8Array(n), p = 0;
  for (var j = 0; j < s.length; j += 4) {
    var v = (map[s.charCodeAt(j)] << 18) | (map[s.charCodeAt(j + 1)] << 12) | (map[s.charCodeAt(j + 2)] << 6) | map[s.charCodeAt(j + 3)];
    if (p < n) o[p++] = v >>> 16;
    if (p < n) o[p++] = (v >>> 8) & 255;
    if (p < n) o[p++] = v & 255;
  }
  return o;
}
function cmB64Enc(b) {
  var parts = [], cur = [], n = b.length;
  for (var i = 0; i < n; i += 3) {
    var a = b[i], c = i + 1 < n ? b[i + 1] : 0, e = i + 2 < n ? b[i + 2] : 0;
    cur.push(CM_B64.charAt(a >>> 2), CM_B64.charAt(((a & 3) << 4) | (c >>> 4)), i + 1 < n ? CM_B64.charAt(((c & 15) << 2) | (e >>> 6)) : "=", i + 2 < n ? CM_B64.charAt(e & 63) : "=");
    if (cur.length >= 8192) { parts.push(cur.join("")); cur = []; }
  }
  parts.push(cur.join(""));
  return parts.join("");
}
function cmUtf8Dec(b) {
  var parts = [], cur = [], i = 0, n = b.length;
  while (i < n) {
    var c = b[i++], u;
    if (c < 0x80) u = c;
    else if (c < 0xe0) u = ((c & 31) << 6) | (b[i++] & 63);
    else if (c < 0xf0) u = ((c & 15) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    else u = ((c & 7) << 18) | ((b[i++] & 63) << 12) | ((b[i++] & 63) << 6) | (b[i++] & 63);
    if (u > 0xffff) { u -= 0x10000; cur.push(0xd800 + (u >> 10), 0xdc00 + (u & 1023)); } else cur.push(u);
    if (cur.length >= 4096) { parts.push(String.fromCharCode.apply(null, cur)); cur = []; }
  }
  parts.push(String.fromCharCode.apply(null, cur));
  return parts.join("");
}
function cmUtf8Enc(s) {
  var n = s.length, o = new Uint8Array(n * 3), p = 0;
  for (var i = 0; i < n; i++) {
    var c = s.charCodeAt(i);
    if (c >= 0xd800 && c < 0xdc00 && i + 1 < n) { c = 0x10000 + ((c - 0xd800) << 10) + (s.charCodeAt(++i) - 0xdc00); }
    if (c < 0x80) o[p++] = c;
    else if (c < 0x800) { o[p++] = 0xc0 | (c >> 6); o[p++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { o[p++] = 0xe0 | (c >> 12); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
    else { o[p++] = 0xf0 | (c >> 18); o[p++] = 0x80 | ((c >> 12) & 63); o[p++] = 0x80 | ((c >> 6) & 63); o[p++] = 0x80 | (c & 63); }
  }
  return o.subarray(0, p);
}
function cmMd5(str) {
  var b = cmUtf8Enc(str), n = b.length, words = ((n + 8) >>> 6) + 1, X = new Int32Array(words * 16), i;
  for (i = 0; i < n; i++) X[i >> 2] |= b[i] << ((i % 4) * 8);
  X[n >> 2] |= 0x80 << ((n % 4) * 8);
  X[words * 16 - 2] = n * 8;
  var K = cmMd5.K;
  if (!K) { K = cmMd5.K = new Int32Array(64); for (i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0; }
  var R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var A = 0x67452301, B = 0xefcdab89 | 0, C = 0x98badcfe | 0, D = 0x10325476;
  for (var o = 0; o < X.length; o += 16) {
    var a = A, c1 = B, c = C, d = D;
    for (i = 0; i < 64; i++) {
      var f, g, q = i >> 4;
      if (q === 0) { f = (c1 & c) | (~c1 & d); g = i; }
      else if (q === 1) { f = (d & c1) | (~d & c); g = (5 * i + 1) % 16; }
      else if (q === 2) { f = c1 ^ c ^ d; g = (3 * i + 5) % 16; }
      else { f = c ^ (c1 | ~d); g = (7 * i) % 16; }
      var s = R[q * 4 + (i % 4)], t = (a + f + K[i] + X[o + g]) | 0, tmp = d;
      d = c; c = c1; c1 = (c1 + ((t << s) | (t >>> (32 - s)))) | 0; a = tmp;
    }
    A = (A + a) | 0; B = (B + c1) | 0; C = (C + c) | 0; D = (D + d) | 0;
  }
  var out = "", arr = [A, B, C, D];
  for (i = 0; i < 4; i++) for (var j = 0; j < 4; j++) { var v = (arr[i] >>> (j * 8)) & 255; out += (v < 16 ? "0" : "") + v.toString(16); }
  return out;
}

var CM_SIGN_STORE = "cmcc_sign_qx_v1";
var CM_DEFAULTS = {
  EnableAdClean: true,
  EnableSign: true,
  SignCapture: true,
  HideTopFamily: false,
  HideTopAge: false,
  HideTopPhone: false,
  HideTopNearby: false,
  HideTopAI: false,
  HideTopEnterprise: false,
  HideBottomAI: true,
  HideBottomVideo: false
};

function cmStoreRead(k) {
  try {
    if (typeof $persistentStore !== "undefined") return $persistentStore.read(k) || "";
    if (typeof $prefs !== "undefined") return $prefs.valueForKey(k) || "";
  } catch (e) {}
  return "";
}
function cmStoreWrite(v, k) {
  try {
    var val = v === null || v === undefined ? "" : String(v);
    if (typeof $persistentStore !== "undefined") return $persistentStore.write(val, k);
    if (typeof $prefs !== "undefined") return $prefs.setValueForKey(val, k);
  } catch (e) {}
  return false;
}

function cmParseArgs() {
  var cfg = Object.assign({}, CM_DEFAULTS);
  function setBool(k, rawVal) {
    if (rawVal === undefined || rawVal === null) return;
    var sv = String(rawVal).trim();
    if (!sv || sv.indexOf("{{{") >= 0) return;
    var target = k === "capture" ? "SignCapture" : k;
    if (!(target in cfg)) return;
    var low = sv.toLowerCase();
    if (low === "true" || low === "1" || low === "yes") cfg[target] = true;
    else if (low === "false" || low === "0" || low === "no") cfg[target] = false;
  }
  try {
    if (typeof $argument !== "undefined" && $argument != null) {
      if (typeof $argument === "object") {
        Object.keys($argument).forEach(function (k) { setBool(k, $argument[k]); });
      } else {
        String($argument).split("&").forEach(function (pair) {
          var eq = pair.indexOf("=");
          if (eq <= 0) return;
          var k = pair.slice(0, eq).trim();
          var v = pair.slice(eq + 1).trim();
          try { v = decodeURIComponent(v); } catch (e) {}
          setBool(k, v);
        });
      }
    }
  } catch (e) {}
  return cfg;
}

var CM_ARG_CFG = cmParseArgs();
var CM_HAS_SAVED = false;
var CM_CFG = (function () {
  var cfg = Object.assign({}, CM_ARG_CFG);
  try {
    var raw = cmStoreRead(CM_SETTINGS_KEY);
    if (raw) {
      var saved = JSON.parse(raw);
      if (saved && typeof saved === "object") {
        var applied = false;
        Object.keys(CM_DEFAULTS).forEach(function (k) {
          if (k in saved) {
            cfg[k] = saved[k] === true || saved[k] === 1 || saved[k] === "1" || saved[k] === "true";
            applied = true;
          }
        });
        if (applied) CM_HAS_SAVED = true;
      }
    }
  } catch (e) {}
  return cfg;
})();

function cmClearScalar(obj, key) {
  var v = obj[key];
  if (typeof v === "string" && v !== "" && v !== "0" && v !== "false") {
    obj[key] = /(show|flag|is|type|status|state|num|count)/i.test(key) ? "0" : "";
    return true;
  }
  if (typeof v === "number" && v !== 0) {
    obj[key] = 0;
    return true;
  }
  if (typeof v === "boolean" && v !== false) {
    obj[key] = false;
    return true;
  }
  return false;
}

function cmClearBubble(n) {
  if (!n || typeof n !== "object") return false;
  var changed = false;
  var zeroFields = ["bubble", "bubbleShow", "isBubble", "showBubble", "redDot", "redPoint", "isRedDot", "showRedDot", "cornerIsShow", "cornerMarkShow", "isCorner", "badgeShow", "markShow", "labelShow"];
  var emptyFields = ["bubbleText", "bubbleText1", "bubbleText2", "bubbleText3", "bubbleText4", "bubbleText5", "bubbleContent", "bubbleImg", "bubbleUrl", "cornerMark", "cornerMarkShowType", "cornerText", "vCornerMark", "badgeText", "tagText", "markText", "tipText", "angleMark", "markImg"];
  for (var i = 0; i < zeroFields.length; i++) {
    var zk = zeroFields[i];
    if (zk in n && n[zk] !== "0" && n[zk] !== 0 && n[zk] !== false && n[zk] !== null) {
      n[zk] = typeof n[zk] === "number" ? 0 : (typeof n[zk] === "boolean" ? false : "0");
      changed = true;
    }
  }
  for (var j = 0; j < emptyFields.length; j++) {
    var ek = emptyFields[j];
    if (ek in n && n[ek] !== "" && n[ek] !== null) {
      n[ek] = "";
      changed = true;
    }
  }
  for (var k in n) {
    if (!Object.prototype.hasOwnProperty.call(n, k)) continue;
    var kl = k.toLowerCase();
    if (kl === "imgselected" || kl === "imgunselected" || kl === "navigationname" || kl === "navigationtitle" || kl === "navigationurl" || kl === "navigationtype" || kl === "navigationid" || kl === "icontype" || kl === "nativefunc" || kl === "lingxiflag" || kl === "lingxipicture" || kl === "lingxipictureglobal") continue;
    if (/(bubble|reddot|redpoint|corner|badge|anglemark)/i.test(k)) {
      var v = n[k];
      if (cmClearScalar(n, k)) {
        changed = true;
      } else if (Array.isArray(v) && v.length) {
        n[k] = [];
        changed = true;
      } else if (v && typeof v === "object" && !Array.isArray(v)) {
        for (var sk in v) {
          if (Object.prototype.hasOwnProperty.call(v, sk) && cmClearScalar(v, sk)) changed = true;
        }
      }
    }
  }
  return changed;
}

function cmCleanTopTab(tab) {
  if (!tab || typeof tab !== "object") return false;
  var changed = cmClearBubble(tab);
  if ("labe" in tab && tab.labe) { tab.labe = null; changed = true; }
  if ("labelState" in tab && String(tab.labelState) !== "1") { tab.labelState = "1"; changed = true; }
  for (var k in tab) {
    if (!Object.prototype.hasOwnProperty.call(tab, k)) continue;
    var kl = k.toLowerCase();
    if (kl === "tabid" || kl === "channelid" || kl === "tabname" || kl === "wordtitle" || kl === "topbackgroundurl" || kl === "labelname" || kl === "labelstate" || kl === "labelid" || kl === "labelcode" || kl === "labeltype" || kl === "labelsort" || kl === "labelorder" || kl === "labelurl" || kl === "name" || kl === "title" || kl === "url" || kl === "jumpurl" || kl === "linkurl" || kl === "navigationurl" || kl === "sort" || kl === "order" || kl === "code" || kl === "type" || kl === "tabmodulelist") continue;
    var v = tab[k];
    if (kl === "labe" || /(img|icon|gif|pic|logo|image|mark|badge|bubble|corner|promo|tag|tip|reddot|redpoint)/i.test(k)) {
      if (typeof v === "string" && v !== "" && v !== "0") {
        tab[k] = /(show|flag|is|state|status|type)/i.test(k) ? "0" : "";
        changed = true;
      } else if (typeof v === "boolean" && v !== false) {
        tab[k] = false;
        changed = true;
      } else if (typeof v === "number" && v !== 0 && /(show|flag|is)/i.test(k)) {
        tab[k] = 0;
        changed = true;
      } else if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length) {
        tab[k] = {};
        changed = true;
      } else if (Array.isArray(v) && v.length) {
        tab[k] = [];
        changed = true;
      }
    }
  }
  if (Array.isArray(tab.tabModuleList)) {
    tab.tabModuleList.forEach(function (tm) {
      if (!tm || !Array.isArray(tm.tabModuleAdVerList)) return;
      tm.tabModuleAdVerList.forEach(function (ad) {
        if (!ad || typeof ad !== "object") return;
        if (ad.secondaryPic) { ad.secondaryPic = ""; changed = true; }
        if (ad.imageUrl1) { ad.imageUrl1 = ""; changed = true; }
        if (ad.imageUrl) { ad.imageUrl = ""; changed = true; }
        if (ad.adverLabel && String(ad.adverLabel) !== "0") { ad.adverLabel = "0"; changed = true; }
        if (cmClearBubble(ad)) changed = true;
      });
    });
  }
  return changed;
}

function cmShouldHideTopTab(tab) {
  if (!tab || typeof tab !== "object") return false;
  var channelId = String(tab.channelId || "");
  var tabId = String(tab.tabId || "");
  var name = String(tab.wordTitle || tab.tabName || tab.labelName || tab.name || tab.title || "");
  if (channelId === "P00000063396" || tabId === "1" || name === "爱家") return !!CM_CFG.HideTopFamily;
  if (channelId === "P00000063397" || tabId === "2" || name === "网龄") return !!CM_CFG.HideTopAge;
  if (channelId === "P00000090722" || tabId === "3" || name === "手机") return !!CM_CFG.HideTopPhone;
  if (channelId === "P00000090723" || tabId === "4" || name === "附近厅") return !!CM_CFG.HideTopNearby;
  if (channelId === "P00000091555" || channelId === "P00000091557" || tabId === "5" || /^AI/i.test(name)) return !!CM_CFG.HideTopAI;
  if (channelId === "P00000091556" || tabId === "6" || name === "政企" || name === "新政企") return !!CM_CFG.HideTopEnterprise;
  return false;
}

var CM_BOTTOM_VIDEO_IDS = { CT00115: true, CT00108: true, CT00032: true };
var CM_BOTTOM_VIDEO_URL_HINTS = ["/native/common/CT00032", "/native/common/CT00115"];
var CM_BOTTOM_VIDEO_NAMES = ["视频", "探索", "娱乐"];
var CM_BOTTOM_PROTECTED_IDS = { CT00033: true, CT00113: true, ZF10001: true };
var CM_BOTTOM_PROTECTED_NAMES = ["首页", "通信", "通话", "通信顶标", "我的"];

function cmBottomTitle(tab) {
  return String((tab && (tab.navigationTitle || tab.navigationName)) || "");
}
function cmIsProtectedBottomTab(tab) {
  var navId = String((tab && tab.navigationId) || "");
  if (CM_BOTTOM_PROTECTED_IDS[navId]) return true;
  var title = cmBottomTitle(tab);
  return CM_BOTTOM_PROTECTED_NAMES.indexOf(title) >= 0;
}
function cmIsNativeBottomTab(tab) {
  var nf = String((tab && tab.nativeFunc) || "");
  if (nf !== "" && nf !== "0") return true;
  return String((tab && tab.navigationType) || "") === "3";
}
function cmIsBottomVideoTab(tab) {
  if (!tab || cmIsProtectedBottomTab(tab)) return false;
  var navId = String(tab.navigationId || "");
  if (CM_BOTTOM_VIDEO_IDS[navId]) return true;
  var navUrl = String(tab.navigationUrl || "");
  for (var u = 0; u < CM_BOTTOM_VIDEO_URL_HINTS.length; u++) {
    if (navUrl.indexOf(CM_BOTTOM_VIDEO_URL_HINTS[u]) >= 0) return true;
  }
  return CM_BOTTOM_VIDEO_NAMES.indexOf(cmBottomTitle(tab)) >= 0;
}
function cmIsBottomExtraAITab(tab) {
  if (!tab || cmIsProtectedBottomTab(tab)) return false;
  var ic = String(tab.iconType || "");
  if (ic === "6" || ic === "7") return true;
  var title = cmBottomTitle(tab);
  if (/灵犀|^AI/i.test(title) && !cmIsNativeBottomTab(tab)) return true;
  return false;
}
function cmIsSlotContinuous(list) {
  var seen = {}, max = 0;
  for (var i = 0; i < list.length; i++) {
    var t = String((list[i] && list[i].iconType) || "");
    if (!t) continue;
    seen[t] = true;
    var n = parseInt(t, 10);
    if (!isNaN(n) && n > max) max = n;
  }
  for (var s = 1; s <= max; s++) {
    if (!seen[String(s)]) return false;
  }
  return true;
}

function cmTabs(list) {
  if (!Array.isArray(list)) return false;
  var working = list.slice();
  var changed = false;

  // 1. 按安全规则尝试移除可安全删除的底栏项（非核心保护项 + 删后 iconType 仍保持连续）
  for (var i = working.length - 1; i >= 0; i--) {
    var tab = working[i];
    if (!tab || cmIsProtectedBottomTab(tab)) continue;
    var wantDelete = false;
    if (CM_CFG.HideBottomAI && cmIsBottomExtraAITab(tab)) wantDelete = true;
    if (CM_CFG.HideBottomVideo && cmIsBottomVideoTab(tab) && !cmIsNativeBottomTab(tab)) wantDelete = true;
    if (!wantDelete) continue;
    var trial = working.slice(0, i).concat(working.slice(i + 1));
    if (cmIsSlotContinuous(trial)) {
      working = trial;
      changed = true;
    }
  }

  // 2. 处理灵犀/AI 图标字段、通信底栏自带红标图与红点气泡（不破坏正常槽位）
  for (var j = 0; j < working.length; j++) {
    var n = working[j];
    if (!n) continue;
    if (CM_CFG.HideBottomAI) {
      if (String(n.lingxiFlag || "0") !== "0" || n.lingxiPicture || n.lingxiPictureGlobal) {
        n.lingxiFlag = "0";
        n.lingxiPicture = "";
        n.lingxiPictureGlobal = "";
        changed = true;
      }
    }
    var title = cmBottomTitle(n);
    if (title === "通信" || title === "通话") {
      if (n.imgSelected !== CM_COMM_SEL_URL) { n.imgSelected = CM_COMM_SEL_URL; changed = true; }
      if (n.imgUnSelected !== CM_COMM_UNSEL_URL) { n.imgUnSelected = CM_COMM_UNSEL_URL; changed = true; }
    }
    if (cmClearBubble(n)) changed = true;
  }

  if (changed) {
    list.length = 0;
    for (var k = 0; k < working.length; k++) list.push(working[k]);
  }
  return changed;
}
function cmNoCorner(o, depth) {
  if (!o || typeof o !== "object" || depth > 12) return;
  if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) cmNoCorner(o[i], depth + 1); return; }
  if (o.cornerIsShow === "1") {
    o.cornerIsShow = "2";
    if ("cornerMarkType" in o) o.cornerMarkType = "0";
    if ("cornerMarkShow" in o) o.cornerMarkShow = "0";
    if ("cornerMarkShowType" in o) o.cornerMarkShowType = "";
    if ("cornerMark" in o) o.cornerMark = "";
    if ("isCorner" in o) o.isCorner = "0";
  }
  for (var k in o) if (typeof o[k] === "object") cmNoCorner(o[k], depth + 1);
}

var CM_RULES = {
  "DN/init/startInit": function (b) {
    if (!b || typeof b !== "object") return false;
    var c = false;
    ["startImgInfo", "startImgurl", "startImgUrl", "actionUrl", "splashInfo", "splashAd", "openScreenAd", "startAdInfo"].forEach(function (k) {
      if (k in b && b[k] !== null && b[k] !== "" && (!Array.isArray(b[k]) || b[k].length)) {
        delete b[k];
        c = true;
      }
    });
    ["startImgList", "splashList", "adverList", "startAdList"].forEach(function (k) {
      if (Array.isArray(b[k]) && b[k].length) {
        b[k] = [];
        c = true;
      }
    });
    for (var key in b) {
      if (!Object.prototype.hasOwnProperty.call(b, key)) continue;
      if (/(startimg|splash|openscreen|startad)/i.test(key) && b[key]) {
        if (Array.isArray(b[key])) { if (b[key].length) { b[key] = []; c = true; } }
        else { delete b[key]; c = true; }
      }
    }
    return c;
  },
  "DN/init/getNavigation": function (b) {
    var c = false;
    if (b.bnavigationService && Array.isArray(b.bnavigationService.navigationList)) {
      if (cmTabs(b.bnavigationService.navigationList)) c = true;
    }
    if (b.labelList && Array.isArray(b.labelList.topTabList)) {
      var origLen = b.labelList.topTabList.length;
      b.labelList.topTabList = b.labelList.topTabList.filter(function (tab) {
        return !cmShouldHideTopTab(tab);
      });
      if (b.labelList.topTabList.length !== origLen) c = true;
      b.labelList.topTabList.forEach(function (tab) {
        if (cmCleanTopTab(tab)) c = true;
      });
    }
    return c;
  },
  "DN/bottomNavigationService/getNavigationInfo": function (b) {
    if (!Array.isArray(b.configProvinceList)) return false;
    var c = false;
    for (var i = 0; i < b.configProvinceList.length; i++) if (cmTabs(b.configProvinceList[i].navigationList)) c = true;
    return c;
  },
  "DN/titleBar/getIcon": function (b) {
    if (!b || !Array.isArray(b.areaList)) return false;
    var c = false;
    b.areaList.forEach(function (area) {
      if (!area || !Array.isArray(area.moduleList)) return;
      area.moduleList.forEach(function (m) {
        if (m && String(m.moduleId) === "title_icon" && Array.isArray(m.adverList) && m.adverList.length) {
          m.adverList = [];
          c = true;
        }
      });
    });
    return c;
  },
  "DN/homePage/getTopAreaList": function (b) {
    if (!Array.isArray(b.areaList)) return false;
    var keep = b.areaList.filter(function (a) {
      return (a.moduleList || []).some(function (m) {
        return m.moduleId === "XBMB01" || m.moduleId === "XBZB01" || m.moduleId === "XBTB01";
      });
    });
    if (!keep.length) return false;
    var c = keep.length !== b.areaList.length || b.lastPage !== true;
    keep.forEach(function (area) {
      if (Array.isArray(area.moduleList)) {
        var modLen = area.moduleList.length;
        area.moduleList = area.moduleList.filter(function (m) {
          return !(m && /^XBYYW/i.test(String(m.moduleId || "")));
        });
        if (area.moduleList.length !== modLen) c = true;
      }
      (area.moduleList || []).forEach(function (m) {
        if (m && m.moduleId === "XBTB01" && Array.isArray(m.codeTableList)) {
          var beforeLen = m.codeTableList.length;
          m.codeTableList = m.codeTableList.filter(function (tab) { return !cmShouldHideTopTab(tab); });
          if (m.codeTableList.length !== beforeLen) c = true;
          m.codeTableList.forEach(function (tab) { if (cmCleanTopTab(tab)) c = true; });
        }
        if (m && m.moduleId === "XBZB01" && Array.isArray(m.adverList)) {
          m.adverList.forEach(function (ad) {
            if (!ad) return;
            if (String(ad.cornerIsShow) === "1" || String(ad.vCornerMarkShow) === "1" || String(ad.vCornerMark || "")) {
              ad.cornerIsShow = "0";
              ad.vCornerMarkShow = "0";
              ad.vCornerMark = "";
              c = true;
            }
          });
        }
      });
    });
    b.areaList = keep;
    b.lastPage = true;
    b.lastAreaId = keep[keep.length - 1].areaId;
    return c;
  },
  "DN/multipleInterfaces/aggregationData": function (b) {
    var c = false;
    ["popUpList", "drawerOpens"].forEach(function (k) {
      if (Array.isArray(b[k]) && b[k].length) { b[k] = []; c = true; }
    });
    ["systematicNotification", "englishPop", "esimPopup", "topPullSecond", "lingxiEpiphany", "cardPopup", "cardReminderPopup", "iopBridalGiftPopup", "iopBirthdayPopup", "userLocationPop", "clipboardPop"].forEach(function (k) {
      if (b[k] && typeof b[k] === "object" && Object.keys(b[k]).length) { b[k] = {}; c = true; }
    });
    var s = b.suspensionAdver;
    if (s && typeof s === "object") {
      ["pageList", "suspensionList", "liveSuspensionList", "lingXiPageList", "floatingWindow"].forEach(function (k) {
        if (Array.isArray(s[k]) && s[k].length) { s[k] = []; c = true; }
        else if (s[k] && typeof s[k] === "object" && !Array.isArray(s[k]) && Object.keys(s[k]).length) { s[k] = {}; c = true; }
      });
    }
    if (b.cardAdvers && Array.isArray(b.cardAdvers.dataList) && b.cardAdvers.dataList.length) { b.cardAdvers.dataList = []; c = true; }
    return c;
  },
  "DN/myPageNew/getMyPageNew": function (b) {
    if (!Array.isArray(b.areaList)) return false;
    var before = JSON.stringify(b);
    if (CM_CFG.EnableAdClean) {
      var hasPopulatedSvc = b.areaList.some(function (a) { return cmIsMyServiceArea(a) && cmHasNonEmptyAds(a); });
      if (hasPopulatedSvc) {
        b.areaList = b.areaList.filter(function (a) {
          return cmIsMyServiceArea(a) || String((a && a.areaId) || "") === "20230720006" || String((a && a.areaName) || "") === "标题栏服务入口";
        });
        if (Array.isArray(b.cubeList) && b.cubeList.length) {
          var keptCubes = b.cubeList.filter(cmIsMyServiceArea);
          if (keptCubes.length) b.cubeList = keptCubes;
          else b.cubeList = b.cubeList.filter(function (c) { return String((c && c.areaId) || "") !== "20260610008"; });
        }
      } else {
        var pureAdAreas = { "20230721012": 1, "20240206004": 1, "20230908006": 1, "20260610006": 1, "20250219002": 1, "20230721034": 1 };
        b.areaList = b.areaList.filter(function (a) {
          if (!a) return false;
          var aid = String(a.areaId || "");
          var an = String(a.areaName || "");
          if (pureAdAreas[aid]) return false;
          if (/轮播|横幅|走马灯|营销|推荐/.test(an) || String(a.areaType || "").toLowerCase() === "banner") return false;
          return true;
        });
      }
      b.areaList.filter(cmIsMyServiceArea).forEach(function (a) { cmNoCorner(a, 0); });
      (b.cubeList || []).filter(cmIsMyServiceArea).forEach(function (a) { cmNoCorner(a, 0); });
    }
    cmInjectSettingsEntry(b.cubeList);
    cmInjectSettingsEntry(b.areaList);
    return JSON.stringify(b) !== before;
  },
  "DH/MyPage/getFamilyCube": function (b) {
    if (!b || !Array.isArray(b.areaList)) return false;
    var before = JSON.stringify(b);
    cmInjectSettingsEntry(b.areaList);
    if (CM_CFG.EnableAdClean) {
      b.areaList.forEach(function (a) {
        if (cmIsMyServiceArea(a)) cmNoCorner(a, 0);
      });
    }
    return JSON.stringify(b) !== before;
  },
  "SHS/codeTable/getHomeCodeTableList": function (b) {
    var list = Array.isArray(b) ? b : (b && Array.isArray(b.codeTableList) ? b.codeTableList : (b && Array.isArray(b.topTabList) ? b.topTabList : (b && Array.isArray(b.list) ? b.list : null)));
    if (!list) return false;
    var c = false;
    list.forEach(function (i) {
      if (!i || typeof i !== "object") return;
      if (i.labe) { i.labe = null; i.labelState = "1"; c = true; }
      if (cmCleanTopTab(i)) c = true;
    });
    return c;
  },
  "SHS/codeTable/getPointConfiqUration": function (b) {
    if (!b || !Array.isArray(b.myPageDatas)) return false;
    var c = false;
    b.myPageDatas.forEach(function (g) {
      (g || []).forEach(function (i) {
        if (i && (i.showCornerMark || i.cornerMark)) { i.showCornerMark = null; i.cornerMark = null; i.cornerMarkType = null; c = true; }
      });
    });
    return c;
  },
  "DH/toast/august/getToast": function (b) {
    var c = (b.activity && b.activity.length) || (b.service && b.service.length);
    if (!c) return false;
    b.activity = []; b.service = [];
    return true;
  },
  "DH/message_query/index/getLatestPushMsg": function (b) {
    if (!Array.isArray(b.msgList) || !b.msgList.length) return false;
    b.msgList = [];
    return true;
  },
  "DH/msg/ph/unReadTotal": function (b) {
    if (!b || typeof b !== "object" || (!b.msgunread && !b.actunread)) return false;
    b.msgunread = 0; b.actunread = 0;
    return true;
  },
  "DN/searchWord/getSearchWordInfo": function (b) {
    if (!b || !Array.isArray(b.searchWordList) || !b.searchWordList.length) return false;
    b.searchWordList = [];
    return true;
  }
};

function cmIsMyServiceArea(a) {
  if (!a || typeof a !== "object") return false;
  var id = String(a.areaId || "");
  var name = String(a.areaName || "");
  if (id === "20230721018" || id === "20260104006" || id === "20260104008") return true;
  if (/我的服务|常用服务|基础服务/.test(name)) return true;
  if (Array.isArray(a.moduleList)) {
    for (var i = 0; i < a.moduleList.length; i++) {
      var m = a.moduleList[i];
      if (!m) continue;
      if (String(m.moduleId || "") === "msiconmd") return true;
      if (Array.isArray(m.adverList) && m.adverList.some(function (ad) {
        var t = String((ad && (ad.markTitle || ad.vSubject1 || ad.mainHeading)) || "");
        return t === "余量查询" || t === "账单查询" || t === "已订业务" || t === "我的套餐";
      })) return true;
    }
  }
  return false;
}

function cmHasNonEmptyAds(a) {
  if (!a || !Array.isArray(a.moduleList)) return false;
  return a.moduleList.some(function (m) { return m && Array.isArray(m.adverList) && m.adverList.length > 0; });
}

function cmInjectSettingsEntry(areas) {
  if (!Array.isArray(areas)) return false;
  var changed = false;
  areas.forEach(function (area) {
    if (!area || !Array.isArray(area.moduleList)) return;
    if (!cmIsMyServiceArea(area)) return;
    var mod = null;
    for (var i = 0; i < area.moduleList.length; i++) {
      var m = area.moduleList[i];
      if (m && String(m.moduleId || "") === "msiconmd" && Array.isArray(m.adverList) && m.adverList.length) {
        mod = m;
        break;
      }
    }
    if (!mod) {
      for (var fi = 0; fi < area.moduleList.length; fi++) {
        var fm = area.moduleList[fi];
        if (fm && Array.isArray(fm.adverList) && fm.adverList.length >= 4 &&
            fm.adverList.some(function (x) { return x && (x.linkUrl || x.actionUrl || x.vLinkUrl); })) {
          mod = fm;
          break;
        }
      }
    }
    if (!mod) return;
    if (mod.adverList.some(function (x) { return x && String(x.markId) === "cmccpure_settings_entry"; })) return;

    var ref = null;
    for (var j = 0; j < mod.adverList.length; j++) {
      var cand = mod.adverList[j];
      if (cand && String(cand.actionType) === "1" && /^https:\/\/h\.app\.coc\.10086\.cn\//.test(String(cand.linkUrl || ""))) {
        ref = cand;
        break;
      }
    }
    if (!ref) {
      for (var k = 0; k < mod.adverList.length; k++) {
        var c2 = mod.adverList[k];
        if (c2 && String(c2.actionType) === "1" && /^https:\/\//.test(String(c2.linkUrl || "")) && String(c2.linkUrl || "").indexOf("chinamobileapp") < 0) {
          ref = c2;
          break;
        }
      }
    }
    var item = ref ? JSON.parse(JSON.stringify(ref)) : {
      advBusiType: "627",
      planType: "1",
      operationCode: "19916",
      marketionType: "10",
      source: "qqd",
      isShare: "0",
      contactDown: "0",
      creatorType: "0",
      isFlowSlice: 0,
      terminalIntelligence: "0",
      operationType: "19",
      isFttr: "0"
    };
    item.markId = "cmccpure_settings_entry";
    item.channelId = "P00000999999";
    item.actionType = "1";
    item.linkUrl = CM_SETTINGS_URL;
    if ("actionUrl" in item) item.actionUrl = CM_SETTINGS_URL;
    if ("iconCode" in item) item.iconCode = CM_SETTINGS_URL;
    item.imageUrl = CM_ICON_URL;
    item.markTitle = "净化设置";
    item.vSubject1 = "净化设置";
    item.mainHeading = "净化设置";
    item.cornerIsShow = "2";
    item.cornerMarkType = "0";
    item.cornerMarkShow = "";
    item.cornerMarkShowType = "";
    item.cornerMark = "";

    var pos = Math.min(7, mod.adverList.length);
    mod.adverList.splice(pos, 0, item);
    for (var p = 0; p < mod.adverList.length; p++) {
      if (mod.adverList[p] && typeof mod.adverList[p] === "object") {
        mod.adverList[p].adverLocation = (p + 1 < 10 ? "0" : "") + String(p + 1);
      }
    }
    changed = true;
  });
  return changed;
}

function cmReadSignSummary() {
  var list = [];
  try {
    var raw = cmStoreRead(CM_SIGN_STORE);
    if (!raw) return list;
    var db = JSON.parse(raw);
    if (!db || typeof db !== "object") return list;
    if (db.version === 2 && db.accounts && typeof db.accounts === "object") {
      var order = Array.isArray(db.order) ? db.order.filter(function (k) { return !!db.accounts[k]; }) : [];
      Object.keys(db.accounts).forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
      order.forEach(function (k, idx) {
        var st = db.accounts[k] || {};
        var hasAuto = !!(st.tpl || st.appToken);
        var hasH5 = !!(st.jwt || st.h5Token || st.h5Cookie);
        var status = hasAuto && hasH5 ? "就绪（支持自动续期）" : (hasH5 ? "就绪（仅签到 CK）" : (hasAuto ? "已抓登录态，待进签到页" : "信息不完整"));
        list.push({ label: "账号 " + (idx + 1), status: status });
      });
    } else if (db.tpl || db.appToken || db.jwt || db.h5Cookie || db.h5Token) {
      list.push({ label: "账号 1", status: "就绪（旧版存储）" });
    }
  } catch (e) {}
  return list;
}

var CM_IS_QX = typeof $prefs !== "undefined" && typeof $persistentStore === "undefined";
var CM_PNG_B64 = {"icon":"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","comm_sel":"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","comm_unsel":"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"};

function cmStatusLine(code) {
  var c = Number(code) || 200;
  var text = c === 200 ? "OK" : (c === 400 ? "Bad Request" : (c === 404 ? "Not Found" : "OK"));
  return "HTTP/1.1 " + c + " " + text;
}

function cmReply(status, contentType, body) {
  var headers = {
    "Content-Type": contentType,
    "Cache-Control": "no-store, no-cache, must-revalidate"
  };
  if (CM_IS_QX) {
    return { status: cmStatusLine(status), headers: headers, body: body };
  }
  return {
    response: {
      status: status,
      headers: headers,
      body: body
    }
  };
}

function cmHandleLocalIcon(url) {
  var m = /\/cmccpure\/(icon|comm_sel|comm_unsel)\.png(?:\?|$)/.exec(url);
  if (!m) return null;
  var b64 = CM_PNG_B64[m[1]];
  if (!b64) return null;
  var u8 = cmB64Dec(b64);
  if (!u8) return null;
  var headers = {
    "Content-Type": "image/png",
    "Cache-Control": "public, max-age=31536000"
  };
  if (CM_IS_QX) {
    var buf = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
    return { status: "HTTP/1.1 200 OK", headers: headers, bodyBytes: buf };
  }
  return {
    response: {
      status: 200,
      headers: headers,
      body: u8
    }
  };
}

function cmReadRequestJson() {
  if (typeof $request === "undefined" || !$request) return null;
  var raw = typeof $request.body === "string" ? $request.body : "";
  if (!raw && $request.bodyBytes) {
    try {
      var u8 = $request.bodyBytes instanceof Uint8Array ? $request.bodyBytes : new Uint8Array($request.bodyBytes);
      raw = cmUtf8Dec(u8);
    } catch (e) { raw = ""; }
  }
  if (!raw) return null;
  try {
    var o = JSON.parse(raw);
    return o && typeof o === "object" ? o : null;
  } catch (e) { return null; }
}

function cmHandleSettingsPage() {
  var url = String(($request && $request.url) || "");
  var GROUPS = [
    {
      title: "总开关与每日签到",
      items: [
        { k: "EnableAdClean", n: "开启去广告与界面净化" },
        { k: "EnableSign", n: "开启每日自动签到" },
        { k: "SignCapture", n: "开启签到 CK 抓包" }
      ]
    },
    {
      title: "首页顶部栏",
      items: [
        { k: "HideTopFamily", n: "隐藏「爱家」" },
        { k: "HideTopAge", n: "隐藏「网龄」" },
        { k: "HideTopPhone", n: "隐藏「手机」" },
        { k: "HideTopNearby", n: "隐藏「附近厅」" },
        { k: "HideTopAI", n: "隐藏「AI 尝鲜」" },
        { k: "HideTopEnterprise", n: "隐藏「政企」" }
      ]
    },
    {
      title: "底部导航栏",
      items: [
        { k: "HideBottomAI", n: "隐藏底部 AI / 灵犀入口" },
        { k: "HideBottomVideo", n: "隐藏底栏「视频 / 探索 / 娱乐」" }
      ]
    }
  ];
  var ALL_KEYS = Object.keys(CM_DEFAULTS);

  if (/\/cmccpure\/save(?:\?|$)/.test(url)) {
    var inc = cmReadRequestJson() || {};
    var qIdx = url.indexOf("?");
    if (qIdx >= 0) {
      url.slice(qIdx + 1).split("&").forEach(function (pair) {
        var eq = pair.indexOf("=");
        if (eq <= 0) return;
        var k = pair.slice(0, eq), v = pair.slice(eq + 1);
        try { k = decodeURIComponent(k); v = decodeURIComponent(v); } catch (e) {}
        if (k && v !== "") inc[k] = (v === "1" || v === "true") ? 1 : 0;
      });
    }
    var clean = {};
    var hasAny = false;
    ALL_KEYS.forEach(function (k) {
      if (k in inc) {
        clean[k] = (inc[k] === true || inc[k] === 1 || inc[k] === "1" || inc[k] === "true") ? 1 : 0;
        hasAny = true;
      }
    });
    if (!hasAny) return cmReply(400, "application/json; charset=utf-8", '{"ok":false,"err":"未收到参数"}');
    var hasStore = (typeof $persistentStore !== "undefined") || (typeof $prefs !== "undefined");
    if (!hasStore) return cmReply(400, "application/json; charset=utf-8", '{"ok":false,"err":"当前客户端不支持本地存储"}');
    var payload = JSON.stringify(clean);
    var wrote = cmStoreWrite(payload, CM_SETTINGS_KEY);
    var ok = true;
    var err = "";
    try {
      var rawCheck = cmStoreRead(CM_SETTINGS_KEY);
      var check = typeof rawCheck === "string" ? JSON.parse(rawCheck || "null") : (rawCheck && typeof rawCheck === "object" ? rawCheck : null);
      ok = !!check && ALL_KEYS.every(function (k) { return !(k in clean) || Number(check[k]) === clean[k]; });
      if (!ok) err = wrote ? "回读校验失败" : "存储写入返回false";
    } catch (e) {
      ok = false;
      err = "存储异常";
    }
    return cmReply(ok ? 200 : 400, "application/json; charset=utf-8", JSON.stringify({ ok: ok, err: err, cur: clean }));
  }

  if (/\/cmccpure\/reset(?:\?|$)/.test(url)) {
    cmStoreWrite("", CM_SETTINGS_KEY);
    return cmReply(200, "application/json; charset=utf-8", '{"ok":true}');
  }

  if (/\/cmccpure\/clear_sign(?:\?|$)/.test(url)) {
    cmStoreWrite("", CM_SIGN_STORE);
    return cmReply(200, "application/json; charset=utf-8", '{"ok":true}');
  }

  var cur = {};
  ALL_KEYS.forEach(function (k) { cur[k] = CM_CFG[k] ? 1 : 0; });
  var accounts = cmReadSignSummary();
  var data = JSON.stringify({ groups: GROUPS, cur: cur, accounts: accounts }).replace(/</g, "\\u003c");
  var html = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>净化设置</title><style>' +
    ':root{--bg:#f2f2f7;--card:#fff;--fg:#1c1c1e;--sub:#8e8e93;--line:#e5e5ea;--acc:#007aff;--danger:#ff3b30}' +
    '@media(prefers-color-scheme:dark){:root{--bg:#000;--card:#1c1c1e;--fg:#f2f2f7;--line:#38383a;--acc:#0a84ff;--danger:#ff453a}}' +
    '*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}body{margin:0;background:var(--bg);color:var(--fg);font:16px -apple-system,"PingFang SC",sans-serif;padding:4px 16px calc(92px + env(safe-area-inset-bottom))}' +
    '.sec{font-size:13px;color:var(--sub);margin:16px 4px 6px}.card{background:var(--card);border-radius:12px;overflow:hidden}' +
    '.row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;border-top:1px solid var(--line)}.row:first-child{border-top:0}' +
    '.val{font-size:13px;color:var(--sub);flex:none}' +
    '.sw{position:relative;width:51px;height:31px;flex:none}.sw input{display:none}' +
    '.sw i{position:absolute;inset:0;border-radius:31px;background:var(--line);transition:background .15s}.sw i:after{content:"";position:absolute;left:2px;top:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.2);transition:transform .15s}' +
    '.sw input:checked+i{background:#34c759}.sw input:checked+i:after{transform:translateX(20px)}' +
    '.danger-btn{width:100%;padding:12px 16px;border:0;border-top:1px solid var(--line);background:transparent;color:var(--danger);font-size:15px;font-weight:500;text-align:center}' +
    '.bar{position:fixed;left:0;right:0;bottom:0;display:flex;gap:10px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line)}' +
    '.bar button{flex:1;height:46px;border:0;border-radius:12px;font-size:16px;font-weight:600;white-space:nowrap}.save{background:var(--acc);color:#fff}.reset{background:var(--card);color:var(--fg)}' +
    '#toast{position:fixed;left:50%;top:42%;transform:translateX(-50%);background:rgba(0,0,0,.82);color:#fff;padding:10px 18px;border-radius:10px;font-size:14px;display:none;z-index:99}' +
    '</style></head><body><div id="app"></div>' +
    '<div class="bar"><button class="reset" id="reset">恢复默认</button><button class="save" id="save">保存</button></div><div id="toast"></div>' +
    '<script>var D=' + data + ';var V={};var CBS={};var KEYS=[];' +
    'var app=document.getElementById("app");' +
    'function renderGroups(){D.groups.forEach(function(g,gi){var h=document.createElement("div");h.className="sec";h.textContent=g.title;app.appendChild(h);var c=document.createElement("div");c.className="card";' +
    'g.items.forEach(function(it){KEYS.push(it.k);V[it.k]=D.cur[it.k]?1:0;var r=document.createElement("div");r.className="row";var t=document.createElement("div");t.textContent=it.n;r.appendChild(t);' +
    'var l=document.createElement("label");l.className="sw";var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!V[it.k];CBS[it.k]=cb;cb.onchange=function(){V[it.k]=cb.checked?1:0};l.appendChild(cb);l.appendChild(document.createElement("i"));r.appendChild(l);c.appendChild(r)});app.appendChild(c);' +
    'if(gi===0){var ah=document.createElement("div");ah.className="sec";ah.textContent="已保存签到账号（共 "+D.accounts.length+" 个）";app.appendChild(ah);var ac=document.createElement("div");ac.className="card";ac.id="accCard";' +
    'if(!D.accounts.length){var er=document.createElement("div");er.className="row";var et=document.createElement("div");et.textContent="暂无已保存账号";er.appendChild(et);ac.appendChild(er)}' +
    'else{D.accounts.forEach(function(a){var ar=document.createElement("div");ar.className="row";var l=document.createElement("div");l.textContent=a.label;var rv=document.createElement("div");rv.className="val";rv.textContent=a.status;ar.appendChild(l);ar.appendChild(rv);ac.appendChild(ar)});' +
    'var clr=document.createElement("button");clr.className="danger-btn";clr.textContent="清空已保存签到账号";var ca=0;clr.onclick=function(){if(!ca){ca=1;clr.textContent="再点一次确认清空";setTimeout(function(){ca=0;clr.textContent="清空已保存签到账号"},2500);return}' +
    'fetch("/cmccpure/clear_sign?_t="+Date.now()).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){toast("已清空签到账号");setTimeout(function(){location.replace("/cmccpure/settings?_t="+Date.now())},700)}else{toast("清空失败")}}).catch(function(){toast("清空失败")})};ac.appendChild(clr)}app.appendChild(ac)}})}' +
    'renderGroups();' +
    'function toast(m){var t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(function(){t.style.display="none"},2200)}' +
    'document.getElementById("save").onclick=function(){KEYS.forEach(function(k){if(CBS[k])V[k]=CBS[k].checked?1:0});var qs=KEYS.map(function(k){return encodeURIComponent(k)+"="+(V[k]?1:0)}).join("&")+"&_t="+Date.now();' +
    'fetch("/cmccpure/save?"+qs,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(V)}).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){toast("已保存，划掉重开中国移动生效")}else{toast("保存失败"+(j&&j.err?"："+j.err:""))}}).catch(function(){toast("保存失败：请检查 MITM 与脚本")})};' +
    'var armed=0;document.getElementById("reset").onclick=function(){var b=this;if(!armed){armed=1;b.textContent="再点一次确认";setTimeout(function(){armed=0;b.textContent="恢复默认"},2500);return}' +
    'fetch("/cmccpure/reset?_t="+Date.now()).then(function(r){return r.json()}).then(function(j){if(j&&j.ok){toast("已恢复默认，重开生效");setTimeout(function(){location.replace("/cmccpure/settings?_t="+Date.now())},700)}else{toast("恢复默认失败")}}).catch(function(){toast("恢复默认失败")})};' +
    '</script></body></html>';
  return cmReply(200, "text/html; charset=utf-8", html);
}

function cmHeader(h, name) {
  for (var k in h) if (k.toLowerCase() === name) return k;
  return null;
}
function cmMain() {
  if (typeof $request !== "undefined" && $request && /^https?:\/\/h\.app\.coc\.10086\.cn\/cmccpure\//.test(String($request.url || ""))) {
    var pureUrl = String($request.url || "");
    var iconReply = cmHandleLocalIcon(pureUrl);
    if (iconReply) return iconReply;
    return cmHandleSettingsPage();
  }
  if (typeof $response === "undefined" || !$response) return null;
  var m = /\/biz-orange\/([^?#]+)/.exec($request.url);
  var path = m && m[1];
  if (!CM_CFG.EnableAdClean && path !== "DN/myPageNew/getMyPageNew" && path !== "DH/MyPage/getFamilyCube") return null;
  var rule = path && CM_RULES[path];
  var empty = CM_CFG.EnableAdClean && path === "DN/mypage/getMyPageWaterFall";
  if (!rule && !empty) return null;
  var rh = $response.headers || {}, qh = $request.headers || {};
  var penKey = cmHeader(rh, "x-pen");
  var penVal = penKey ? String(rh[penKey]) : "";
  var pair = penVal && CM_KEYS[penVal];
  if (!pair || cmHeader(rh, "xd")) return null;
  var body = $response.body;
  if (typeof body !== "string" || !body.length) return null;

  var envelope = null;
  var cipherB64 = body;
  if (penVal === "1" && body.trim().charAt(0) === "{") {
    envelope = JSON.parse(body);
    if (!envelope || typeof envelope.body !== "string" || !envelope.body.length) return null;
    cipherB64 = envelope.body;
  }

  var ct = cmB64Dec(cipherB64);
  if (!ct) return null;
  var key = cmHex(pair[0]), iv = cmHex(pair[1]);
  var pt = CM_AES.decrypt(ct, key, iv);
  if (!pt) return null;
  var obj = JSON.parse(cmUtf8Dec(pt));
  if (!obj || obj.retCode !== "000000" || obj.rspBody === undefined || obj.rspBody === null) return null;
  if (empty) {
    if (Array.isArray(obj.rspBody) && !obj.rspBody.length) return null;
    obj.rspBody = [];
  } else if (!rule(obj.rspBody)) return null;

  var encOut = cmB64Enc(CM_AES.encrypt(cmUtf8Enc(JSON.stringify(obj)), key, iv));
  var finalBody = encOut;
  if (envelope) {
    envelope.body = encOut;
    finalBody = JSON.stringify(envelope);
  }

  var headers = {};
  for (var k in rh) {
    var kl = k.toLowerCase();
    if (kl === "content-encoding" || kl === "transfer-encoding" || kl === "content-length") continue;
    headers[k] = rh[k];
  }
  var tk = cmHeader(rh, "r-token"), nk = cmHeader(qh, "x-nonce");
  if (tk) {
    if (!nk) return null;
    headers[tk] = cmMd5(String(qh[nk]) + "+" + finalBody);
  }
  return { body: finalBody, headers: headers };
}
var cmResult = null;
try { cmResult = cmMain(); } catch (e) { cmResult = null; }
$done(cmResult || {});
