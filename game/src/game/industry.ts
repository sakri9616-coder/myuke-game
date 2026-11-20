/* ---------- 工業ライン（モノづくり） ----------
   正本: research/factory-intent-20261120.md（意図12項目）/
   research/factory-design-20261120.md（統合設計）/ LD r6 / UX industry。
   ソフト開発チェーンとは独立の別ライン: 資材を仕入れてモノを作って売る。
   売上はコインのみで、星屑（EXIT の企業価値）の基礎には入れない (LD r6 §4.1)。
   解放は初 EXIT のあと (意図 #10)。ラインと在庫は会社単位で EXIT で畳まれ、
   工業の研究 (S.indResearch) だけが永続する (LD r6 §3.1)。
   手が触るのは配置と配線だけ (意図 #4)。猫の割り当ては設計変数にせず、
   猫区間は運搬プールから自動配分する (意図 #6 / LD r6 §5.3)。
   区間の性質（流れ/猫）は送り出す側の機械の出口で固定 (意図 #7)。 */

/* ---- 資材（市場で買うもの。単価は ×仕事の桁、LD r6 §2.1） ---- */
const IND_MATS = [
  { id: "resin",    name: "樹脂",       price: 1,  use: "ケース・ケーブルの材料" },
  { id: "metal",    name: "金属板",     price: 2,  use: "フレーム・ケーブルの材料" },
  { id: "glass",    name: "ガラス",     price: 2,  use: "パネルの材料" },
  { id: "boardmat", name: "基板材",     price: 3,  use: "基板の材料" },
  { id: "silicon",  name: "シリコン",   price: 8,  use: "自社チップの材料" },
  { id: "chip",     name: "購入チップ", price: 14, use: "実装基板の心臓" },
];
function indMat(id){ return IND_MATS.find(m => m.id === id) || null; }

/* ---- 機械（LD r6 §1.2。レートは個/分・固定値。個別 Lv は持たない §5.4） ---- */
const IND_MACHINES = {
  inlet:    { name: "仕入れ口", rate: 30,       exit: "flow" },
  process:  { name: "加工機",   rate: 12,       exit: "flow" },
  assemble: { name: "組立機",   rate: 8,        exit: "cat"  },
  board:    { name: "基板機",   rate: 10,       exit: "flow" },
  mount:    { name: "搭載機",   rate: 6,        exit: "cat"  },
  fab:      { name: "製造機",   rate: 3,        exit: "cat"  },
  integrate:{ name: "統合機",   rate: 2,        exit: "cat"  },
  outlet:   { name: "出荷口",   rate: Infinity, exit: null   },
};
/* 段階係数（価値の累積、LD r6 §4.3）: 品の価値 = 入力価値の合計 × 係数 */
const IND_STAGE_COEF = { process: 1.5, board: 1.6, mount: 1.7, fab: 2.2, assemble: 1.6, integrate: 1.8 };

