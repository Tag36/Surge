/*
 * 中国联通 App 净化脚本 (Surge)
 * 适用版本：中国联通 iOS 13.x（基于实机抓包精准适配）
 * 功能：去除开屏广告、首页弹窗/悬浮窗/大促轮播/专属优惠/OMO卡片/底部瀑布流/热搜词、服务页营销位、「我的」页各类推销卡片与红点
 */

const SCRIPT_NAME = "Unicom-Ad-Clean";

function parseArgs(raw) {
  const opts = {
    HideHomeTabs: true,
    HideMyWallet: true,
    HideMyDevice: true,
    HideMyPoints: false,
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
  obj.DTO = JSON.stringify(dto);
  return true;
}

function cleanQueryIndexCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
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
  if (OPTS.HideHomeTabs) {
    d.indexSelectedTabOpenFlag = false;
    if (isPlainObj(d.indexSelectedTab)) {
      d.indexSelectedTab.tabCfgArray = [];
    }
  }
  if (OPTS.HideMyDevice) {
    d.myDeviceSwitchFlag = "0";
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
  return changed;
}

function cleanNineQueryCfig(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  let changed = false;
  // 顶栏伪装成签到图标的副卡/营销 GIF 动图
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
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.left = [];
  d.right = [];
  d.largeMarket = [];
  d.title = "";
  d.titleRed = "";
  d.viceTitle = "";
  return true;
}

function cleanQueryOMO(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  obj.data.listOMOInfo = [];
  obj.data.deviceBlackShowFlag = false;
  return true;
}

function cleanIndexWaterfall(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  if (isPlainObj(obj.data.liuCeDto)) {
    obj.data.liuCeDto.pageList = [];
    obj.data.liuCeDto.totalPages = "0";
    return true;
  }
  return false;
}

function cleanServiceReminder(obj) {
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  // messageType === "2" 且带 flowNum 属于真实流量余量提醒；其余（如 messageType === "1" 副卡/套餐推销）直接清除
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
  const d = obj.data;
  let changed = false;
  if (Array.isArray(d.cardDatas) && d.cardDatas.length > 0) {
    d.cardDatas = [];
    changed = true;
  }
  if (d.myPackagePackageZone) {
    d.myPackagePackageZone = null;
    changed = true;
  }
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
  if (!isPlainObj(obj) || !isPlainObj(obj.data)) return false;
  const d = obj.data;
  d.rightData = [];
  d.showRedDotFlag = 0;
  if (isPlainObj(d.leftData)) {
    d.leftData.deviceMarketShow = false;
    d.leftData.moreRedDotTitle = "";
  }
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
    // 保留钱包时仍然去掉「借钱」推广
    d.thirdPlace = null;
  }
  return true;
}

(function main() {
  const url = ($request && $request.url) || "";
  const body = ($response && $response.body) || "";
  if (!url || !body) return $done({});

  // 1. 直接返回干净空结果的弹窗接口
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
