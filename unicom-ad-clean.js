/*
 * 中国联通 App 净化脚本 (Surge)
 * 适用版本：中国联通 iOS 13.x（基于实机抓包与前端源码精准适配）
 * 功能：
 *  - 去除开屏广告、首页「附近 闪送」/弹窗/悬浮窗/顶栏营销动图/大促轮播/专属优惠/OMO卡片/底部瀑布流与兜底卡片/热搜词
 *  - 还原底栏第 3 栏「送话费」广告图标为干净的「商城」图标
 *  - 去除服务页营销位
 *  - 净化「我的」页：保留「我的套餐/家庭/副卡/合约/云盘」与「我的订单」，彻底隐藏「装宽带送12个月VIP」、右侧「套餐升级」、「我的设备」含兜底手机、「到期积分」、「我的钱包/借钱」与红点
 */

const SCRIPT_NAME = "Unicom-Ad-Clean";

function parseArgs(raw) {
  const opts = {
    HideNearbyTab: true,
    HideHomeTabs: true,
    HideHomeFeed: true,
    HideBottomTabs: true,
    HideMyBanner: true,
    HideMyWallet: true,
    HideMyDevice: true,
    HideMyPoints: true,
    HideMyGrid: false,
    HideReminder: false,
  };
  if (typeof raw !== "string" || !raw.trim()) return opts;
  raw.split("&").forEach((pair) => {
    const idx = pair.indexOf("=");
    if (idx <= 0) return;
    const k = decodeURIComponent(pair.slice(0, idx).trim());
    const v = decodeURIComponent(pair.slice(idx + 1).trim()).toLowerCase();
    if (!(k in opts)) return;
    if (v === "true" || v === "1" || v === "yes") opts[k] = true;
    else if (v === "false" || v === "0" || v === "no") opts[k] = false;
  });
  return opts;
}

const OPTS = parseArgs(typeof $argument === "string" ? $argument : "");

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

function buildNoCacheHeaders(origHeaders) {
  const headers = {};
  if (isPlainObj(origHeaders)) {
    Object.keys(origHeaders).forEach((k) => {
      const lk = k.toLowerCase();
      if (
        lk === "content-length" ||
        lk === "content-encoding" ||
        lk === "etag" ||
        lk === "last-modified" ||
        lk === "cache-control"
      ) {
        return;
      }
      headers[k] = origHeaders[k];
    });
  }
  headers["Cache-Control"] = "no-cache, no-store, must-revalidate";
  return headers;
}

function injectIntoHead(html, snippet) {
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, snippet + "</head>");
  }
  return snippet + html;
}

function cleanHomeJingxuanHtml(html) {
  if (!OPTS.HideHomeFeed || typeof html !== "string") return null;
  // 隐藏 homejingxuan12（首页底部「优选好货/办副卡/亲友靓号/12GB流量/今日特惠」及客户端内置兜底卡片）
  // 保留 JS 运行以便 ListenWebViewHeight 上报 height=0 收起整个 WebView 区域
  const style =
    '<style id="unicom-pure-home">' +
    "#loadmon,#app{display:none!important;height:0!important;overflow:hidden!important}" +
    "html,body{margin:0!important;padding:0!important;height:0!important;min-height:0!important;max-height:0!important;overflow:hidden!important;background:transparent!important}" +
    "</style>";
  return injectIntoHead(html, style);
}

