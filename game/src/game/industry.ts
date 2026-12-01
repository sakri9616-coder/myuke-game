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
  /* 複合機（圧縮、LD r6 §1.3）: レートは元の区間の律速 ×0.9、出口は最後の機械に合わせる */
  pg:       { name: "加工組立機", rate: 7.2,      exit: "cat"  },
  bm:       { name: "基板搭載機", rate: 5.4,      exit: "cat"  },
  sc:       { name: "半導体統合機", rate: 2.7,    exit: "cat"  },
  outlet:   { name: "出荷口",   rate: Infinity, exit: null   },
  /* 電力層（LD r7）: 受電盤は固定施設、発電機は副産物を燃やす、電柱は 1×1 */
  panel:    { name: "受電盤",   rate: 0,        exit: null   },
  gen:      { name: "発電機",   rate: 0,        exit: null   },
  genbig:   { name: "大型発電機", rate: 0,      exit: null   },
  pole:     { name: "電柱",     rate: 0,        exit: null   },
};
/* ---- 仮画像（2026-11-30 sakuri 指示: ドット絵待ちをやめ、簡易画像で先行実装する）。
   種別カラー＋グリフで機械を見分ける。本物の作画に差し替えるときは indDraw の
   IND_PH 描画部をスプライト描画に置き換える（この表が差し替え口） ---- */
const IND_PH: Record<string, { glyph: string; col: string }> = {
  inlet:    { glyph: "入",   col: "#4EC9B0" },
  process:  { glyph: "加",   col: "#569CD6" },
  assemble: { glyph: "組",   col: "#C586C0" },
  board:    { glyph: "基",   col: "#6A9955" },
  mount:    { glyph: "搭",   col: "#DCDCAA" },
  fab:      { glyph: "製",   col: "#CE9178" },
  integrate:{ glyph: "統",   col: "#D16969" },
  pg:       { glyph: "加組", col: "#7FB3E0" },
  bm:       { glyph: "基搭", col: "#9CC184" },
  sc:       { glyph: "半統", col: "#E0A98F" },
  outlet:   { glyph: "出",   col: "#FFD94D" },
  panel:    { glyph: "盤",   col: "#007ACC" },
  gen:      { glyph: "発",   col: "#E8B93A" },
  genbig:   { glyph: "大発", col: "#E8873A" },
  pole:     { glyph: "⚡",   col: "#E8B93A" },
};
/* ---- 電力と副産物の定数（LD r7 §2〜§7） ---- */
const IND_POW = { base: 12, radius: 4, link: 7, genOut: 24, genBigOut: 60, byCap: 300 };
const IND_POWER_CONSUME: Record<string, number> = { process: 6, board: 5, assemble: 4, mount: 4, fab: 6, integrate: 4, pg: 8, bm: 7, sc: 8 };
const IND_BY_YIELD = 0.25;        /* 歩留まり（処理1個あたり）。較正レバー1はここの数 */
const IND_BY_YIELD_FAB = 0.5;     /* 製造機と半導体統合機はくずが多い */
function indSizeOf(kind: string){ return kind === "pole" ? 1 : 2; }
function indIsProducer(kind: string){ return (IND_POWER_CONSUME[kind] || 0) > 0; }
function indYieldOf(kind: string){ return (kind === "fab" || kind === "sc") ? IND_BY_YIELD_FAB : IND_BY_YIELD; }
function indFuelValue(){ return indResearchDone("fuel_eff") ? 5 : 4; }
function indCenter(m: IndMachine){ const s = indSizeOf(m.kind); return { x: m.x + s / 2, y: m.y + s / 2 }; }
function indGenOut(kind: string){ return kind === "genbig" ? IND_POW.genBigOut : IND_POW.genOut; }
/* 複合機の中身（[前段, 後段]）。入力は元の区間の入力そのまま:
   後段レシピの入力のうち前段の製品は、前段レシピの入力に展開する */
const IND_COMPOSITES = { pg: ["process", "assemble"], bm: ["board", "mount"], sc: ["fab", "mount"] };
function indCompositeInputs(kind: string, recipeId: string){
  const seg = IND_COMPOSITES[kind];
  if(!seg) return null;
  const r = IND_RECIPES[recipeId];
  if(!r || r.machine !== seg[1]) return null;
  const inputs: Record<string, number> = {};
  let usesSeg = false;
  for(const item in r.inputs){
    const ir = IND_RECIPES[item];
    if(ir && ir.machine === seg[0]){
      usesSeg = true;
      for(const raw in ir.inputs) inputs[raw] = (inputs[raw] || 0) + ir.inputs[raw] * r.inputs[item];
    } else inputs[item] = (inputs[item] || 0) + r.inputs[item];
  }
  return usesSeg ? inputs : null;
}
/* マシンが実際に消費する入力（複合機は展開済み、通常機はレシピそのまま） */
function indEffInputs(m: IndMachine){
  if(!m || !m.recipe) return null;
  const comp = indCompositeInputs(m.kind, m.recipe);
  if(comp) return comp;
  const r = IND_RECIPES[m.recipe];
  return r ? r.inputs : null;
}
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
/* 価格の錨（LD r6-economy §1）: 会社の自動収入率（/秒）×60 ÷ K。
   仕事の桁の代わりに使う（両方掛けると桁を二重に数える）。
   労働・イベント・工業自身の売上は autoIncomePerSec に入らないため
   フィードバックループはない。下限 1 は開始直後の床 */
const IND_ANCHOR_K = 750;
function indAnchor(){ return Math.max(1, autoIncomePerSec() * 60 / IND_ANCHOR_K); }
function indItemPrice(id){ return indItemValue(id) * indAnchor(); }

/* ---- 解放と状態 ---- */
function industryUnlocked(){ return (S.prestiges || 0) >= 1; }   /* 意図 #10: 初 EXIT のあと */
function industryEnsure(){
  if(!industryUnlocked()) return null;
  if(!S.industry) S.industry = indStartingState();
  const st = S.industry;
  /* 電力層より前のセーブへの補完（LD r7 §10）: 受電盤と電柱が無ければ足す */
  if(!st.machines.some(m => m.kind === "panel")){
    const g = indGrid(st);
    let placed = false;
    for(let y = 0; y + 2 <= g.h && !placed; y++) for(let x = 0; x + 2 <= g.w && !placed; x++){
      if(!indOccupied(st, x, y, 2)){ indNewMachine(st, "panel", x, y); placed = true; }
    }
    if(placed && !st.machines.some(m => m.kind === "pole") && !indOccupied(st, 5, 0, 1)) indNewMachine(st, "pole", 5, 0);
  }
  return st;
}
/* 始まりの形 (意図 #9 / LD r6 §5.5 + r7 §10): 金属板の直線が最初から置いてあり流れている。
   電力の最小構成（受電盤＋電柱）も含む。発電機は置かない（プレイヤーが最初に建てる） */
