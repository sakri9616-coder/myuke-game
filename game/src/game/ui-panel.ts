/* ---------- 再設計 B13: S1 インライン確認（ux-r3 §4.1／designer-r3 §1.2・§1.5） ----------
   window.confirm は廃止し、カード全体がその場で確認モード（卒業証書／時代の記録）に切り替わる。
   「実行する」で従来の実行関数を呼び、同時にメニューを閉じて帯の儀式（S3）へ渡す */
let prestigeConfirm = false, holdingsConfirm = false;
let subsFoundOpen = false;
function toggleSubsFound(){ subsFoundOpen = !subsFoundOpen; renderPanel(); }
function prestigeAsk(){ prestigeConfirm = true; renderPanel(); }
function prestigeCancel(){ prestigeConfirm = false; renderPanel(); }
function prestigeGo(){
  prestigeConfirm = false;
  doPrestige();
  const b = document.getElementById("btn-to-overlay"); if(b) b.click();
}
function holdingsAsk(){ holdingsConfirm = true; renderPanel(); }
function holdingsCancel(){ holdingsConfirm = false; renderPanel(); }
function holdingsGo(){
  holdingsConfirm = false;
  doHoldings();
  const b = document.getElementById("btn-to-overlay"); if(b) b.click();
}
function prestigeCertHTML(pv, pb, knowAdd){
  const execId = resolvedExecPickId();
  const execCat = execId !== null && execId !== undefined ? (S.staff || []).find(x => x.id === execId) : null;
  const pts = pb.ptsSize + pb.ptsEra;
  let h = "<div class='item cert' style='margin-top:12px'>" +
    "<div class='cert-title'>卒業証書</div>" +
    "<div class='ds' style='margin-top:5px;text-align:center'>『" + rankName(S.maxStudioLv || S.studioLv) + "』のこの会社は、立派に売却されました。</div>" +
    "<div style='margin-top:7px;border-top:1px solid var(--line);padding-top:6px'><div class='ds' style='text-align:center'>——受け取るもの——</div>" +
    "<div class='statgrid'>" +
    statBlock("⭐ 星屑", "+" + fmt(pv.gain), "") +
    statBlock("🎖 売却実績", "+" + pts, eraExitPts() + " → " + (eraExitPts() + pts) + " / " + HOLD_EXITS) +
    (knowAdd > 0 ? statBlock("📚 知見", "+" + fmtDec(knowAdd, 1), "") : "") +
    statBlock("⚡ 生産倍率", "×" + fmtDec(pv.nextMult, 2), "いま ×" + fmtDec(pv.curMult, 2)) +
    "</div></div>" +
    "<div class='ds' style='margin-top:5px'>役員として残る猫：" + (execCat ? "<b>" + esc(execCat.name) + "</b>（次の会社でも、入口で待っています）" : "なし") + "</div>" +
    "<div class='ds'>新しい会社は、まっさらな状態から始まります。</div>" +
    "<div class='ds'>星屑ショップの永続特典は、売却しても消えません。</div>" +
    "<div class='note' style='margin-top:5px'>（手放すもの：" + pv.resets.join("・") + "。記録と功績は残ります。）</div>" +
    /* A3（2026-11-02 みゅー作画）: 卒業証書には肉球の朱印を押す */
    (hasSprite("a3_exit_seal") ? "<img src='" + spriteURL("a3_exit_seal") + "' alt='' style='float:right;width:46px;height:46px;image-rendering:pixelated;margin:0 2px 2px 8px'>" : "") +
    "<div style='margin-top:8px;display:flex;gap:6px;justify-content:center'>" +
    "<button class='primary' onclick='prestigeGo()'>売却して、卒業する</button>" +
    "<button onclick='prestigeCancel()'>もう少し育てる</button></div></div>";
  return h;
}
function holdingsCertHTML(hp){
  const eraExits = (S.prestiges || 0) - (S.eraStartPrestiges || 0);
  const nameDefs = { rank6: COMPANY_RANKS[COMPANY_RANKS.length - 1], line: INCOME_SRCS.line || "ライン", subs: "子会社", catalog: "作品棚", sales: "営業", legacy: "レガシー技術" };
  let renameNote = "";
  for(const k of Object.keys(nameDefs)){
    const steps = SPACE_NAMES[k] || [];
    for(const st of steps) if(!S.stamps[st[0]] && (S.holdings || 0) + 1 >= parseInt(st[0].replace("holdings", ""), 10)) renameNote = "時代が進み、一部の呼び名が変わります。";
  }
  let h = "<div class='cert-title'>時代の記録</div>" +
    "<div class='ds' style='margin-top:5px;text-align:center'>『" + eraName() + "』は、EXIT " + eraExits + " 回、星屑 " + fmt(S.eraDust || 0) + " 個の時代でした。</div>" +
    "<div style='margin-top:7px;border-top:1px solid var(--line);padding-top:6px'><div class='ds'>——この時代で収めるもの——</div>" +
    "<div class='ds'>星屑と星屑の特典／応援の蓄え／コイン・スタッフ・研究・部署・子会社（時代の記録に収められます）</div></div>" +
    "<div style='margin-top:7px;border-top:1px solid var(--line);padding-top:6px'><div class='ds' style='text-align:center'>——新しい時代に受け取るもの——</div>" +
    "<div class='statgrid'>" +
    statBlock("🌌 星団", "+" + fmt(hp.gain), "時代の累計星屑から換算") +
    statBlock("⭐ 星屑倍率の土台", "×" + fmt(hp.baseNext), "いま ×" + fmt(hp.baseNow)) +
    "</div>" +
    "<div class='ds' style='text-align:center'>🌌 レガシー技術への道が開きます</div>" +
    (renameNote ? "<div class='ds'>" + renameNote + "</div>" : "") + "</div>" +
    /* A3（2026-11-02 みゅー作画）: 時代の記録には金の肉球印を押す */
    (hasSprite("a3_holdings_seal") ? "<img src='" + spriteURL("a3_holdings_seal") + "' alt='' style='float:right;width:46px;height:46px;image-rendering:pixelated;margin:2px 2px 2px 8px'>" : "") +
    "<div style='margin-top:8px;display:flex;gap:6px;justify-content:center'>" +
    "<button class='primary' onclick='holdingsGo()'>時代を終わらせ、次へ進む</button>" +
    "<button onclick='holdingsCancel()'>この時代を、もう少し生きる</button></div>";
  return "<div class='cert'>" + h + "</div>";
}
/* 時代の記録ビューア: EXIT の履歴（C8 の exitHistory）は時代をまたいで残り、ここでいつでも見られる */
function eraRecordsHTML(){
  const hist = (S.exitHistory || []).slice(-6).reverse();
  if(!hist.length) return "";
  let h = "<div style='margin-top:8px;border-top:1px solid var(--line);padding-top:6px'><div class='ds'>📜 売却の記録（時代をまたいで残ります）</div>";
  for(const r of hist){
    const d = new Date(r.t);
    h += "<div class='ds'>" + (d.getMonth() + 1) + "/" + d.getDate() + " 星屑 +" + r.gain + "（実績 +" + r.pts + " ・ " + Math.floor(r.secs / 60) + "分" + (r.secs % 60) + "秒 ・ ピーク " + fmt(r.peak) + "）</div>";
  }
  return h + "<div class='note'>前の時代の記録はいつでも見られます。</div></div>";
}

/* ---------- Sprint 3: ライン信号機とボトルネックの1クリック対策 ----------
   ランプの意味: 緑=流れている / 黄=素材待ち（飢え）または溜まり気味 /
   赤=止まっている（バグ詰まり・在庫飽和で下流が捌けない）。
   第2ラインはテスト/ビルド/出荷の処理能力を第1ラインと共有するので、
   ランプとバーは両ライン合算の流れ・在庫で判定する（仕掛品表示も合算）。 */
function bottleneckStage(){
  const prod = productionRate();
  const stages = [
    { id:"test", name:"テスト", rate: testRate() * bugFactor() },
    { id:"build", name:"ビルド", rate: buildRate() },
    { id:"ship", name:"出荷", rate: shipRate() }
  ];
  let worst = stages[0];
  for(const s of stages) if(s.rate < worst.rate) worst = s;
  return { prod, worst, isBn: worst.rate < prod };
}
function bottleneckInfo(){
  const b = bottleneckStage();
  return { prod: b.prod, worst: { name: b.worst.name, rate: b.worst.rate }, isBn: b.isBn };
}
/* Sprint 4: 企画ランプの進み具合は「次の着工に必要なアイデア」基準 (C2-P2-2)。
   /10 固定だと序盤は常時満タン・終盤は常時空っぽで嘘になっていた */
function planFrac(){
  const cost = (S.project && S.project.planning) ? (S.project.ideaCost || 0)
    : (IDEA_COST[S.project ? S.project.size : "S"] || 0);
  if(cost <= 0) return 1;
  return Math.min(1, S.ideas / cost);
}
function stageStatus(){
  const bugF = bugFactor();
  /* 工場フロア（工業拡張・試作）: レートはフロアの配置倍率込みで見る（標準では ×1） */
  const inflow = productionRate() * floorCapMult("code");
  const tEff = testRate() * bugF * floorCapMult("test"), bR = buildRate() * floorCapMult("build"), sR = shipRate() * floorCapMult("ship");
  const wCode = S.wip.code, wTested = S.wip.tested, wBuilt = S.wip.built;
  /* バーの容量 = 下流が約2分で捌ける量（最低60DP）。満杯=飽和の目安 */
  const capCode = Math.max(60, tEff * 2), capTested = Math.max(60, bR * 2), capBuilt = Math.max(60, sR * 2);
  const planning = !!(S.project && S.project.planning);
  let codeLamp = "green";
  if(wCode >= capCode && tEff < inflow) codeLamp = "red";
  else if(inflow <= 0.01) codeLamp = "yellow";
  let testLamp = "green";
  if(S.bugStock > 8 && bugF <= 0.85) testLamp = "red";
  else if(wCode <= 0.01) testLamp = "yellow";
  else if(wTested >= capTested && bR < tEff) testLamp = "yellow";
  let buildLamp = "green";
  if(wBuilt >= capBuilt && sR < bR * 0.6) buildLamp = "red";
  else if(wTested <= 0.01 || (wBuilt >= capBuilt && sR < bR)) buildLamp = "yellow";
  let shipLamp = "green";
  if(wBuilt <= 0.01 || (S.project && S.project.planning)) shipLamp = "yellow";
  /* 工場フロアで止められた工程（マシンなし・切り離し）は赤で示す */
  if(floorCapMult("code") === 0) codeLamp = "red";
  if(floorCapMult("test") === 0) testLamp = "red";
  if(floorCapMult("build") === 0) buildLamp = "red";
  if(floorCapMult("ship") === 0) shipLamp = "red";
  return [
    { id:"plan",  name:"企画",   lamp: planning ? "yellow" : "green", frac: planFrac() },
    { id:"code",  name:"実装",   lamp: codeLamp,  frac: Math.min(1, wCode / capCode) },
    { id:"test",  name:"テスト", lamp: testLamp,  frac: Math.min(1, wTested / capTested) },
    { id:"build", name:"ビルド", lamp: buildLamp, frac: Math.min(1, wBuilt / capBuilt) },
    { id:"ship",  name:"出荷",   lamp: shipLamp,  frac: S.project ? Math.min(1, S.projectDP / S.project.totalDP) : 0 }
  ];
}
/* いま一番の詰まり（チップ表示用）。なければ null */
function currentBottleneck(){
  if(S.bugStock > 8 && bugFactor() <= 0.85)
    return { stage:"test", reason:"bug",
      text: "テストがバグで詰まり中（バグ在庫 " + fmt(S.bugStock) + "匹）" };
  const b = bottleneckStage();
  if(b.isBn){
    return { stage: b.worst.id, reason:"rate",
      text: b.worst.name + "がボトルネック（" + Math.floor(b.worst.rate) + " DP/分）" };
  }
  return null;
}
/* 詰まり → 直し方（開くタブと、光らせる購入行 data-fix）の解決 */
function bottleneckFix(){
  const bn = currentBottleneck();
  if(!bn) return null;
  const upFree = id => { const d = UPGRADE_DEFS.find(u => u.id === id); return d && ((S.upgrades[id] || 0) < d.max || !!d.oc); };   /* oc の設備は上限の先も対策になる */
  if(bn.stage === "test"){
    if(upFree("tester")) return { tab:"factory", fix:"up:tester" };
    return { tab:"staff", fix:"hire:test" };
  }
  if(bn.stage === "build"){
    if(upFree("ci")) return { tab:"factory", fix:"up:ci" };
    return { tab:"staff", fix:"hire:prog" };
  }
  if(bn.stage === "ship"){
    if(upFree("pack")) return { tab:"factory", fix:"up:pack" };
    if(upFree("bot")) return { tab:"factory", fix:"up:bot" };
    return { tab:"staff", fix:"hire:carry" };
  }
  return { tab:"factory", fix:null };
}
function switchTab(id){
  if(layoutLive){ openTab(id); return; }
  currentTab = id;
  tutVisitTab(id);   /* チュートリアル: 🆕 は初回訪問で消える (viewer ではコマンド化される) */
  renderPanel();
  paintTabs();
}
/* タブの見た目を状態から塗り直す: 現在タブの "on" + ロック中の
   シルエット (locked クラス + 🔒 ピン)。renderPanel の末尾からも呼ばれる */
function paintTabs(){
  try{
    for(const x of allTabButtons()){
      const id = (x as HTMLElement).dataset && (x as HTMLElement).dataset.tab;
      const locked = tutTabLocked(id);
      if(id === "industry") (x as HTMLElement).style.display = industryUnlocked() ? "" : "none";   /* 工業タブは初 EXIT 後に出現 (意図 #10) */
      if((x as HTMLElement).dataset.kind === "act") continue;   /* アイコン列は layoutPaintActivity が塗る */
      /* タブ列の "on" はそのグループの表のタブ (グループごとに1枚ずつ) */
      let on = id === currentTab;
      if(layoutLive){ const g = groupOfTab(id); on = !!g && g.active === id; }
      x.className = (on ? "on" : "") + (locked ? " locked" : "");
      x.setAttribute("aria-selected", on ? "true" : "false");
      let lk = null;
      for(const c of x.children) if(c.className === "tab-lockic") lk = c;
      if(locked && !lk){
        lk = document.createElement("span"); lk.className = "tab-lockic"; lk.textContent = "🔒";
        x.appendChild(lk);
      }
      if(lk) lk.style.display = locked ? "" : "none";
      /* 工業タブの 🆕 (解放セレモニー、初回表示まで) */
      if(id === "industry"){
        let nw = null;
        for(const c of x.children) if(c.className === "tab-newic") nw = c;
        const showNew = industryUnlocked() && !(S.indHints && S.indHints.seenTab);
        if(showNew && !nw){
          nw = document.createElement("span"); nw.className = "tab-newic"; nw.textContent = "🆕";
          x.appendChild(nw);
        }
        if(nw) nw.style.display = showNew ? "" : "none";
      }
    }
    if(layoutLive) layoutPaintActivity();
  }catch(e){}
}
function gotoBottleneckFix(){
  const fix = bottleneckFix();
  if(!fix){ switchTab("factory"); return; }
  switchTab(fix.tab);
  if(!fix.fix) return;
  try{
    let el = document.querySelector(".panel [data-fix='" + fix.fix + "']");
    /* IA コンパクト化: 対策の購入行が閉じた折りたたみの中にある場合は先に開く
       （折りたたみは見た目だけの畳み込みで、機能を塞がないための連動） */
    if(el && el.closest){
      const fd = el.closest("[data-fold]");
      if(fd && fd.classList && fd.classList.contains("closed")){
        panelFold[fd.getAttribute("data-fold")] = true;
        renderPanel();
        el = document.querySelector(".panel [data-fix='" + fix.fix + "']");
      }
    }
    if(el){
      if(el.scrollIntoView) el.scrollIntoView({ block:"center" });
      el.classList.add("flash");
      setTimeout(() => { try{ el.classList.remove("flash"); }catch(e){} }, 3200);
    }
  }catch(e){}
}
/* Decorative editor path only: reuse the selected tab and live display state.
   textContent keeps project names inert; no timers, commands or saved fields. */