/* ---- レシピ（LD r6 §2.2/§2.3）。機械 kind ごとに作れる品と入力 ---- */
const IND_RECIPES = {
  frame:      { machine: "process",   name: "フレーム",     inputs: { metal: 1 } },
  kase:       { machine: "process",   name: "ケース",       inputs: { resin: 1 } },
  panel:      { machine: "process",   name: "パネル",       inputs: { glass: 1 } },
  cable:      { machine: "process",   name: "ケーブル",     inputs: { metal: 1, resin: 1 } },
  board:      { machine: "board",     name: "基板",         inputs: { boardmat: 1 } },
  mounted:    { machine: "mount",     name: "実装基板",     inputs: { board: 1, chip: 1 } },
  ownchip:    { machine: "fab",       name: "自社チップ",   inputs: { silicon: 1 } },
  cpu:        { machine: "mount",     name: "CPU",          inputs: { ownchip: 1, board: 1 } },
  gpu:        { machine: "mount",     name: "GPU",          inputs: { ownchip: 2, board: 1 } },
  motherboard:{ machine: "mount",     name: "マザーボード", inputs: { board: 1, ownchip: 1 } },
  stand:      { machine: "assemble",  name: "モニター台",   inputs: { frame: 1 } },
  light:      { machine: "assemble",  name: "デスクライト", inputs: { frame: 1, panel: 1, cable: 1 } },
  macropad:   { machine: "assemble",  name: "マクロパッド", inputs: { kase: 1, frame: 1, cable: 1 } },
  keyboard:   { machine: "assemble",  name: "キーボード",   inputs: { mounted: 1, kase: 1, cable: 1 } },
  mouse:      { machine: "assemble",  name: "マウス",       inputs: { mounted: 1, kase: 1 } },
  monitor:    { machine: "assemble",  name: "モニター",     inputs: { mounted: 1, panel: 1, frame: 1 } },
  drone:      { machine: "integrate", name: "ドローン",     inputs: { frame: 1, mounted: 1, ownchip: 1 } },
  pc:         { machine: "integrate", name: "フル自社PC",   inputs: { cpu: 1, gpu: 1, motherboard: 1, kase: 1, keyboard: 1, monitor: 1 } },
  satellite:  { machine: "integrate", name: "人工衛星",     inputs: { motherboard: 1, mounted: 1, panel: 2, frame: 2, ownchip: 1 } },
  rocket:     { machine: "integrate", name: "ロケット",     inputs: { frame: 6, cpu: 1, gpu: 2, motherboard: 1, kase: 2 } },
  spaceship:  { machine: "integrate", name: "宇宙船",       inputs: { rocket: 1, motherboard: 1, panel: 2, mounted: 1 } },
  stardrone:  { machine: "integrate", name: "星間ドローン", inputs: { spaceship: 1, cpu: 1, ownchip: 2 } },
};
/* 品の名前（資材＋レシピ品） */
function indItemName(id){
  const m = indMat(id); if(m) return m.name;
  const r = IND_RECIPES[id]; return r ? r.name : id;
}
/* 品の価値（×仕事の桁。LD r6 §4.3 の累積式をそのまま計算する） */
const _indValueMemo = {};
function indItemValue(id){
  if(_indValueMemo[id] != null) return _indValueMemo[id];
  const m = indMat(id);
  if(m) return (_indValueMemo[id] = m.price);
  const r = IND_RECIPES[id];
  if(!r) return 0;
  let sum = 0;
  for(const k in r.inputs) sum += indItemValue(k) * r.inputs[k];
  return (_indValueMemo[id] = sum * (IND_STAGE_COEF[r.machine] || 1));
}
/* 品の売価（コイン）: 価値 × 仕事の桁。出荷口は届いた品をすべてこの値で売る */
function indItemPrice(id){ return indItemValue(id) * workScale(); }