function cleanMyInfoHtml(html) {
  if (typeof html !== "string") return null;
  const cssRules = [];
  if (OPTS.HideMyBanner) {
    // 保留「我的套餐」+「家庭/副卡/合约/云盘」并铺满整行，精准隐藏底部「装宽带」横幅与右侧「套餐升级」
    cssRules.push(
      "#myPackage .screenTypeDiv,#myPackage .new12-box>:not(.box-left){display:none!important}",
      "#myPackage .new12-box .box-left{max-width:100%!important;width:100%!important;flex:1!important}",
      "#myPackage .detail-box .detail-top-box{width:100%!important;margin-right:0!important}"
    );
  }

  const jsFlags = JSON.stringify({
    hideDevice: OPTS.HideMyDevice,
    hideGrid: OPTS.HideMyGrid,
  });

  // 监听 .mypage 动态挂载，隐藏自带内置兜底的「我的设备」、可选 10 图标推广格，以及「我的订单」右上角「流量套餐/领话费」链接
  const script =
    "<script>(function(){" +
    "var cfg=" + jsFlags + ";" +
    "function sweep(){" +
    "var root=document.querySelector('.mypage');if(!root)return;" +
    "var kids=root.children;" +
    "for(var i=0;i<kids.length;i++){" +
    "var el=kids[i];if(!el||el.id==='myPackage')continue;" +
    "var txt=(el.innerText||'');" +
    "if(cfg.hideDevice&&(txt.indexOf('我的设备')!==-1||txt.indexOf('换机享补贴')!==-1)){" +
    "el.style.setProperty('display','none','important');continue;" +
    "}" +
    "if(cfg.hideGrid&&(txt.indexOf('享数码好物')!==-1||txt.indexOf('1元1GB')!==-1||txt.indexOf('积分兑好物')!==-1)){" +
    "el.style.setProperty('display','none','important');continue;" +
    "}" +
    "if(txt.indexOf('我的订单')!==-1){" +
    "var nodes=el.querySelectorAll('div,span,a,p');" +
    "for(var j=0;j<nodes.length;j++){" +
    "var t=(nodes[j].textContent||'').replace(/\\s+/g,'');" +
    "if((t==='流量套餐'||t==='领话费'||t==='流量套餐>'||t==='领话费>')&&nodes[j].children.length<=2){" +
    "nodes[j].style.setProperty('display','none','important');" +
    "}" +
    "}" +
    "}" +
    "}" +
    "}" +
    "var obs=new MutationObserver(sweep);" +
    "function boot(){sweep();obs.observe(document.documentElement,{childList:true,subtree:true});}" +
    "if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',boot);}else{boot();}" +
    "setTimeout(sweep,300);setTimeout(sweep,1000);" +
    "})();</script>";

  const style = cssRules.length ? '<style id="unicom-pure-my">' + cssRules.join("") + "</style>" : "";
  return injectIntoHead(html, style + script);
}

function cleanAccountListData(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  if (isPlainObj(obj.adv) && isPlainObj(obj.adv.startup_adv)) {
    if (Array.isArray(obj.adv.startup_adv.advCntList) && obj.adv.startup_adv.advCntList.length > 0) {
      obj.adv.startup_adv.advCntList = [];
      changed = true;
    }
    if (obj.adv.startup_adv.qkActId) {
      obj.adv.startup_adv.qkActId = "";
      changed = true;
    }
  }
  return changed;
}

function cleanClientConfig(obj) {
  if (!isPlainObj(obj) || typeof obj.DTO !== "string") return false;
  const dto = safeParse(obj.DTO);
  if (!isPlainObj(dto)) return false;
  dto.tencentAdvertFlag = "0";
  dto.adMaxTime = "0";
  dto.homePopUpUrl = "";
  dto.dailyLotteryIsShow = "0";
  dto.woKouLingOpen = "0";
  dto.logupload = "0";
  dto.clientClickLogUpload = "0";
  dto.isOpenClickCount = "0";
  if (OPTS.HideBottomTabs) {
    dto.marketHide = "1";
    dto.caiFuHide = "1";
  }
  obj.DTO = JSON.stringify(dto);
  return true;
}

function cleanQueryIndexCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  obj.cacheTime = "0";
  d.h5CDNCacheTime = 1;
  d.kaiPingShowFlag = "0";
  d.blackBarOpenFlag = false;
  d.blackBarUrl = "";
  d.badgeText = "";
  d.esimPadSwitchFlag = "0";
  d.esimIphoneTitle = "";
  d.esimIphoneJumpUrl = "";
  d.esimPadTitle = "";
  d.esimPadJumpUrl = "";
  d.satisfiedSwitch = "0";
  d.userGuidSwitch = "0";
  d.guidPageOpenFlag = false;
  if (OPTS.HideNearbyTab) {
    d.indexHeadTabOpenFlag = false;
    if (isPlainObj(d.indexHeadTab)) {
      d.indexHeadTab.img = "";
      if (Array.isArray(d.indexHeadTab.tabCfgArray)) {
        d.indexHeadTab.tabCfgArray = d.indexHeadTab.tabCfgArray.filter(
          (t) => isPlainObj(t) && t.title === "首页"
        );
      }
    }
  }
  if (OPTS.HideHomeTabs) {
    d.indexSelectedTabOpenFlag = false;
    if (isPlainObj(d.indexSelectedTab)) {
      d.indexSelectedTab.tabCfgArray = [];
    }
  }
  if (OPTS.HideMyDevice) {
    d.myDeviceSwitchFlag = "0";
    d.myDeviceProgramUrls = "";
  }
  return true;
}

function cleanFuInter(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  if (isPlainObj(obj["HomeFusion.backGroundQuery"])) {
    obj["HomeFusion.backGroundQuery"].result = [];
    changed = true;
  }
  if (isPlainObj(obj["HomeFusion.fuchuangAdv_A8"])) {
    obj["HomeFusion.fuchuangAdv_A8"].advCntList = [];
    changed = true;
  }
  if (OPTS.HideBottomTabs && isPlainObj(obj["HomeFusion.bottomLabel"])) {
    obj["HomeFusion.bottomLabel"].bottomMallKey = {};
    obj["HomeFusion.bottomLabel"].bottomWealthKey = {};
    changed = true;
  }
  return changed;
}

function cleanNineQueryCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  obj.cacheTime = "0";
  if (d.signImg || d.signedImg || d.signUrl || d.pageListItem) {
    d.signImg = "";
    d.signedImg = "";
    d.signUrl = "";
    d.pageListItem = null;
    changed = true;
  }
  return changed;
}

function cleanHomePopUp() {
  return { status: "9999", msg: "弹窗返回空", data: null };
}

function cleanActivityPop() {
  return { code: "0201", desc: "弹窗总次数已达上限" };
}

function cleanTopAdGet(obj) {
  if (!isPlainObj(obj)) return false;
  if (Array.isArray(obj.data) && obj.data.length > 0) {
    obj.data = [];
    return true;
  }
  return false;
}

function cleanSearchScrollWord(obj) {
  if (!isPlainObj(obj)) return false;
  let changed = false;
  Object.keys(obj).forEach((k) => {
    if (Array.isArray(obj[k]) && obj[k].length > 0) {
      obj[k] = [];
      changed = true;
    }
  });
  return changed;
}

function cleanQuery517Active(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.carouselFlag = false;
  d.fallbackShowFlag = false;
  d.homeShowFlag = false;
  d.myShowFlag = false;
  d.searchShowFlag = false;
  d.central = [];
  d.top = [];
  return true;
}

function cleanExclusiveOffers(obj) {
  if (!isPlainObj(obj)) return false;
  obj.cacheTime = "0";
  obj.respCode = "9999";
  obj.respMessage = "";
  obj.data = null;
  return true;
}

function cleanQueryOMO(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.cacheTime = "0";
  const d = obj.data;
  d.omoOpenFlag = "0";
  d.omoStarRateOpenFlag = false;
  d.useNewGoodsFlag = false;
  d.queryOMOHotRecommendDataFlag = false;
  d.deviceBlackShowFlag = false;
  d.listOMOInfo = [];
  return true;
}

function cleanIndexWaterfall(obj) {
  if (!isPlainObj(obj)) return false;
  obj.cacheTime = "0";
  obj.respCode = "9999";
  obj.respMessage = "";
  obj.data = null;
  return true;
}

function cleanServiceReminder(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  const isRealUsageNotice = d.messageType === "2" && Boolean(d.flowNum);
  if (OPTS.HideReminder || !isRealUsageNotice) {
    obj.data = null;
    return true;
  }
  return false;
}

