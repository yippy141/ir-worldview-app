import record from "@/content/current-cases/brazil-aircraft-tariff-decision.json" with { type: "json" }
import type { ZhHansCurrentCaseRecord } from "@/content/locales/zh-Hans/types"
import type { CurrentCase } from "@/lib/current-cases/types"

const canonical = record as CurrentCase
const sourceCopy: Record<string, { displayTitle: string; publisher: string }> = {
  S1: { displayTitle: "美国贸易代表办公室就调整针对巴西的 301 条款措施征求意见", publisher: "美国贸易代表办公室" },
  S2: { displayTitle: "美国就调整针对巴西的 301 条款措施征求意见的正式公告", publisher: "美国《联邦公报》，第 91 卷第 77282 页" },
  S3: { displayTitle: "巴西政府关于美国拟对巴西飞机和食糖征税的声明", publisher: "巴西发展、工业、贸易和服务部" },
  S4: { displayTitle: "DS646 争端：美国对部分巴西产品加征关税", publisher: "世界贸易组织" },
  S5: { displayTitle: "巴西部长希望通过谈判扭转美国针对食糖和巴西航空工业公司的关税提议", publisher: "巴西《圣保罗州报》通讯社，经 UOL 刊载" },
}

export const zhHansBrazilAircraftCase = {
  ...canonical,
  version: 1,
  publicationStatus: "published",
  originalTitle: canonical.title,
  title: "巴西该如何保住飞机出口订单？",
  dek: "美国考虑对从巴西进口的整机加征 10% 关税。巴西贸易部长最迟可在 12 月 30 日向美方提交书面意见。",
  briefing:
    "一家美国航空公司正考虑买一架巴西客机。它得为一笔可能增加的开支做打算。今年 7 月，美国对部分巴西商品加征 25% 关税，进口整机获得豁免。11 月 25 日，美国贸易代表提出取消这项豁免，按飞机价值加征 10% 关税。提案还涉及食糖，征税方式另有规定。飞机关税要等美方采纳提案后才会生效。\n\n华盛顿认为，如果巴西再有一项重要出口面临加税，巴西就更有理由调整美方质疑的贸易政策。巴西政府则认为，美方试图干预巴西的数字贸易规则和本国支付系统 Pix。巴西表示将继续谈判，也保留诉诸世界贸易组织和采取对等措施的选择。12 月 8 日，贸易部长马尔西奥·埃利亚斯·罗萨表示，希望通过谈判让美方撤回针对飞机和食糖的提议。\n\n眼下，巴西可以向美方提交书面意见，截止日为 12 月 30 日。美方定于明年 1 月 14 日举行听证会。巴西此前已就美国加征的其他关税向世贸组织提出申诉，首次要求设立专家组的请求于 11 月 24 日被推迟审议。这起争端涉及的是已经实施的措施。正在谈下一笔订单的航空公司仍得估算飞机关税获批的可能性。\n\n假如你是罗萨的顾问，单独争取飞机豁免，可能保住订单，却帮不上同样受影响的糖业。优先走法律途径，几个行业都可能受益，但裁决下来前，出口商可能已经要面对新关税。准备有条件的对等措施，或许能让华盛顿重新考虑，巴西国内购买相关商品的人也可能因此多付钱。部长应先把精力放在哪件事上？",
  actors: [
    { canonical: "Brazil’s trade minister", display: "巴西贸易部长" },
    { canonical: "Office of the U.S. Trade Representative", display: "美国贸易代表办公室" },
    { canonical: "Brazilian aircraft exporters", display: "巴西飞机出口商" },
    { canonical: "U.S. aircraft buyers", display: "美国飞机买家" },
  ],
  perspectives: {
    global: "一个国家能否以取消关税豁免为筹码，促使贸易伙伴修改国内规则？其他出口商也关心这个先例。单独保住飞机豁免，只能解决其中一个行业的难题。",
    counterparties: [
      { actor: { canonical: "Office of the U.S. Trade Representative", display: "美国贸易代表办公室" }, perspective: "美国贸易代表办公室认为，巴西在调整美方调查所涉及的政策上进展不足。美方希望借飞机关税增加谈判筹码。" },
      { actor: { canonical: "Brazil’s trade minister", display: "巴西贸易部长" }, perspective: "巴西政府表示，自己一直在真诚谈判。飞机订单值得争取，但如果让步涉及本国支付规则，巴西自行制定政策的余地就会缩小。" },
    ],
  },
  factualClaims: [
    { id: "c1", text: "7 月，美国依据《贸易法》第 301 条，对部分巴西商品加征 25% 关税，巴西制造的整机获得豁免。" },
    { id: "c2", text: "11 月 25 日，美国贸易代表办公室提议取消巴西整机豁免，加征 10% 关税。办公室另行提议调整部分配额外进口糖的税率。" },
    { id: "c3", text: "美方公告规定，提交书面意见的截止日为 2026 年 12 月 30 日，听证会定于 2027 年 1 月 14 日举行。申请发言者最迟须在 12 月 7 日提交材料，美方才保证予以考虑。" },
    { id: "c4", text: "巴西政府表示，美国借此向巴西的数字贸易政策和支付系统 Pix 施压。巴西主张谈判解决，也保留诉诸世贸组织和采取对等措施的选择。" },
    { id: "c5", text: "在世贸组织 DS646 争端中，巴西质疑美国此前依据两项 301 条款调查加征的关税。巴西于 11 月 12 日请求设立专家组。11 月 24 日，世贸组织争端解决机构推迟作出决定。" },
    { id: "c6", text: "12 月 8 日，巴西贸易部长马尔西奥·埃利亚斯·罗萨表示，希望通过谈判让美国撤回针对飞机和食糖的关税提议。" },
  ],
  knownUncertainties: [
    "征求意见结束后，美国会采纳飞机关税提案、缩小征税范围，还是撤回提案？",
    "一笔飞机订单增加的成本由谁承担，取决于合同条款和买家能否改买其他飞机。",
    "两国政府各自能接受哪些让步？巴西是否会把它保留的对等措施付诸实施？",
  ],
  reasoningTags: [
    { id: "negotiating-room", label: "单独争取飞机豁免的余地" },
    { id: "rules-and-precedent", label: "对其他出口商的先例" },
    { id: "economic-leverage", label: "对美国的谈判筹码" },
    { id: "domestic-costs", label: "巴西买家承担的成本" },
    { id: "policy-autonomy", label: "巴西制定国内规则的自主权" },
  ],
  decision: {
    prompt: "在美国书面征求意见结束前，巴西贸易部长应优先做什么？",
    options: [
      { id: "aircraft-exemption", label: "谈判保留飞机豁免", logic: "请美国买家和巴西出口商说明征税会给在谈订单增加多少成本，以这些材料争取美方书面保留整机豁免。", acceptedTradeoff: "即使保住飞机订单，糖业仍受影响。美方对巴西国内规则的异议也依然存在。" },
      { id: "legal-case", label: "推进巴西在世贸组织的申诉", logic: "向美方提交书面异议，同时让贸易律师集中精力推动针对先前关税的世贸争端程序。", acceptedTradeoff: "裁决需要时间。即使巴西提交了异议，美国仍能在此期间自行决定是否对飞机加税。" },
      { id: "reciprocal-response", label: "为美国正式加税准备对等措施", logic: "选定一项巴西有能力实施的对等措施，并向美国谈判代表说清楚，什么决定会触发这项措施。", acceptedTradeoff: "提前表态会压缩巴西让步的余地。措施一旦落地，购买相关商品的巴西企业或家庭也可能多付钱。" },
    ],
  },
  worldviewReadings: [
    { profileId: "coalition-pragmatist", noticesFirst: "美国航空公司和向它供货的巴西飞机出口商，都可以向美方提交书面意见。", interpretation: "如果买卖双方能说明各自要承担的成本，华盛顿在国内就多了一个保留豁免的理由。美国买家若能轻易换供应商，这个理由就弱了。", recommendation: "找愿意公开订单或成本估算的美国买家，一同争取保留飞机豁免。", recommendedOptionIds: ["aircraft-exemption"], strongestObjection: "单独解决飞机关税，可能意味着巴西以后还得为其他行业逐一争取豁免。", updateCondition: "如果没有买家愿意支持豁免，或买家说不清自己会承担哪些成本，就应更重视涉及多个行业的申诉。" },
    { profileId: "institution-builder", noticesFirst: "巴西已向世贸组织提起争端，可以在这个程序中质疑先前的关税及其依据。", interpretation: "裁决可能惠及航空业以外的出口商。眼下的难题是，美方征求意见的期限将至，世贸争端却未必能及时解决。", recommendation: "继续推进世贸申诉，同时在提交给美方的意见中解释巴西为何反对把征税范围扩大到飞机。", recommendedOptionIds: ["legal-case"], strongestObjection: "即使对先前关税的申诉胜诉，也未必有助于正等着敲定下一笔订单的出口商。", updateCondition: "如果买家能指出哪些订单即将取消，而飞机豁免又能保住这些订单，就应优先谈豁免。" },
    { profileId: "competitive-balancer", noticesFirst: "华盛顿已明确表示，对飞机加税是为了增加对巴西的谈判筹码。", interpretation: "如果美国企业相信巴西有能力实施对等措施，而自己的生意又可能受影响，它们就有理由要求华盛顿重新考虑。兑现不了的威胁只会削弱部长的谈判地位。", recommendation: "准备一项具体的对等措施，说明什么情况会触发它，并查清哪些巴西买家将为此付出代价。", recommendedOptionIds: ["reciprocal-response"], strongestObjection: "华盛顿也可能追加关税，巴西出口商还得承受争端升级的成本。", updateCondition: "如果可用措施给巴西买家造成的损失远大于对相关美国企业的影响，就回到豁免谈判。" },
  ],
  assumptionChallenge: {
    newInformation: "假设一家美国航空公司愿意在公开提交的意见中说明这项关税可能增加的成本。它愿意谈自己的飞机订单，但对巴西与美国之间更广泛的争端不表态。",
    prompt: "航空公司的表态会改变你建议部长优先做的事吗？",
    options: [
      { id: "weakens", label: "我原先的选择说服力减弱了。" },
      { id: "priority", label: "我会调整事情的先后顺序。" },
      { id: "strengthens", label: "我更有理由坚持原先的选择。" },
      { id: "unsure", label: "我还需要了解更多情况。" },
    ],
  },
  nextRoutes: [
    { href: "/quiz", label: "开始基础问卷", reason: "换一个争端，你仍会看重相同的理由吗？回答关于世界政治的十四道题。" },
    { href: "/cases/us-brazil-section-301-tariffs", label: "回看巴西 7 月面对的选择", reason: "当时，飞机仍享受整机豁免。看看巴西在那一轮关税措施下有哪些选择。" },
    { href: "/profile", label: "查看我的记录", reason: "回看这次判断，以及保存在此浏览器的问卷结果。" },
  ],
  sources: canonical.sources.map(source => ({ ...source, originalTitle: source.title, ...sourceCopy[source.id] })),
  disputes: {
    factual: ["美方认为，巴西调整受调查政策的进度不足。巴西表示自己一直诚意谈判，反对美方对其国内规则的解读。"],
    interpretive: ["单独争取飞机豁免可以为更广泛的谈判争取时间，也可能让其他出口商独自面对加税压力。", "对等措施可能促使美国企业推动谈判，也可能促使华盛顿扩大征税范围。"],
  },
  sensitiveWording: [
    { term: "aircraft duty", displayTerm: "飞机关税", guidance: "写明 10% 税率尚处于提议阶段。7 月的豁免专指这一轮 301 条款措施下的巴西整机。" },
    { term: "WTO challenge", displayTerm: "世贸组织申诉", guidance: "DS646 针对的是先前已经实施的关税。说明是谁提出法律主张，以及哪些措施仍在征求意见。" },
  ],
  correctionRisks: [
    { risk: "美方改变时间安排、调整征税范围或决定如何处理提案。", mitigation: "在书面意见截止前和计划举行听证会时，再查美国贸易代表办公室的公告和案卷。" },
    { risk: "世贸组织有新的程序进展，改变巴西可采取的行动。", mitigation: "核对 DS646 的案卷，并注明设立专家组或作出裁决的日期。" },
  ],
  editorialMemo: "美国航空公司买一架巴西客机，要多付多少钱？从买家入手，能把抽象的关税争端放回一笔具体的交易。巴西的三种选择各有不同的对象。买家可以公开说明关税成本；世贸组织能审议已经被提起申诉的措施；可能因反制受损的美国企业有理由推动本国改变主意。三种选择都需要读者判断，哪些人的行动可能真正改变结果，以及谁会承担代价。12 月 30 日后如需继续推荐此案，须核查案卷。航空公司提交意见、听证进展或美方正式加税，都可能改变部长面临的选择。7 月的案例记录的是当时另一项决定，应保留当时的日期和读者判断。",
  correctionHistory: {
    status: "none-recorded",
    statusCopy: "目前没有公开更正记录。",
    lastEditorialUpdate: canonical.updatedAt,
    evidenceThrough: canonical.evidenceWindow.end,
    entries: [],
  },
} as const satisfies ZhHansCurrentCaseRecord
