// ルールを読み込んで表示
async function loadRules() {
  const result = await chrome.storage.local.get(['blockRules', 'allowRules']);
  const blockRules = result.blockRules || [];
  const allowRules = result.allowRules || [];
  
  displayRules('blockList', blockRules, 'block');
  displayRules('allowList', allowRules, 'allow');
}

// ルールを画面に表示
function displayRules(listId, rules, type) {
  const list = document.getElementById(listId);
  list.innerHTML = '';
  
  rules.forEach((rule, index) => {
    const li = document.createElement('li');
    
    const urlSpan = document.createElement('span');
    urlSpan.className = 'rule-url';
    urlSpan.textContent = rule;
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-btn';
    removeBtn.textContent = '削除';
    removeBtn.addEventListener('click', () => removeRule(index, type));
    
    li.appendChild(urlSpan);
    li.appendChild(removeBtn);
    list.appendChild(li);
  });
}

// ルールを追加
async function addRule(url, type) {
  if (!url.trim()) {
    alert('URLを入力してください');
    return;
  }
  
  // URLの検証
  try {
    new URL(url.replace('*', '')); // ワイルドカードを一時的に削除して検証
  } catch (e) {
    alert('有効なURLを入力してください（例: https://example.com/*）');
    return;
  }
  
  const storageKey = type === 'block' ? 'blockRules' : 'allowRules';
  const result = await chrome.storage.local.get([storageKey]);
  const rules = result[storageKey] || [];
  
  if (rules.includes(url)) {
    alert('このルールは既に追加されています');
    return;
  }
  
  rules.push(url);
  await chrome.storage.local.set({ [storageKey]: rules });
  await loadRules();
  
  // 入力欄をクリア
  document.getElementById(type === 'block' ? 'blockInput' : 'allowInput').value = '';
}

// ルールを削除
async function removeRule(index, type) {
  const storageKey = type === 'block' ? 'blockRules' : 'allowRules';
  const result = await chrome.storage.local.get([storageKey]);
  const rules = result[storageKey] || [];
  
  rules.splice(index, 1);
  await chrome.storage.local.set({ [storageKey]: rules });
  await loadRules();
}

// イベントリスナーの設定
document.getElementById('addBlock').addEventListener('click', () => {
  const url = document.getElementById('blockInput').value;
  addRule(url, 'block');
});

document.getElementById('addAllow').addEventListener('click', () => {
  const url = document.getElementById('allowInput').value;
  addRule(url, 'allow');
});

// Enterキーで追加
document.getElementById('blockInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const url = document.getElementById('blockInput').value;
    addRule(url, 'block');
  }
});

document.getElementById('allowInput').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const url = document.getElementById('allowInput').value;
    addRule(url, 'allow');
  }
});

// ページ読み込み時にルールを表示
loadRules();