function renderEditorBreadcrumb(){
  if(document.body.classList.contains("strip")) return;
  const tabEl = document.getElementById("editor-breadcrumb-tab");
  const contextEl = document.getElementById("editor-breadcrumb-context");
  if(!tabEl || !contextEl) return;
  const selected = TABS.find(t => t[0] === currentTab);
  const label = selected ? selected[1] : "";
  const context = editorCrumbContext();
  if(tabEl.textContent !== label) tabEl.textContent = label;
  if(contextEl.textContent !== context) contextEl.textContent = context;
}
function editorCrumbContext(){
  return (IS_VIEWER && !viewerSynced) ? "同期中…"
    : tutTabLocked(currentTab) ? "🔒 解放条件"
    : currentTab === "staff" ? companyRank() + " " + S.staff.length + "/" + staffCap() + "人"
    : currentTab === "subs" ? (S.subs || []).length + "社・総勢 " + totalPeople() + "人"
    : currentTab === "research" ? "研究P " + fmt(S.rp)
    : currentTab === "interior" ? "持っている " + DECOR_DEFS.filter(d => decorOwned(d.id)).length + " / " + DECOR_DEFS.length + " 品"
    : currentTab === "howto" ? "説明と辞典"
    : currentTab === "settings" ? GAME_VERSION
    : (S.project ? S.project.name : "—");
}
/* 段階4: 収入源ごとの強化の列（作品棚・営業・子会社）。行の形は設備と同じ */
function engineRowsHTML(engine){
  let h = "";
  for(const def of ENGINE_DEFS.filter(d => d.engine === engine)){
    const lv = S.upgrades[def.id] || 0, maxed = lv >= def.max && !def.oc;
    h += "<div class='item buy slim' data-fix='eng:" + def.id + "'><div><span class='nm'>" + def.name + "</span> <span class='lvbadge'>Lv" + lv + "</span>" + (def.oc && lv >= 100 ? " <span class='tagchip'>限界突破可</span>" : "") +
      dsLine(def.eff || "") + "</div>" +
      (maxed ? "<span class='tagchip'>MAX（ここまで）</span>" : buyBtn("eng:" + def.id, upgradeCost(def, lv), "coins", "buyEngine(\"" + def.id + "\")", false, "", stepCosts(def.oc ? Infinity : def.max - lv, i => upgradeCost(def, lv + i), S.coins))) + "</div>";
  }
  return h;
}
/* 段階4: この会社の収入の内訳（どの収入源が主役か）。何も稼いでいないうちは出さない */
function incomeBreakdownHTML(){
  const by = S.incomeBy || {}, tot = Object.keys(INCOME_SRCS).reduce((a, k) => a + (by[k] || 0), 0);
  if(!(tot > 0)) return "";
  const main = mainIncomeSrc();
  let rows = "";
  for(const k of Object.keys(INCOME_SRCS)){
    const pct = Math.round((by[k] || 0) / tot * 100);
    rows += "<div style='display:flex;align-items:center;gap:6px;font-size:12px;margin-top:3px'><span style='min-width:150px'>" + (k === main ? "👑 " : "") + incomeSrcName(k) + "</span>" +
      "<div class='meter' style='flex:1;height:8px'><i style='width:" + pct + "%'></i></div><b style='min-width:38px;text-align:right'>" + pct + "%</b></div>";
  }
  return foldSec("income", false, "💰 収入の内訳（この会社）", "主役: " + (main ? incomeSrcName(main) : "―"), rows);
}
/* ---------- 経営サマリ（research/design-system-20261109/03 パターンA） ----------
   会社タブ（工場タブ）の最上段の型: スコアカード4枚＋目標達成バー＋推移＋秘書の所感。
   数字の憲法: 数字は単独で置かず、対照（前回比／目標までの残り／全体比／上限）と必ず対で出す。
   差分の色は --delta-* の3値だけ。前回比の基準と推移サンプルはセッション内メモリのみで、
   セーブ形式は変えない。数値は既存の算出関数の読み取りだけで、ゲームの計算には触れない */
let mgmtBase = null;   /* セッション初回表示時の {coins, dust, value, dp, people} */
let mgmtTrend = [];    /* 推移サンプル {t, dust, value}（最大16点・10秒に1点まで） */
function mgmtSubDp(){
  let dp = 0;
  for(const sub of (S.subs || [])) dp += subRates(sub).dp;
  return dp;
}
function mgmtDelta(now, base, unit){
  const d = now - base;
  if(Math.abs(d) < 0.05) return "<span class='d-flat'>前回比 <b>±0</b></span>";
  return "<span class='" + (d > 0 ? "d-up" : "d-down") + "'>前回比 <b>" + (d > 0 ? "+" : "−") + fmt(Math.abs(d)) + (unit || "") + "</b></span>";
}
function mgmtTrendDelta(d, unit){
  if(Math.abs(d) < 0.05) return "<span class='d-flat'>±0</span>";
  return "<span class='" + (d > 0 ? "d-up" : "d-down") + "'>" + (d > 0 ? "+" : "−") + fmt(Math.abs(d)) + (unit || "") + "</span>";
}
function mgmtSpark(key, cls){
  if(mgmtTrend.length < 2) return "<span>推移はこれから貯まります</span>";
  let max = 0;
  for(const p of mgmtTrend) max = Math.max(max, p[key] || 0);
  let bars = "";
  for(const p of mgmtTrend) bars += "<i style='height:" + (max > 0 ? Math.max(2, Math.round((p[key] || 0) / max * 18)) : 2) + "px'></i>";
  return "<span class='spark " + cls + "'>" + bars + "</span>";
}
/* 秘書の所感: 既存の状態シグナルから短い一言を選ぶだけ（新しい判定・数値は作らない） */
function mgmtSecretary(){
  if(S.challenge && challengeDef(S.challenge.id)) return "チャレンジ『" + challengeDef(S.challenge.id).name + "』に挑戦中です。縛りのなかの采配が見せどころ。";
  const bn = bottleneckInfo();
  if(bn.isBn) return bn.worst.name + "工程が詰まり気味です。対策は下の工程からどうぞ。";
  if((S.bugStock || 0) > 8) return "バグ在庫が " + fmt(S.bugStock) + " 匹たまっています。テスト工程が苦しそうです。";
  const need = nextRankValue();
  if(need && (S.runPeakValue || 0) / need >= 0.8) return "次の社格「" + rankName(S.studioLv + 1) + "」まであと少し。企業価値は " + Math.round((S.runPeakValue || 0) / need * 100) + "% まで来ています。";
  if(S.fever && (S.fever.gauge || 0) >= 100) return "フィーバーゲージが満タンです。帯から発動できます。";
  if((S.debt || 0) >= 100) return "技術的負債が積み気味です（生産効率 ×" + fmtDec(debtEff(), 2) + "）。バグのない出荷で返していけます。";
  if(S.staff.length >= staffCap()) return "本社は満員です。社格が上がると、もっと仲間を呼べます。";
  return "ラインは順調です。この調子で会社を育てていきましょう。";
}
function mgmtSummaryHTML(){
  const nowMs = Date.now();
  const subDp = mgmtSubDp(), dpTot = productionRate() + subDp;
  const cur = { coins: S.coins || 0, dust: S.dust || 0, value: companyValue(), dp: dpTot, people: totalPeople() };
  if(!mgmtBase) mgmtBase = { coins: cur.coins, dust: cur.dust, value: cur.value, dp: cur.dp, people: cur.people };
  const last = mgmtTrend[mgmtTrend.length - 1];
  if(!last || nowMs - last.t >= 10000){
    mgmtTrend.push({ t: nowMs, dust: cur.dust, value: cur.value });
    if(mgmtTrend.length > 16) mgmtTrend.shift();
  }
  const need = nextRankValue(), have = S.runPeakValue || 0;
  const rankContrast = need
    ? "<span class='d-flat'>次の「" + rankName(S.studioLv + 1) + "」まで <b>あと " + fmt(Math.max(0, need - have)) + "</b> 企業価値</span>"
    : "<span class='d-flat'>最高社格に到達</span>";
  const dpContrast = subDp > 0 && dpTot > 0
    ? "<span class='d-flat'>うち子会社 <b>" + Math.round(subDp / dpTot * 100) + "%</b></span>"
    : "<span class='d-flat'>本社ラインのみ</span>";
  const capLeft = staffCap() - S.staff.length;
  const peopleContrast = capLeft > 0
    ? "<span class='d-flat'>本社は上限まで <b>あと " + capLeft + " 人</b></span>"
    : "<span class='d-flat'>本社は上限いっぱい</span>";
  const card = (label, val, small, contrast) =>
    "<div class='kpi'><div class='kl'>" + label + "</div><div class='kv'>" + val + (small ? " <small>" + small + "</small>" : "") + "</div><div class='kc'>" + contrast + "</div></div>";
  let h = "<h3>📊 経営サマリ</h3><div class='kpis'>" +
    card("社格", companyRank(), "Lv" + S.studioLv, rankContrast) +
    card("資金", fmt(Math.floor(cur.coins)), "🪙", mgmtDelta(cur.coins, mgmtBase.coins, "🪙")) +
    card("生産", fmtDec(dpTot, 1), "DP/分", dpContrast) +
    card("総勢", cur.people, "人", peopleContrast) +
    "</div>";
  if(need){
    const pct = Math.min(100, Math.round(have / need * 100));
    h += "<div class='goalbar'><div class='goalrow'><span>🎯 次の社格「" + rankName(S.studioLv + 1) + "」まで</span><span class='goalnum'>企業価値 " + fmt(have) + " / " + fmt(need) + "（あと " + fmt(Math.max(0, need - have)) + "・" + pct + "%）</span></div>" +
      "<div class='meter'><i style='width:" + pct + "%'></i></div></div>";
  } else {
    h += "<div class='goalbar'><div class='goalrow'><span>🎯 社格は最高の「" + companyRank() + "」に到達しています</span></div></div>";
  }
  const dDust = mgmtTrend.length > 1 ? cur.dust - mgmtTrend[0].dust : 0;
  const dVal = mgmtTrend.length > 1 ? cur.value - mgmtTrend[0].value : 0;
  h += "<div class='trendrow'><span class='tl'>⭐ 星屑</span>" + mgmtSpark("dust", "gold") + "<span class='tv'>" + fmt(cur.dust) + " 個</span>" + mgmtTrendDelta(dDust, "") + "</div>" +
    "<div class='trendrow'><span class='tl'>🏢 企業価値</span>" + mgmtSpark("value", "") + "<span class='tv'>" + fmt(Math.floor(cur.value)) + " 🪙</span>" + mgmtTrendDelta(dVal, "🪙") + "</div>" +
    "<div class='secline'><span class='sectag'>📝 秘書の所感</span><span>" + mgmtSecretary() + "</span></div>";
  return h;
}
/* ---------- 遊び方タブ (2026-11-20 sakuri 指示: 説明は省いて遊び方にまとめる) ----------
   作業タブは購入・売却の判断だけに集中させ、仕組みの説明は全部ここへ集約した。
   辞典は defs の desc から生成する (二重管理しない)。
   境界の修正 (同日 sakuri): カードには「買えば何が上がるか」の簡潔な効果行 (defs の eff / desc) を残し、
   節目ボーナスのような全カード共通の繰り返し項目はここへ寄せる */