function indStartingState(){
  const st: IndustryState = { machines: [], links: [], seq: 1, stock: { metal: 90 }, sold: {}, earned: 0, coinAcc: 0, landTier: 1, target: "stand" };
  indNewMachine(st, "panel", 0, 0);
  indNewMachine(st, "pole", 5, 0);
  const inlet = indNewMachine(st, "inlet", 0, 2); inlet.item = "metal";
  const proc = indNewMachine(st, "process", 3, 2); proc.recipe = "frame";
  const asm = indNewMachine(st, "assemble", 6, 2); asm.recipe = "stand";
  const out = indNewMachine(st, "outlet", 9, 2);
  st.links.push({ from: inlet.id, to: proc.id }, { from: proc.id, to: asm.id }, { from: asm.id, to: out.id });
  return st;
}
function indNewMachine(st, kind, x, y){
  const m: IndMachine = { id: st.seq++, kind, x, y, recipe: null, item: null, buf: {}, hold: 0, by: 0 };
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
  const isBy: boolean[] = st.links.map(l => { const d = byId.get(l.to); return !!d && (d.kind === "gen" || d.kind === "genbig"); });
  const linkItem: (string | null)[] = st.links.map((l, i) => isBy[i] ? null : indOutItem(byId.get(l.from)));
  const isCat: boolean[] = st.links.map(l => indExitKind(byId.get(l.from)) === "cat");
  /* 猫区間の上限を決めるための希望フロー（上限なしで一度測る）。
     blocked は電力・副産物で止まる機械（mf を 0 に固定する） */
  const runPass = (catCaps: number[] | null, blocked?: Set<number>) => {
    const lf: number[] = st.links.map((_l, i) => isCat[i] ? (catCaps ? catCaps[i] : 1e9) : IND_FLOW_LINK_CAP);
    const mf = new Map<number, number>(machines.map(m => [m.id, indMachineRate(m)] as [number, number]));
    /* 分岐の正規化: 送り手のフローの合計が本人のフローを超えたら比例で縮める。
       これをしないと扇形分岐で各リンクが全量を約束し、tick 側で
       「配線の追加順に早い者勝ち」の偏りが出る。リンク計算の直後と
       マシン計算の直後の両方で掛け、mf と lf が互いに整合した状態で返す */
    const normalize = () => {
      for(const m of machines){
        const outs = outLinks.get(m.id);
        if(!outs.length) continue;
        const sum = outs.reduce((a, j) => a + lf[j], 0);
        const capF = mf.get(m.id) || 0;
        if(sum > capF + 1e-9 && sum > 0){ const k = capF / sum; for(const j of outs) lf[j] *= k; }
      }
    };
    for(let iter = 0; iter < 24; iter++){
      /* リンク: 送り手のフローを、現行の配分比を保って割り当てる */
      for(let i = 0; i < st.links.length; i++){
        const l = st.links[i], src = byId.get(l.from), dst = byId.get(l.to);
        if(!src || !dst) { lf[i] = 0; continue; }
        if(isBy[i]){ lf[i] = 0; continue; }   /* 副産物リンクは製品を運ばない（byLF で別に数える） */
        const cap = isCat[i] ? (catCaps ? catCaps[i] : 1e9) : IND_FLOW_LINK_CAP;
        let v = Math.min(cap, mf.get(src.id) || 0);
        /* 行き先の受け入れ: 処理機はその入力の必要ぶんまで、出荷口は無制限 */
        if(dst.kind !== "outlet" && dst.recipe){
          const effD = indEffInputs(dst);
          const need = effD ? (effD[linkItem[i]] || 0) : 0;
          if(!need) v = 0;
          else {
            const sib = inLinks.get(dst.id).filter(j => linkItem[j] === linkItem[i]);
            const sibSum = sib.reduce((a, j) => a + lf[j], 0) || 1;
            v = Math.min(v, (mf.get(dst.id) || 0) * need * (lf[i] / sibSum) + 1e-9);
          }
        } else if(dst.kind !== "outlet") v = 0;
        lf[i] = Math.max(0, v);
      }
      normalize();
      /* マシン: レート・入力の律速・出力の律速の最小 */
      for(const m of machines){
        if(m.kind === "outlet"){ mf.set(m.id, inLinks.get(m.id).reduce((a, j) => a + lf[j], 0)); continue; }
        let v = blocked && blocked.has(m.id) ? 0 : indMachineRate(m);
        if(m.kind === "inlet" && (st.stock[m.item] || 0) <= 0) v = 0;   /* 在庫が尽きた仕入れ口は流れない */
        if(m.kind !== "inlet" && m.recipe){
          const effM = indEffInputs(m);
          if(!effM) v = 0;
          else for(const item in effM){
            const inflow = inLinks.get(m.id).filter(j => linkItem[j] === item).reduce((a, j) => a + lf[j], 0);
            v = Math.min(v, inflow / effM[item]);
          }
        } else if(m.kind !== "inlet") v = 0;
        const outSum = outLinks.get(m.id).reduce((a, j) => a + lf[j], 0);
        if(outLinks.get(m.id).length) v = Math.min(v, outSum);
        else if(m.kind !== "inlet") v = 0;   /* 行き先のない処理機は流れない */
        mf.set(m.id, Math.max(0, v));
      }
      normalize();
    }
    return { lf, mf };
  };
  const solve = (blocked?: Set<number>) => {
    let r = runPass(null, blocked);
    /* 猫区間: 希望がプールの能力を超えるなら比例配分して測り直す */
    const desired = r.lf;
    let needCats = 0;
    const perCat = st.links.map((l, i) => {
      if(!isCat[i]) return 0;
      const a = byId.get(l.from), b = byId.get(l.to);
      return IND_CAT_BASE / (1 + indLinkDist(a, b) / 10);
    });
    st.links.forEach((_l, i) => { if(isCat[i] && desired[i] > 0) needCats += desired[i] / perCat[i]; });
    const pool = indCatPool();
    let cu = Math.min(pool, needCats);
    if(needCats > pool && needCats > 0){
      const caps = st.links.map((_l, i) => isCat[i] ? desired[i] * (pool / needCats) : 0);
      r = runPass(caps, blocked);
      cu = pool;
    }
    return { lf: r.lf, mf: r.mf, catUse: cu };
  };
  /* 電力の2パス（LD r7 §6）: まず電力なしで希望フローを測り、需要と配分を
     決めてから、止まる機械を固定して測り直す */
  const passA = solve();
  const pow = indPowerCalc(st, passA.mf);
  const blocked = new Set<number>(); pow.reasons.forEach((_v, k) => blocked.add(k));
  const res = blocked.size ? solve(blocked) : passA;
  const catUse = res.catUse;
  /* 出口への到達可能性（構造的な詰まりの検出）: 配線が下流で途切れていると
     フロー計算は全体を 0 に落とすため、溜まりも飢えも観測できない。
     「入力はあるのに出荷口へ届かない」こと自体を溢れとして扱う */
  const canShip = new Set<number>();
  {
    const rev = new Map<number, number[]>();
    for(const l of st.links){ if(!rev.has(l.to)) rev.set(l.to, []); rev.get(l.to).push(l.from); }
    const queue = machines.filter(m => m.kind === "outlet").map(m => m.id);
    while(queue.length){
      const id = queue.pop();
      if(canShip.has(id)) continue;
      canShip.add(id);
      for(const up of rev.get(id) || []) queue.push(up);
    }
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
    if(pow.reasons.has(m.id)){ sig.set(m.id, null); continue; }   /* 電力・副産物の停止は flows.power で別に伝える */
    const rate = indMachineRate(m), v = res.mf.get(m.id) || 0;
    if(m.kind === "inlet"){
      if((st.stock[m.item] || 0) <= 0){ sig.set(m.id, "empty"); continue; }
      sig.set(m.id, v < rate - 1e-9 && downstreamFull(m) ? "over" : null);
      continue;
    }
    if(!m.recipe){ sig.set(m.id, null); continue; }
    if(v >= rate - 1e-9){ sig.set(m.id, null); continue; }
    if(!canShip.has(m.id) && (inLinks.get(m.id).length > 0 || (m.hold || 0) > 0)){ sig.set(m.id, "over"); continue; }
    let inLimit = Infinity;
    const effS = indEffInputs(m) || {};
    for(const item in effS){
      const inflow = inLinks.get(m.id).filter(j => linkItem[j] === item).reduce((a, j) => a + res.lf[j], 0);
      inLimit = Math.min(inLimit, inflow / effS[item]);
    }
    const outLimit = outLinks.get(m.id).reduce((a, j) => a + res.lf[j], 0);
    /* 空 = 入力が「下流が受けられる量」も「定格」も下回っている（真の飢え）。
       定格未満でも下流の需要どおりに流れているのは正常運転 */
    if(inLimit < outLimit - 1e-9 && inLimit < rate - 1e-9) sig.set(m.id, "empty");
    else if(outLimit < inLimit - 1e-9) sig.set(m.id, (m.hold || 0) >= 5 || downstreamFull(m) ? "over" : null);
    else sig.set(m.id, null);
  }
  /* 副産物リンクの流量: 歩留まり × 実効フローを、送り手の発電機宛リンクで等分 */
  const byCount = new Map<number, number>();
  st.links.forEach((l, i) => { if(isBy[i]) byCount.set(l.from, (byCount.get(l.from) || 0) + 1); });
  const byLF: number[] = st.links.map((l, i) => {
    if(!isBy[i]) return 0;
    const src = byId.get(l.from);
    if(!src || !indIsProducer(src.kind)) return 0;
    return indYieldOf(src.kind) * (res.mf.get(l.from) || 0) / (byCount.get(l.from) || 1);
  });
  const genInflow = new Map<number, number>();
  st.links.forEach((l, i) => { if(isBy[i]) genInflow.set(l.to, (genInflow.get(l.to) || 0) + byLF[i]); });
  /* 副産物リンクの運搬容量（個/分）: 区間の性質は送り手の出口に従う（§7.2）。
     搬送は生産レートではなく容量で決める — 満杯で止まった機械の副産物も
     運び出せないと、二度と復帰できない死の螺旋になる */
  const byCap: number[] = st.links.map((l, i) => {
    if(!isBy[i]) return 0;
    const a = byId.get(l.from), b = byId.get(l.to);
    if(!a || !b) return 0;
    return isCat[i] ? IND_CAT_BASE / (1 + indLinkDist(a, b) / 10) : IND_FLOW_LINK_CAP;
  });
  return { mf: res.mf, lf: res.lf, sig, catUse, linkItem, isCat, power: pow.reasons, byLF, byCap, genInfo: pow.genInfo, genInflow, powerSupply: pow.supply, powerDemand: pow.demand, powerGen: pow.genTotal };
}

/* ---- 電力の計算（LD r7 §1〜§6） ----
   mf0 は電力なしで測った希望フロー。「動こうとしている」機械の集合と、
   発電機の燃料の支えは、ここから推定する */