function cleanSmartService(obj) {
  if (!isPlainObj(obj)) return false;
  if (isPlainObj(obj.data) && Object.keys(obj.data).length > 0) {
    obj.data = {};
    return true;
  }
  return false;
}

function cleanServiceMarketingBits(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.hiddenTop = true;
  d.hiddenBottom = true;
  d.topList = [];
  d.bottomList = [];
  return true;
}

function cleanMyUnicomDate(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  ["tagTitle", "tagLinkUrl", "tagMaterialId", "tagQkActId"].forEach((k) => {
    if (d[k]) {
      d[k] = "";
      changed = true;
    }
  });
  return changed;
}

function cleanMyNewUserInfo(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  // 保持 code:"0000" 与 userInfoData 完整，确保「我的套餐/家庭/副卡/合约/云盘」实时更新；
  // 底部「装宽带」横幅与右侧「套餐升级」已由 myinfo12/index.html 注入 CSS 精准隐藏（绕开客户端兜底逻辑）
  const d = obj.data;
  let changed = false;
  if (isPlainObj(d.userInfoData) && d.userInfoData.trafficVo) {
    d.userInfoData.trafficVo = null;
    changed = true;
  }
  return changed;
}

function cleanPrecisionKeyAndActivity(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  if (Array.isArray(obj.data.goods) && obj.data.goods.length > 0) {
    obj.data.goods = [];
    return true;
  }
  return false;
}

function cleanMyPoints(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.goodsList = [];
  d.myPointsRedShowFlag = false;
  if (OPTS.HideMyPoints) {
    d.myPointsShowFlag = false;
  }
  return true;
}

function cleanAggregateFloorConfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.isCarousel = 0;
  d.aggregateFloorMore = null;
  if (isPlainObj(d.myOrder)) {
    d.myOrder.redDotSwitch = false;
    d.myOrder.cornerMarkData = {};
  }
  ["myPacks", "shoppingCart", "couponCollectionCenter", "browsingHistory"].forEach((k) => {
    if (isPlainObj(d[k])) {
      d[k].configFlag = false;
      d[k].dataFlag = false;
      d[k].redDotSwitch = false;
      d[k].cornerMarkData = {};
    }
  });
  return true;
}

function cleanMyDeviceInfo(obj) {
  if (!OPTS.HideMyDevice) return false;
  if (!isPlainObj(obj)) return false;
  obj.code = "9999";
  obj.data = null;
  return true;
}

function cleanMyColorfulRingtone(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.showFlag = false;
  obj.data.goodsList = [];
  return true;
}

function cleanMyRecommend(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.myRecommendShowFlag = false;
  obj.data.pageList = [];
  return true;
}

function cleanCopywritingAd(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.pageList = [];
  return true;
}

function cleanMyWallet(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.redDataSize = 0;
  if (OPTS.HideMyWallet) {
    d.payShowFlag = false;
  } else if (isPlainObj(d.thirdPlace) && /借钱|贷款|金融/.test(d.thirdPlace.title || "")) {
    d.thirdPlace = null;
  }
  return true;
}