function howtoDictRows(list, nameOf, descOf){
  let h = "";
  for(const d of list){
    const desc = descOf(d);
    if(!desc) continue;
    h += "<div class='item slim'><div><span class='nm'>" + esc(nameOf(d)) + "</span><div class='ds'>" + esc(desc) + "</div></div></div>";
  }
  return h;
}
function howtoNote(t){ return "<div class='note' style='font-size:12px'>" + t + "</div>"; }
function howtoHTML(){
  let h = "<h3>📖 遊び方</h3>";
  h += foldSec("howto-hajime", true, "🐱 はじめに", "",
    howtoNote("みゅけはデスクトップ下部の帯に住んでいます。帯のみゅけをクリックすると「応援クリック」（進捗バースト＋コンボ）や反応が楽しめます。応援すると、80%はその場で作品の進捗になります。金色の魚やバグの群れが帯に出たらクリックで捕まえよう（逃がしてもペナルティなし）。") +
    howtoNote("設定で「OS入力カウント」を ON にすると、あなたのタイピングやカーソル移動が開発ブーストになります（数えるのは回数と距離だけ）。") +
    howtoNote("応援P はクリックで応援するたびに 1 貯まります。コインとは別の財布で、売却しても腕前として残ります。"));
  h += foldSec("howto-income", false, "💰 収入源の考え方", "",
    howtoNote("どの収入源に強化を積むかで主役が変わります（労働＝応援＋持ち場の手助け、本社ライン＝工場とスタッフ、作品棚・営業・子会社＝各タブの強化）。") +
    howtoNote("スタッフの解雇: 猫は解雇できます。育成に使った費用だけが戻ります（雇用費は戻りません）。"));
  h += foldSec("howto-factory", false, "🏭 工場・バグ・限界突破", "",
    howtoNote("バグを抱えたまま出荷すると負債が積みます（総務のお世話係が少しずつ返済します）。バグのない出荷でブランドが育ち、単価が上がります。どちらも EXIT で清算されます。") +
    howtoNote("節目ボーナス: 強化が Lv10・25・50・100 に届くと、その節目の半分の Lv ぶん効果が上乗せされます（全節目で +92.5Lv分）。") +
    howtoNote("限界突破: Lv100 を超えた強化は節目が Lv100 で固定され、価格は ×1.35 ずつ上昇します。"));
  h += foldSec("howto-shelf", false, "📚 作品棚と依頼", "",
    howtoNote("依頼にペナルティはありません。受けると次の作品がそのジャンルになります（進行中は消えません）。リリースでボーナス。営業がいると、枠が空くと自動で取ってきます。大型案件とティア3には納期があります（過ぎるとボーナス消滅）。"));
  h += foldSec("howto-research", false, "🔬 研究と知見", "",
    howtoNote("売却のとき、残っている研究P がこの会社で出した作品のジャンルへ本数の割合で入ります。知見 Lv ごとにそのジャンルの値段 +10%。"));
  h += foldSec("howto-subs", false, "🏢 子会社", "",
    howtoNote("本社と子会社は並列で稼ぎます。時代の需要ジャンルの子会社は売上の基礎レートが ×1.5 になります（時代の間は変わりません）。"));
  h += foldSec("howto-industry", false, "🔧 工業ライン（2社目から）", "",
    howtoNote("<b>1. 工業ラインってなに</b>: 会社を売却（EXIT）したあとに始まる、素材からモノを作る事業です。資材を買って、機械で加工・組立して、出荷口に届くとコインで売れます。会社の売却額（星屑）には入らない、コインだけの収入源です。") +
    howtoNote("<b>2. 置く・つなぐ・作る品を変える</b>: パレットから機械を置き、配線モードで機械と機械をつなぎます。機械をクリックすると詳細が出て、作る品を変えられます。ドラッグで移動、編集はその場で流れに反映されます。") +
    howtoNote("<b>3. 流れと猫</b>: 機械の出口には2種類あります。➡ の機械からはベルトで勝手に流れ、🐾 の機械からは猫が運びます（猫の割り当ては自動です）。運ぶ速さは距離で決まります。") +
    howtoNote("<b>4. 溢れと空</b>: 機械の上の赤い点は「溢れ」＝下流が詰まって受け取れない合図。黄色い点は「空」＝材料が来ていない合図です。点検モードにすると、各機械の働き具合と無駄も見えます。") +
    howtoNote("<b>5. 仕入れ</b>: 資材は「仕入れ」面で買います。在庫が尽きるとラインは止まります。各資材の「持ち時間」を見て、切れる前に買い足しましょう。") +
    howtoNote("<b>6. 研究と土地</b>: 工業の研究は会社を売っても残ります。深い製品や複合機は研究で解放します。土地は会社ごとに買って広げるもので、広いほどたくさん置けます。") +
    howtoNote("<b>7. 圧縮</b>: 複合機は2つの工程を1台にまとめた機械です。少しだけ遅くなる代わりに、場所と配線が空きます。空いた場所に次の複雑なラインを積むのが、工業の発展のしかたです。") +
    howtoNote("<b>8. 電力と副産物</b>: 機械は電気で動きます。最初は受電盤の基礎給電だけで小さなラインが回ります。生産すると「副産物」が出るので、発電機を置いて生産機械から配線を引くと、副産物が燃料になって発電が始まります。電気は受電盤・電柱の範囲内にだけ届き、足りない時は発電元から遠い機械から止まります。工場を広げることは、発電を広げることです。"));
  h += foldSec("howto-dust", false, "⭐ 星屑・特典・レガシー技術", "",
    howtoNote("星屑特典は永続特典（売却しても消えません）。生産倍率は通算の星屑で決まるので、使っても下がりません。") +
    howtoNote("レガシー技術を全部そろえると、星団の無限の使い道「恒久研究（星屑増幅）」が開きます。"));
  h += foldSec("howto-nums", false, "🔢 数字の見方", "",
    howtoNote("単位: k=千・m=百万・g=10億・t=1兆・p=1000兆・e=100京。") +
    howtoNote("経営サマリの前回比は、このセッションで経営サマリを最初に開いた時点との差です。推移は約10秒ごとの記録です。"));
  h += foldSec("howto-dict-up", false, "📖 辞典: 強化と収入源", "",
    howtoDictRows(UPGRADE_DEFS, d => d.name, d => d.desc) + howtoDictRows(ENGINE_DEFS, d => d.name, d => d.desc));
  h += foldSec("howto-dict-click", false, "📖 辞典: 応援強化とご褒美", "",
    howtoDictRows(CLICK_DEFS, d => d.name, d => d.desc) + howtoDictRows(TREAT_DEFS, d => d.name, d => d.desc));
  h += foldSec("howto-dict-res", false, "📖 辞典: 研究", "",
    howtoDictRows(RESEARCH_DEFS, d => d.name, d => d.desc));
  h += foldSec("howto-dict-perk", false, "📖 辞典: 星屑特典とレガシー技術", "",
    howtoDictRows(DUST_PERKS, d => d.name, d => d.desc) + howtoDictRows(LEGACY_TECHS, d => d.name, d => d.desc));
  h += foldSec("howto-dict-role", false, "📖 辞典: 役職", "",
    howtoDictRows(Object.keys(STAFF_ROLES).map(k => STAFF_ROLES[k]), d => d.name, d => d.desc));
  h += foldSec("howto-dict-decor", false, "📖 辞典: 家具", "",
    howtoDictRows(DECOR_DEFS, d => d.name, d => decorDesc(d)));
  return h;
}
function renderPanel(){
  if(quietBuy) return;   /* 長押し連続購入の途中は描かない (最後に buyMany が1回描く) */
  /* 帯の窓ではパネルは表示されない (メニューは別窓がスナップショットで描く)。メニューから届いた購入の
     たびに見えないパネルを組み立てていたのをやめる。フル形態に戻った時は __miyukeOnModeChange が描く */
  if(document.body.classList.contains("strip")) return;
  syncSpaceTabLabels();   /* v2.26.1: 宇宙編のタブ名 */
  renderEditorBreadcrumbs();
  if(!layoutLive){
    renderPanelInto(document.getElementById("panel"));
  } else {
    /* 分割ビュー: グループごとに表のタブを1枚ずつ描く。中身の組み立ては
       currentTab を見るので、描く間だけそのグループのタブに差し替える */
    const keep = currentTab;
    for(const g of layoutGroups()){
      const d = groupDom[g.id];
      if(!d) continue;
      const el = d.panel;
      const prev = el.dataset.tab || "";
      if(prev !== (g.active || "")){
        if(prev) d.scroll[prev] = el.scrollTop;
        el.dataset.tab = g.active || "";
        (el as any).__lastHTML = null;
      }
      if(!g.active){
        setPanelHTML(el, "<div class='note egroup-empty'>📂 タブがありません。左のアイコンから開くか、ほかのタブをここへドラッグしてください。</div>");
      } else {
        currentTab = g.active;
        try{ renderPanelInto(el); }catch(e){ console.error("[miyuke] パネルの描画で例外", g.active, e); }
      }
      if(prev !== (g.active || "")) el.scrollTop = d.scroll[g.active] || 0;
    }
    currentTab = keep;
  }
  updateTabBadges();
  paintTabs();
  /* 作り直したパネルの中には renderHeader が毎フレーム書く所 (詰まりのチップ・進捗の文字など) がある。
     作り直した直後は HTML の初期値に戻っているので、同じ処理の中で書き直してから画面に出す
     (v2.19.1 でメニューの描画を間引いた後、初期値のまま1フレーム映ってチラついていた) */
  renderHeader();
  /* 画面遷移のアニメーション (2026-11-19 sakuri 指示): renderPanel は状態変化のたびに呼ばれるので、
     パネルごとの「表示中タブキー」が変わった時だけ発火させる。初回 (キー未記録) は
     パネルが開いた合図として少し大きめに。reduced-motion の時は付けない */
  try{
    if(motionOK()){
      const targets = [];
      if(!layoutLive){
        const p = document.getElementById("panel");
        if(p) targets.push([p, currentTab]);
      } else {
        for(const g of layoutGroups()){
          const d = groupDom[g.id];
          if(d && d.panel) targets.push([d.panel, g.active || ""]);
        }
      }
      for(const pair of targets){
        const el = pair[0] as HTMLElement, key = pair[1];
        const prev = (el as any).__animKey;
        (el as any).__animKey = key;
        if(prev === undefined)
          el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }],
            { duration: 180, easing: "cubic-bezier(.2,.7,.3,1)" });
        else if(prev !== key)
          el.animate([{ opacity: 0, transform: "translateY(5px)" }, { opacity: 1, transform: "none" }],
            { duration: 150, easing: "cubic-bezier(.2,.7,.3,1)" });
      }
    }
  }catch(e){}
}
function renderPanelInto(el){
  /* 2ウィンドウ化: viewer は初回スナップショットが届くまで実データと
     誤認させない (freshState のゼロを本物の状態として見せない。設計 §3.2) */
  if(IS_VIEWER && !viewerSynced){
    (el as any).__lastHTML = null;
    el.innerHTML = "<div class='note' style='margin-top:14px'>🐱 帯と同期中…（帯ウィンドウから状態が届くまでお待ちください）</div>";
    return;
  }
  /* チュートリアル導線: ロック中のタブは中身の代わりにシルエット +
     ビジュアル条件 (アイコン+メーター+現在/必要数) のパネルを出す。
     タブ自体は常に見えている (存在を隠さない) */
  if(tutTabLocked(currentTab)){
    (el as any).__lastHTML = null;
    el.innerHTML = tutLockPanelHTML(currentTab);
    return;
  }
  let h = "";
  if(currentTab === "proj"){
    /* Strip Canon: 旧ステージカードの常設UIはここへ移設（部屋シーンは廃止、
       管理画面はパネルのみ = R11）。ID は renderHeader / say が参照する既存契約を維持 */
    h += "<div id='bubble'><span class='who'>みゅけ</span>：<span id='bubble-text'>" +
      (lastSayText || "おはよ、続きやるね。").replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</span></div>";
    h += "<div id='combo-info'></div>";
    h += "<button id='bn-chip' type='button' onclick='gotoBottleneckFix()'></button>";
    h += incomeBreakdownHTML();
    /* 2026-10-25 (sakuri 指示): ボタン列は廃止。「名前を呼ぶ」「プロジェクトを眺める」は
       フレーバー専用なので削除し、「おやつ」は帯のおやつ箱 (prop_snackbox) へ移設した */
    /* IA コンパクト化: プロジェクトは「ヒーローカード」1枚に集約する。
       進捗% (大) + 節目刻みのメーター + 機能チップ + 集中力 + 状態チップで
       文章を絵に置き換える。#proj-label / #proj-meter / #proj-bar /
       #conc-bar の ID 契約は維持 (renderHeader が毎フレーム書き換える)。
       メーター本体は下の if(p) ブロック内でヒーローの一部として出す */
    /* (あそびかた説明はヒーローの後ろの折りたたみへ移動。
       自由タイピング欄は撤去済み: 入力ブーストは OS 入力カウント (帯 owner) と
       menu-input 転送が担う。owner でも欄は出ないのが仕様) */
    const p = S.project;
    if(p){
      const pct = Math.min(100, Math.round(S.projectDP / p.totalDP * 100));   /* v2.4.2: renderHeader と同じ丸めに統一 (floor だと再構築のたびに最大1%後退して見えた) */
      const segPct = 100 / ((p.feats ? p.feats.length : 0) + 1);   /* メーターの刻み = 節目の位置 */
      h += "<div class='hero'>";
      h += "<div class='hero-top'>" +
        (p.planning ? "<span class='hero-pct'>💡</span>"
                    : "<span class='hero-pct'>" + pct + "<small>%</small></span>") +
        "<span class='hero-name'>『" + esc(p.name) + "』</span>" +
        "<span class='tagchip'>" + esc(p.genreName) + "</span>" +
        "<span class='tagchip'>" + sizeLabel(p.size) + " / " + fmt(p.totalDP) + "DP</span>" +
        (p.desc ? "<span class='note' style='font-size:12px'>" + esc(p.desc) + "</span>" : "") + "</div>";
      h += "<div id='proj-label' style='margin-top:8px;font-size:12px;color:var(--sub)'>現在のプロジェクト進捗</div>" +
        "<div class='meter' id='proj-meter' style='background-size:" + segPct + "% 100%'><i id='proj-bar' style='width:" + pct + "%'></i></div>";
      if(p.planning) h += "<div class='bn' style='margin-top:7px'>💡 企画中： アイデア あと " + Math.max(0,(p.ideaCost||0)-Math.floor(S.ideas)) +
        " 個で着工（必要 " + (p.ideaCost||0) + " 個）</div>";
      if(p.feats && p.feats.length){
        h += "<div class='feats'>";
        p.feats.forEach((f,i)=>{ h += "<span class='featchip" + (i<p.doneFeats ? " done" : "") + "'>" + (i<p.doneFeats ? "✅" : "⬜") + " " + f + "</span>"; });
        h += "</div>";
      }
      h += "<div class='concrow'><span>🧠 集中力</span>" +
        "<div class='meter conc'><i id='conc-bar' style='width:" + Math.min(100, Math.round(S.concentration)) + "%'></i></div>" +
        "<b>" + Math.round(S.concentration) + "%</b>" +
        "<span>生産 +" + Math.round((concProdMult() - 1) * 100) + "%</span></div>";
      h += "<div class='chiprow'>" +
        "<span class='vchip'>📈 進捗 <b>" + fmt(S.projectDP) + " / " + fmt(p.totalDP) + " DP</b></span>" +
        "<span class='vchip'>🐛 バグ在庫 <b>" + fmt(S.bugStock) + "</b></span>" +
        "<span class='vchip'>🔍 QA <b>" + fmtDec(qaRate(), 1) + "/分</b></span>" +
        "</div>";
      h += "</div>";
      /* 拡張ウェーブ G': デスマーチ出荷（DP 70%以上で出現）と納期の表示 */
      {
        const dmi = deathMarchInfo();
        const dl = S.activeRequest && S.activeRequest.deadlineAt
          ? Math.max(0, Math.ceil((S.activeRequest.deadlineAt - Date.now()) / 60000)) : null;
        if(dmi || dl !== null){
          h += "<div style='margin-top:7px;display:flex;gap:7px;align-items:center;flex-wrap:wrap'>" +
            (dl !== null ? "<span class='vchip'>⏰ 納期 あと約 " + dl + " 分" + (dl <= 10 ? "（急いで！）" : "") + "</span>" : "") +
            (dmi ? "<button onclick='doDeathMarch()'>🔥 デスマーチ出荷（進捗 " + Math.round(dmi.frac * 100) + "%・負債 +" + dmi.debtAdd + "）</button>" : "") +
            "</div>";
        }
        /* 段階5: 品質★（企画・モジュール・ブランドをまとめた値段の目盛り） */
        h += "<div class='chiprow'><span class='vchip' title='値段 ×1.5 ごとに星1つ'>品質 <b>" + starText(qualityStars(p)) + "</b> 値段 ×" + fmtDec(qualityMult(p), 2) +
          "（企画 ×" + fmtDec(planPriceMult(p), 2) + (p.modules ? "・モジュール ×" + fmtDec(modulePriceMult(p), 2) : "") + "・ブランド ×" + fmtDec(brandMult(), 2) + "）</span></div>";
        /* レベルデザイン改修: 企画を練るは自動機能になった。ボタンは無く、
           アイデアが足りる限り自動で企画Lvが上がる（上限 = 3 + ワイドモニターLv） */
        h += "<div style='margin-top:7px;display:flex;gap:7px;align-items:center;flex-wrap:wrap'>" +
          "<span class='vchip'>💡 企画は自動で練られます（企画Lv" + planLv(p) + " / 上限 " + planMax() + "＝3＋ワイドモニターLv・価格 ×" + fmtDec(planPriceMult(p), 2) + "・バグ -" + Math.round(15 * planLv(p)) + "%）</span>" +
          "</div>";
        /* 第2ウェーブ L: 自社IPの指定（M/L・企画中は不可。成立はバグ0出荷） */
        if(p.ip || canDesignateIP(p, S.projectDP)){
          const bugsNow = Math.floor(S.bugStock);
          h += "<div style='margin-top:7px'>" + (p.ip
            ? "<span class='vchip'>🏷 自社IPねらい：出荷時のバグ <b>" + bugsNow + "</b> 匹" + (bugsNow > 0 ? "（0にしないと価格 ×" + IP_FAIL_MULT + "）" : "（成立ライン）") + "</span>"
            : "<button onclick='designateIP(\"l1\")' title='バグを0にして出荷できる見込みがあり、しばらく売却しないなら得。バグが残ると損、IPは売却で消える'>🏷 自社IPを狙う（大作化：必要DP ×" + IP_SIZE_MULT + "・バグ0出荷で生涯 約×2.3／バグが残ると価格 ×" + IP_FAIL_MULT + "）</button>") + "</div>";
        }
        /* 再設計 C1 #12 改訂形（leveldesign-r4-keta）: 「次の仕事の桁 ×N」の予告。
           genProject が着工時に workScaleFor(effThroughput()) で決める値そのものなので表示が嘘にならない。
           帯の現行作品の行には置かない（現行作品の桁は着工時に固定で変わらないため、隣の残量表示は誤解を招く）。
           ここは「次」の文脈として明示し、現行作品の桁（ジャンルピルの ×scale）とは行を分ける */
        h += "<div style='margin-top:7px'><span class='vchip'>📐 次の仕事の桁: ×" + workScaleFor(effThroughput()) + "（次に着工する作品に付きます）</span></div>";
        /* Wave H: モジュール（L 作品のみ） */
        if(p.modules){
          h += "<div style='margin-top:8px;border-top:1px solid var(--line);padding-top:6px'>" +
            "<div style='font-size:12px'><b>🧩 モジュール</b> <span style='color:var(--sub)'>本体のビルドはモジュールを待たずに進みます。自動生産の一部（未完成の間 30%／完成後の磨き 10%）がモジュールへ流れます。価格は品質の掛け算（現在 ×" + fmtDec(modulePriceMult(p), 2) + "）</span></div>";
          p.modules.forEach((m, i) => {
            const q = moduleQuality(m), done = moduleComplete(m);
            const pct = Math.min(150, Math.round(m.inv / m.need * 100));
            h += "<div style='display:flex;align-items:center;gap:6px;margin-top:4px;font-size:12px'>" +
              "<span style='min-width:96px'>" + (done ? "✅" : "🧩") + " " + esc(m.name) + "</span>" +
              (m.out ? "<span class='tag'>外注・品質 0.8</span>"
                     : "<span style='flex:1;background:#1a1a1a;border:1px solid var(--line);height:8px'><span style='display:block;height:100%;width:" + Math.min(100, pct / 1.5) + "%;background:" + (done ? "#58a64a" : "#4a90c2") + "'></span></span>" +
                       "<span style='min-width:86px'>投資 " + pct + "%・品質 " + fmtDec(q, 2) + "</span>" +
                       (done ? "<span class='tag'>完成</span>"
                             : "<span>重み <button onclick='moduleWeight(" + i + ",-1)'>−</button> " + (m.w || 1) + " <button onclick='moduleWeight(" + i + ",1)'>＋</button></span>" +
                               "<button onclick='moduleOutsource(" + i + ")'>外注 " + fmt(moduleOutCost(m)) + "🪙</button>")) +
              "</div>";
          });
          h += "</div>";
        }
      }
    } else {
      /* プロジェクトが無い瞬間だけのフォールバック (従来の集中力メーター) */
      h += "<div style='margin-top:10px;font-size:12px;color:var(--sub)'>集中力</div>" +
        "<div class='meter conc'><i id='conc-bar' style='width:100%'></i></div>" +
        "<div id='proj-label' style='margin-top:8px;font-size:12px;color:var(--sub)'>現在のプロジェクト進捗</div>" +
        "<div class='meter' id='proj-meter'><i id='proj-bar' style='width:0%'></i></div>";
    }
    /* 説明は「遊び方」タブに集約した (2026-11-20)。ここに残す低頻度は日報ログだけ */
    let logHTML = "<div class='log'>";
    for(const e of S.log.slice(0,18)) logHTML += "<div><span class='tm'>" + esc(e.tm) + "</span> " + esc(e.text) + "</div>";
    logHTML += "</div>";
    /* 再設計 B9（ux-r3 §2.7）: 見出しの「全 N 件」はやめ、最新1件の文面そのものを出す */
    const latestLogText = S.log && S.log.length ? S.log[0].text : "";
    h += foldSec("log", false, "📓 日報ログ", latestLogText.length > 44 ? latestLogText.slice(0, 44) + "…" : latestLogText, logHTML);
  }
  if(currentTab === "staff"){
    const ss = staffSums();
    const ROLE_ICONS = { prog:"💻", test:"🐛", carry:"📦", research:"🔬", care:"🍪", sales:"💼", cheer:"📣" };  /* メニュー刷新 P1: 行アイコンソケット用 */
    h += "<h3>👥 スタッフ（"+ss.count+" / 上限 "+staffCap()+"人・"+companyRank()+" Lv"+S.studioLv+"）</h3>";
    /* スタジオ拡張は雇用の前提 — 細い行で常時見せる (最大時は1行に畳む) */
    /* 再設計 段階3: スタジオ拡張の枠は「次の社格の予告」（sakuri 2026-10-27）。社格は企業価値が届くと自動で上がる */
    if(S.studioLv < STAFF_CAPS.length){
      const need = nextRankValue(), have = S.runPeakValue || 0;
      const opens = RANK_UNLOCKS[S.studioLv + 1];
      h += "<div class='item slim rankbox' data-fix='studio'><div><span class='sock sm'>🏠</span><span class='nm'>次の社格: "+rankName(S.studioLv+1)+"</span>"+
        " <span class='tagchip'>企業価値 "+fmt(have)+" / "+fmt(need)+"（あと "+fmt(Math.max(0, need - have))+"）</span>"+
        "<div class='meter' style='margin-top:5px'><i style='width:"+Math.min(100, Math.round(have / need * 100))+"%'></i></div><div class='ds'>企業価値が届くと自動で昇格 ・ 雇用上限が "+STAFF_CAPS[S.studioLv]+" 人に"+(opens ? " ・ "+opens+"が開く" : "")+"<br>帯のオフィスも「"+OFFICE_TIER_NAMES[S.studioLv]+"」仕様に</div></div></div>";
    } else {
      h += "<div class='item slim'><span class='sock sm'>🏠</span>スタジオ最大（大企業・上限 "+staffCap()+"人）</div>";
    }
    /* 第2ウェーブ M: 役員は頭数外の常駐メンバー。オーラの内訳を見せる */
    if((S.executives || []).length){
      h += "<div class='stagehead'>🎗 役員（頭数に数えません・同じ役職に +10%/匹 のオーラ）</div>" +
        S.executives.map(e => kv("🎗 " + e.name, (STAFF_ROLES[e.role] || {}).name + " のオーラ +10%")).join("") +
        ((S.execAlumni || []).length ? kv("卒業した役員・候補", S.execAlumni.map(a => a.name).join("・")) : "");
    }
    /* IA: 在籍スタッフを最初に — スプライトカードで顔ぶれが一目で分かる。
       雇用・ご褒美はカード群の下 (折りたたみ) へ、スタジオ拡張は細い行で常設 */
    if(S.buffs.prodUntil > Date.now() || S.buffs.clickUntil > Date.now()){
      h += "<div class='chiprow' style='margin-top:0'>" +
        (S.buffs.prodUntil > Date.now() ? "<span class='vchip'>⚡ 生産+15% <b>あと約"+Math.ceil((S.buffs.prodUntil-Date.now())/60000)+"分</b></span>" : "") +
        (S.buffs.clickUntil > Date.now() ? "<span class='vchip'>👆 クリック+10% <b>あと約"+Math.ceil((S.buffs.clickUntil-Date.now())/60000)+"分</b></span>" : "") +
        "</div>";
    }
    /* 再設計 段階4（sakuri のスケッチ 2026-10-27）: 部署を横一列に並べ、各列に見出し（部署名＋Lv.up・雇用）と所属の猫を縦に並べる。
       カード・行・ボタンは従来の部品のまま（雰囲気は引き継ぐ） */
    const staffEff = (st, m) => {
      const def = STAFF_ROLES[st.role];
      if(st.role === "prog") return "実装 +" + fmtDec((def.out*m), 1) + " DP/分";
      if(st.role === "test") return "QA +" + fmtDec((def.out*m), 1) + " バグ/分 ・ テスト +" + fmtDec((4*m), 0) + " DP/分";
      if(st.role === "carry") return "出荷 +" + fmtDec((def.out*m), 0) + " DP/分";
      if(st.role === "research") return "研究 +" + fmtDec((def.out*m), 2) + " P/分" + (tier1Done() ? " ・ 💡 +" + fmtDec((def.out*m*0.6), 2) + "/分" : "");
      if(st.role === "care") return "集中力キープ ・ たまに差し入れ";
      if(st.role === "sales"){
        const sg = GENRES.find(x => x.id === st.genre);
        const power = st.lv + deptLv("sales") - 1;
        const nextTier = power < 4 ? 4 : power < 7 ? 7 : power < 11 ? 11 : 0;   /* 再設計 C1: 営業ティア（salesTierFor の閾値 4/7/11）までの残量 */
        return "依頼を自動獲得 ・ 得意：" + (sg ? sg.name : "―") + " ・ 担当力 " + power + (nextTier ? " ・ 次のティアまで あと " + (nextTier - power) : " ・ 最高ティア");
      }
      return def.desc;
    };
    if(!S.staff.length) h += "<div class='note' style='font-size:12px'>まだスタッフはいません。部署の「雇用」から最初の仲間を雇おう。</div>";
    h += "<div class='deptcols'>";
    for(const role of Object.keys(DEPTS)){
      const d = DEPTS[role], def = STAFF_ROLES[role], lv = deptLv(role), n = ss.byRole[role] || 0;
      const chief = deptChief(role), locked = roleLocked(role);   /* レベルデザイン改修: 部署Lvに上限はない（Lv11 以降は伸びが逓減） */
      /* 部署は工場の工程カードと同じ作り（色の上辺・名前とLv・大きな数字・Lvのバー・小さな説明）で、雇用もここに置く。
         所属の猫はスケッチどおり1行ずつの軽い行にして、部署との情報量の差をはっきりさせる */
      const total = role === "prog" ? [fmtDec(ss.prog, 1), "DP/分", "実装の合計"]
        : role === "test" ? [fmtDec(ss.qa, 1), "バグ/分", "テスト速度 +" + fmtDec(ss.testDP, 0) + " DP/分"]
        : role === "carry" ? [fmtDec(ss.ship, 0), "DP/分", "出荷の合計"]
        : role === "research" ? [fmtDec(ss.rp, 2), "研究P/分", "研究の合計"]
        : role === "care" ? [fmtDec(ss.careW, 1), "お世話力", "集中力の減りを抑える"]
        : role === "sales" ? [String(S.staff.filter(x => x.role === "sales").reduce((a, x) => a + x.lv + lv - 1, 0)), "担当力", "依頼を自動で取ってくる"]
        : [fmtDec(ss.cheer, 1), "回/秒", "みゅけの横で応援"];
      h += "<div class='deptcol" + (locked ? " locked" : "") + "'>" +
        "<div class='depthead' data-fix='hire:" + role + "'>" +
        "<div class='rh'><span>" + d.icon + "</span><span class='nm'>" + d.name + "（" + def.name + "）</span><span class='dlv'>Lv" + lv + "</span></div>" +
        "<div class='rv'>" + total[0] + " <small>" + total[1] + "</small></div>" +
        "<span class='lampbar'><i style='width:" + Math.min(100, lv * 10) + "%'></i></span>" +
        "<div class='rs'>" + total[2] + "</div>" +
        "<div class='rs'>所属 " + n + "人 ・ ×" + fmtDec(deptMult(role), 2) + "→" + fmtDec(deptMultForLv(lv + 1), 2) + (lv >= 10 ? "（Lv11以降は +0.05/Lv）" : "") + "</div>" +
        /* 段階5: 部署の節目（Lv3・6・10）で任せられる仕事。済んだものは ✓、次の1つは Lv つきで */
        (() => {
          const dl = delegateList(role), done = dl.filter(x => lv >= x[0]), nx = dl.find(x => lv < x[0]);
          const short = t => t.split("（")[0];
          return "<div class='rs dl' title='" + esc(dl.map(x => "Lv" + x[0] + ": " + x[1]).join("\n")) + "'>" +
            done.map(x => "✓ " + short(x[1])).join(" ・ ") + (done.length && !chief ? "（部長がいない）" : "") +
            (nx ? (done.length ? "<br>" : "") + "あと " + (nx[0] - lv) + " Lv で「" + short(nx[1]) + "」（Lv" + nx[0] + "）" : "") + "</div>";
        })() +
        (locked ? "<div class='rs'>社格「" + rankName(roleRank(role)) + "」から</div>" : "") +
        "<div class='dh-btns'>" +
        buyBtn("dept:" + role, deptCost(role), "coins", "buyDept(\"" + role + "\")", false, "Lv.up ", stepCosts(Infinity, i => deptCostAt(lv + i), S.coins)) +
        buyBtn("hire:" + role, hireCost(role), "coins", "hireStaff(\"" + role + "\")", ss.count >= staffCap() || locked, "雇用 ") +   /* 雇用にまとめ買いは付けない (sakuri 指示 2026-11-20: 最大も+50も不要。1人ずつ雇う) */
        "</div></div>";
      for(const st of S.staff.filter(x => x.role === role)){
        const m = staffOutMult(st) * deptMult(role);   /* Sprint 4: 熟練ボーナス込み表示 / Phase C: 部署倍率も表示に一致 */
        const tc = trainCost(st), eff = staffEff(st, m);
        /* 行には自分の分の数字だけ（工程名と単位は列の見出しにある）。全文は title に */
        const short = def.unit ? "+" + fmtDec((def.out * m), def.out < 1 ? 2 : 1)
          : role === "sales" ? "担当 " + (st.lv + lv - 1) : "×" + fmtDec(m, 2);
        const mastery = st.lv < 5 ? " ・ 次の熟練（Lv5 で +15%）まで あと " + (5 - st.lv) + " Lv" : st.lv < 10 ? " ・ 次の熟練（Lv10 で +30%）まで あと " + (10 - st.lv) + " Lv" : "";
        h += "<div class='catrow' title='" + esc(st.name + "（" + COAT_NAMES[st.coat] + "）" + eff + mastery) + "'>" +
          "<div class='sc-img'>" + staffPortrait(st.coat) + "</div>" +
          "<div class='sc-top'><span class='nm'>" + (chief === st ? "⭐" : "") + esc(st.name) + "</span><span class='lvbadge'>Lv" + st.lv + "</span>" +
          "<button class='buybtn firebtn' onclick='fireStaff(" + st.id + ")'>解雇</button></div>" +
          "<div class='cr-bot'><span class='sc-eff'>" + short + "</span>" +
          buyBtn("train:"+st.id, tc, "coins", "trainStaff("+st.id+")", false, "", stepCosts(Infinity, i => trainCost({ role: st.role, lv: (st.lv || 1) + i } as any), S.coins)) + "</div></div>";   /* レベルデザイン改修: 訓練は無限（Lv11以降は逓減） */
      }
      h += "</div>";
    }
    h += "</div>";
    /* 一括育成は「まとめて上げる」高頻度操作なので列の直下に細い行で */
    const bulkTargets = S.staff.slice();   /* レベルデザイン改修: 訓練は無限なので全員が対象 */
    if(bulkTargets.length){
      const bulkCost = bulkTargets.reduce((a, s) => a + trainCost(s), 0);
      h += "<div class='item buy slim'><div><span class='sock sm'>🎓</span><span class='nm'>全員+1Lv 育成</span> <small>対象 "+bulkTargets.length+"人 ・ +50/+100/最大は安い順に配ります</small></div>"+
        buyBtn("bulk", bulkCost, "coins", "buyBulkTrain()", false, "", Object.assign(bulkStepCosts(), { onclick: "bulkTrainStep()" }))+"</div>";
    }
    /* Sprint 4: ご褒美（終盤のコインシンク）は低頻度なので折りたたみへ */
    let treatHTML = "";
    for(const def of TREAT_DEFS){
      treatHTML += "<div class='item buy slim' data-fix='treat:"+def.id+"'><div><span class='nm'>"+def.name+"</span>"+dsLine(def.desc || "")+"</div>"+
        buyBtn("treat:"+def.id, treatCost(def), "coins", "buyTreat(\""+def.id+"\")")+"</div>";
    }
    /* チュートリアル導線: ご褒美は終盤のコインシンク。累計5,000🪙 までは
       折りたたみ自体をシルエットにする (使ったことがあれば常に実体) */
    const treatsOwned = (S.today.treats || 0) > 0 || S.buffs.prodUntil > Date.now() || S.buffs.clickUntil > Date.now();
    if(!treatsOwned && Math.floor(S.totals.coinsEarned) < 5000 && !(S.tut && S.tut.skipped)){
      h += secLockHTML("🎁", "ご褒美（みんなへ）",
        [["🪙", Math.floor(S.totals.coinsEarned), 5000, "累計コイン"]],
        "もっと稼げるようになったら、みんなにご褒美をあげられるにゃ");
    } else {
      h += foldSec("treats", false, "🎁 ご褒美（みんなへ）", "価格は収入と、効果中の重ね買いで上昇", treatHTML);
    }
  }
  /* Phase D: 子会社（準大手から）。レバーは設立・人員・会社Lv・配当率、
     出口は部分EXIT（子会社だけ売却）。グループEXIT は工場タブの売却に合算。
     2026-10-28 sakuri: スタッフタブから独立したタブへ。解放前はタブごと施錠表示 (tutTabLocked)
     UX 最終仕様（ux-subsidiary-ui-final.md）: スタッフの部署列と同型の横並び会社列。 */
  const GENRE_COLOR = { app: "#569CD6", tool: "#4EC9B0", sns: "#C586C0", site: "#DCDCAA", widget: "#CE9178", game: "#B5CEA8", ai: "#9CDCFE", robot: "#D16969" };
  if(currentTab === "subs"){
    {
      const subs = S.subs || [];
      let subCoinTot = 0;
      for(const s2 of subs) subCoinTot += subRates(s2).coins;
      let groupTotalLine = "";
      if(subs.length){
        const hqOnly = Math.max(0, autoIncomePerSec() * 60 - subCoinTot);
        groupTotalLine = "<div class='note' style='font-size:12px'>💰 本社 <b>" + fmt(hqOnly) + "🪙/分</b> ＋ 子会社 <b>" + fmt(subCoinTot) + "🪙/分</b> ＝ 合計 <b>" + fmt(hqOnly + subCoinTot) + "🪙/分</b></div>";
      }
      const demG = GENRES.find(g => g.id === eraDemandGenre());
      const demandBanner = demG ? "<div class='note' style='font-size:12px'>📈 この時代の需要は <b>" + demG.name + "</b> です。<br>需要ジャンルの子会社は、売上の基礎レートが ×" + SUB_POLICY.demandMult + " になります。<br>時代の間は変わりません。</div>" : "";
      let cols = "";
      for(const sub of subs){
        const r = subRates(sub);
        const gname = (GENRES.find(g => g.id === sub.genre) || {}).name || sub.genre;
        const demandMatch = sub.genre === eraDemandGenre();
        const share = subCoinTot > 0 ? Math.round(r.coins / subCoinTot * 100) : 0;
        /* 配当率バー: 25%刻みの5ゾーンをクリックして切り替える（残りは再投資） */
        let divZones = "";
        for(const p of [0, 25, 50, 75, 100]) divZones += "<button class='dz' style='left:" + (p / 25 * 20) + "%' title='配当率 " + p + "%' onclick='setSubDivTo(" + sub.id + "," + p + ")'></button>";
        cols += "<div class='subcol" + (demandMatch ? " demand" : "") + "'>" +
          "<div class='depthead' style='border-top-color:" + (GENRE_COLOR[sub.genre] || "var(--wood)") + "'>" +
          "<div class='rh'><span>🏢</span><span class='nm'>" + esc(sub.name) + "</span>" + (demandMatch ? "<span class='tagchip' style='background:#d9a514;color:#1e1e1e;border-color:#1e1e1e'>需要</span>" : "") + "</div>" +
          "<div class='substats'>" +
          "<span class='substat'><small>会社Lv</small><b>" + sub.lv + "</b></span>" +
          "<span class='substat'><small>スタッフ</small><b>" + sub.staff + "人</b></span>" +
          "<span class='substat'><small>生産力</small><b>" + fmtDec(r.dp, 1) + " DP/分</b></span>" +
          "</div>" +
          "<div class='rv'>" + fmt(r.coins) + " <small>🪙/分</small></div>" +
          "<span class='lampbar'><i style='width:" + share + "%'></i></span>" +
          "<div class='rs'>グループ売上の " + share + "%</div>" +
          "</div>" +
          "<div class='subsec'><div class='subsec-h'>操作</div>" +
          "<div class='rs'>人員を増やす</div><div class='dh-btns'>" +
          buyBtn("substaff1:" + sub.id, subHeadCost(sub), "coins", "addSubStaff(" + sub.id + ",1)", false, "+1人 ", (() => { const a50 = affordSteps(50, i => subHeadCostAt(sub, sub.staff + i), S.coins), a100 = affordSteps(100, i => subHeadCostAt(sub, sub.staff + i), S.coins); return { c50: subHeadCostN(sub, 50), c100: subHeadCostN(sub, 100), n50: a50.n, p50: a50.sum, n100: a100.n, p100: a100.sum, onclick: "addSubStaff(" + sub.id + ",1)" }; })()) +
          buyBtn("substaff10:" + sub.id, subHeadCostN(sub, 10), "coins", "addSubStaff(" + sub.id + ",10)", false, "+10人 ") +
          "</div>" +
          "<div class='rs'>会社Lvを上げる（出力 ×" + fmtDec(subLvMult(sub), 1) + (sub.lv >= SUB_MAX_LV ? "・最大" : " → ×" + fmtDec(subLvMult({ lv: sub.lv + 1, stance: sub.stance }), 1)) + "）</div><div class='dh-btns'>" +
          (sub.lv >= SUB_MAX_LV ? "<span class='tagchip'>MAX</span>" : buyBtn("subscale:" + sub.id, subScaleCost(sub), "coins", "scaleSub(" + sub.id + ")", false, "", stepCosts(SUB_MAX_LV - sub.lv, i => subScaleCost({ ...sub, lv: sub.lv + i }), S.coins))) + "</div>" +
          "<div class='rs'>資産分配（配当率） <b>" + subDiv(sub) + "%</b></div>" +
          "<div class='divbar'><i style='width:" + subDiv(sub) + "%'></i><span class='dtick' style='left:25%'></span><span class='dtick' style='left:50%'></span><span class='dtick' style='left:75%'></span>" + divZones + "</div>" +
          "<div class='divticks'><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>" +
          "<div class='rs'>蓄積中 " + fmt(Math.floor(sub.divAcc || 0)) + "🪙 ・ 目安 +" + fmt(r.coins * subDiv(sub) / 100) + "🪙/分 ・ 残りは人員と会社Lvに再投資</div>" +
          "<div class='rs'>子会社だけ売却（部分EXIT）: 星屑 +" + subDustValue(sub) + " 個 <button onclick='sellSub(" + sub.id + ")'>売却する</button></div>" +
          "</div></div>";
      }
      let foundCard = "<div class='subcol found'>" +
        "<div class='rh'><span>🌱</span><span class='nm'>＋ 新しい子会社を設立</span></div>" +
        "<div class='rs'>設立費 " + fmt(foundCost()) + "🪙 ・ 人員 5 人で発足</div>";
      if(subsFoundOpen){
        for(const g of unlockedGenres())
          foundCard += "<button onclick='foundSub(\"" + g.id + "\")'" + (S.coins < foundCost() ? " disabled" : "") + ">" + g.name + (g.id === eraDemandGenre() ? "（需要）" : "") + "</button> ";
        foundCard += "<button onclick='toggleSubsFound()'>閉じる</button>";
      } else {
        foundCard += "<button onclick='toggleSubsFound()'>ジャンルを選ぶ</button>";
      }
      foundCard += "</div>";
      h += "<h3>🏢 グループ子会社</h3>" +
        "<div class='note' style='font-size:12px'>" + (subs.length ? (subs.length + "社・総勢 " + totalPeople() + "人") : "まだ子会社はありません") + "</div>" +
        groupTotalLine + demandBanner +
        "<div class='subcols'>" + cols + foundCard + "</div>" +
        engineRowsHTML("subs");
    }
  }
  if(currentTab === "factory"){
    const bn = bottleneckInfo();
    h += mgmtSummaryHTML();   /* 経営サマリ（03 パターンA）: タブ最上段に型で固定 */
    h += "<h3>🏭 開発工場</h3>";
    /* 工業拡張・試作（2026-11-20, UX §1.1）: 工場タブ内のサブビュー切替（新タブは作らない） */
    h += "<div class='floorbar' style='margin-bottom:6px'>" +
      "<button class='" + (floorTabView === "line" ? "on" : "") + "' onclick='floorSetTabView(\"line\")'>ライン表示</button>" +
      "<button class='" + (floorTabView === "floor" ? "on" : "") + "' onclick='floorSetTabView(\"floor\")'>フロア編集</button></div>";
    if(floorTabView === "floor"){
      h += floorScreenHTML();
    } else {
    /* 拡張ウェーブ G: 会社の経営状態（負債とブランド）。数値は大きく、説明は短く */
    {
      const d = fmt(Math.round(S.debt || 0)), b = fmt(Math.round(S.brand || 0));
      h += "<div class='statgrid'>" +
        statBlock("技術的負債", d, "生産効率 ×" + fmtDec(debtEff(), 2)) +
        statBlock("ブランド力", b, "品質★の値段 ×" + fmtDec(brandMult(), 2)) +
        "</div>";
      /* バグ外注（ベンダー）はレベルデザイン改修で廃止。負債の返済はお世話係と EXIT のみ */
    }
    /* IA: 信号機図とレート表を1本の帯に統合 (図が主役・数字は大きく)。
       Strip Canon §c.7: 信号機は工場パネルの図に一本化（stageStatus の合算判定）。
       緑=流れている / 黄=素材待ち・溜まり気味 / 赤=バグ詰まり・在庫飽和。
       バーは下流の在庫バッファ。lampdot / lampbar の部品はそのまま使う */
    {
      const stgs = stageStatus();
      const lampCol = l => l === "red" ? "#d9534f" : l === "yellow" ? "#e8b93a" : "#5aa469";
      const cell = (s, val, unit, sub) =>
        "<div class='ratecell pipe-" + s.lamp + "'><div class='rh'><span class='lampdot' style='background:" + lampCol(s.lamp) + "'></span>" + esc(s.name) + "</div>" +
        "<div class='rv'>" + val + " <small>" + unit + "</small></div>" +
        "<span class='lampbar'><i class='" + (s.lamp === "red" ? "bnbar" : "") + "' style='width:" + Math.round(Math.min(1, s.frac || 0) * 100) + "%'></i></span>" +
        "<div class='rs'>" + sub + "</div></div>";
      h += "<div class='ratestrip'>" +
        cell(stgs[0], fmt(S.ideas), "💡 在庫", "着工 S2・M5・L10") +
        cell(stgs[1], fmtDec(productionRate(), 1), "DP/分", "仕掛品 " + fmt(S.wip.code) + " DP") +
        cell(stgs[2], fmtDec(testRate(), 0), "DP/分", "QA " + fmtDec(qaRate(), 1) + " バグ/分 ・ 仕掛品 " + fmt(S.wip.tested)) +
        cell(stgs[3], fmtDec(buildRate(), 0), "DP/分", "仕掛品 " + fmt(S.wip.built) + " DP") +
        cell(stgs[4], fmtDec(shipRate(), 0), "DP/分", S.project ? "現プロジェクト " + Math.min(100, Math.round(S.projectDP / S.project.totalDP * 100)) + "%" : "") +
        "</div>";
    }
    if(bn.isBn){
      h += "<div class='bn' style='margin-top:5px'>⚠️ ボトルネック: "+bn.worst.name+"工程（"+fmtDec(bn.worst.rate, 0)+
        " DP/分 ← 生産 "+fmtDec(bn.prod, 1)+" DP/分）"+
        " <button onclick='gotoBottleneckFix()'>対策を見る</button></div>";
    } else {
      h += "<div class='ok' style='margin-top:5px'>✅ ラインは順調です（生産 "+fmtDec(bn.prod, 1)+" DP/分）</div>";
    }
    /* 段階5: 第2ラインは廃止。開発部 Lv3 の並行開発で作る手が増える（テスト以降は共有） */
    h += "<div class='note' style='margin-top:6px'>🏭 並行開発: " + (delegated("prog", 3)
      ? "稼働中（開発部の実装 ×" + fmtDec(parallelDevMult(), 1) + "。テスト以降の工程は共有なので、下流が詰まりやすくなります）"
      : "開発部を Lv3 にすると、開発部の実装が +50%（部長＝開発部の猫が1匹以上いること）") + "</div>";
    h += "<h3 style='margin-top:12px'>⬆️ 工程アップグレード</h3>";
    h += engineRowsHTML("line");   /* 段階4: 本社ラインの強化の列（作品の売上） */
    /* 工程の区切り見出しは廃し、工程名は各カードのチップで示す (1グリッド化) */
    h += "<div class='buygrid'>";
    for(const def of UPGRADE_DEFS){
      if(def.id === "bot") continue;   /* ボットは「同僚」枠としてグリッドの外に別掲 */
      const lv = S.upgrades[def.id]||0, cost = upgradeCost(def, lv), maxed = lv>=def.max && !def.oc;
      h += "<div class='item buy slim' data-fix='up:"+def.id+"'><div><span class='nm'>"+def.name+"</span> <span class='lvbadge'>Lv"+lv+"</span>" + (def.oc && lv >= 100 ? " <span class='tagchip'>限界突破可</span>" : "") + " <span class='tagchip'>"+def.stage+"</span>"+
        dsLine(def.eff || "")+"</div>"+
        (maxed ? "<span class='tagchip'>MAX（ここまで）</span>" : buyBtn("up:"+def.id, cost, "coins", "buyUpgrade(\""+def.id+"\")", false, "", stepCosts(def.oc ? Infinity : def.max - lv, i => upgradeCost(def, lv + i), S.coins)))+"</div>";
    }
    h += "</div>";
    /* 子ねこボットは「道具」でなく「同僚」: 解放は仲間 (Stage 4) と同じ。
       それまではシルエット (条件は累計コインのバー) */
    if(tutLocked(TUT_STAGE.STAFF, (S.upgrades.bot || 0) > 0)){
      h += secLockHTML("🤖", "子ねこボット",
        [["🪙", Math.floor(S.totals.coinsEarned), 220, "累計コイン（仲間の解放条件）"]],
        "仲間が増える頃に、ボットも仲間にできるにゃ");
    } else {
      const bdef = UPGRADE_DEFS.find(u => u.id === "bot");
      const blv = S.upgrades.bot || 0, bcost = upgradeCost(bdef, blv), bmaxed = blv >= bdef.max && !bdef.oc;
      h += "<div class='item buy slim' data-fix='up:bot'><div><span class='nm'>"+bdef.name+"</span> <span class='lvbadge'>Lv"+blv+"</span>" + (blv >= 100 ? " <span class='tagchip'>限界突破可</span>" : "") + " <span class='tagchip'>"+bdef.stage+"</span>"+
        dsLine(bdef.eff || "")+"</div>"+
        (bmaxed ? "<span class='tagchip'>MAX（ここまで）</span>" : buyBtn("up:bot", bcost, "coins", "buyUpgrade(\"bot\")", false, "", stepCosts(bdef.oc ? Infinity : bdef.max - blv, i => upgradeCost(bdef, blv + i), S.coins)))+"</div>";
    }
    /* 再設計 B7: 経営方針の UI は売却カードの中へ一本化した（この旧位置には何も残さない） */
    const pv = prestigePreview();
    /* 星屑ショップ: 買えるものだけを行にし、購入済み・MAX はチップに畳む */
    let dustRows = "", dustChips = "";
    for(const def of DUST_PERKS){
      if(def.lv){
        /* Sprint 4: レベル制の特典（反復購入） */
        const lv = perkLv(def.id), maxed = lv >= def.maxLv;
        const cost = Math.ceil(def.baseCost * Math.pow(def.costMul, lv));
        if(maxed){ dustChips += "<span class='featchip done'>✅ "+def.name+" MAX</span>"; continue; }
        /* 段階6: 枝は「いまの効き」と「この会社の列の投資でどれだけ強まっているか」を出す。
           何が上がるか (def.desc) を必ず先に置く (倍率だけでは対応付けが分からない・sakuri 指摘 2026-11-20) */
        const desc = def.branch
          ? def.desc + " ×" + fmtDec(branchMult(def.id), 2) + "（次 ×" + fmtDec((1 + 0.15 * (lv + 1) * (1 + branchInvest(def.branch) / 20)), 2) + "）"
          : (def.desc || "");
        dustRows += "<div class='item buy slim' data-fix='perk:"+def.id+"'><div><span class='nm'>"+def.name+"</span> <span class='lvbadge'>Lv"+lv+"</span>"+
          dsLine(desc)+"</div>"+
          buyBtn("perk:"+def.id, cost, "dust", "buyDustPerk(\""+def.id+"\")", false, "強化 ", stepCosts(def.maxLv - lv, i => Math.ceil(def.baseCost * Math.pow(def.costMul, lv + i)), S.dust))+"</div>";
        continue;
      }
      if(hasPerk(def.id)){ dustChips += "<span class='featchip done'>✅ "+def.name+"</span>"; continue; }
      dustRows += "<div class='item buy slim' data-fix='perk:"+def.id+"'><div><span class='nm'>"+def.name+"</span>"+dsLine(def.desc || "")+"</div>"+
        buyBtn("perk:"+def.id, def.cost, "dust", "buyDustPerk(\""+def.id+"\")")+"</div>";
    }
    const dustBody = (dustRows ? "<div class='buygrid'>"+dustRows+"</div>" : "") +
      (dustChips ? "<div class='feats'>"+dustChips+"</div>" : "");
    /* 再設計 B7（ux-r3 §3）: 売却まわりは常時展開の売却カード1枚に統合した（旧二態は廃止）。
       要素の並びは固定: 1見出し → 2比例枠バー → 3受け取るものの予告 →
       4役員・ベテランの選出 → 5売却ボタン → 6売却実績の節目。星屑ショップは直下の fold
       （旧3の次期方針の行は 2026-11-11 方針システム撤去で削除） */
    const prestigeBtn = "<button class='primary' onclick='prestigeAsk()' "+(pv.gain<3?"disabled":"")+">会社を売却する（星屑 +"+pv.gain+"）</button>";
    /* 再設計 C3: 売却の内訳（星屑の出どころ＋売却実績の内訳） */
    const pb = prestigeBreakdown();
    const pbTxt = "星屑: 比例枠 " + pb.propPart + " 個" + (pb.sqrtPart > 0 ? "＋√域 " + pb.sqrtPart + " 個" : "") +
      " ／ 売却実績 +" + (pb.ptsSize + pb.ptsEra) + "（大きさ " + pb.ptsSize + (pb.ptsEra ? "＋時代ボーナス " + pb.ptsEra : "") + "）";

    if(tutLocked(TUT_STAGE.PRESTIGE, tutOwnsDust())){
      /* チュートリアル導線: 引っ越しと星屑ショップは卒業 (Stage 7) の深層。
         それまでは正体を伏せた深部シルエットだけを見せる（扱いはカード単位で引き継ぐ） */
      h += "<div class='seclock'><div class='seclock-head'><span class='silh'>⭐</span><span>？？？</span>" +
        "<span class='fold-sum'>🔒 深いところにある何か</span></div>" +
        condBarsHTML([["⭐", pv.gain, 3, "星屑（今回の実績ぶん）"]]) +
        "<div class='lockline'>🐱 まだ内緒にゃ。たくさん作ると分かるよ</div></div>";
    } else {
      const cap = dustGainCap(), peak = S.runPeakValue || 0, baseGain = dustGainFromValue(peak);
      const capVal = dustValueForGain(cap), barScale = Math.max(capVal, peak, 1);
      const greenW = Math.round(Math.min(peak, capVal) / barScale * 1000) / 10, amberW = Math.round(Math.max(0, peak - capVal) / barScale * 1000) / 10;
      const knowAdd = knowPreview().reduce((a, x) => a + (x.add || 0), 0);
      if(prestigeConfirm){
        h += prestigeCertHTML(pv, pb, knowAdd);
      } else {
      h += "<div class='item' style='border-color:var(--gold-d);margin-top:12px'>" +
        /* 1: 見出し（いま売ると星屑 +N を併記） */
        "<div><span class='sock'>🏢</span><span class='nm'>会社を売却する</span> <b>いま売ると星屑 +" + pv.gain + "</b>" + (pv.gain >= 3 ? "" : " <span class='tagchip'>3個から売却可能</span>") + "</div>" +
        "<div class='ds'>この会社も、だいぶ育ちました。</div>" +
        /* 2: 比例枠バー＋次の星屑までの残量 */
        "<div style='margin-top:7px'><div class='ds'>企業価値の最高 " + fmt(peak) + "（比例枠 " + cap + " 個まで比例、それ以上は逓減）</div>" +
        "<div style='position:relative;height:8px;background:#1a1a1a;border:1px solid var(--line);margin-top:2px'>" +
        "<span style='position:absolute;left:0;top:0;height:100%;width:" + greenW + "%;background:#5aa469'></span>" +
        (amberW > 0 ? "<span style='position:absolute;left:" + greenW + "%;top:0;height:100%;width:" + amberW + "%;background:#e8b93a'></span>" : "") + "</div>" +
        "<div class='ds'>" + (baseGain < cap
          ? "比例枠: あと " + (cap - baseGain) + " 個ぶん比例で伸びます ・ 次の星屑まで あと企業価値 " + fmt(Math.ceil(nextDustResidual()))
          : "比例枠を超えています（ここから先は伸びが鈍ります） ・ 次の星屑まで あと企業価値 " + fmt(Math.ceil(nextDustResidual()))) + "</div>" +
        (baseGain < cap
          ? "<div class='ds' style='color:#7ba05b'>いまが売りどきです——伸びが素直なうちに売れる、気持ちのいい卒業になります。</div>"
          : "<div class='ds'>売りどきは少し過ぎました。ここからは伸びがゆるやかです。——それでも、いつ売るかはあなたが決めることです。</div>") + "</div>" +
        /* 3: 受け取るものの予告（何が伸びるかが主役。内訳は一段落として小さく後ろへ） */
        "<div style='margin-top:8px;border-top:1px solid var(--line);padding-top:6px'><div class='ds'>この売却で受け取るもの</div>" +
        "<div class='statgrid'>" +
        statBlock("⭐ 星屑", "+" + fmt(pv.gain), "") +
        statBlock("🎖 売却実績", "+" + (pb.ptsSize + pb.ptsEra), "現在 " + eraExitPts() + " / " + HOLD_EXITS) +
        (knowAdd > 0 ? statBlock("📚 知見", "+" + fmtDec(knowAdd, 1), "") : "") +
        statBlock("⚡ 生産倍率", "×" + fmtDec(pv.nextMult, 2), "いま ×" + fmtDec(pv.curMult, 2)) +
        "</div>" +
        (pv.subGain > 0 ? "<div class='ds'>うち子会社ぶん（目安）: 星屑 約 " + pv.subGain + " 個</div>" : "") +
        "<div class='pbreak'>内訳: " + pbTxt + "<br>リセット: " + pv.resets.join("・") + " ／ 引き継ぎ: " + pv.keeps.map(esc).join("・") + " ／ 最高到達社格: " + rankName(S.maxStudioLv || S.studioLv) + "</div></div>" +
        /* 4: 役員・ベテランの選出 */
        execSelectHTML() +
        /* 5: 売却ボタン */
        "<div style='margin:7px 0'>" + prestigeBtn + "</div>" +
        /* 6: 売却実績の節目 */
        exitMsHTML() +
        "</div>";
      }
      h += foldSec("dustshop", false, "⭐ 星屑ショップ", "所持 " + fmt(S.dust) + " ⭐", dustBody);
    }
    /* 第2ウェーブ J: ホールディングス化（第2層）。条件が遠いうちは出さず、
       近づいたら進捗、揃ったらカード、持株化後はレガシー技術の店が出る */
    if(!tutLocked(TUT_STAGE.PRESTIGE, tutOwnsDust())){
      const hp = holdingsPreview();
      if(hp.can){
        h += "<div class='item' style='border-color:var(--gold-d);margin-top:12px'><div class='buy'><div>" +
          "<span class='sock'>🏛️</span><span class='nm'>ホールディングス化できます！</span>" +
          "<div class='ds'>グループ全体を持株会社化して、星団 <b>+" + hp.gain + "</b> を得ます。星屑と星屑特典は畳まれますが、星屑倍率の土台は <b>×" + fmt(hp.baseNow) + " → ×" + fmt(hp.baseNext) + "</b> に上がって残ります（レガシー技術・作品棚・実績・最高到達社格も残ります）</div></div>" +
          (holdingsConfirm ? "" : "<button class='primary' onclick='holdingsAsk()'>持株化する（星団 +" + hp.gain + "）</button>") + "</div>" +
          (holdingsConfirm ? "<div style='margin-top:7px;border-top:1px solid var(--line);padding-top:7px'>" + holdingsCertHTML(hp) + "</div>" : "") + "</div>";
      } else if((S.prestiges || 0) >= 1 || (S.maxStudioLv || 1) >= 5){   /* 再設計 B7: 進捗の出現を初回 EXIT 後へ前倒し（旧: 社格5 or EXIT 5回） */
        h += foldSec("holdings", false, "🏛️ ホールディングス化（第2層）", "星団 +" + hp.gain + " 個ぶん",
          "<div class='ds'>時代とは、持株化から次の持株化までのこと。いまは『" + eraName() + "』です。</div>" +
          "<div class='ds'>この時代: EXIT " + ((S.prestiges || 0) - (S.eraStartPrestiges || 0)) + " 回／集めた星屑 " + fmt(S.eraDust || 0) + " 個" + (hp.can ? "／<b>時代を終わらせる準備ができました。</b>" : "") + "</div>" +
          kv("最高到達社格", hp.cond.lv6 ? rankName(S.maxStudioLv || S.studioLv) + " ✅" : "あと " + (6 - (S.maxStudioLv || S.studioLv || 1)) + " 段階で大企業（現在 " + rankName(S.maxStudioLv || S.studioLv) + "）") +
          kv("子会社", hp.cond.subs ? ((S.subs || []).length) + " / 2 社 ✅" : "あと " + (2 - (S.subs || []).length) + " 社（現在 " + (S.subs || []).length + " / 2 社）") +
          kv("売却実績", hp.cond.exits ? "🎖 " + eraExitPts() + " / " + HOLD_EXITS + " ✅" : "あと " + (HOLD_EXITS - eraExitPts()) + "（現在 🎖 " + eraExitPts() + " / " + HOLD_EXITS + "・EXIT 1回で +1・星屑100個以上の売却で +2・300個以上で +3・この時代の通算星屑が条件に届いたあとの EXIT は +1）") +
          kv("この時代の通算星屑", hp.cond.era ? fmt(S.eraDust || 0) + " / " + fmt(HOLD_ERA_DUST) + " 個 ✅" : "あと " + fmt(HOLD_ERA_DUST - (S.eraDust || 0)) + " 個（現在 " + fmt(S.eraDust || 0) + " / " + fmt(HOLD_ERA_DUST) + " 個・星団は 1,000 個で初回 4 個、2回目以降 3 個、粘るほど階段で増えます）") +
          kv("次の星団", (() => { const ed = S.eraDust || 0, nx = CLUSTER_STEPS.find(t => ed < t); return nx ? "あと " + fmt(nx - ed) + " 個（時代の累計星屑 " + fmt(nx) + " 個で星団 +1）" : "頭打ち（この時代の星団は最大 11 個）"; })()) +
          kv("時代のしるし", (() => { const ed = S.eraDust || 0; let marked = false; return ERA_MILESTONES.map(m => { const met = ed >= m.at; const res = (!met && !marked) ? (marked = true, " ・ あと " + fmt(m.at - ed) + " 個") : ""; return (met ? "✅ " : "○ ") + m.desc + "（" + m.name + "）" + res; }).join("<br>"); })()) +
          kv("星屑倍率の土台（持株化で残る）", "×" + fmt(hp.baseNow) + " → 持株化で ×" + fmt(hp.baseNext)) +
          eraRecordsHTML());
      }
      if((S.holdings || 0) > 0 || (S.legacy || 0) > 0){
        let techRows = "", techChips = "";
        for(const def of LEGACY_TECHS){
          if(hasLegacyTech(def.id)){ techChips += "<span class='featchip done'>✅ " + def.name + "</span>"; continue; }
          const locked = def.req && !hasLegacyTech(def.req);
          techRows += "<div class='item buy slim'><div><span class='nm'>" + def.name + "</span>" +
            dsLine(locked ? "先に『" + (LEGACY_TECHS.find(t => t.id === def.req) || {}).name + "』が必要" : (def.desc || "")) + "</div>" +
            "<button class='buybtn' onclick='buyLegacyTech(\"" + def.id + "\")'" + (((S.legacy || 0) < def.cost || locked) ? " disabled" : "") + "><span class='pricetag'>" + def.cost + " 🌌</span></button></div>";
        }
        /* レベルデザイン改修: 星団の無限シンク「恒久R&D投資」（全技術取得で解放） */
        const rdBody = allLegacyOwned()
          ? "<div class='buygrid'><div class='item buy slim'><div><span class='nm'>恒久研究（星屑増幅）</span> <span class='lvbadge'>Lv" + (S.rdInvest || 0) + "</span>" +
            "<div class='ds'>星屑1個あたりの生産ボーナス +10%ポイント（現在 +" + Math.round(dustBonusEff() * 100) + "%/個）。上限なし・持株化でも残ります</div></div>" +
            "<button class='buybtn' onclick='buyRdInvest()'" + ((S.legacy || 0) < rdInvestCost() ? " disabled" : "") + "><span class='pricetag'>" + rdInvestCost() + " 🌌</span></button></div></div>"
          : "<div class='ds'>🔒 レガシー技術を全部そろえると解放</div>";
        const techBody = (techRows ? "<div class='buygrid'>" + techRows + "</div>" : "") +
          (techChips ? "<div class='chiprow'>" + techChips + "</div>" : "") + rdBody;
        h += foldSec("legacy", false, "🌌 " + spaceName("legacy", "レガシー技術"), "所持 " + fmt(S.legacy || 0) + " 🌌 ・ 持株化 " + (S.holdings || 0) + " 回", techBody);
      }
    }
    /* 第2ウェーブ K: チャレンジ周回（設立直後のエントリー・放棄無償・報酬は永続） */
    if(!tutLocked(TUT_STAGE.PRESTIGE, tutOwnsDust())){
      if(S.challenge){
        const cdef = challengeDef(S.challenge.id);
        if(cdef){
          const prog = S.challenge.id === "black"
            ? "企業価値の最高 " + fmt(S.runPeakValue || 0) + " / " + fmt(BLACK_GOAL_DUST * dustValueUnit()) + ((S.runPeakValue || 0) < BLACK_GOAL_DUST * dustValueUnit() ? "（あと " + fmt(BLACK_GOAL_DUST * dustValueUnit() - (S.runPeakValue || 0)) + "）" : "")
            : "リリース " + Math.min(3, Math.max(0, (S.totals.releases || 0) - (S.challenge.rel0 || 0))) + " / 3 本";
          h += "<div class='item' style='border-color:var(--gold-d);margin-top:12px'><div class='buy'><div>" +
            "<span class='sock'>🎯</span><span class='nm'>チャレンジ中: " + cdef.name + "</span>" +
            "<div class='ds'>" + cdef.rule + "<br>目標: " + cdef.goal + "（" + prog + "）／ 報酬: " + cdef.reward + "</div></div>" +
            "<button onclick='abandonChallenge()'>やめる</button></div></div>";
        }
      } else {
        let chRows = "";
        for(const cdef of CHALLENGE_DEFS){
          const owned = S.challengeRewards && S.challengeRewards[cdef.id];
          chRows += "<div class='item buy slim'><div><span class='nm'>" + cdef.name + "</span>" + (owned ? " <span class='tagchip'>✅ 報酬獲得済み</span>" : "") +
            "<div class='ds'>" + cdef.rule + "<br>目標: " + cdef.goal + " ／ 報酬: " + cdef.reward + "</div></div>" +
            "<button class='buybtn' onclick='startChallenge(\"" + cdef.id + "\")'" + (challengeStartable(cdef.id) ? "" : " disabled") + "><span class='buy-act'>挑戦する</span></button></div>";
        }
        const anyStartable = CHALLENGE_DEFS.some(c => challengeStartable(c.id));
        const minorityBlocked = !challengeStartable("minority") && (S.staff || []).length > 6 && (challengeStartable("black") || challengeStartable("idle"));
        const chNote = (anyStartable ? "" : "<div class='note'>チャレンジは、その会社で初めてリリースする前だけ受けられます。初回 EXIT のあと解放されます</div>") +
          (minorityBlocked ? "<div class='note'>スタッフが7人以上の会社では少数精鋭は受けられません</div>" : "");
        const ownedN = S.challengeRewards ? Object.keys(S.challengeRewards).length : 0;
        h += foldSec("challenge", false, "🎯 チャレンジ", ownedN ? "報酬 " + ownedN + " / 3 獲得" : "縛りプレイで永続報酬", chRows + chNote);
      }
    }
    /* 第2ウェーブ L: 市場トレンド（価格の流れと開発方針・自社IP の台帳） */
    {
      ensureTrend();
      const t = S.trend;
      const gName = id => { const g = GENRES.find(x => x.id === id); return g ? g.name : "？"; };
      let trBody = kv("📈 ブーム（価格 ×1.5）", gName(t.boom)) +
        kv("📉 不況（価格 ×0.7）", gName(t.slump)) +
        kv("次の入れ替えまで", "あと " + Math.max(1, TREND_CYCLE_SHIPS - (t.ships || 0)) + " 本（出荷）");
      if(hasLegacyTech("forecast")) trBody += kv("🔮 トレンド予報（次の流れ）", "📈 " + gName(t.nextBoom) + " ／ 📉 " + gName(t.nextSlump));
      trBody += "<div class='stagehead'>開発ジャンルの方針（重みづけ・固定にはならない）</div><div>" +
        "<button onclick='setDevGenrePref(null)'" + (!S.devGenrePref ? " class='primary'" : "") + ">おまかせ</button> " +
        GENRES.map(g => "<button onclick='setDevGenrePref(\"" + g.id + "\")'" + (S.devGenrePref === g.id ? " class='primary'" : "") + ">" + g.name + "</button>").join(" ") + "</div>";
      if((S.ips || []).length){
        trBody += "<div class='stagehead'>🏷 自社IP（" + S.ips.length + " / 3）・シリーズの相乗: 子会社の売上 +" + Math.round((seriesSubMult() - 1) * 100) + "%・依頼達成ボーナス +" + Math.round((seriesReqMult() - 1) * 100) + "%</div>" + S.ips.map(ip =>
          kv("『" + esc(ip.name) + "』", "シリーズ売上 +" + fmtRate(seriesRate(ip)) + "🪙/秒")).join("");
      }
      h += foldSec("trend", false, "📊 市場トレンド", "📈 " + gName(t.boom) + " ／ 📉 " + gName(t.slump), trBody);
    }
    }   /* フロア編集サブビューとの else（工業拡張・試作） */
  }
  if(currentTab === "click"){
    h += "<h3>👆 応援クリック</h3>";
    /* IA: 威力は文章でなく大きな数字で。説明は1行だけに圧縮 */
    h += "<div class='statgrid'>" +
      statBlock("1クリックの威力", fmtClickDP(clickShownDP()), "DP") +
      statBlock("コンボ上限", "×" + fmtDec((1 + comboCapBonus()), 2), "") +
      statBlock("会心", Math.round(critRate()*100) + "%", "当たると ×10") +
      statBlock("通算クリック", fmt(S.totals.clicks), "回") +
      "</div>";
    /* 拡張ウェーブ F: オーバークロックの状態と発動（帯のゲージからも発動できる） */
    {
      const g = S.fever ? Math.floor(S.fever.gauge || 0) : 0;
      const act = feverActive();
      h += "<div class='kv'><span>⚡ オーバークロック</span><b>" +
        (act ? "発動中！ あと " + Math.ceil((feverUntil - Date.now()) / 1000) + " 秒（生産×5・クリック×3）"
             : "ゲージ " + g + "%" + (g >= 100 ? " — 発動できます！" : "（実作業と応援で貯まります・蓄熱で生産 +" + Math.round(FEVER.passiveMax * g) + "%）")) + "</b></div>";
      /* 押せない理由をボタン自体に書く (ゲージが満タンになると押せる) */
      if(!act) h += "<button " + (g >= 100 ? "" : "disabled") + " onclick=\"activateFever()\">" + (g >= 100 ? "⚡ オーバークロック発動（30秒）" : "⚡ オーバークロック（ゲージ100%で発動）") + "</button>";
    }
    h += "<h3 style='margin-top:12px'>応援強化（所持 応援P "+fmt(S.cheerP || 0)+"）</h3>";
    h += "<div class='buygrid'>";
    for(const def of CLICK_DEFS){
      const lv = S.clickUp[def.id]||0, cost = clickCost(def, lv), maxed = lv>=def.max;
      h += "<div class='item buy slim' data-fix='click:"+def.id+"'><div><span class='nm'>"+def.name+"</span> <span class='lvbadge'>Lv"+lv+"</span>"+
        dsLine(def.eff || "")+"</div>"+
        (maxed ? "<span class='tagchip'>MAX</span>" : buyBtn("click:"+def.id, cost, "cheerP", "buyClickUp(\""+def.id+"\")", false, "", stepCosts(def.max - lv, i => clickCost(def, lv + i), S.cheerP || 0)))+"</div>";
    }
    h += "</div>";
    const clickLog = kv("通算クリック", fmt(S.totals.clicks) + " 回") +
      kv("会心", fmt(S.totals.crits) + " 回") +
      kv("捕まえた金のフィッシュ", fmt(S.totals.goldFish) + " 匹") +
      kv("叩いたイベントバグ", fmt(S.totals.eventBugs) + " 匹");
    h += foldSec("clicklog", false, "📊 応援の記録", "🐟 "+fmt(S.totals.goldFish)+" 匹 ・ 🐛 "+fmt(S.totals.eventBugs)+" 匹", clickLog);
  }
  if(currentTab === "shelf"){
    h += "<h3>📚 作品棚（"+S.shelf.length+"作品）</h3>";
    /* 段階4: 作品棚の強化の列（ここに積むと作品棚が主役になる） */
    h += "<div class='note' style='font-size:12px'>棚の売上 <b>"+fmtRate(catalogRate())+"🪙/秒</b> ・ 並んでいる作品 "+(S.catalog || []).length+" / "+catalogMax()+" 本</div>" + engineRowsHTML("catalog");
    if(!S.shelf.length) h += "<div>まだ作品がありません。最初のリリースをお楽しみに。</div>";
    /* IA: 作品は背表紙カードのグリッドで (1行リストの縦伸びを解消) */
    h += "<div class='shelfgrid'>";
    for(const w of S.shelf){
      h += "<div class='workcard'><div><span class='sock sm'>📖</span><span class='nm'>『"+esc(w.name)+"』</span></div>"+
        "<div class='chiprow' style='margin-top:5px'><span class='tagchip'>"+esc(w.genreName)+"</span><span class='tagchip'>"+w.size+"</span>"+(w.q?"<span class='tagchip'>"+starText(w.q)+"</span>":"")+"</div>"+
        (w.highlight ? "<div class='wc-hl'>✨ "+esc(w.highlight)+"</div>" : "")+
        "<div class='wc-stats'>"+esc(w.date)+" リリース ・ 開発 "+w.devMin+"分 ・ "+fmt(w.lines)+"行 ・ バグ "+w.bugs+"匹 ・ 昼寝 "+w.naps+"回</div></div>";
    }
    h += "</div>";
  }
  if(currentTab === "requests"){
    h += "<h3>📮 依頼ボード</h3>";
    h += engineRowsHTML("sales");   /* 段階4: 営業の強化の列 */
    if(S.bigDeal){
      const bd = S.bigDeal, leftMin = Math.max(0, Math.ceil((bd.expiresAt - Date.now()) / 60000));
      h += "<div class='item' style='border-color:var(--gold-d)'><div class='buy'><div><span class='sock'>🌟</span><span class='nm'>大型案件：" + esc(bd.client) + "</span>" +
        "<div class='ds'>「" + esc(bd.genreName) + "」の L サイズの大作・品質★" + BIG_DEAL_STARS + "以上で満額 ・ コイン+250% ・ 担当：" + bd.repName + " ・ ⏳ あと約" + leftMin + "分</div></div>" +
        "<span><button class='primary' onclick='acceptBigDeal()' " + (S.activeRequest ? "disabled" : "") + ">受ける</button> " +
        "<button onclick='declineBigDeal()'>見送る</button></span></div></div>";
    }
    if(S.activeRequest){
      const r = S.activeRequest;
      h += "<div class='item slim'><span class='sock'>📌</span><span class='nm'>受注中：" + esc(r.client) + "</span>" +
        "<div class='ds'>次の作品（" + esc(r.genreName) + "）をリリースで達成（コイン+" + Math.round((typeof r.bonus === "number" ? r.bonus : 0.6) * requestBonusMult() * 100) + "%・研究P+1）" +
        (r.tier ? " ・ クライアント: " + REQUEST_TIERS[r.tier].name : "") +
        (r.reqStars ? " ・ 品質★" + r.reqStars + "以上で満額（未満は半額）" : "") +
        (r.reqSize ? (r.reqStars ? " ・ " + r.reqSize + "サイズで作る" : " ・ " + r.reqSize + "サイズ以上で満額（未満は半額）") : "")   /* reqStars の無い依頼は v2.28 以前に受けたもの（従来の規則で判定） */ +
        (r.repName ? " ・ 担当: " + r.repName : "") +
        (r.deadlineAt ? " ・ ⏰ 納期 あと約 " + Math.max(0, Math.ceil((r.deadlineAt - Date.now()) / 60000)) + "分" : "") + "</div>" +
        "<div style='margin-top:5px'><button onclick='dropRequest()'>見送る（差し替え）</button></div></div>";
    }
    S.requests.forEach((r,i)=>{
      h += "<div class='item buy slim'><div><span class='sock'>📨</span><span class='nm'>" + esc(r.client) + "</span><div class='ds'>" + esc(r.text) + "</div></div>" +
        "<button onclick='acceptRequest(" + i + ")' " + (S.activeRequest && S.activeRequest.big ? "disabled" : "") + ">受ける</button></div>";
    });
    if(!S.requests.length && !S.activeRequest) h += "<button onclick='genRequests();save();renderPanel()'>依頼を探す</button>";
    /* Phase C: 希望ジャンル（プレイヤーの方針）。営業は力量が高いほど寄せて取る */
    {
      let chips = "<button onclick='setReqGenrePref(null)'" + (!S.reqGenrePref ? " class='primary'" : "") + ">おまかせ</button> ";
      for(const g of unlockedGenres())
        chips += "<button onclick='setReqGenrePref(\"" + g.id + "\")'" + (S.reqGenrePref === g.id ? " class='primary'" : "") + ">" + g.name + "</button> ";
      h += "<div class='item slim'><div><span class='sock'>🧭</span><span class='nm'>希望ジャンル</span>" +
        "<div class='ds'>営業が取ってくる依頼の寄せ先です（営業がいると効きます）</div>" +
        "<div style='margin-top:5px'>" + chips + "</div></div></div>";
    }
  }
  if(currentTab === "research"){
    h += "<h3>🔬 研究（研究P "+fmt(S.rp)+"）</h3>";
    /* IA: 進められる研究だけをカードに。完了分はチップに畳んで折りたたみへ */
    let resCards = "", resDone = "", resDoneN = 0;
    for(const def of RESEARCH_DEFS){
      if(S.research[def.id]){ resDone += "<span class='featchip done'>✅ "+def.name+"</span>"; resDoneN++; continue; }
      const reqDef = def.tier === 2 ? RESEARCH_DEFS.find(r => r.id === def.requires) : null;
      const locked = reqDef && !S.research[def.requires];
      resCards += "<div class='item buy slim' data-fix='res:"+def.id+"'><div><span class='nm'>"+def.name+"</span>"+
        (def.tier === 2 ? " <span class='tagchip'>ティア2</span>" +
          (reqDef ? " <span class='tagchip'>"+(locked ? "🔒 前提: " : "✅ 前提: ")+reqDef.name+"</span>" : "") : "")+
        dsLine(def.desc || "")+"</div>"+
        buyBtn("res:"+def.id, def.cost, "rp", "buyResearch(\""+def.id+"\")", locked)+"</div>";
    }
    if(resCards) h += "<div class='buygrid'>"+resCards+"</div>";
    else h += "<div class='note' style='font-size:12px'>🎓 この会社の研究はすべて済みました。残りの研究P は売却のときジャンル知見になります</div>";
    /* 段階5: ジャンル知見（会社を売っても残る）。いまの Lv と、売却したら増える分 */
    {
      const pv = knowPreview();
      let rows = "";
      for(const g of GENRES){
        const pts = (S.genreKnow && S.genreKnow[g.id]) || 0, add = (pv.find(x => x.g === g.id) || { add: 0 }).add;
        if(!(pts > 0) && !(add > 0)) continue;
        const lv = knowLvFor(pts), nextPts = Math.pow(lv + 1, 2), lv2 = knowLvFor(pts + add);
        rows += "<div class='item slim'><div><span class='nm'>" + g.name + "</span> <span class='lvbadge'>Lv" + lv + "</span>" +
          (lv2 > lv ? " <span class='tagchip'>売却で Lv" + lv2 + "</span>" : "") +
          "<div class='ds'>" + g.name + "の作品の値段 +" + (lv * 10) + "% ・ 知見 " + fmtDec(pts, 1) + " ・ 次の Lv まで あと " + fmtDec(nextPts - pts, 1) +
          (add > 0 ? " ・ 売却で +" + fmtDec(add, 1) : "") + "</div></div></div>";
      }
      h += "<h3 style='margin-top:12px'>📚 ジャンル知見（会社を売っても残る）</h3>" +
        (rows ? "<div class='buygrid'>" + rows + "</div>" : "<div class='note' style='font-size:12px'>まだ知見はありません。作品を出して研究P を残したまま売却すると貯まります</div>");
    }
    h += indResearchHTML();   /* 工業の研究（永続）: 初 EXIT 後に出現 */
    if(resDone) h += foldSec("resdone", false, "✅ 完了した研究", resDoneN+" 件", "<div class='feats'>"+resDone+"</div>");
  }
  if(currentTab === "stats"){
    const t = S.today, T = S.totals;
    h += "<h3>📊 今日の記録（"+t.date+"）</h3>";
    /* IA: 今日の数字は大きなスタットで。通算は折りたたみに (たまに見るだけ) */
    h += "<div class='statgrid'>" +
      statBlock("⌨️ タイピング", fmt(t.keys), "回") +
      statBlock("🖱️ カーソル移動", fmtDec((t.cursorPx/3779), 1), "m") +
      statBlock("💻 書いたコード", fmt(t.lines), "行") +
      statBlock("🐛 叩いたバグ", fmt(t.bugs), "匹") +
      statBlock("📝 コミット", fmt(t.commits), "回") +
      statBlock("🎉 リリース", fmt(t.releases), "作品") +
      "</div>";
    h += "<h3 style='margin-top:12px'>🏅 実績スタンプ（" + STAMP_DEFS.filter(st => S.stamps[st.id]).length + " / " + STAMP_DEFS.length + "）</h3>";
    for(const st of STAMP_DEFS){
      const got = S.stamps[st.id];
      /* Sprint 4: 未取得スタンプにも進捗 (現在値/目標) を出す (C2-P2-7) */
      let progTxt = !got && st.hint ? "<br><small>" + esc(st.hint) + "</small>" : "";
      if(!got && st.prog){
        const pr = st.prog(S);
        progTxt += "<br><small>(" + fmt(Math.min(pr[0], pr[1])) + " / " + fmt(pr[1]) + ")</small>";
      }
      /* v2.26.1: 小芝居のある場面は ▶ でもう一度見られる（見た場面も、時期を過ぎて飛ばした場面も） */
      const replay = got && S.skits && S.skits[st.id] ? " <button class='stamp-play' type='button' title='小芝居をもう一度見る' onclick='playSkit(\"" + st.id + "\")'>▶</button>" : "";
      h += "<span class='stamp "+(got?"got":"lock")+"'>"+(got?"🏅":"🔒")+" "+esc(st.name)+replay+(got?"<br><small>"+esc(got)+"</small>":progTxt)+"</span>";
    }
    const totalsHTML = kv("タイピング", fmt(T.keys)+" 回") + kv("カーソル移動", fmtDec((T.cursorPx/3779/1000), 2)+" km") +
      kv("コード", fmt(T.lines)+" 行") + kv("叩いたバグ", fmt(T.bugsSquashed)+" 匹") +
      kv("コミット", fmt(T.commits)+" 回") + kv("リリース", fmt(T.releases)+" 作品") +
      kv("稼いだコイン", fmt(T.coinsEarned)+" 🪙") + kv("昼寝", fmt(T.naps)+" 回") +
      kv("スタッフ雇用", fmt(T.hired)+" 人") + kv("応援クリック", fmt(T.clicks)+" 回") +
      kv("一緒にいた時間", Math.round(T.playSec/60)+" 分");
    h += foldSec("totals", false, "📈 通算の記録", "リリース "+fmt(T.releases)+" 作品 ・ "+Math.round(T.playSec/60)+" 分", totalsHTML);
  }
  if(currentTab === "howto"){
    h += howtoHTML();
  }
  if(currentTab === "interior"){
    h += "<h3>🛋️ インテリア</h3>";
    h += decorCatalogHTML();   /* 家具の購入と出し入れ (2026-11-20 設定から独立タブへ、sakuri 指示) */
  }
  if(currentTab === "industry"){
    h += industryPanelHTML();   /* 工業ライン（モノづくり）: 第1区は状態表示＋仕入れ */
  }
  if(currentTab === "settings"){
    h += "<h3>⚙️ 設定</h3>";
    /* IA: プライバシーの約束は1行に圧縮して常設 (信頼情報なので畳まない) */
    h += "<div class='note' style='font-size:12px'>🔒 記録するのはタイピングの<b>回数</b>とカーソルの<b>移動距離</b>だけ。内容は読み取らず、通信もしません（保存先はこの PC のアプリ用フォルダだけ）</div>";
    h += "<div class='item buy slim'><div><span class='sock'>🎵</span><span class='nm'>サウンド</span><div class='ds'>Web Audio 合成の効果音。帯で鳴ります（メニューの開閉には連動しません）</div></div>"+
      "<button class='switch"+(SoundKit.enabled()?" on":"")+"' onclick='toggleSound()'>"+(SoundKit.enabled()?"ON":"OFF")+"</button></div>";
    h += "<div class='item buy slim'><div><span class='sock'>🎚️</span><span class='nm'>音量</span><div class='ds'>効果音の大きさ</div></div>"+
      "<input type='range' min='0' max='100' step='5' value='"+Math.round(SoundKit.volume()*100)+"' oninput='setSoundVol(this.value)' aria-label='効果音の音量' style='width:110px'></div>";
    h += "<div class='item buy slim'><div><span class='sock'>◥</span><span class='nm'>帯の位置</span><div class='ds'>帯の右上の ◥ をドラッグすると好きな場所へ動かせます（位置は保存されます）</div></div>"+
      "<button onclick='resetStripPos()'>画面下に戻す</button></div>";
    if(layoutLive) h += "<div class='item buy slim'><div><span class='sock'>🗂️</span><span class='nm'>メニューの配置</span><div class='ds'>タブはドラッグで別の列へ移したり、パネルの端へ落として分割できます（配置はこのウィンドウに保存されます）</div></div>"+
      "<button onclick='resetMenuLayout()'>既定の配置に戻す</button></div>";
    /* 帯の大きさ (v2.4.6: 旧70% = 新100% 基準。占有を抑えるのが本来の目的) */
    {
      const dpr = window.devicePixelRatio || 1;
      const curK = stripDotFor(S.settings.stripSize || 1, dpr);
      let sizeBtns = "";
      for(const k of stripDotChoices(dpr)){
        sizeBtns += "<button onclick='setStripDot(" + k + "," + dpr + ")'" +
          (k === curK ? " class='switch on' aria-pressed='true'" : " aria-pressed='false'") + ">×" + (k === 0.5 ? "½" : k) + "</button>";
      }
      h += "<div class='item buy slim'><div><span class='sock'>🔍</span><span class='nm'>帯の大きさ</span><div class='ds'>ドット倍率。絵の1ドットを画面の何ピクセルで描くか（整数倍なので、どのドットも同じ太さになります）</div></div>"+
        "<span style='display:flex;gap:4px'>" + sizeBtns + "</span></div>";
    }
    h += "<div class='item buy slim'><div><span class='sock'>✥</span><span class='nm'>家具の並び</span><div class='ds'>並べ替えモード中は、帯の家具も小物もドラッグで好きな場所へ動かせます（机や棚の上に重ね置きもできます）</div></div>"+
      "<span style='display:flex;gap:4px'><button onclick='toggleLayoutEdit()'>並べ替えモード</button><button onclick='resetLayout()'>初期配置に戻す</button></span></div>";
    h += "<div class='item buy slim'><div><span class='sock'>🧲</span><span class='nm'>並べ替えのスナップ</span><div class='ds'>ドラッグ中、近くの家具の中心へ弱く吸着します</div></div>"+
      "<button class='switch"+(S.settings.snapLayout?" on":"")+"' onclick='toggleSnapLayout()' aria-pressed='"+(S.settings.snapLayout?"true":"false")+"'>"+(S.settings.snapLayout?"ON":"OFF")+"</button></div>";
    h += "<div class='item buy slim'><div><span class='sock'>🌙</span><span class='nm'>点滅を減らす</span><div class='ds'>帯の点滅（企画中・雇える・ゲージ満タンなどの合図）を点けっぱなしにします。OS の「視差効果を減らす」が ON のときも自動で控えます</div></div>"+
      "<button class='switch"+(S.settings.reduceMotion?" on":"")+"' onclick='toggleReduceMotion()' aria-pressed='"+(S.settings.reduceMotion?"true":"false")+"'>"+(S.settings.reduceMotion?"ON":"OFF")+"</button></div>";
    h += "<div class='item buy slim'><div><span class='sock'>⏸️</span><span class='nm'>入力カウントを一時停止</span><div class='ds'>タイピング／カーソルの集計を止めます（基本進捗は続きます）</div></div>"+
      "<button onclick='togglePause()'>"+(S.settings.pauseInput?"再開する":"停止する")+"</button></div>";
    /* Phase 2: OS全体の入力カウント（既定OFF） */
    {
      const osDesc = "他のアプリでの<b>打鍵の回数</b>と<b>カーソルの移動距離</b>も数えて開発ブーストに使います（内容は記録しません・通信なし・既定OFF）。"+
        "管理者として実行されているウィンドウへの入力は、Windows の仕組み上 数えられません";
      let osStatus = "";
      const osBtn = "<button class='switch"+(S.settings.inputCount?" on":"")+"' onclick='toggleInputCount()'>"+(S.settings.inputCount?"ON（数えています）":"OFF")+"</button>";
      if(S.settings.inputCount && osInputLast.at){
        osStatus = "<div class='ds'>直近の集計: キー "+osInputLast.keys+" 回 ／ カーソル "+fmtDec((osInputLast.distPx/3779), 1)+" m ／ クリック "+osInputLast.clicks+" 回</div>";
      }
      h += "<div class='item buy slim'><div><span class='sock'>🖥️</span><span class='nm'>OS全体の入力カウント</span><div class='ds'>"+osDesc+"</div>"+osStatus+"</div>"+osBtn+"</div>";
    }
    /* v2.3.5: 自動アップデート（GitHub Releases） */
    {
      const updDesc = "GitHub の配布ページで新版を確認します（更新ファイルは署名検証されます）。現在のバージョン: " + GAME_VERSION;
      let updBtn, updStatus = "";
      /* viewer には updater 権限が無い (実行は帯の領分) が、状態表示と操作ボタンは
         live.upd スナップショットで駆動する (ボタン自体はコマンド化される) */
      if(updApi() || IS_VIEWER){
        if(upd.status === "downloading") updBtn = "<button disabled>ダウンロード中…</button>";
        else if(upd.status === "ready") updBtn = "<button onclick='updRelaunch()'>再起動して更新する</button>";
        else if(upd.status === "available") updBtn = "<button onclick='updDownload()'>更新する（" + updVerLabel() + "）</button>";
        else if(upd.status === "checking") updBtn = "<button disabled>確認中…</button>";
        else updBtn = "<button onclick='updCheckManual()'>アップデートを確認</button>";
        const msg = updStatusText();
        if(msg) updStatus = "<div class='ds' id='upd-status'>" + msg + "</div>";
      } else {
        updBtn = "<button disabled>利用できません</button>";   /* Updater プラグインが無い (検証環境など) */
      }
      h += "<div class='item buy slim'><div><span class='sock'>🔄</span><span class='nm'>アップデート</span><div class='ds'>"+updDesc+"</div>"+updStatus+"</div>"+updBtn+"</div>";
    }
    /* チュートリアル導線: 現在地の表示と スキップ/見直し (確認モーダルなし・即時) */
    {
      const t = S.tut || { stage: 0, seen: {}, skipped: false };
      const stateTxt = t.skipped ? "全部ひらいた状態（ガイドなし）"
        : t.stage >= TUT_STAGE.PRESTIGE ? "卒業 — 全てのガイドが解放済み"
        : "いま: " + TUT_STAGE_NAMES[t.stage] + "（次は「" + TUT_STAGE_NAMES[t.stage + 1] + "」で開きます）";
      h += "<div class='item buy slim'><div><span class='sock'>🎓</span><span class='nm'>チュートリアル</span>" +
        "<div class='ds'>遊び方を少しずつ開いていくガイド。解放済みのものは巻き戻りません — " + stateTxt + "</div></div>" +
        "<span style='display:inline-flex;gap:6px;flex:none'>" +
        "<button onclick='tutResetGuide()'>最初から見直す</button>" +
        "<button onclick='tutSkipGuide()'>全部ひらく</button></span></div>";
    }
    /* 低頻度は折りたたみにまとめる: セーブの出し入れ / 危険ゾーンと詳細 */
    let saveHTML = "<div class='item buy slim'><div><span class='sock'>💾</span><span class='nm'>セーブを書き出す</span><div class='ds'>今のセーブデータを JSON ファイルで保存します（バックアップ・引っ越し用）</div></div>"+
      "<button onclick='exportSave()'>書き出す</button></div>";
    saveHTML += "<div class='item buy slim'><div><span class='sock'>📂</span><span class='nm'>セーブを読み込む</span><div class='ds'>書き出した JSON から復元します（今のセーブは上書きされます。形式が違うファイルは弾きます）</div></div>"+
      "<button onclick='document.getElementById(\"save-file\").click()'>ファイルを選ぶ</button>"+
      "<input type='file' id='save-file' accept='.json,application/json' style='display:none' onchange='importSaveFile(this)'></div>";
    h += foldSec("setsave", false, "💾 セーブデータ", "書き出し / 読み込み", saveHTML);
    let miscHTML = "<div class='item slim'><span class='sock'>⚠️</span><span class='nm'>セーブデータ初期化</span><div class='ds'>作品棚や実績も含め、すべて消えます</div>"+
      "<button class='danger' onclick='resetSave()'>初期化する</button></div>";
    miscHTML += "<div class='note'>スプライト差し替え: window.MIYUKE_SPRITES（graphics/sprites.js）を読み込むとドット絵が差し替わります。</div>";
    miscHTML += "<div class='note'>バージョン: " + GAME_VERSION + "（Strip Canon: 部屋シーン廃止・帯の家具化／Phase 2: OS全体の入力カウント／v2.3.5: GitHub 自動アップデート）</div>";
    h += foldSec("setmisc", false, "⚠️ その他・危険ゾーン", GAME_VERSION, miscHTML);
  }
  setPanelHTML(el, h);
  if(currentTab === "proj") updateComboUI();   /* 再描画で消えたコンボ表示を戻す */
}
/* パネルの作り直し。
   - 中身が前回と同じなら DOM を触らない (フォーカスもアニメも保たれる)
   - スライダーをドラッグしている最中は作り直さない (つまみが手から外れないように)
   - キーボードでフォーカスしていたボタンは、作り直した後も同じボタンへ戻す
     (5秒ごとの再描画でフォーカスが body へ飛び、キーボードだけでは買えなかった)
   - スクロール位置は作り直しの前後で保つ。フォーカスを戻すときに画面外の
     ボタンへスクロールで引き戻さない (押したボタンから離れて読んでいると、
     再描画のたびに押したボタンの位置へロールバックしていた) */
