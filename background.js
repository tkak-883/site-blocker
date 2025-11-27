// ストレージからルールを取得
async function getRules() {
  const result = await chrome.storage.local.get(['blockRules', 'allowRules']);
  return {
    blockRules: result.blockRules || [],
    allowRules: result.allowRules || []
  };
}

// URLがルールにマッチするかチェック
function matchesRule(url, rule) {
  try {
    const urlObj = new URL(url);
    const ruleObj = new URL(rule);
    
    // プロトコルとホストが一致するか確認
    if (urlObj.protocol !== ruleObj.protocol || urlObj.hostname !== ruleObj.hostname) {
      return false;
    }
    
    // パスのマッチング
    const rulePath = ruleObj.pathname;
    const urlPath = urlObj.pathname;
    
    // ワイルドカード対応
    if (rulePath.endsWith('*')) {
      const baseRulePath = rulePath.slice(0, -1);
      return urlPath.startsWith(baseRulePath);
    }
    
    return urlPath === rulePath || urlPath.startsWith(rulePath + '/');
  } catch (e) {
    return false;
  }
}

// URLがブロック対象かチェック
async function shouldBlockUrl(url) {
  const { blockRules, allowRules } = await getRules();
  
  // まず許可リストをチェック（優先度高）
  for (const rule of allowRules) {
    if (matchesRule(url, rule)) {
      return false; // 許可されている
    }
  }
  
  // 次にブロックリストをチェック
  for (const rule of blockRules) {
    if (matchesRule(url, rule)) {
      return true; // ブロック対象
    }
  }
  
  return false; // デフォルトは許可
}

// タブの更新を監視
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    const shouldBlock = await shouldBlockUrl(changeInfo.url);
    
    if (shouldBlock) {
      // ブロックページにリダイレクト
      chrome.tabs.update(tabId, {
        url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(changeInfo.url)
      });
    }
  }
});

// 新しいタブの作成を監視
chrome.tabs.onCreated.addListener(async (tab) => {
  if (tab.url && tab.url !== 'chrome://newtab/' && tab.url !== '') {
    const shouldBlock = await shouldBlockUrl(tab.url);
    
    if (shouldBlock) {
      chrome.tabs.update(tab.id, {
        url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(tab.url)
      });
    }
  }
});

// ナビゲーション前にチェック
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  if (details.frameId === 0) { // メインフレームのみ
    const shouldBlock = await shouldBlockUrl(details.url);
    
    if (shouldBlock) {
      chrome.tabs.update(details.tabId, {
        url: chrome.runtime.getURL('blocked.html') + '?url=' + encodeURIComponent(details.url)
      });
    }
  }
});

// 初期化
chrome.runtime.onInstalled.addListener(() => {
  console.log('Site Blocker installed');
});