/* 電網につながっている施設の集合: 受電盤から、中心間 7 以内の施設をたどる */
function indGridConnected(st: IndustryState): Set<number> {
  const nodes = st.machines.filter(m => m.kind === "panel" || m.kind === "pole" || m.kind === "gen" || m.kind === "genbig");
  const panel = st.machines.find(m => m.kind === "panel");
  const connected = new Set<number>();
  if(panel){
    connected.add(panel.id);
    const queue = [panel];
    while(queue.length){
      const n = queue.pop() as IndMachine;
      const cn = indCenter(n);
      for(const o of nodes){
        if(connected.has(o.id)) continue;
        const co = indCenter(o);
        if(Math.hypot(cn.x - co.x, cn.y - co.y) <= IND_POW.link + 1e-9){ connected.add(o.id); queue.push(o); }
      }
    }
  }
  return connected;
}
function indPowerCalc(st: IndustryState, mf0: Map<number, number>){
  const machines = st.machines;
  const byId = new Map<number, IndMachine>(machines.map(m => [m.id, m] as [number, IndMachine]));
  const nodes = machines.filter(m => m.kind === "panel" || m.kind === "pole" || m.kind === "gen" || m.kind === "genbig");
  /* 電網への接続（電線を引く作業はない） */
  const connected = indGridConnected(st);
  /* 発電機の実効出力: 燃料（副産物の流入推定＋在庫）が支える量まで。
     需要に合わせて絞るのは配分の側（基礎を超えた分だけ使う） */
  const fv = indFuelValue();
  const genInfo = new Map<number, IndGenInfo>();
  let genTotal = 0;
  for(const g of machines){
    if(g.kind !== "gen" && g.kind !== "genbig") continue;
    const conn = connected.has(g.id);
    let inflow = 0;
    if(conn){
      for(const l of st.links){
        if(l.to !== g.id) continue;
        const src = byId.get(l.from);
        if(!src || !indIsProducer(src.kind)) continue;
        const nBy = st.links.filter(x => x.from === src.id && byId.get(x.to) && (byId.get(x.to)!.kind === "gen" || byId.get(x.to)!.kind === "genbig")).length || 1;
        inflow += indYieldOf(src.kind) * (mf0.get(src.id) || 0) / nBy;
      }
    }
    const eff = conn ? Math.min(indGenOut(g.kind), (inflow + (g.by || 0)) * fv) : 0;
    genInfo.set(g.id, { connected: conn, eff, used: 0 });
    genTotal += eff;
  }
  /* 給電範囲: 接続した受電盤・電柱の中心から半径 4 以内 */
  const feeders = nodes.filter(n => (n.kind === "panel" || n.kind === "pole") && connected.has(n.id));
  const covered = (m: IndMachine) => {
    const c = indCenter(m);
    return feeders.some(f => { const fc = indCenter(f); return Math.hypot(c.x - fc.x, c.y - fc.y) <= IND_POW.radius + 1e-9; });
  };
  /* 発電元（源）: 受電盤と、電網につながった発電機の全部。優先距離は一番近い源まで */
  const sources = nodes.filter(n => n.kind === "panel" || ((n.kind === "gen" || n.kind === "genbig") && connected.has(n.id)));
  const distToSource = (m: IndMachine) => {
    const c = indCenter(m);
    let d = Infinity;
    for(const s of sources){ const sc = indCenter(s); d = Math.min(d, Math.hypot(c.x - sc.x, c.y - sc.y)); }
    return d;
  };
  /* 需要集合と、電力以前の停止理由（範囲外・副産物） */
  const reasons = new Map<number, string>();
  const demandSet: IndMachine[] = [];
  let demand = 0;
  for(const m of machines){
    if(!indIsProducer(m.kind) || !m.recipe) continue;
    if(!covered(m)){ reasons.set(m.id, "range"); continue; }
    if((m.by || 0) >= IND_POW.byCap - 1e-9){ reasons.set(m.id, "byproduct"); continue; }
    if((mf0.get(m.id) || 0) <= 0) continue;   /* 動こうとしていない機械は数えない */
    demandSet.push(m);
    demand += IND_POWER_CONSUME[m.kind] || 0;
  }
  /* 配分（§6）: 近い順に定格消費を渡し、渡せなかった機械とそれより
     遠い機械は全部止まる（厳密な prefix。途中で小さい機械だけ拾わない） */
  const supply = IND_POW.base + genTotal;
  demandSet.sort((a, b) => (distToSource(a) - distToSource(b)) || (a.id - b.id));
  let rest = supply, allocated = 0, cut = false;
  for(const m of demandSet){
    const need = IND_POWER_CONSUME[m.kind] || 0;
    if(!cut && rest >= need - 1e-9){ rest -= need; allocated += need; }
    else { cut = true; reasons.set(m.id, "shortage"); }
  }
  /* 発電量そのものは「min(定格, 燃料が支える量)」で決まる（§3 の式）。
     需要に合わせて絞るのは配分の側であり、発電機は届いた燃料を燃やして
     電力を供給側に積む。だから burn は used = 実効出力で数える。
     （需要連動で絞ると、基礎給電で足りている間は発電機が一切燃えず、
     副産物の行き場が消えてラインが死ぬ。§8.2 の「建てると実効 +16」も
     この読みでしか成り立たない） */
  genInfo.forEach(gi => { gi.used = gi.eff; });
  return { reasons, genInfo, supply, demand, genTotal };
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
/* 止まっている原因の区別（LD r7 §11: 帯で電力かどうかを読み分けるための接続点）。
   "power"（範囲外・電力不足）/ "byproduct"（副産物の満杯）/ "jam"（溢れ）/ null */
function indLineStopCause(){
  const st = S.industry; if(!st) return null;
  const flows = indComputeFlows(st);
  let by = false;
  for(const v of flows.power.values()){ if(v === "range" || v === "shortage") return "power"; if(v === "byproduct") by = true; }
  if(by) return "byproduct";
  for(const v of flows.sig.values()) if(v === "over") return "jam";
  return null;
}

/* ---- 毎秒の進行: 生産・搬送・販売（数量は小数で連続させる） ---- */
function industryTick(sec){
  const st = industryEnsure();
  if(!st) return;
  /* 解放セレモニー（§5.7）: 初めて解放された時に日誌へ見出しを1行だけ */
  if(S.indHints && !S.indHints.announced){
    S.indHints.announced = 1;
    try{ addLog("🔧 工房が使えるようになった！「工業」タブで素材からモノづくりができます"); }catch(e){}
    save();
  }
  const flows = indComputeFlows(st);
  const byId = new Map(st.machines.map(m => [m.id, m]));
  /* 生産: 入力バッファを消費して hold（出力在庫）へ */
  for(const m of st.machines){
    if(m.kind === "inlet" || m.kind === "outlet" || !m.recipe) continue;
    const want = (flows.mf.get(m.id) || 0) / 60 * sec;
    if(want <= 0) continue;
    const effT = indEffInputs(m);
    if(!effT) continue;
    let can = want;
    for(const item in effT) can = Math.min(can, (m.buf[item] || 0) / effT[item]);
    if(can <= 0) continue;
    for(const item in effT) m.buf[item] = Math.max(0, (m.buf[item] || 0) - can * effT[item]);
    m.hold += can;
    /* 副産物（LD r7 §7.1）: 作ったぶんだけ機械のバッファに溜まる */
    m.by = Math.min(IND_POW.byCap, (m.by || 0) + can * indYieldOf(m.kind));
  }
  /* 搬送: リンクに沿って hold → 下流の入力バッファへ（満杯なら上流だけ止まる）。
     発電機宛リンクは副産物リンクなので、製品は運ばない */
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
  /* 副産物の搬送: 生産機のバッファ → 発電機の燃料バッファへ。
     発電機の入力バッファは通常のバッファ規則（max(20, 流入×3分)）。
     空きが足りない時は、在庫量に比例して按分する（容量の大きいリンクが
     空きを独占すると、猫区間の機械だけに副産物が滞留してしまう）。
     リンク容量は上限として効く */
  {
    const stockSum = new Map<number, number>(), spaceOf = new Map<number, number>();
    st.links.forEach((l) => {
      const src = byId.get(l.from), dst = byId.get(l.to);
      if(!src || !dst || (dst.kind !== "gen" && dst.kind !== "genbig")) return;
      if((src.by || 0) <= 0) return;
      stockSum.set(dst.id, (stockSum.get(dst.id) || 0) + (src.by || 0));
      if(!spaceOf.has(dst.id)) spaceOf.set(dst.id, Math.max(0, Math.max(20, (flows.genInflow.get(dst.id) || 0) * 3) - (dst.by || 0)));
    });
    st.links.forEach((l, i) => {
      const src = byId.get(l.from), dst = byId.get(l.to);
      if(!src || !dst || (dst.kind !== "gen" && dst.kind !== "genbig")) return;
      if((src.by || 0) <= 0) return;
      const scale = Math.min(1, (spaceOf.get(dst.id) || 0) / Math.max(1e-9, stockSum.get(dst.id) || 0));
      const amt = Math.min((flows.byCap[i] || 0) / 60 * sec, (src.by || 0) * scale, src.by || 0);
      if(amt <= 0) return;
      src.by = (src.by || 0) - amt;
      dst.by = (dst.by || 0) + amt;
    });
  }
  /* 発電機の燃焼: 使った出力ぶんだけ副産物を食う（需要追従で絞る） */
  flows.genInfo.forEach((gi, id) => {
    if(gi.used <= 0) return;
    const g = byId.get(id); if(!g) return;
    const burn = gi.used / indFuelValue() / 60 * sec;
    g.by = Math.max(0, (g.by || 0) - Math.min(burn, g.by || 0));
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
function indMatPrice(matId){ const m = indMat(matId); return m ? m.price * indAnchor() : 0; }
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
/* そのマシンにそのレシピを設定できるか（複合機は中身の後段レシピ＋展開可能性で判定） */
function indMachineRecipeOk(m, recipeId){
  const r = IND_RECIPES[recipeId];
  if(!r || !m) return false;
  if(IND_COMPOSITES[m.kind]){
    if(!indKindUnlocked(m.kind)) return false;
    if(!indCompositeInputs(m.kind, recipeId)) return false;
    const need = IND_RECIPE_RESEARCH[recipeId];
    return !need || indResearchDone(need);
  }
  return r.machine === m.kind && indRecipeUnlocked(recipeId);
}
function indSetRecipe(m, recipeId){
  if(!m || !indMachineRecipeOk(m, recipeId)) return false;
  m.recipe = recipeId; return true;
}
function indSetInletItem(m, matId){
  if(!m || m.kind !== "inlet" || !indMat(matId)) return false;
  m.item = matId; return true;
}

/* 研究タブ内の工業の研究（永続）の節。会社の研究と並ぶが、こちらは EXIT で消えない */
function indResearchHTML(){
  if(!industryUnlocked()) return "";
  let cards = "", done = "", doneN = 0;
  for(const d of IND_RESEARCH_DEFS){
    if(indResearchDone(d.id)){ done += "<span class='featchip done'>✅ " + d.name + "</span>"; doneN++; continue; }
    const missing = d.requires.filter(r => !indResearchDone(r));
    const locked = missing.length > 0;
    cards += "<div class='item buy slim'><div><span class='nm'>" + d.name + "</span>" +
      (locked ? " <span class='tagchip'>🔒 前提: " + missing.map(r => IND_RESEARCH_NAME[r]).join("・") + "</span>" : "") +
      "<div class='ds'>解放: " + d.unlocks + "</div></div>" +
      "<button class='buybtn' onclick='indBuyResearch(\"" + d.id + "\")'" + (!locked && S.rp >= d.cost ? "" : " disabled") + ">" + d.cost + " 研究P</button></div>";
  }
  let h = "<h3 style='margin-top:12px'>🔧 工業の研究（会社を売っても残る）</h3>";
  h += cards ? "<div class='buygrid'>" + cards + "</div>" : "<div class='note' style='font-size:12px'>🎓 工業の研究はすべて済みました</div>";
  if(done) h += "<div class='feats'>" + done + "</div>";
  return h;
}

/* ---- 画面（第2区: ライン編集＋仕入れ。UX industry §1〜§6） ----
   メイン = 組み換えライン（グリッド＋ドック）、サイド = 品目シェルフ（縦陳列）/ラインの状態/点検リスト。
   編集はライブ反映（適用ボタンなし）。手が触るのは配置と配線だけ。
   猫の割り当て UI は作らない（意図 #6）。 */
let indView = "line";   /* "line" | "market" */
let indSelM = -1;       /* 選択中のマシン id */
let indSelL = -1;       /* 選択中のリンク index */
let indPal: string | null = null;   /* パレット選択: マシン kind、または "wire" / "del" */
let indWireFrom = -1;   /* 配線の始点マシン id */
let indVerify = false;  /* 検証モード（生産を止めない点検の層） */
let indHiId = -1, indHiUntil = 0;   /* 点検リスト [見る] のハイライト */
let indUndoStack: string[] = [];
let indDrag: any = null;   /* { ids, sx, sy, origins: [{id,x,y}], dx, dy, active } */
let indHover: { cx: number; cy: number; px: number; py: number } | null = null;   /* カーソル位置（プレビュー描画用） */
let indSelSet: number[] = [];        /* 範囲選択中のマシン id 群 */
let indRectStart: { px: number; py: number } | null = null;   /* 範囲選択の開始点 (canvas px) */
let indSelRect: { x0: number; y0: number; x1: number; y1: number } | null = null;  /* 範囲選択の矩形 (canvas px) */
const IND_CELL = 60, IND_MS = 2;   /* セル px と マシンの占有 (2×2) */

/* 土地（LD r6 §4.4: 1枚が広がる形。購入と拡張は第3区） */
const IND_LANDS = [
  { w: 14, h: 6,  price: 0,      rank: 0 },
  { w: 18, h: 9,  price: 8000,   rank: 3 },
  { w: 24, h: 9,  price: 32000,  rank: 4 },
  { w: 24, h: 12, price: 128000, rank: 5 },
  { w: 30, h: 12, price: 512000, rank: 6 },
];
/* 土地を広げる（LD r6 §4.4: 価格は仕事の桁連動、社格条件つき）。ラインは会社単位なので
   landTier は S.industry の中にあり、EXIT で自動的に 1 へ戻る */
function indLandPrice(tier: number){ return Math.round((IND_LANDS[tier - 1].price || 0) * workScale()); }
function indBuyLand(){
  const st = industryEnsure(); if(!st) return false;
  const next = IND_LANDS[st.landTier];   /* 次の土地 (index = 現在の tier) */
  if(!next) return false;
  if(S.studioLv < next.rank) return false;
  const price = indLandPrice(st.landTier + 1);
  if(S.coins < price) return false;
  S.coins -= price;
  st.landTier += 1;
  save(); renderPanel();
  return true;
}
function indGrid(st: IndustryState){ const L = IND_LANDS[Math.min(st.landTier, IND_LANDS.length) - 1] || IND_LANDS[0]; return { w: L.w, h: L.h }; }
/* マシンの解放（研究で解放。未解放はパレットにシルエットで出す） */
const IND_KIND_RESEARCH = { board: "board", mount: "mount", fab: "fab", integrate: "integrate", pg: "comp_pg", bm: "comp_bm", sc: "comp_sc", genbig: "gen_big" };
function indKindUnlocked(kind: string){
  const r = IND_KIND_RESEARCH[kind];
  return !r || !!(S.indResearch && S.indResearch[r]);
}
/* ---- 工業の研究ツリー（LD r6 §3.2: 複雑化側 652P。永続 — EXIT でリセットしない。
   支払いは会社の研究P。圧縮側 130P は第4区で複合機と一緒に定義する） ---- */
interface IndResearchDef { id: string; name: string; cost: number; requires: string[]; unlocks: string }
const IND_RESEARCH_DEFS: IndResearchDef[] = [
  { id: "board",       name: "基板製造",       cost: 12,  requires: [],                            unlocks: "基板機" },
  { id: "mount",       name: "チップ搭載",     cost: 20,  requires: ["board"],                     unlocks: "搭載機" },
  { id: "integrate",   name: "統合組立",       cost: 35,  requires: ["mount"],                     unlocks: "統合機" },
  { id: "fab",         name: "半導体製造",     cost: 50,  requires: ["mount"],                     unlocks: "製造機" },
  { id: "cpu",         name: "CPU設計",        cost: 25,  requires: ["fab"],                       unlocks: "CPU のレシピ" },
  { id: "gpu",         name: "GPU設計",        cost: 30,  requires: ["fab"],                       unlocks: "GPU のレシピ" },
  { id: "motherboard", name: "マザーボード設計", cost: 25, requires: ["board", "integrate"],        unlocks: "マザーボードのレシピ" },
  { id: "pc",          name: "フル自社PC",     cost: 45,  requires: ["integrate", "cpu", "gpu", "motherboard"], unlocks: "フル自社PC のレシピ" },
  { id: "satellite",   name: "人工衛星",       cost: 50,  requires: ["integrate", "fab"],          unlocks: "人工衛星のレシピ" },
  { id: "rocket",      name: "ロケット",       cost: 80,  requires: ["satellite"],                 unlocks: "ロケットのレシピ" },
  { id: "spaceship",   name: "宇宙船",         cost: 120, requires: ["rocket"],                    unlocks: "宇宙船のレシピ" },
  { id: "stardrone",   name: "星間ドローン",   cost: 160, requires: ["spaceship"],                 unlocks: "星間ドローンのレシピ" },
  { id: "gen_big",     name: "大型発電",       cost: 40,  requires: ["mount"],                     unlocks: "大型発電機（出力 60）" },
  /* 圧縮側（LD r6 §3.3 130P + r7 §9。ツリー全体では 852P） */
  { id: "comp_pg",     name: "加工組立の複合化", cost: 25, requires: [],                            unlocks: "加工組立機" },
  { id: "comp_bm",     name: "基板搭載の複合化", cost: 40, requires: ["mount"],                     unlocks: "基板搭載機" },
  { id: "comp_sc",     name: "半導体統合の複合化", cost: 65, requires: ["fab"],                       unlocks: "半導体統合機" },
  { id: "fuel_eff",    name: "燃料効率",       cost: 30,  requires: ["board"],                     unlocks: "副産物の燃料価値 4 → 5" },
];
const IND_RESEARCH_NAME = {};
for(const d of IND_RESEARCH_DEFS) IND_RESEARCH_NAME[d.id] = d.name;
function indResearchDef(id: string){ return IND_RESEARCH_DEFS.find(d => d.id === id) || null; }
function indResearchDone(id: string){ return !!(S.indResearch && S.indResearch[id]); }
function indCanResearch(id: string){
  const d = indResearchDef(id);
  return !!d && !indResearchDone(id) && d.requires.every(r => indResearchDone(r));
}
function indBuyResearch(id: string){
  const d = indResearchDef(id);
  if(!d || !indCanResearch(id) || S.rp < d.cost) return false;
  S.rp -= d.cost;
  if(!S.indResearch) S.indResearch = {};
  S.indResearch[id] = 1;
  save(); renderPanel();
  return true;
}
/* レシピ自体の門（機械が解放済みでも、深い製品はレシピ研究が要る） */
const IND_RECIPE_RESEARCH = { cpu: "cpu", gpu: "gpu", motherboard: "motherboard", pc: "pc", satellite: "satellite", rocket: "rocket", spaceship: "spaceship", stardrone: "stardrone" };
function indRecipeUnlocked(itemId: string){
  const r = IND_RECIPES[itemId];
  if(!r || !indKindUnlocked(r.machine)) return false;
  const need = IND_RECIPE_RESEARCH[itemId];
  return !need || indResearchDone(need);
}
function indSetView(v){ indView = v; renderPanel(); }
function indBuyUI(matId, qty){ if(indBuyMaterial(matId, qty)) renderPanel(); }
function indHoldText(st, flows, matId){
  const stock = st.stock[matId] || 0;
  const use = indMatConsume(st, flows, matId);
  if(use <= 0) return stock > 0 ? "未使用" : "—";
  const min = stock / use;
  return "あと約 " + (min >= 60 ? fmtDec(min / 60, 1) + " 時間" : Math.max(1, Math.round(min)) + " 分") + "ぶん";
}
/* 品目（目標製品）の必要工程: レシピ木をたどって機械 kind の集合を返す */
function indKindsFor(itemId, acc?: Set<string>): Set<string> {
  acc = acc || new Set<string>();
  const r = IND_RECIPES[itemId];
  if(!r) return acc;
  acc.add(r.machine);
  for(const k in r.inputs) if(IND_RECIPES[k]) indKindsFor(k, acc);
  return acc;
}
/* 品目として選べる製品: 必要機械がすべて解放済みのもの */
function indTargetOptions(){
  return Object.keys(IND_RECIPES).filter(id => {
    if(IND_RECIPES[id].machine === "process" && ["frame", "kase", "panel"].includes(id)) return false;   /* 純粋な部品は品目にしない */
    if(!indRecipeUnlocked(id)) return false;
    for(const k of indKindsFor(id)) if(!indKindUnlocked(k)) return false;
    return true;
  });
}
function indSetTarget(id){ const st = industryEnsure(); if(st){ st.target = id; save(); renderPanel(); } }
function indToggleVerify(){ indVerify = !indVerify; renderPanel(); }
function indSeeMachine(id){ indHiId = id; indHiUntil = Date.now() + 2400; indDraw(); }

/* ---- 編集操作（すべて undo 可能・即時反映・保存） ---- */
function indSnapshot(){
  const st = S.industry; if(!st) return;
  indUndoStack.push(JSON.stringify({ machines: st.machines, links: st.links }));
  if(indUndoStack.length > 40) indUndoStack.shift();
}
function indUndo(){
  const st = S.industry; if(!st || !indUndoStack.length) return;
  const snap = JSON.parse(indUndoStack.pop());
  st.machines = snap.machines; st.links = snap.links;
  indSelM = -1; indSelL = -1; indWireFrom = -1; indSelSet = [];
  save(); renderPanel();
}
function indResetLine(){
  const st = industryEnsure(); if(!st) return;
  indSnapshot();
  const fresh = indStartingState();
  st.machines = fresh.machines; st.links = fresh.links; st.seq = fresh.seq;
  indSelM = -1; indSelL = -1; indWireFrom = -1; indSelSet = [];
  save(); renderPanel();
}
function indOccupied(st: IndustryState, x: number, y: number, size: number, ignoreId?: number){
  return st.machines.some(m => m.id !== ignoreId && x < m.x + indSizeOf(m.kind) && m.x < x + size && y < m.y + indSizeOf(m.kind) && m.y < y + size);
}
function indPlace(kind: string, x: number, y: number){
  const st = industryEnsure(); if(!st) return false;
  if(kind === "panel") return false;   /* 受電盤は固定施設。置くものではない */
  if(!indKindUnlocked(kind)) return false;   /* 未解放の機械は置けない（パレットのシルエットと同じ門） */
  const g = indGrid(st);
  const size = indSizeOf(kind);
  if(x < 0 || y < 0 || x + size > g.w || y + size > g.h || indOccupied(st, x, y, size)) return false;
  indSnapshot();
  const m = indNewMachine(st, kind, x, y);
  if(kind === "inlet") m.item = "metal";
  else if(indIsProducer(kind)){
    const first = Object.keys(IND_RECIPES).find(id => indMachineRecipeOk(m, id));
    m.recipe = first || null;
  }
  indSelM = m.id; indSelL = -1;
  save(); renderPanel();
  return true;
}
function indDeleteMachine(id: number){
  const st = industryEnsure(); if(!st) return;
  const m = indMachineById(st, id);
  if(m && m.kind === "panel") return;   /* 受電盤は固定施設（移動・削除不可、LD r7 §2） */
  indSnapshot();
  st.machines = st.machines.filter(m => m.id !== id);
  st.links = st.links.filter(l => l.from !== id && l.to !== id);
  if(indSelM === id) indSelM = -1;
  if(indWireFrom === id) indWireFrom = -1;
  save(); renderPanel();
}
function indDeleteLink(idx: number){
  const st = industryEnsure(); if(!st) return;
  indSnapshot();
  st.links.splice(idx, 1);
  indSelL = -1;
  save(); renderPanel();
}
/* 配線できるか: 行き先が出す品を受けられること（出荷口は何でも受ける）。
   発電機宛のリンクは副産物リンクになる（LD r7 §7.2: 種類は宛先で決まる） */
function indCanLink(st: IndustryState, fromM: IndMachine, toM: IndMachine){
  if(!fromM || !toM || fromM.id === toM.id) return false;
  if(st.links.some(l => l.from === fromM.id && l.to === toM.id)) return false;
  if(toM.kind === "gen" || toM.kind === "genbig") return indIsProducer(fromM.kind);   /* 副産物を出す機械からだけ */
  const item = indOutItem(fromM);
  if(!item) return false;
  if(toM.kind === "outlet") return true;
  if(!toM.recipe) return false;
  const effC = indEffInputs(toM);
  return !!effC && (effC[item] || 0) > 0;
}
function indAddLink(fromId: number, toId: number){
  const st = industryEnsure(); if(!st) return false;
  const a = indMachineById(st, fromId), b = indMachineById(st, toId);
  if(!indCanLink(st, a, b)) return false;
  indSnapshot();
  st.links.push({ from: fromId, to: toId });
  save(); renderPanel();
  return true;
}
/* グループ移動 (owner で実行される verb)。全台ぶん検証してから一括で動かす (undo は1回ぶん) */
function indMoveMachines(ids: number[], dx: number, dy: number){
  const st = industryEnsure(); if(!st) return false;
  if(!ids.length || (!dx && !dy)) return false;
  const origins = ids.map(id => { const m = indMachineById(st, id); return m ? { id, x: m.x, y: m.y } : null; });
  if(origins.some(o => !o)) return false;
  if(!indTargetsValid(st, origins as { id: number; x: number; y: number }[], dx, dy)) return false;
  indSnapshot();
  for(const id of ids){ const m = indMachineById(st, id); if(m){ m.x += dx; m.y += dy; } }
  save(); renderPanel();
  return true;
}
/* グループ削除 (owner verb)。受電盤だけは固定施設として残す */
function indDeleteMachines(ids: number[]){
  const st = industryEnsure(); if(!st) return;
  const del = new Set(ids.filter(id => { const m = indMachineById(st, id); return m && m.kind !== "panel"; }));
  if(!del.size) return;
  indSnapshot();
  st.machines = st.machines.filter(m => !del.has(m.id));
  st.links = st.links.filter(l => !del.has(l.from) && !del.has(l.to));
  if(del.has(indSelM)) indSelM = -1;
  if(del.has(indWireFrom)) indWireFrom = -1;
  save(); renderPanel();
}
/* 移動先の検証 (viewer のプレビュー色と owner の確定で同じ式を使う) */
function indTargetsValid(st: IndustryState, origins: { id: number; x: number; y: number }[], dx: number, dy: number){
  const g = indGrid(st);
  const moving = new Set(origins.map(o => o.id));
  for(const o of origins){
    const m = indMachineById(st, o.id); if(!m || m.kind === "panel") return false;
    const nx = o.x + dx, ny = o.y + dy, size = indSizeOf(m.kind);
    if(nx < 0 || ny < 0 || nx + size > g.w || ny + size > g.h) return false;
    if(st.machines.some(o2 => !moving.has(o2.id) && nx < o2.x + indSizeOf(o2.kind) && o2.x < nx + size && ny < o2.y + indSizeOf(o2.kind) && o2.y < ny + size)) return false;
  }
  return true;
}
/* undo ボタンの活性判定: viewer では owner のスタック深さ (スナップショット経由) を見る */
function indUndoDepth(){ return IS_VIEWER ? (window.__indUndoDepth || 0) : indUndoStack.length; }
function indPalPick(kind: string){
  indPal = indPal === kind ? null : kind;
  indWireFrom = -1;
  renderPanel();
}
function indSelectMachine(id: number){ indSelM = id; indSelL = -1; renderPanel(); }
/* 複合機への置き換え（圧縮の操作、LD r6 §1.3）: 後段マシン b の詳細から実行する。
   候補になるのは「前段の製品が単一の前段マシンから来ていて、その前段の出力が
   b にだけ向かっている」区間だけ（扇形や複数供給は手作業の組み換えに残す） */
function indReplacementFor(b){
  const st = S.industry;
  if(!st || !b || !b.recipe) return null;
  for(const ck in IND_COMPOSITES){
    const seg = IND_COMPOSITES[ck];
    if(seg[1] !== b.kind || !indKindUnlocked(ck)) continue;
    if(!indCompositeInputs(ck, b.recipe)) continue;
    const segItems = Object.keys(IND_RECIPES[b.recipe].inputs).filter(it => IND_RECIPES[it] && IND_RECIPES[it].machine === seg[0]);
    if(segItems.length !== 1) continue;
    const suppliers = new Set<number>();
    for(const l of st.links){
      if(l.to !== b.id) continue;
      const a = indMachineById(st, l.from);
      if(a && a.kind === seg[0] && a.recipe === segItems[0]) suppliers.add(a.id);
    }
    if(suppliers.size !== 1) continue;
    const a = indMachineById(st, [...suppliers][0]);
    if(!a) continue;
    if(st.links.some(l => l.from === a.id && l.to !== b.id)) continue;   /* 前段の出力が他にも向かっていたら対象外 */
    return { compKind: ck, a };
  }
  return null;
}
function indReplace(aId: number, bId: number, compKind: string){
  const st = industryEnsure(); if(!st) return false;
  const a = indMachineById(st, aId), b = indMachineById(st, bId);
  if(!a || !b) return false;
  const chk = indReplacementFor(b);
  if(!chk || chk.a.id !== aId || chk.compKind !== compKind) return false;
  indSnapshot();
  const comp = indNewMachine(st, compKind, a.x, a.y);
  comp.recipe = b.recipe;
  comp.hold = b.hold || 0;   /* 後段の出力在庫だけ引き継ぐ（中間品は複合機の内部に畳まれる） */
  const newLinks: IndLink[] = [];
  const seen = new Set<string>();
  for(const l of st.links){
    if(l.from === aId && l.to === bId) continue;
    if(l.from === aId) continue;   /* 前段の出力リンクは内部化される */
    let from = l.from, to = l.to;
    if(to === aId || to === bId) to = comp.id;
    if(from === bId) from = comp.id;
    const key = from + ">" + to;
    if(from === to || seen.has(key)) continue;
    seen.add(key);
    newLinks.push({ from, to });
  }
  st.links = newLinks;
  st.machines = st.machines.filter(m => m.id !== aId && m.id !== bId);
  indSelM = comp.id; indSelL = -1;
  save(); renderPanel();
  return true;
}
function indSetRecipeUI(id: number, recipe: string){
  const st = industryEnsure(); if(!st) return;
  const m = indMachineById(st, id); if(!m) return;
  indSnapshot();
  if(indSetRecipe(m, recipe)) { save(); renderPanel(); } else indUndoStack.pop();
}
function indSetItemUI(id: number, matId: string){
  const st = industryEnsure(); if(!st) return;
  const m = indMachineById(st, id); if(!m) return;
  indSnapshot();
  if(indSetInletItem(m, matId)) { save(); renderPanel(); } else indUndoStack.pop();
}

/* ---- キャンバス操作 ---- */
function indCvPos(ev): { cx: number; cy: number; px: number; py: number } {
  const cv = ev.target as HTMLCanvasElement;
  const rect = cv.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (cv.width / rect.width);
  const py = (ev.clientY - rect.top) * (cv.height / rect.height);
  return { cx: Math.floor(px / IND_CELL), cy: Math.floor(py / IND_CELL), px, py };
}
function indMachineAt(st: IndustryState, cx: number, cy: number){
  return st.machines.find(m => cx >= m.x && cx < m.x + indSizeOf(m.kind) && cy >= m.y && cy < m.y + indSizeOf(m.kind)) || null;
}
function indLinkAt(st: IndustryState, px: number, py: number){
  const c = (m: IndMachine) => { const cc = indCenter(m); return { x: cc.x * IND_CELL, y: cc.y * IND_CELL }; };
  let best = -1, bestD = 14;
  st.links.forEach((l, i) => {
    const a = indMachineById(st, l.from), b = indMachineById(st, l.to);
    if(!a || !b) return;
    const pa = c(a), pb = c(b);
    const dx = pb.x - pa.x, dy = pb.y - pa.y, len2 = dx * dx + dy * dy || 1;
    let t = ((px - pa.x) * dx + (py - pa.y) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(px - (pa.x + dx * t), py - (pa.y + dy * t));
    if(d < bestD){ bestD = d; best = i; }
  });
  return best;
}
/* ポインタ捕捉: renderPanel で作り直された最新の canvas に付け直すことで、
   ドラッグ中にポインタがキャンバスの外へ出ても move/up が届き続ける */
function indCvCapture(ev){
  try{
    const cv = document.getElementById("indCv") as HTMLCanvasElement | null;
    if(cv && ev.pointerId !== undefined) cv.setPointerCapture(ev.pointerId);
  }catch(e){}
}
function indCvDown(ev){
  const st = industryEnsure(); if(!st) return;
  const pos = indCvPos(ev);
  indHover = pos;
  const { cx, cy, px, py } = pos;
  const m = indMachineAt(st, cx, cy);
  if(indPal && indPal !== "wire" && indPal !== "del"){ indPlace(indPal, cx, cy); return; }
  if(indPal === "del"){
    if(m) indDeleteMachine(m.id);
    else { const li = indLinkAt(st, px, py); if(li >= 0) indDeleteLink(li); }
    return;
  }
  if(indPal === "wire" || indWireFrom >= 0){
    if(m){
      if(indWireFrom < 0){ indWireFrom = m.id; indSelM = m.id; renderPanel(); }
      else if(m.id === indWireFrom){ indWireFrom = -1; renderPanel(); }
      else if(indAddLink(indWireFrom, m.id)){ indWireFrom = -1; }
      else { indWireFrom = m.id; indSelM = m.id; renderPanel(); }
    } else indWireFrom = -1, renderPanel();
    return;
  }
  if(m && m.kind === "panel"){ indSelM = m.id; indSelL = -1; indSelSet = []; renderPanel(); indCvCapture(ev); return; }   /* 受電盤は固定: 選択だけ */
  if(m){
    /* 範囲選択の一部を掴んだらグループごと、そうでなければ単体をドラッグ */
    let ids = indSelSet.filter(id => indMachineById(st, id));
    if(!(ids.length > 1 && ids.includes(m.id))) ids = [m.id];
    indSelSet = ids;
    indSelM = m.id; indSelL = -1;
    indDrag = { ids, sx: cx, sy: cy, origins: ids.map(id => { const mm = indMachineById(st, id); return { id, x: mm.x, y: mm.y }; }), dx: 0, dy: 0, active: false };
    renderPanel();
    indCvCapture(ev);
    return;
  }
  /* 空き地: クリックなら配線選択/選択解除、ドラッグなら範囲選択 (確定は up) */
  indRectStart = { px, py };
  indSelRect = null;
  indCvCapture(ev);
}
function indCvMove(ev){
  if(!document.getElementById("indCv")) return;
  const pos = indCvPos(ev);
  indHover = pos;
  const st = industryEnsure(); if(!st) return;
  if(indDrag){
    const dx = pos.cx - indDrag.sx, dy = pos.cy - indDrag.sy;
    if(dx !== indDrag.dx || dy !== indDrag.dy){ indDrag.dx = dx; indDrag.dy = dy; if(dx || dy) indDrag.active = true; }
    return;
  }
  if(indRectStart){
    if(!indSelRect && Math.hypot(pos.px - indRectStart.px, pos.py - indRectStart.py) < 6) return;
    indSelRect = { x0: Math.min(indRectStart.px, pos.px), y0: Math.min(indRectStart.py, pos.py), x1: Math.max(indRectStart.px, pos.px), y1: Math.max(indRectStart.py, pos.py) };
    const c0x = Math.floor(indSelRect.x0 / IND_CELL), c0y = Math.floor(indSelRect.y0 / IND_CELL);
    const c1x = Math.floor(indSelRect.x1 / IND_CELL), c1y = Math.floor(indSelRect.y1 / IND_CELL);
    indSelSet = st.machines.filter(mm => mm.x + indSizeOf(mm.kind) - 1 >= c0x && mm.x <= c1x && mm.y + indSizeOf(mm.kind) - 1 >= c0y && mm.y <= c1y).map(mm => mm.id);
  }
}
function indCvUp(){
  const st = S.industry;
  if(indDrag){
    const d = indDrag; indDrag = null;
    /* 確定は owner の verb へ (viewer ではスタブが転送する)。置けない場所なら何も起きない */
    if(d.active && (d.dx || d.dy) && st && indTargetsValid(st, d.origins, d.dx, d.dy)) indMoveMachines(d.ids, d.dx, d.dy);
    renderPanel();
    return;
  }
  if(indRectStart){
    const start = indRectStart, wasRect = !!indSelRect;
    indRectStart = null; indSelRect = null;
    if(wasRect){
      if(indSelSet.length === 1) indSelM = indSelSet[0];
      else if(indSelSet.length > 1) indSelM = -1;
      indSelL = -1;
    } else if(st){
      const li = indLinkAt(st, start.px, start.py);
      indSelL = li; indSelM = -1; indSelSet = [];
    }
    renderPanel();
  }
}
function indCvCancel(){ indDrag = null; indRectStart = null; indSelRect = null; }
function indCvLeave(){ if(!indDrag && !indRectStart) indHover = null; }
function indClearSel(){ indSelSet = []; indSelM = -1; indSelL = -1; renderPanel(); }
function indDeleteSelUI(){
  if(!indSelSet.length) return;
  indDeleteMachines(indSelSet.slice());
  indSelSet = []; indSelM = -1;
  renderPanel();
}
/* Esc = ジェスチャ/選択のキャンセル、Delete = 選択中の機械を消す (工業タブ表示中だけ) */
let indKeysBound = false;
function indBindKeys(){
  if(indKeysBound) return; indKeysBound = true;
  document.addEventListener("keydown", (ev) => {
    if(!document.getElementById("indCv")) return;
    const t = ev.target as HTMLElement | null;
    if(t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
    if(ev.key === "Escape"){
      if(indDrag){ indDrag = null; renderPanel(); }
      else if(indWireFrom >= 0){ indWireFrom = -1; renderPanel(); }
      else if(indPal){ indPal = null; renderPanel(); }
      else if(indSelSet.length || indSelM >= 0 || indSelL >= 0) indClearSel();
    } else if((ev.key === "Delete" || ev.key === "Backspace") && !ev.metaKey && !ev.ctrlKey && !ev.altKey){
      if(indSelSet.length > 1) indDeleteSelUI();
      else if(indSelM >= 0){ indDeleteMachine(indSelM); indSelSet = []; }
    }
  });
}

/* 移動先・配置先のプレビュー: 点線枠＋淡い地＋グリフ。可否で色が変わる */
function indDrawGhost(ctx, kind: string, cx: number, cy: number, ok: boolean){
  const size = indSizeOf(kind);
  const x = cx * IND_CELL, y = cy * IND_CELL, w = size * IND_CELL;
  ctx.fillStyle = ok ? "rgba(78,201,176,0.10)" : "rgba(217,83,79,0.10)";
  ctx.fillRect(x, y, w, w);
  ctx.strokeStyle = ok ? "#4EC9B0" : "#D9534F"; ctx.lineWidth = 2; ctx.setLineDash([7, 5]);
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, w - 3);
  ctx.setLineDash([]);
  const ph = IND_PH[kind];
  if(ph){
    ctx.fillStyle = ph.col; ctx.globalAlpha = 0.55;
    ctx.font = "700 " + (ph.glyph.length > 1 ? 20 : 28) + "px sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(ph.glyph, x + w / 2, y + w / 2);
    ctx.globalAlpha = 1;
  }
}
/* ---- 描画（流れ区間=実線＋流れる点、猫区間=点線。UX §3.2） ---- */
let indAnimOn = false;
function indDraw(){
  const cv = document.getElementById("indCv") as HTMLCanvasElement | null;
  if(!cv || typeof cv.getContext !== "function") return;
  const ctx = cv.getContext("2d");
  if(!ctx) return;
  const st = industryEnsure(); if(!st) return;
  const flows = indComputeFlows(st);
  const g = indGrid(st);
  const W = cv.width, H = cv.height;
  ctx.fillStyle = "#1E1E1E"; ctx.fillRect(0, 0, W, H);
  const connSet = indGridConnected(st);
  if(indVerify){
    for(const m of st.machines){
      const r = indMachineRate(m);
      if(!isFinite(r) || r <= 0) continue;
      const u = (flows.mf.get(m.id) || 0) / r;
      ctx.fillStyle = u >= 0.95 ? "rgba(90,164,105,0.16)" : u >= 0.5 ? "rgba(232,185,58,0.14)" : "rgba(217,83,79,0.16)";
      const ms = indSizeOf(m.kind);
      ctx.fillRect(m.x * IND_CELL, m.y * IND_CELL, ms * IND_CELL, ms * IND_CELL);
    }
    /* 給電範囲: 接続した受電盤・電柱の中心から半径 4 */
    for(const m of st.machines){
      if((m.kind !== "panel" && m.kind !== "pole") || !connSet.has(m.id)) continue;
      const c = indCenter(m);
      ctx.fillStyle = "rgba(0,122,204,0.06)";
      ctx.strokeStyle = "rgba(0,122,204,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(c.x * IND_CELL, c.y * IND_CELL, IND_POW.radius * IND_CELL, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.strokeStyle = "#2B2B2B"; ctx.lineWidth = 1;
  for(let x = 0; x <= g.w; x++){ ctx.beginPath(); ctx.moveTo(x * IND_CELL + 0.5, 0); ctx.lineTo(x * IND_CELL + 0.5, H); ctx.stroke(); }
  for(let y = 0; y <= g.h; y++){ ctx.beginPath(); ctx.moveTo(0, y * IND_CELL + 0.5); ctx.lineTo(W, y * IND_CELL + 0.5); ctx.stroke(); }
  const center = (m: IndMachine) => { const cc = indCenter(m); return { x: cc.x * IND_CELL, y: cc.y * IND_CELL }; };
  const now = performance.now() / 1000;
  st.links.forEach((l, i) => {
    const a = indMachineById(st, l.from), b = indMachineById(st, l.to);
    if(!a || !b) return;
    const pa = center(a), pb = center(b);
    const isByL = b.kind === "gen" || b.kind === "genbig";   /* 副産物リンクは黄の点線 */
    const cat = flows.isCat[i] && !isByL;
    const flow = isByL ? (flows.byLF[i] || 0) : (flows.lf[i] || 0);
    const sel = i === indSelL;
    ctx.strokeStyle = sel ? "#FFD94D" : isByL ? "#E8B93A" : cat ? "#969696" : "#007ACC";
    ctx.lineWidth = sel ? 4 : 3;
    ctx.setLineDash(isByL ? [3, 5] : cat ? [7, 6] : []);
    ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.lineTo(pb.x, pb.y); ctx.stroke();
    ctx.setLineDash([]);
    /* 流れる点: 実効レートで速度と密度が変わる */
    if(flow > 0){
      const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
      const n = Math.max(1, Math.min(5, Math.round(flow / 6)));
      ctx.fillStyle = isByL ? "#E8B93A" : cat ? "#D4D4D4" : "#7FC4F0";
      for(let k = 0; k < n; k++){
        let t = (now * (0.12 + flow * 0.012) + k / n) % 1;
        const x = pa.x + (pb.x - pa.x) * t, y = pa.y + (pb.y - pa.y) * t;
        ctx.beginPath(); ctx.arc(x, y, cat ? 3.4 : 3, 0, Math.PI * 2); ctx.fill();
      }
      if(cat){ ctx.font = "11px sans-serif"; ctx.textAlign = "center"; ctx.fillText("🐾", (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 8); }
      if(isByL){ ctx.fillStyle = "#E8B93A"; ctx.font = "700 10px sans-serif"; ctx.textAlign = "center"; ctx.fillText("副", (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 8); }
    }
    if(indVerify && flow <= 0 && !isByL){
      ctx.fillStyle = "#969696"; ctx.font = "700 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("無駄", (pa.x + pb.x) / 2, (pa.y + pb.y) / 2 - 6);
    }
  });
  for(const m of st.machines){
    const def = IND_MACHINES[m.kind];
    const ms = indSizeOf(m.kind);
    const x = m.x * IND_CELL + 5, y = m.y * IND_CELL + 5, w = ms * IND_CELL - 10, hgt = ms * IND_CELL - 10;
    const hi = m.id === indSelM || m.id === indWireFrom || (m.id === indHiId && Date.now() < indHiUntil);
    const wireTarget = indWireFrom >= 0 && indCanLink(st, indMachineById(st, indWireFrom), m);
    ctx.fillStyle = "#2D2D2D";
    ctx.strokeStyle = hi || wireTarget ? "#FFD94D" : "#454545";
    ctx.lineWidth = hi || wireTarget ? 3 : 2;
    ctx.beginPath(); ctx.roundRect(x, y, w, hgt, 3); ctx.fill(); ctx.stroke();
    /* 仮画像の地: 種別カラーを淡く敷く */
    const ph = IND_PH[m.kind];
    if(ph){
      ctx.fillStyle = ph.col; ctx.globalAlpha = 0.14;
      ctx.beginPath(); ctx.roundRect(x + 2, y + 2, w - 4, hgt - 4, 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if(m.kind === "pole"){
      /* 電柱は 1×1 の小型描画。未接続は枠を点線にする */
      if(!connSet.has(m.id)){ ctx.setLineDash([4, 3]); ctx.strokeStyle = "#969696"; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x, y, w, hgt, 3); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = "#E8B93A"; ctx.font = "15px sans-serif";
      ctx.fillText("⚡", x + w / 2, y + hgt / 2 - 7);
      ctx.fillStyle = "#D4D4D4"; ctx.font = "700 9px sans-serif";
      ctx.fillText("電柱", x + w / 2, y + hgt / 2 + 12);
      continue;
    }
    ctx.fillStyle = "#FFF5E6"; ctx.fillRect(x + 4, y + 4, w - 8, 34);
    ctx.fillStyle = "#1E1E1E"; ctx.font = "700 12px sans-serif";
    ctx.fillText(def.name, x + w / 2, y + 15);
    ctx.font = "10px sans-serif";
    const gi = flows.genInfo.get(m.id);
    const subTxt = m.kind === "panel" ? "基礎給電 " + IND_POW.base
      : (m.kind === "gen" || m.kind === "genbig") ? "燃料 " + Math.floor(m.by || 0) + " 個"
      : indItemName(indOutItem(m)) || "—";
    ctx.fillText(subTxt, x + w / 2, y + 28);
    /* 仮画像のグリフ: 稼働中は明滅、停止中は淡く */
    if(ph){
      const active = (flows.mf.get(m.id) || 0) > 0 || (gi && gi.used > 0) || m.kind === "panel";
      ctx.fillStyle = ph.col;
      ctx.globalAlpha = active ? 0.82 + 0.18 * Math.sin(now * 4 + m.id * 1.7) : 0.5;
      ctx.font = "700 " + (ph.glyph.length > 1 ? 20 : 28) + "px sans-serif";
      ctx.fillText(ph.glyph, x + w / 2, y + 57);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#D4D4D4"; ctx.font = "700 13px sans-serif";
    const mainTxt = m.kind === "panel" ? "供給 " + fmtDec(flows.powerSupply, 0)
      : (m.kind === "gen" || m.kind === "genbig") ? "出力 " + fmtDec(gi ? gi.eff : 0, 0) + "/" + indGenOut(m.kind)
      : fmtDec(flows.mf.get(m.id) || 0, 1) + "/分";
    ctx.fillText(mainTxt, x + w / 2, y + 81);
    ctx.font = "10px sans-serif"; ctx.fillStyle = "#969696";
    const exitTxt = m.kind === "panel" ? "固定施設・給電 半径" + IND_POW.radius
      : (m.kind === "gen" || m.kind === "genbig") ? (gi && !gi.connected ? "⚠ 未接続" : gi && gi.used > 0 ? "発電中" : "待機中")
      : def.exit === "cat" ? "出口 🐾 猫が運ぶ" : def.exit === "flow" ? "出口 ➡ 流れる" : "";
    if(!indVerify) ctx.fillText(exitTxt, x + w / 2, y + 95);
    /* 電力の停止マーカー（範囲外・電力不足は ⚡、副産物は「副」） */
    const preason = flows.power.get(m.id);
    if(preason){
      ctx.fillStyle = "#E8B93A"; ctx.font = "700 11px sans-serif";
      ctx.fillText(preason === "byproduct" ? "副" : "⚡", x + w / 2, y + 10);
    }
    if((m.kind === "gen" || m.kind === "genbig") && gi && !gi.connected){
      ctx.fillStyle = "#E8B93A"; ctx.font = "700 11px sans-serif";
      ctx.fillText("⚡✕", x + w / 2, y + 10);
    }
    if(indVerify && isFinite(def.rate) && def.rate > 0){
      const u = Math.round((flows.mf.get(m.id) || 0) / def.rate * 100);
      ctx.fillStyle = "#D4D4D4"; ctx.font = "700 11px sans-serif";
      const REASON_WORD = { range: "範囲外", shortage: "電力不足", byproduct: "副産物" };
      ctx.fillText(preason ? REASON_WORD[preason] : "稼働 " + u + "%" + (u < 20 ? "・無駄" : ""), x + w / 2, y + hgt - 16);
    }
    /* 信号ドット: 溢れ=右上（赤）、空=左上（黄） */
    const sig = flows.sig.get(m.id);
    if(sig){
      ctx.fillStyle = sig === "over" ? "#D9534F" : "#E8B93A";
      ctx.beginPath(); ctx.arc(sig === "over" ? x + w - 10 : x + 10, y + 10, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = "700 9px sans-serif"; ctx.fillText(sig === "over" ? "溢れ" : "空", sig === "over" ? x + w - 10 : x + 10, y + 21);
    }
    /* バッファゲージ（生産機は入力、発電機は燃料） */
    if(indIsProducer(m.kind)){
      const cap = indBufCap(st, m, flows), tot = indBufTotal(m);
      ctx.fillStyle = "#454545"; ctx.fillRect(x + 6, y + hgt - 8, w - 12, 4);
      ctx.fillStyle = "#007ACC"; ctx.fillRect(x + 6, y + hgt - 8, (w - 12) * Math.min(1, tot / cap), 4);
    } else if(m.kind === "gen" || m.kind === "genbig"){
      const cap = Math.max(20, (flows.genInflow.get(m.id) || 0) * 3);
      ctx.fillStyle = "#454545"; ctx.fillRect(x + 6, y + hgt - 8, w - 12, 4);
      ctx.fillStyle = "#E8B93A"; ctx.fillRect(x + 6, y + hgt - 8, (w - 12) * Math.min(1, (m.by || 0) / cap), 4);
    }
    if(m.hold >= 0.5){
      ctx.fillStyle = "#969696"; ctx.font = "10px sans-serif"; ctx.textAlign = "right";
      ctx.fillText("在庫 " + Math.floor(m.hold), x + w - 6, y + hgt - 13);
    }
    if(indIsProducer(m.kind) && (m.by || 0) >= 1){
      ctx.fillStyle = "#969696"; ctx.font = "10px sans-serif"; ctx.textAlign = "left";
      ctx.fillText("副産物 " + Math.floor(m.by || 0), x + 6, y + hgt - 13);
    }
  }
  /* ---- 操作プレビュー（範囲選択・ホバー・配置ゴースト・配線・ドラッグ先） ---- */
  if(indSelSet.length > 1 || (indSelSet.length === 1 && indSelSet[0] !== indSelM)){
    ctx.strokeStyle = "#007ACC"; ctx.lineWidth = 2; ctx.setLineDash([]);
    for(const id of indSelSet){
      const mm = indMachineById(st, id); if(!mm) continue;
      const ms2 = indSizeOf(mm.kind);
      ctx.strokeRect(mm.x * IND_CELL + 2.5, mm.y * IND_CELL + 2.5, ms2 * IND_CELL - 5, ms2 * IND_CELL - 5);
    }
  }
  if(indHover && !indDrag && !indSelRect && !indPal){
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fillRect(indHover.cx * IND_CELL, indHover.cy * IND_CELL, IND_CELL, IND_CELL);
  }
  if(indPal && indPal !== "wire" && indPal !== "del" && indHover && !indDrag){
    const size = indSizeOf(indPal);
    const ok = indHover.cx >= 0 && indHover.cy >= 0 && indHover.cx + size <= g.w && indHover.cy + size <= g.h
      && !indOccupied(st, indHover.cx, indHover.cy, size) && indKindUnlocked(indPal);
    indDrawGhost(ctx, indPal, indHover.cx, indHover.cy, ok);
  }
  if(indWireFrom >= 0 && indHover){
    const from = indMachineById(st, indWireFrom);
    if(from){
      const c0 = indCenter(from);
      const hov = indMachineAt(st, indHover.cx, indHover.cy);
      const ok = !!hov && hov.id !== from.id && indCanLink(st, from, hov);
      ctx.strokeStyle = ok ? "#4EC9B0" : "#969696"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
      ctx.beginPath(); ctx.moveTo(c0.x * IND_CELL, c0.y * IND_CELL); ctx.lineTo(indHover.px, indHover.py); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if(indDrag && indDrag.active){
    const ok = indTargetsValid(st, indDrag.origins, indDrag.dx, indDrag.dy);
    for(const o of indDrag.origins){
      const mm = indMachineById(st, o.id); if(!mm) continue;
      indDrawGhost(ctx, mm.kind, o.x + indDrag.dx, o.y + indDrag.dy, ok);
    }
  }
  if(indSelRect){
    ctx.fillStyle = "rgba(0,122,204,0.12)";
    ctx.fillRect(indSelRect.x0, indSelRect.y0, indSelRect.x1 - indSelRect.x0, indSelRect.y1 - indSelRect.y0);
    ctx.strokeStyle = "#007ACC"; ctx.lineWidth = 1; ctx.setLineDash([5, 4]);
    ctx.strokeRect(indSelRect.x0 + 0.5, indSelRect.y0 + 0.5, indSelRect.x1 - indSelRect.x0 - 1, indSelRect.y1 - indSelRect.y0 - 1);
    ctx.setLineDash([]);
  }
  const wantCursor = indDrag && indDrag.active ? "grabbing" : (indPal || indWireFrom >= 0) ? "crosshair"
    : indHover && indMachineAt(st, indHover.cx, indHover.cy) ? "grab" : "default";
  if(cv.style.cursor !== wantCursor) cv.style.cursor = wantCursor;
  if(!indAnimOn){
    indAnimOn = true;
    indBindKeys();
    const loop = () => {
      if(!document.getElementById("indCv")){ indAnimOn = false; return; }
      indDraw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}

/* ---- 点検リスト（検証モードの左ペイン、UX §5.2） ---- */
function indWasteList(st: IndustryState, flows: IndFlows){
  const rows: { id: number; kind: string; text: string }[] = [];
  /* 電力の行（LD r7 §6/§11: 理由を区別して読める形に。根本原因なので先に並べる） */
  const REASON_WORD = { range: "範囲外", shortage: "電力不足", byproduct: "副産物" };
  for(const m of st.machines){
    const def = IND_MACHINES[m.kind];
    const pr = flows.power.get(m.id);
    if(pr === "range") rows.push({ id: m.id, kind: "範囲外", text: def.name + "「範囲外」 — 給電範囲の外にある（電柱か受電盤の近くへ）" });
    else if(pr === "shortage") rows.push({ id: m.id, kind: "電力不足", text: def.name + "「電力不足」 — 供給 " + fmtDec(flows.powerSupply, 0) + " に対し 需要 " + fmtDec(flows.powerDemand, 0) + "（発電元から遠い順に止まる）" });
    else if(pr === "byproduct") rows.push({ id: m.id, kind: "副産物", text: def.name + "「副産物」 — バッファ満杯 " + IND_POW.byCap + "（発電機へ回す配線を）" });
    if((m.kind === "gen" || m.kind === "genbig")){
      const gi = flows.genInfo.get(m.id);
      if(gi && !gi.connected) rows.push({ id: m.id, kind: "未接続", text: def.name + "「未接続」 — 電網につながっていない（受電盤・電柱・発電機から " + IND_POW.link + " 以内に置く）" });
    }
  }
  for(const m of st.machines){
    const sig = flows.sig.get(m.id);
    const def = IND_MACHINES[m.kind];
    if(sig === "over") rows.push({ id: m.id, kind: "溢れ", text: def.name + "「溢れ」 — 流れ " + fmtDec(flows.mf.get(m.id) || 0, 1) + "/分 に対し 力 " + def.rate + "/分（出口側で滞留）" });
    else if(sig === "empty") rows.push({ id: m.id, kind: "空", text: def.name + "「空」 — 流れ " + fmtDec(flows.mf.get(m.id) || 0, 1) + "/分 に対し 力 " + (isFinite(def.rate) ? def.rate : "∞") + "/分（入力が届いていない）" });
    else if(indVerify && m.recipe && isFinite(def.rate) && def.rate > 0){
      const u = (flows.mf.get(m.id) || 0) / def.rate;
      if(u < 0.2) rows.push({ id: m.id, kind: "無駄", text: def.name + "「無駄」 — 稼働率 " + Math.round(u * 100) + "%（流れ " + fmtDec(flows.mf.get(m.id) || 0, 1) + "/分 に対し 力 " + def.rate + "/分）" });
    }
  }
  return rows;
}

/* ---- パネル本体 ---- */
function indDismissHint(id: string){
  if(!S.indHints) S.indHints = {};
  S.indHints[id] = 1;
  save(); renderPanel();
}
/* 一度きり案内（§7）: 条件が初めて成り立った時に、タブの上へ1件だけ出す */
function indHintHTML(flows){
  const hints = S.indHints || {};
  let id = "", text = "";
  if(!hints.welcome){ id = "welcome"; text = "はじめての工業ライン！ 小さなラインがもう流れています。機械をクリックすると詳細、パレットから新しい機械を置けます。"; }
  else if(!hints.over){
    let hasOver = false;
    flows.sig.forEach(v => { if(v === "over") hasOver = true; });
    if(hasOver){ id = "over"; text = "「溢れ」が出ています。下流が詰まって受け取れない合図です。左の「点検リスト」か点検モードで場所が分かります。"; }
  }
  else if(!hints.power){
    let hasPow = false;
    flows.power.forEach(v => { if(v === "range" || v === "shortage") hasPow = true; });
    if(hasPow){ id = "power"; text = "機械が電力で止まっています。パレットの「電力」から発電機を置き、生産機械から発電機へ配線すると、副産物で発電が始まります。電柱は給電の届く範囲を広げます。"; }
  }
  else if(!hints.comp && (indResearchDone("comp_pg") || indResearchDone("comp_bm") || indResearchDone("comp_sc"))){
    id = "comp"; text = "複合機が使えます！ 2台の機械を1台に圧縮すると、場所と配線が空きます（少しだけ遅くなります）。後段の機械の詳細から置き換えられます。";
  }
  if(!id) return "";
  return "<div class='indcard' style='margin-bottom:8px'>💡 " + esc(text) +
    " <button class='indchipbtn' onclick='switchTab(\"howto\")'>📖 遊び方で読む</button>" +
    " <button class='indchipbtn' onclick='indDismissHint(\"" + id + "\")'>わかった</button></div>";
}
function industryPanelHTML(){
  const st = industryEnsure();
  if(!st) return "<h3>🔧 工業</h3><div class='note'>初 EXIT のあとに始まる事業です</div>";
  if(S.indHints && !S.indHints.seenTab){ S.indHints.seenTab = 1; save(); }   /* タブの 🆕 は初回表示で消える */
  const flows = indComputeFlows(st);
  let h = indHintHTML(flows);
  h += "<h3>🔧 工業ライン</h3>";
  h += "<div class='floorbar' style='margin-bottom:6px'>" +
    "<button class='" + (indView === "line" ? "on" : "") + "' onclick='indSetView(\"line\")'>ライン編集</button>" +
    "<button class='" + (indView === "market" ? "on" : "") + "' onclick='indSetView(\"market\")'>仕入れ</button></div>";
  if(indView === "market"){
    h += "<div class='note' style='font-size:12px'>🧺 資材マーケット　所持コイン <b>" + fmt(Math.floor(S.coins)) + "</b>🪙</div>";
    const used = IND_MATS.filter(mat => (st.stock[mat.id] || 0) > 0 || indMatConsume(st, flows, mat.id) > 0);
    const unused = IND_MATS.filter(mat => !used.includes(mat));
    for(const mat of [...used, ...unused]){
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
  /* ライン編集 */
  const g = indGrid(st);
  const ship = indShipRate(st, flows);
  let earnPer = 0;
  st.links.forEach((l, i) => { const d = indMachineById(st, l.to); if(d && d.kind === "outlet") earnPer += (flows.lf[i] || 0) * indItemPrice(flows.linkItem[i]); });
  const waste = indWasteList(st, flows);
  const over = waste.filter(r => r.kind === "溢れ").length, empty = waste.filter(r => r.kind === "空").length;
  const powRows = waste.filter(r => ["範囲外", "電力不足", "副産物", "未接続"].includes(r.kind)).length;
  let nPowStop = 0, nByStop = 0;
  flows.power.forEach(v => { if(v === "byproduct") nByStop++; else nPowStop++; });
  /* 品目カード */
  const target = st.target && IND_RECIPES[st.target] ? st.target : "stand";
  const needKinds = indKindsFor(target);
  const haveKinds = new Set(st.machines.map(m => m.kind));
  let chips = "";
  const kindOrder = ["inlet", "process", "board", "fab", "mount", "assemble", "integrate"];
  for(const k of kindOrder) if(k === "inlet" || needKinds.has(k)) chips += "<span class='indchip" + (haveKinds.has(k) ? "" : " miss") + "'>" + IND_MACHINES[k].name + "</span>";
  const targetInputs = Object.keys(IND_RECIPES[target].inputs).map(k => indItemName(k)).join("＋");
  /* 品目シェルフ: サイドに縦陳列する（メインは組み換えライン） */
  const selectable = new Set(indTargetOptions());
  const shelfDepth: Record<string, number> = { process: 0, assemble: 1, mount: 2, integrate: 3 };
  const shelfIds = Object.keys(IND_RECIPES)
    .filter(id => !["frame", "kase", "panel", "board", "mounted", "ownchip"].includes(id))
    .sort((a, b) => (shelfDepth[IND_RECIPES[a].machine] ?? 9) - (shelfDepth[IND_RECIPES[b].machine] ?? 9));
  if(!shelfIds.includes(target)) shelfIds.unshift(target);
  let shelf = "";
  for(const id of shelfIds){
    const r = IND_RECIPES[id];
    if(!selectable.has(id)){
      let gate = IND_RECIPE_RESEARCH[id] || "";
      if(!gate) for(const k of indKindsFor(id)) if(!indKindUnlocked(k)){ gate = IND_KIND_RESEARCH[k] || ""; break; }
      shelf += "<div class='inditem lock'><span class='nm'>" + esc(r.name) + "</span><span class='ds'>" + esc(IND_RESEARCH_NAME[gate] || "") + "で解放</span></div>";
      continue;
    }
    shelf += "<button class='inditem" + (id === target ? " on" : "") + "' onclick='indSetTarget(\"" + id + "\")'><span class='nm'>" + esc(r.name) + "</span><span class='pr'>" + fmt(Math.round(indItemPrice(id))) + "🪙</span></button>";
    if(id === target) shelf += "<div class='inditemsub'><div class='ds'>材料: " + esc(targetInputs) + "</div><div style='margin-top:2px'>" + chips + "</div></div>";
  }
  let left = "<div class='indpane'>" +
    "<div class='indcard'><div class='ds'>品目</div><div class='inditems'>" + shelf + "</div></div>" +
    "<div class='indcard'><div class='ds'>ラインの状態</div>" +
    "<div class='indbig'>" + fmtDec(ship, 1) + "<small>/分</small></div>" +
    "<div class='ds'>出荷レート（売上 約 " + fmt(Math.round(earnPer)) + "🪙/分・累計 " + fmt(st.earned) + "🪙）</div>" +
    "<div class='ds'>資材: " + IND_MATS.filter(mat => (st.stock[mat.id] || 0) > 0 || indMatConsume(st, flows, mat.id) > 0).map(mat => esc(mat.name) + " " + fmt(Math.floor(st.stock[mat.id] || 0)) + "（" + indHoldText(st, flows, mat.id) + "）").join(" / ") + "</div>" +
    "<div class='ds'>電力: 供給 <b>" + fmtDec(flows.powerSupply, 0) + "</b>（基礎 " + IND_POW.base + "＋発電 " + fmtDec(flows.powerGen, 0) + "）・需要 " + fmtDec(flows.powerDemand, 0) + "・余り " + fmtDec(flows.powerSupply - flows.powerDemand, 0) + "</div>" +
    (nPowStop || nByStop ? "<div class='ds'>⚡ 停止中: 電力 " + nPowStop + " 台" + (nByStop ? "・副産物満杯 " + nByStop + " 台" : "") + "</div>" : "") +
    (indVerify ? "" : "<button class='buybtn' onclick='indToggleVerify()'>点検: 溢れ " + over + "・空 " + empty + (powRows ? "・電力 " + powRows : "") + "</button>") +
    "</div>";
  if(indVerify){
    left += "<div class='indcard'><div class='ds'>点検リスト</div>";
    if(!waste.length) left += "<div>✅ ラインは順調です</div>";
    for(const r of waste) left += "<div class='indchk'><span class='dot' style='background:" + (r.kind === "溢れ" ? "#D9534F" : r.kind === "空" ? "#E8B93A" : "#969696") + "'></span><span>" + esc(r.text) + "</span><button class='buybtn' onclick='indSeeMachine(" + r.id + ")'>見る</button></div>";
    left += "</div>";
  }
  left += "</div>";
  /* パレット */
  const cats: { name: string; kinds: string[] }[] = [
    { name: "入口", kinds: ["inlet"] },
    { name: "加工・組立", kinds: ["process", "assemble"] },
    { name: "基板・搭載", kinds: ["board", "mount"] },
    { name: "製造・統合", kinds: ["fab", "integrate"] },
    { name: "複合機", kinds: ["pg", "bm", "sc"] },
    { name: "電力", kinds: ["gen", "genbig", "pole"] },
    { name: "出口", kinds: ["outlet"] },
  ];
  let pal = "<div class='indpal'>";
  for(const c of cats){
    pal += "<div class='indcat'><div class='ds'>" + c.name + "</div>";
    for(const kind of c.kinds){
      const def = IND_MACHINES[kind];
      const n = st.machines.filter(m => m.kind === kind).length;
      if(!indKindUnlocked(kind)){
        pal += "<div class='indmcard lock'><div class='nm'>？？？</div><div class='ds'>" + esc(IND_RESEARCH_NAME[IND_KIND_RESEARCH[kind]] || "") + " で解放</div></div>";
      } else {
        const rateHtml = (kind === "gen" || kind === "genbig") ? indGenOut(kind) + "<small> 出力</small>"
          : kind === "pole" ? IND_POW.radius + "<small> 給電半径</small>"
          : (isFinite(def.rate) ? def.rate : "∞") + "<small>/分</small>";
        pal += "<button class='indmcard" + (indPal === kind ? " on" : "") + "' onclick='indPalPick(\"" + kind + "\")'><div class='nm'>" + esc(def.name) + " " + (def.exit === "cat" ? "🐾" : def.exit === "flow" ? "➡" : "") + "</div>" +
          "<div class='indrate'>" + rateHtml + "</div><div class='ds'>配置 " + n + " 台</div></button>";
      }
    }
    pal += "</div>";
  }
  pal += "<div class='indcat'><div class='ds'>道具</div>" +
    "<button class='indmcard" + (indPal === "wire" ? " on" : "") + "' onclick='indPalPick(\"wire\")'><div class='nm'>🔗 配線</div><div class='ds'>出口→入口の順に押す</div></button>" +
    "<button class='indmcard" + (indPal === "del" ? " on" : "") + "' onclick='indPalPick(\"del\")'><div class='nm'>🧹 消す</div><div class='ds'>マシン/配線を消す</div></button></div>";
  pal += "</div>";
  /* 詳細行 */
  let detail = "<div class='inddetail'>";
  const selM = indMachineById(st, indSelM);
  if(indWireFrom >= 0){
    const wm = indMachineById(st, indWireFrom);
    detail += "🔗 " + (wm ? esc(IND_MACHINES[wm.kind].name) : "") + " の出口から配線中 — つなぎ先のマシンを押してね（黄色く光る相手にだけ引ける）";
  } else if(indSelSet.length > 1){
    detail += "<b>" + indSelSet.length + " 台を選択中</b>　どれかを掴むとまとめてドラッグ移動できます" +
      "<div><button class='buybtn' onclick='indDeleteSelUI()'>選択した機械を全部消す</button> <button class='buybtn' onclick='indClearSel()'>選択を解除</button></div>";
  } else if(selM){
    const def = IND_MACHINES[selM.kind];
    const isPowKind = selM.kind === "panel" || selM.kind === "pole" || selM.kind === "gen" || selM.kind === "genbig";
    if(isPowKind){
      detail += "<b>" + esc(def.name) + "</b>";
      if(selM.kind === "panel") detail += "　基礎固定給電 " + IND_POW.base + "・給電半径 " + IND_POW.radius +
        "<div class='ds'>フロアの隅に固定された施設です（移動・削除はできません）。電柱と発電機は、この受電盤につながって初めて働きます。現在の供給 " + fmtDec(flows.powerSupply, 0) + "（基礎 " + IND_POW.base + "＋発電 " + fmtDec(flows.powerGen, 0) + "）・需要 " + fmtDec(flows.powerDemand, 0) + "</div>";
      else if(selM.kind === "pole") detail += "　給電半径 " + IND_POW.radius + "・接続範囲 " + IND_POW.link +
        "<div class='ds'>" + (indGridConnected(st).has(selM.id) ? "電網に接続しています。範囲内の機械に電気を届けます" : "⚠ 未接続 — 受電盤・電柱・発電機から " + IND_POW.link + " 以内に置くと自動でつながります") + "</div>";
      else {
        const gi = flows.genInfo.get(selM.id);
        detail += "　出力 " + indGenOut(selM.kind) +
          "<div class='ds'>" + (gi && gi.connected ? "接続済み　実効出力 " + fmtDec(gi.eff, 0) + "（発電中 " + fmtDec(gi.used, 0) + "）" : "⚠ 未接続 — 電網につながっていないため、発電しても供給に加わりません") + "</div>" +
          "<div class='ds'>燃料（副産物） " + Math.floor(selM.by || 0) + " 個　流入 " + fmtDec(flows.genInflow.get(selM.id) || 0, 1) + "/分　副産物 1個 = 電力 " + indFuelValue() + " 分ぶん。生産機械から配線を引くと副産物が届きます</div>";
      }
    } else {
    detail += "<b>" + esc(def.name) + "</b>　流れ " + fmtDec(flows.mf.get(selM.id) || 0, 1) + "/分（力 " + (isFinite(def.rate) ? def.rate : "∞") + "/分）" +
      (def.exit ? "　出口: " + (def.exit === "cat" ? "🐾 猫が運ぶ" : "➡ 流れる") : "");
    }
    if(selM.kind === "inlet"){
      detail += "<div>扱う資材: " + IND_MATS.map(mat => "<button class='indchipbtn" + (selM.item === mat.id ? " on" : "") + "' onclick='indSetItemUI(" + selM.id + ",\"" + mat.id + "\")'>" + esc(mat.name) + "（在庫 " + fmt(Math.floor(st.stock[mat.id] || 0)) + "）</button>").join("") + "</div>";
    } else if(selM.recipe || (selM.kind !== "outlet")){
      const seg = IND_COMPOSITES[selM.kind];
      const baseKind = seg ? seg[1] : selM.kind;
      const recipes = Object.keys(IND_RECIPES).filter(id => IND_RECIPES[id].machine === baseKind && (!seg || indCompositeInputs(selM.kind, id)));
      if(recipes.length) detail += "<div>作る品: " + recipes.map(id => indMachineRecipeOk(selM, id)
        ? "<button class='indchipbtn" + (selM.recipe === id ? " on" : "") + "' onclick='indSetRecipeUI(" + selM.id + ",\"" + id + "\")'>" + esc(IND_RECIPES[id].name) + "</button>"
        : "<span class='indchip miss'>" + esc(IND_RECIPES[id].name) + "（" + esc(IND_RESEARCH_NAME[IND_RECIPE_RESEARCH[id]] || "") + "で解放）</span>").join("") + "</div>";
      if(seg) detail += "<div class='ds'>複合機: " + esc(IND_MACHINES[seg[0]].name) + "＋" + esc(IND_MACHINES[seg[1]].name) + " を1台に圧縮（中間品は外に出ません）</div>";
    }
    const rep = indReplacementFor(selM);
    if(rep) detail += "<div><button class='buybtn' onclick='indReplace(" + rep.a.id + "," + selM.id + ",\"" + rep.compKind + "\")'>🔧 " + esc(IND_MACHINES[rep.compKind].name) + "に置き換える（" + esc(IND_MACHINES[rep.a.kind].name) + "＋" + esc(IND_MACHINES[selM.kind].name) + " → 1台・" + IND_MACHINES[rep.compKind].rate + "/分）</button></div>";
    if(selM.kind === "assemble" || selM.kind === "mount" || selM.kind === "fab" || selM.kind === "integrate"){
      const catLinks = st.links.filter((l, i) => l.from === selM.id && flows.isCat[i]).length;
      if(catLinks) detail += "<div class='ds'>運搬: 猫が運んでいます（自動）</div>";
    }
    if(indIsProducer(selM.kind)){
      detail += "<div class='ds'>消費電力 " + (IND_POWER_CONSUME[selM.kind] || 0) + "　副産物 " + Math.floor(selM.by || 0) + " / " + IND_POW.byCap + "</div>";
      const pr = flows.power.get(selM.id);
      if(pr === "range") detail += "<div>⚡ 範囲外 — 給電範囲にいません。電柱を近くに立てるか、機械を受電盤・電柱へ寄せてね</div>";
      else if(pr === "shortage") detail += "<div>⚡ 電力不足 — 供給 " + fmtDec(flows.powerSupply, 0) + " に対し需要 " + fmtDec(flows.powerDemand, 0) + "。発電元から遠い機械から止まります</div>";
      else if(pr === "byproduct") detail += "<div>⚡ 副産物が満杯 — 発電機へ配線を引くと、副産物が燃料に回って動き出します</div>";
    }
    if(selM.kind === "panel"){
      /* 固定施設: ボタンなし */
    } else if(isPowKind){
      detail += "<div><button class='buybtn' onclick='indDeleteMachine(" + selM.id + ")'>これを消す</button></div>";
    } else {
      detail += "<div><button class='buybtn' onclick='indPalPick(\"wire\");indWireFrom=" + selM.id + ";renderPanel()'>🔗 ここから配線</button> <button class='buybtn' onclick='indDeleteMachine(" + selM.id + ")'>このマシンを消す</button></div>";
    }
  } else if(indSelL >= 0 && st.links[indSelL]){
    const l = st.links[indSelL], a = indMachineById(st, l.from), b = indMachineById(st, l.to);
    if(a && b && (b.kind === "gen" || b.kind === "genbig")) detail += "<b>" + esc(IND_MACHINES[a.kind].name) + " → " + esc(IND_MACHINES[b.kind].name) + "</b>　副産物 " + fmtDec(flows.byLF[indSelL] || 0, 1) + "/分（副産物リンク: 発電機の燃料になります）" +
      "<div><button class='buybtn' onclick='indDeleteLink(" + indSelL + ")'>この配線を外す</button></div>";
    else if(a && b) detail += "<b>" + esc(IND_MACHINES[a.kind].name) + " → " + esc(IND_MACHINES[b.kind].name) + "</b>　" + esc(indItemName(flows.linkItem[indSelL])) + " " + fmtDec(flows.lf[indSelL] || 0, 1) + "/分（" + (flows.isCat[indSelL] ? "🐾 猫が運ぶ区間" : "➡ 流れる区間") + "）" +
      "<div><button class='buybtn' onclick='indDeleteLink(" + indSelL + ")'>この配線を外す</button></div>";
  } else if(indPal && indPal !== "wire" && indPal !== "del"){
    detail += esc(IND_MACHINES[indPal].name) + " を置く場所を押してね（配置は無料）";
  } else {
    detail += "マシンはドラッグで移動、空き地をドラッグすると範囲選択、パレットから置く、🔗で配線できます";
  }
  detail += "</div>";
  h += "<div class='indwrap'>" + left + "<div class='indmain'>" +
    "<div class='floorbar'><span>土地" + st.landTier + "（" + g.w + "×" + g.h + "）</span>" +
    (() => {
      const next = IND_LANDS[st.landTier];
      if(!next) return "<span class='ds'>これ以上は広げられません</span>";
      const price = indLandPrice(st.landTier + 1);
      const rankOk = S.studioLv >= next.rank;
      return "<button onclick='indBuyLand()'" + (rankOk && S.coins >= price ? "" : " disabled") + ">🌱 土地を広げる（" + next.w + "×" + next.h + "） " + fmt(price) + "🪙</button>" +
        (rankOk ? "" : "<span class='ds'>社格 Lv" + next.rank + " が必要</span>");
    })() +
    "<button class='" + (indVerify ? "on" : "") + "' onclick='indToggleVerify()'>検証モード</button>" +
    "<button onclick='indUndo()'" + (indUndoDepth() ? "" : " disabled") + ">↩ 元に戻す</button>" +
    "<button onclick='indResetLine()'>標準に戻す</button></div>" +
    "<canvas id='indCv' width='" + (g.w * IND_CELL) + "' height='" + (g.h * IND_CELL) + "' style='width:100%;height:auto;display:block' onpointerdown='indCvDown(event)' onpointermove='indCvMove(event)' onpointerup='indCvUp()' onpointercancel='indCvCancel()' onpointerleave='indCvLeave()'></canvas>" +
    detail + pal + "</div></div>";
  return h;
}