/* ---- 解放と状態 ---- */
function industryUnlocked(){ return (S.prestiges || 0) >= 1; }   /* 意図 #10: 初 EXIT のあと */
function industryEnsure(){
  if(!industryUnlocked()) return null;
  if(!S.industry) S.industry = indStartingState();
  return S.industry;
}
/* 始まりの形 (意図 #9 / LD r6 §5.5): 金属板の直線が最初から置いてあり流れている */
function indStartingState(){
  const st: IndustryState = { machines: [], links: [], seq: 1, stock: { metal: 90 }, sold: {}, earned: 0, coinAcc: 0, landTier: 1 };
  const inlet = indNewMachine(st, "inlet", 0, 2); inlet.item = "metal";
  const proc = indNewMachine(st, "process", 3, 2); proc.recipe = "frame";
  const asm = indNewMachine(st, "assemble", 6, 2); asm.recipe = "stand";
  const out = indNewMachine(st, "outlet", 9, 2);
  st.links.push({ from: inlet.id, to: proc.id }, { from: proc.id, to: asm.id }, { from: asm.id, to: out.id });
  return st;
}
function indNewMachine(st, kind, x, y){
  const m: IndMachine = { id: st.seq++, kind, x, y, recipe: null, item: null, buf: {}, hold: 0 };
  st.machines.push(m);
  return m;
}
function indMachineById(st, id){ return st.machines.find(m => m.id === id) || null; }
/* そのマシンが出す品: 仕入れ口=担当資材、処理機=レシピの品、出荷口=なし */
function indOutItem(m){
  if(!m) return null;
  if(m.kind === "inlet") return m.item;
  if(m.kind === "outlet") return null;
  return m.recipe;
}
function indMachineRate(m){ return IND_MACHINES[m.kind] ? IND_MACHINES[m.kind].rate : 0; }
function indExitKind(m){ return IND_MACHINES[m.kind] ? IND_MACHINES[m.kind].exit : null; }
/* 中心間マンハッタン距離（マシン 2×2 前提） */
function indLinkDist(a, b){ return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
/* 運搬プール (LD r6 §5.3): 運搬係の人数、最低 2（みゅけと相棒の常駐） */
function indCatPool(){ return Math.max(2, (S.staff || []).filter(s => s.role === "carry").length); }
const IND_FLOW_LINK_CAP = 120;   /* 流れ区間の容量（個/分、LD r6 §5.3） */
const IND_CAT_BASE = 24;         /* 猫 1 匹の運搬能力の基礎（個/分、LD r6 §5.3） */

/* ---- フロー計算（個/分）。配置が変われば即座に流れが変わる（意図 #4） ----
   楽観値から単調に絞る緩和で、合流・分岐のある網でも安定させる。
   猫区間の容量は運搬プールから「運びたい量」に比例して自動配分する。 */
function indComputeFlows(st: IndustryState): IndFlows {
  const machines = st.machines;
  const byId = new Map<number, IndMachine>(machines.map(m => [m.id, m] as [number, IndMachine]));
  const outLinks = new Map<number, number[]>(), inLinks = new Map<number, number[]>();
  for(const m of machines){ outLinks.set(m.id, []); inLinks.set(m.id, []); }
  st.links.forEach((l, i) => {
    if(!byId.has(l.from) || !byId.has(l.to)) return;
    outLinks.get(l.from).push(i); inLinks.get(l.to).push(i);
  });
  const linkItem: (string | null)[] = st.links.map(l => indOutItem(byId.get(l.from)));
  const isCat: boolean[] = st.links.map(l => indExitKind(byId.get(l.from)) === "cat");
  /* 猫区間の上限を決めるための希望フロー（上限なしで一度測る） */
  const runPass = (catCaps: number[] | null) => {
    const lf: number[] = st.links.map((_l, i) => isCat[i] ? (catCaps ? catCaps[i] : 1e9) : IND_FLOW_LINK_CAP);
    const mf = new Map<number, number>(machines.map(m => [m.id, indMachineRate(m)] as [number, number]));
    for(let iter = 0; iter < 24; iter++){
      /* リンク: 送り手のフローを、現行の配分比を保って割り当てる */
      for(let i = 0; i < st.links.length; i++){
        const l = st.links[i], src = byId.get(l.from), dst = byId.get(l.to);
        if(!src || !dst) { lf[i] = 0; continue; }
        const cap = isCat[i] ? (catCaps ? catCaps[i] : 1e9) : IND_FLOW_LINK_CAP;
        let v = Math.min(cap, mf.get(src.id) || 0);
        /* 行き先の受け入れ: 処理機はその入力の必要ぶんまで、出荷口は無制限 */
        if(dst.kind !== "outlet" && dst.recipe){
          const need = (IND_RECIPES[dst.recipe].inputs[linkItem[i]] || 0);
          if(!need) v = 0;
          else {
            const sib = inLinks.get(dst.id).filter(j => linkItem[j] === linkItem[i]);
            const sibSum = sib.reduce((a, j) => a + lf[j], 0) || 1;
            v = Math.min(v, (mf.get(dst.id) || 0) * need * (lf[i] / sibSum) + 1e-9);
          }
        } else if(dst.kind !== "outlet") v = 0;
        lf[i] = Math.max(0, v);
      }
      /* マシン: レート・入力の律速・出力の律速の最小 */
      for(const m of machines){
        if(m.kind === "outlet"){ mf.set(m.id, inLinks.get(m.id).reduce((a, j) => a + lf[j], 0)); continue; }
        let v = indMachineRate(m);
        if(m.kind === "inlet" && (st.stock[m.item] || 0) <= 0) v = 0;   /* 在庫が尽きた仕入れ口は流れない */
        if(m.kind !== "inlet" && m.recipe){
          const r = IND_RECIPES[m.recipe];
          for(const item in r.inputs){
            const inflow = inLinks.get(m.id).filter(j => linkItem[j] === item).reduce((a, j) => a + lf[j], 0);
            v = Math.min(v, inflow / r.inputs[item]);
          }
        } else if(m.kind !== "inlet") v = 0;
        const outSum = outLinks.get(m.id).reduce((a, j) => a + lf[j], 0);
        if(outLinks.get(m.id).length) v = Math.min(v, outSum);
        else if(m.kind !== "inlet") v = 0;   /* 行き先のない処理機は流れない */
        mf.set(m.id, Math.max(0, v));
      }
    }
    return { lf, mf };
  };
  let res = runPass(null);
  /* 猫区間: 希望がプールの能力を超えるなら比例配分して測り直す */
  const desired = res.lf;
  let needCats = 0;
  const perCat = st.links.map((l, i) => {
    if(!isCat[i]) return 0;
    const a = byId.get(l.from), b = byId.get(l.to);
    return IND_CAT_BASE / (1 + indLinkDist(a, b) / 10);
  });
  st.links.forEach((_l, i) => { if(isCat[i] && desired[i] > 0) needCats += desired[i] / perCat[i]; });
  const pool = indCatPool();
  let catUse = Math.min(pool, needCats);
  if(needCats > pool && needCats > 0){
    const caps = st.links.map((_l, i) => isCat[i] ? desired[i] * (pool / needCats) : 0);
    res = runPass(caps);
    catUse = pool;
  }
  /* 信号（溢れ/空）: 「空」= 入力が律速で飢えている。「溢れ」= 出力が律速なうえに
     実際に物が溜まっている（hold の滞留か下流バッファの満杯）。
     下流の需要が細いだけで流れが定格未満なのは正常運転であり、信号にしない */
  const sig = new Map<number, string | null>();
  const downstreamFull = (m) => outLinks.get(m.id).some(j => {
    const d = byId.get(st.links[j].to);
    return d && d.kind !== "outlet" && indBufTotal(d) >= indBufCap(st, d, { lf: res.lf } as any) * 0.95;
  });
  for(const m of machines){
    if(m.kind === "outlet"){ sig.set(m.id, null); continue; }
    const rate = indMachineRate(m), v = res.mf.get(m.id) || 0;
    if(m.kind === "inlet"){
      if((st.stock[m.item] || 0) <= 0){ sig.set(m.id, "empty"); continue; }
      sig.set(m.id, v < rate - 1e-9 && downstreamFull(m) ? "over" : null);
      continue;
    }
    if(!m.recipe){ sig.set(m.id, null); continue; }
    if(v >= rate - 1e-9){ sig.set(m.id, null); continue; }
    let inLimit = Infinity;
    const r = IND_RECIPES[m.recipe];
    for(const item in r.inputs){
      const inflow = inLinks.get(m.id).filter(j => linkItem[j] === item).reduce((a, j) => a + res.lf[j], 0);
      inLimit = Math.min(inLimit, inflow / r.inputs[item]);
    }
    const outLimit = outLinks.get(m.id).reduce((a, j) => a + res.lf[j], 0);
    /* 空 = 入力が「下流が受けられる量」も「定格」も下回っている（真の飢え）。
       定格未満でも下流の需要どおりに流れているのは正常運転 */
    if(inLimit < outLimit - 1e-9 && inLimit < rate - 1e-9) sig.set(m.id, "empty");
    else if(outLimit < inLimit - 1e-9) sig.set(m.id, (m.hold || 0) >= 5 || downstreamFull(m) ? "over" : null);
    else sig.set(m.id, null);
  }
  return { mf: res.mf, lf: res.lf, sig, catUse, linkItem, isCat };
}
/* 入力バッファの上限: max(20個, 入力レート×3分)（LD r6 §5.1） */
function indBufCap(st: IndustryState, m: IndMachine, flows: IndFlows){
  let inflow = 0;
  st.links.forEach((l, i) => { if(l.to === m.id) inflow += flows.lf[i] || 0; });
  return Math.max(20, inflow * 3);
}
function indBufTotal(m){ let t = 0; for(const k in m.buf) t += m.buf[k] || 0; return t; }
/* 出荷レート（個/分）: 出荷口へ届くフローの合計 */
function indShipRate(st: IndustryState, flows: IndFlows){
  let t = 0;
  st.links.forEach((l, i) => { const d = indMachineById(st, l.to); if(d && d.kind === "outlet") t += flows.lf[i] || 0; });
  return t;
}
/* 資材の消費レート（個/分）: その資材の仕入れ口から出るフローの合計 */
function indMatConsume(st: IndustryState, flows: IndFlows, matId: string){
  let t = 0;
  st.links.forEach((_l, i) => { if(flows.linkItem[i] === matId) t += flows.lf[i] || 0; });
  return t;
}
/* ライン全体の3値（帯への翻訳の材料、LD r6 §5.6） */
function indLineState(){
  const st = S.industry; if(!st) return "stopped";
  const flows = indComputeFlows(st);
  for(const v of flows.sig.values()) if(v === "over") return "stalled";
  return indShipRate(st, flows) > 0 ? "running" : "stopped";
}

/* ---- 毎秒の進行: 生産・搬送・販売（数量は小数で連続させる） ---- */
function industryTick(sec){
  const st = industryEnsure();
  if(!st) return;
  const flows = indComputeFlows(st);
  const byId = new Map(st.machines.map(m => [m.id, m]));
  /* 生産: 入力バッファを消費して hold（出力在庫）へ */
  for(const m of st.machines){
    if(m.kind === "inlet" || m.kind === "outlet" || !m.recipe) continue;
    const want = (flows.mf.get(m.id) || 0) / 60 * sec;
    if(want <= 0) continue;
    const r = IND_RECIPES[m.recipe];
    let can = want;
    for(const item in r.inputs) can = Math.min(can, (m.buf[item] || 0) / r.inputs[item]);
    if(can <= 0) continue;
    for(const item in r.inputs) m.buf[item] = Math.max(0, (m.buf[item] || 0) - can * r.inputs[item]);
    m.hold += can;
  }
  /* 搬送: リンクに沿って hold → 下流の入力バッファへ（満杯なら上流だけ止まる） */
  st.links.forEach((l, i) => {
    const src = byId.get(l.from), dst = byId.get(l.to), item = flows.linkItem[i];
    if(!src || !dst || !item) return;
    let avail = src.kind === "inlet" ? (st.stock[item] || 0) : src.hold;
    if(avail <= 0) return;
    let amt = Math.min((flows.lf[i] || 0) / 60 * sec, avail);
    if(dst.kind !== "outlet"){
      const space = indBufCap(st, dst, flows) - indBufTotal(dst);
      amt = Math.min(amt, Math.max(0, space));
    }
    if(amt <= 0) return;
    if(src.kind === "inlet") st.stock[item] = Math.max(0, (st.stock[item] || 0) - amt);
    else src.hold -= amt;
    dst.buf[item] = (dst.buf[item] || 0) + amt;
  });
  /* 販売: 出荷口に届いた品はすべて売る（コインのみ。星屑の基礎に入れない） */
  for(const m of st.machines){
    if(m.kind !== "outlet") continue;
    for(const item in m.buf){
      const amt = m.buf[item] || 0;
      if(amt <= 0) continue;
      st.coinAcc += amt * indItemPrice(item);
      st.sold[item] = (st.sold[item] || 0) + amt;
      m.buf[item] = 0;
    }
  }
  const pay = Math.floor(st.coinAcc);
  if(pay > 0){
    st.coinAcc -= pay;
    st.earned += pay;
    S.coins += pay;
    S.totals.coinsEarned += pay;
  }
}

/* ---- 仕入れ（市場） ---- */
function indMatPrice(matId){ const m = indMat(matId); return m ? m.price * workScale() : 0; }
function indBuyMaterial(matId, qty){
  const st = industryEnsure(); if(!st) return false;
  const cost = indMatPrice(matId) * qty;
  if(cost <= 0 || S.coins < cost) return false;
  S.coins -= cost;
  st.stock[matId] = (st.stock[matId] || 0) + qty;
  save();
  return true;
}

/* ---- 編集の基礎操作（第2区の画面が使う。配置は無料・即時・可逆） ---- */
function indSetRecipe(m, recipeId){
  if(!m || !IND_RECIPES[recipeId] || IND_RECIPES[recipeId].machine !== m.kind) return false;
  m.recipe = recipeId; return true;
}
function indSetInletItem(m, matId){
  if(!m || m.kind !== "inlet" || !indMat(matId)) return false;
  m.item = matId; return true;
}

/* ---- 画面（第1区の最小形: 状態の読み取りと仕入れ。第2区で編集画面に育てる） ---- */
let indView = "line";   /* "line" | "market" */
function indSetView(v){ indView = v; renderPanel(); }
function indBuyUI(matId, qty){ if(indBuyMaterial(matId, qty)) renderPanel(); }
function indHoldText(st, flows, matId){
  const stock = st.stock[matId] || 0;
  const use = indMatConsume(st, flows, matId);
  if(use <= 0) return stock > 0 ? "未使用" : "—";
  const min = stock / use;
  return "あと約 " + (min >= 60 ? fmtDec(min / 60, 1) + " 時間" : Math.max(1, Math.round(min)) + " 分") + "ぶん";
}
function industryPanelHTML(){
  const st = industryEnsure();
  if(!st) return "<h3>🔧 工業</h3><div class='note'>初 EXIT のあとに始まる事業です</div>";
  const flows = indComputeFlows(st);
  let h = "<h3>🔧 工業ライン</h3>";
  h += "<div class='floorbar' style='margin-bottom:6px'>" +
    "<button class='" + (indView === "line" ? "on" : "") + "' onclick='indSetView(\"line\")'>ライン</button>" +
    "<button class='" + (indView === "market" ? "on" : "") + "' onclick='indSetView(\"market\")'>仕入れ</button></div>";
  if(indView === "market"){
    h += "<div class='note' style='font-size:12px'>🧺 資材マーケット　所持コイン <b>" + fmt(Math.floor(S.coins)) + "</b>🪙</div>";
    for(const mat of IND_MATS){
      const price = indMatPrice(mat.id), stock = st.stock[mat.id] || 0;
      const cost10 = price * 10, cost100 = price * 100;
      h += "<div class='item buy slim'><div><span class='nm'>" + esc(mat.name) + "</span>" +
        "<div class='ds'>" + esc(mat.use) + "</div>" +
        "<div class='ds'>在庫 <b>" + fmt(Math.floor(stock)) + "</b>（" + indHoldText(st, flows, mat.id) + "）</div></div>" +
        "<div style='text-align:right'><div><b style='font-family:var(--mono)'>" + fmt(price) + "🪙</b><span class='ds'> /個</span></div>" +
        "<button class='buybtn' onclick='indBuyUI(\"" + mat.id + "\",10)'" + (S.coins >= cost10 ? "" : " disabled") + ">+10（" + fmt(cost10) + "🪙）</button> " +
        "<button class='buybtn' onclick='indBuyUI(\"" + mat.id + "\",100)'" + (S.coins >= cost100 ? "" : " disabled") + ">+100（" + fmt(cost100) + "🪙）</button></div></div>";
    }
    return h;
  }
  /* ライン表示（読み取り専用）: 出荷レートと売上の対、マシンと信号、在庫 */
  const ship = indShipRate(st, flows);
  let earnPer = 0;
  st.links.forEach((l, i) => { const d = indMachineById(st, l.to); if(d && d.kind === "outlet") earnPer += (flows.lf[i] || 0) * indItemPrice(flows.linkItem[i]); });
  let over = 0, empty = 0;
  for(const v of flows.sig.values()){ if(v === "over") over++; else if(v === "empty") empty++; }
  h += "<div class='statgrid'>" +
    statBlock("出荷レート", fmtDec(ship, 1), "/分") +
    statBlock("ラインの状態", over ? "詰まり " + over : empty ? "空 " + empty : "順調", "") +
    "</div>" +
    "<div class='note' style='font-size:12px'>売上 約 " + fmt(Math.round(earnPer)) + "🪙/分（工業の売上 累計 " + fmt(st.earned) + "🪙）</div>";
  for(const m of st.machines){
    const def = IND_MACHINES[m.kind];
    const what = m.kind === "inlet" ? indItemName(m.item) : m.kind === "outlet" ? "完成品を受けて売る" : indItemName(m.recipe);
    const sig = flows.sig.get(m.id);
    h += "<div class='item slim'><div><span class='nm'>" + esc(def.name) + "</span> <span class='ds'>" + esc(what || "—") + "</span>" +
      (sig ? " <span class='tagchip'>" + (sig === "over" ? "溢れ" : "空") + "</span>" : "") +
      "</div><div class='ds'>" + fmtDec(flows.mf.get(m.id) || 0, 1) + "/分（力 " + (isFinite(def.rate) ? def.rate : "∞") + "/分）</div></div>";
  }
  h += "<div class='note' style='font-size:12px;margin-top:6px'>資材在庫: " +
    IND_MATS.map(mat => esc(mat.name) + " " + fmt(Math.floor(st.stock[mat.id] || 0)) + "（" + indHoldText(st, flows, mat.id) + "）").join("　") + "</div>";
  return h;
}