let panelPointerDown = false;   /* 前回の中身はパネル要素ごとに __lastHTML へ (分割ビューでパネルが複数ある) */
try{
  document.addEventListener("pointerdown", () => { panelPointerDown = true; }, true);
  document.addEventListener("pointerup", () => { panelPointerDown = false; }, true);
}catch(e){}
function setPanelHTML(el, h){
  if(h === (el as any).__lastHTML && el.innerHTML) return;
  const a = document.activeElement as HTMLElement | null;
  const inPanel = !!(a && a !== document.body && typeof el.contains === "function" && el.contains(a));
  if(inPanel && a.tagName === "INPUT" && panelPointerDown) return;
  let focusKey = null;
  if(inPanel && a.tagName === "BUTTON"){
    const sig = a.getAttribute("onclick") || a.textContent;
    const same = Array.prototype.filter.call(el.querySelectorAll("button"), b => (b.getAttribute("onclick") || b.textContent) === sig);
    focusKey = { sig, idx: Math.max(0, same.indexOf(a)) };
  }
  const top = el.scrollTop, left = el.scrollLeft;
  /* 2026-10-28: 丸ごと innerHTML で作り直さず、前回の DOM と突き合わせて違う所だけ書き換える。
     毎秒の再描画 (分割ビューではパネルの枚数ぶん) で数千の要素を作り直し、スタイルと配置の
     計算をやり直していた。結果の DOM は innerHTML と同じ (属性・文字・入力の値まで合わせる) */
  if(el.firstChild && (el as any).__lastHTML != null && morphPanel(el, h)){ /* 差分で更新した */ }
  else el.innerHTML = h;
  (el as any).__lastHTML = h;
  try{ floorDraw(); }catch(e){}   /* 工場フロアのグリッド描画（配置ビューを開いているときだけ実在する） */
  try{ indDraw(); }catch(e){}   /* 工業ラインのグリッド描画（工業タブを開いているときだけ実在する） */
  if(focusKey && !(document.activeElement && el.contains(document.activeElement) && document.activeElement !== document.body)){
    const same = Array.prototype.filter.call(el.querySelectorAll("button"), b => (b.getAttribute("onclick") || b.textContent) === focusKey.sig);
    const target = same[Math.min(focusKey.idx, same.length - 1)];
    if(target && typeof target.focus === "function") target.focus({ preventScroll:true });
  }
  if(el.scrollTop !== top) el.scrollTop = top;
  if(el.scrollLeft !== left) el.scrollLeft = left;
}
/* パネルの差分更新 (setPanelHTML から)。新しい HTML を template で組み、子を順に突き合わせる:
   種類やタグが違えば差し替え、同じなら属性と文字だけ合わせて中へ進む。余った子は消し、足りなければ足す */