(function main() {
  const url = ($request && $request.url) || "";
  const body = ($response && $response.body) || "";
  if (!url || !body) return $done({});

  // HTML 页面级净化（绕开 Vue 客户端写死兜底卡片）
  if (/^https:\/\/img\.client\.10010\.com\/homejingxuan12\/index\.html(\?|$)/.test(url)) {
    const out = cleanHomeJingxuanHtml(body);
    if (out) {
      return $done({ headers: buildNoCacheHeaders($response.headers), body: out });
    }
    return $done({});
  }
  if (/^https:\/\/img\.client\.10010\.com\/myinfo12\/index\.html(\?|$)/.test(url)) {
    const out = cleanMyInfoHtml(body);
    if (out) {
      return $done({ headers: buildNoCacheHeaders($response.headers), body: out });
    }
    return $done({});
  }

  if (/\/mobileService\/activity\/homePopUpActivityNew\.htm(\?|$)/.test(url)) {
    return $done({ body: JSON.stringify(cleanHomePopUp()) });
  }
  if (/\/activityRecharge2026\/pop\/queryPopInfo(\?|$)/.test(url)) {
    return $done({ body: JSON.stringify(cleanActivityPop()) });
  }

  const obj = safeParse(body);
  if (!obj) return $done({});

  let modified = false;
  if (/\/mobileService\/customer\/accountListData\.htm(\?|$)/.test(url)) {
    modified = cleanAccountListData(obj);
  } else if (/\/mobileService\/customer\/getclientconfig\.htm(\?|$)/.test(url)) {
    modified = cleanClientConfig(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexCfig\//.test(url)) {
    modified = cleanQueryIndexCfig(obj);
  } else if (/\/clientIndex\/homefusion\/fuInter(\?|$)/.test(url)) {
    modified = cleanFuInter(obj);
  } else if (/\/mobileserviceNine\/api\/v1\/index\/queryCfig(\?|$)/.test(url)) {
    modified = cleanNineQueryCfig(obj);
  } else if (/\/getDataFromService\?.*methodType=topAdGet/.test(url)) {
    modified = cleanTopAdGet(obj);
  } else if (/\/search_service\/search\/searchScrollWord(\?|$)/.test(url)) {
    modified = cleanSearchScrollWord(obj);
  } else if (/\/clientIndex\/v1\/api\/query517Active(\?|$)/.test(url)) {
    modified = cleanQuery517Active(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexExclusiveOffers\//.test(url)) {
    modified = cleanExclusiveOffers(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryOMO\//.test(url)) {
    modified = cleanQueryOMO(obj);
  } else if (/\/clientIndex\/api\/v1\/index\/queryIndexWaterfall\//.test(url)) {
    modified = cleanIndexWaterfall(obj);
  } else if (/\/clientIndex\/v1\/api\/serviceReminder(\?|$)/.test(url)) {
    modified = cleanServiceReminder(obj);
  } else if (/\/mobileserviceimportant\/customer\/querySmartServicekhd\.htm(\?|$)/.test(url)) {
    modified = cleanSmartService(obj);
  } else if (/\/mobileserviceNine\/api\/v1\/homeService\/getServiceHomeMarketingBits(\?|$)/.test(url)) {
    modified = cleanServiceMarketingBits(obj);
  } else if (/\/clientMyPage\/v1\/api\/getMyUnicomDate(\?|$)/.test(url)) {
    modified = cleanMyUnicomDate(obj);
  } else if (/\/clientMyPage\/v1\/api\/newUserInfo(\?|$)/.test(url)) {
    modified = cleanMyNewUserInfo(obj);
  } else if (/\/clientMyPage\/v1\/api\/precisionKeyAndActivity(\?|$)/.test(url)) {
    modified = cleanPrecisionKeyAndActivity(obj);
  } else if (/\/clientMyPage\/v1\/api\/myPoints(\?|$)/.test(url)) {
    modified = cleanMyPoints(obj);
  } else if (/\/clientMyPage\/v1\/api\/aggregateFloorConfig(\?|$)/.test(url)) {
    modified = cleanAggregateFloorConfig(obj);
  } else if (/\/clientMyPage\/v1\/api\/getDeviceInfo(\?|$)/.test(url)) {
    modified = cleanMyDeviceInfo(obj);
  } else if (/\/clientMyPage\/v1\/api\/myColorfulRingtone(\?|$)/.test(url)) {
    modified = cleanMyColorfulRingtone(obj);
  } else if (/\/clientMyPage\/v1\/api\/myRecommend(\?|$)/.test(url)) {
    modified = cleanMyRecommend(obj);
  } else if (/\/clientMyPage\/v1\/api\/copywritingAdvertisement(\?|$)/.test(url)) {
    modified = cleanCopywritingAd(obj);
  } else if (/\/clientMyPage\/v1\/api\/myWallet(\?|$)/.test(url)) {
    modified = cleanMyWallet(obj);
  }

  if (modified) {
    return $done({ body: JSON.stringify(obj) });
  }
  return $done({});
})();