let morphTpl: HTMLTemplateElement | null = null;
function morphPanel(el, h){
  try{
    if(!morphTpl) morphTpl = document.createElement("template");
    morphTpl.innerHTML = h;
    morphChildren(el, morphTpl.content);
    morphTpl.innerHTML = "";
    return true;
  }catch(e){ return false; }
}
function morphChildren(live, next){
  let a = live.firstChild, b = next.firstChild;
  while(b){
    const bNext = b.nextSibling;
    if(!a){ live.appendChild(b); b = bNext; continue; }
    const aNext = a.nextSibling;
    if(a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.nodeName === "INPUT" && a.getAttribute("type") !== b.getAttribute("type"))){
      live.replaceChild(b, a);
    } else if(a.nodeType === 1){
      morphAttrs(a, b);
      morphChildren(a, b);
    } else if(a.nodeValue !== b.nodeValue){
      a.nodeValue = b.nodeValue;
    }
    a = aNext; b = bNext;
  }
  while(a){ const n = a.nextSibling; live.removeChild(a); a = n; }
}
function morphAttrs(a, b){
  const ba = b.attributes, aa = a.attributes;
  for(let i = aa.length - 1; i >= 0; i--){
    const n = aa[i].name;
    if(!b.hasAttribute(n)) a.removeAttribute(n);
  }
  for(let i = 0; i < ba.length; i++){
    const n = ba[i].name, v = ba[i].value;
    if(a.getAttribute(n) !== v) a.setAttribute(n, v);
  }
  /* innerHTML で作り直した時と同じく、入力欄は HTML の値に戻す (ファイル選択は値を書けないので除く) */
  if(a.nodeName === "INPUT" && a.type !== "file"){
    const v = b.getAttribute("value");
    if(v !== null && a.value !== v) a.value = v;
    const c = b.hasAttribute("checked");
    if(a.checked !== c && (a.type === "checkbox" || a.type === "radio")) a.checked = c;
  }
}
/* メニュー刷新 P1: タブバッジ（買えるものがある/新しい依頼があるタブに赤ドット。
   判定は既存の afford 系ヘルパの流用のみ。失敗しても描画を止めないよう握りつぶす） */
function updateTabBadges(){
  try{
    const want: Record<string, number> = {};
    if(S.requests && S.requests.length && !S.activeRequest) want.requests = S.requests.length;
    const ss = staffSums();
    if(ss.count < staffCap() && Object.keys(STAFF_ROLES).some(r => hireCost(r) <= S.coins)) want.staff = 1;
    if(RESEARCH_DEFS.some(d => !S.research[d.id] && d.cost <= S.rp)) want.research = 1;
    if(UPGRADE_DEFS.some(d => ((S.upgrades[d.id]||0) < d.max || d.oc) && upgradeCost(d, S.upgrades[d.id]||0) <= S.coins)) want.factory = 1;
    if(CLICK_DEFS.some(d => (S.clickUp[d.id]||0) < d.max && clickCost(d, S.clickUp[d.id]||0) <= (S.cheerP || 0))) want.click = 1;
    for(const b of allTabButtons()){
      const id = (b as HTMLElement).dataset && (b as HTMLElement).dataset.tab;
      let bd = null;
      for(const c of b.children) if(c.className === "tab-badge" || c.className === "tab-badge new") bd = c;
      /* チュートリアル導線: ロック中のタブにバッジは出さない (シルエット +
         🔒 だけが手がかり。開いたタブでは、解放されたてで未訪問なら 🆕 を
         通常の赤ドットより優先して出す。訪問すると消えて通常表示に戻る) */
      const tabLockedNow = tutTabLocked(id);
      /* アイコン列のバッジは、閉じているタブのぶんだけ (開いているならタブ側に出る) */
      if((b as HTMLElement).dataset.kind === "act" && groupOfTab(id)){ if(bd) bd.style.display = "none"; continue; }
      let isNew = false;
      if(S.tut && !S.tut.skipped && !tabLockedNow){
        const keys = TUT_FRESH[id] || [];
        isNew = keys.some(k => parseInt(k.split(":")[1], 10) <= tutEffStage() && !(S.tut.seen || {})["visit:" + k]);
      }
      if(isNew){
        if(!bd){ bd = document.createElement("span"); b.appendChild(bd); }
        bd.className = "tab-badge new";
        bd.textContent = "🆕";
        bd.style.display = "";
      } else if(want[id] && !tabLockedNow){
        if(!bd){ bd = document.createElement("span"); b.appendChild(bd); }
        bd.className = "tab-badge";
        bd.textContent = want[id] > 1 ? String(want[id]) : "";
        bd.setAttribute("aria-label", id === "requests" ? "新しい依頼があります" : "買えるものがあります");   /* 色だけで伝えない */
        bd.style.display = "";
      } else if(bd){ bd.style.display = "none"; }
    }
  }catch(e){}
}
