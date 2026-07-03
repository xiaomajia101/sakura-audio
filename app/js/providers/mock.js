/**
 * Mock Provider
 * ============================
 * 第一版内置引擎：不调用任何外部 API，本地模拟
 *  - 文案润色 / 脚本生成（基于风格模板）
 *  - 图片生成（生成风格化 SVG 占位图）
 *  - 视频生成（模拟异步任务：pending → generating → done / failed）
 *
 * 它同时是真实 Provider 的「参考实现」：接真实 API 时按同样的
 * 输入输出结构实现即可（见 base.js 顶部的接口约定）。
 */

import { registerProvider } from './base.js';

/* ========================================================================
 * 风格 & 时长 定义（UI 与内容模板共用）
 * ====================================================================== */

export const STYLE_DEFS = {
  luxury: {
    id: 'luxury',
    label: '高端质感',
    labelEn: 'Premium',
    tone: '克制、优雅、有距离感的高级叙事',
    toneEn: 'Restrained, elegant, premium storytelling',
    imageStyle: 'cinematic luxury commercial photography, dramatic studio lighting, elegant minimalism, premium materials and textures, dark moody background, editorial quality',
    motionStyle: 'slow elegant camera movement, shallow depth of field, cinematic lighting shifts',
    bgm: '低频弦乐 + 简约钢琴，克制而有张力',
    grad: ['#3b2b63', '#0e1230'],
  },
  ugc: {
    id: 'ugc',
    label: '真实口播',
    labelEn: 'UGC / Talking Head',
    tone: '真诚、口语化、像朋友推荐的真实感',
    toneEn: 'Authentic, conversational, friend-recommendation vibe',
    imageStyle: 'authentic UGC style, handheld smartphone footage look, natural daylight, real person talking to camera, cozy home environment, candid and relatable',
    motionStyle: 'handheld natural shake, quick zooms, vlog style cuts',
    bgm: '轻快吉他 + 环境音，生活化氛围',
    grad: ['#7a4a2b', '#221108'],
  },
  tech: {
    id: 'tech',
    label: '科技感',
    labelEn: 'Tech / Futuristic',
    tone: '前沿、精准、充满未来感的科技叙事',
    toneEn: 'Cutting-edge, precise, futuristic tech narrative',
    imageStyle: 'futuristic tech aesthetic, dark environment with neon blue and violet accents, holographic UI elements, volumetric light, sleek product render, high contrast',
    motionStyle: 'precise robotic camera moves, speed ramps, particle and light trail effects',
    bgm: '电子合成器 + 节奏脉冲，科技律动',
    grad: ['#123a63', '#060d22'],
  },
  emotional: {
    id: 'emotional',
    label: '情绪化',
    labelEn: 'Emotional',
    tone: '温暖、细腻、直击内心的情感共鸣',
    toneEn: 'Warm, delicate, emotionally resonant',
    imageStyle: 'warm cinematic film still, golden hour sunlight, shallow depth of field, soft bokeh, intimate human moments, film grain, nostalgic atmosphere',
    motionStyle: 'gentle drifting camera, slow motion moments, soft light flares',
    bgm: '温暖钢琴 + 弦乐渐强，情绪推进',
    grad: ['#8a4a3b', '#2b1020'],
  },
  sales: {
    id: 'sales',
    label: '带货转化',
    labelEn: 'Direct Response',
    tone: '高能、直接、强行动号召的转化型表达',
    toneEn: 'High-energy, direct, conversion-driven',
    imageStyle: 'vibrant e-commerce advertising, bold saturated colors, dynamic product hero shot, price tag and promo energy, studio lighting, eye-catching composition',
    motionStyle: 'punchy fast cuts, dynamic zooms, kinetic energy',
    bgm: '强节奏电子鼓点，密集卡点',
    grad: ['#8a2b4a', '#2b0a18'],
  },
  brand: {
    id: 'brand',
    label: '品牌广告',
    labelEn: 'Brand Film',
    tone: '大气、有价值主张、面向品牌资产的长期表达',
    toneEn: 'Expansive, value-driven brand storytelling',
    imageStyle: 'clean brand film aesthetic, wide cinematic composition, natural light, lifestyle photography, diverse real people, airy and optimistic color palette',
    motionStyle: 'smooth gimbal movements, wide establishing shots, natural pacing',
    bgm: '开阔管弦 + 人声哼鸣，品牌气质',
    grad: ['#1f5d52', '#081c20'],
  },
};

export const DURATION_PLANS = {
  15: { total: 15, beats: ['hook', 'reveal', 'feature', 'cta'], durations: [3, 4, 4, 4] },
  30: { total: 30, beats: ['hook', 'pain', 'reveal', 'feature', 'proof', 'cta'], durations: [4, 5, 5, 6, 5, 5] },
  60: { total: 60, beats: ['hook', 'pain', 'reveal', 'feature', 'feature2', 'lifestyle', 'proof', 'cta'], durations: [6, 7, 8, 8, 8, 8, 7, 8] },
};

export const LANGUAGES = { zh: '中文', en: 'English' };

/* ========================================================================
 * 内容模板
 * ====================================================================== */

const BEAT_META = {
  hook:      { zh: { title: '悬念开场', emotion: '好奇' }, en: { title: 'Opening Hook', emotion: 'Curiosity' }, camera: { zh: '缓慢推近', en: 'Slow push-in' }, cameraEn: 'slow push-in towards subject' },
  pain:      { zh: { title: '痛点共鸣', emotion: '共鸣' }, en: { title: 'Pain Point', emotion: 'Empathy' }, camera: { zh: '手持跟拍', en: 'Handheld follow' }, cameraEn: 'handheld follow shot' },
  reveal:    { zh: { title: '产品亮相', emotion: '惊喜' }, en: { title: 'Product Reveal', emotion: 'Surprise' }, camera: { zh: '环绕运镜', en: 'Orbit shot' }, cameraEn: '360 orbit around the product' },
  feature:   { zh: { title: '核心卖点', emotion: '信任' }, en: { title: 'Key Feature', emotion: 'Trust' }, camera: { zh: '微距特写·缓移', en: 'Macro dolly' }, cameraEn: 'macro close-up with slow dolly' },
  feature2:  { zh: { title: '进阶卖点', emotion: '心动' }, en: { title: 'Second Feature', emotion: 'Desire' }, camera: { zh: '横向滑轨', en: 'Lateral slide' }, cameraEn: 'lateral slider move' },
  lifestyle: { zh: { title: '场景植入', emotion: '向往' }, en: { title: 'Lifestyle', emotion: 'Aspiration' }, camera: { zh: '斯坦尼康跟随', en: 'Steadicam' }, cameraEn: 'smooth steadicam follow' },
  proof:     { zh: { title: '信任背书', emotion: '安心' }, en: { title: 'Social Proof', emotion: 'Assurance' }, camera: { zh: '快切蒙太奇', en: 'Montage' }, cameraEn: 'fast-cut montage' },
  cta:       { zh: { title: '行动号召', emotion: '行动' }, en: { title: 'Call to Action', emotion: 'Action' }, camera: { zh: '定机位·轻拉远', en: 'Static pull-back' }, cameraEn: 'static shot with gentle pull-back' },
};

// 每种风格的关键话术
const STYLE_LINES = {
  luxury: {
    hookZh: () => `有些选择，从不需要解释。`,
    hookEn: (p) => `Some choices never need an explanation.`,
    revealZh: (p) => `${p}，为讲究的人而生。`,
    revealEn: (p) => `Meet ${p} — made for those who notice the details.`,
    ctaZh: (p) => `即刻探索 ${p}，把日常过成值得被认真对待的样子。`,
    ctaEn: (p) => `Discover ${p} today. Elevate the everyday.`,
    painWord: '将就', painWordEn: 'compromise',
    lifestyleZh: '不动声色地，提升每一个瞬间的质感。',
    lifestyleEn: 'Quietly elevating every single moment.',
    proofZh: (p) => `${p}，正在被认真生活的人们选择。`,
    proofEn: (p) => `${p} — chosen by people who take life seriously.`,
    headlineZh: (p) => `${p}：低调，是最高级的表达`,
    headlineEn: (p) => `${p}: Understated. Unmistakable.`,
  },
  ugc: {
    hookZh: (p) => `家人们，我最近真的被${p}惊到了。`,
    hookEn: (p) => `Okay guys, ${p} genuinely surprised me.`,
    revealZh: (p) => `就是它——${p}，用过就回不去了。`,
    revealEn: (p) => `This is it — ${p}. Once you try it, there's no going back.`,
    ctaZh: () => `链接我放在下面了，喜欢的抓紧冲，不踩雷！`,
    ctaEn: () => `Link is below — go grab it, you won't regret it!`,
    painWord: '踩雷', painWordEn: 'disappointing buys',
    lifestyleZh: '真实生活里，它是我每天离不开的那一个。',
    lifestyleEn: 'In real life, this is the one thing I reach for every day.',
    proofZh: () => `评论区几千条真实反馈，都说好用到哭。`,
    proofEn: () => `Thousands of real reviews — people are obsessed.`,
    headlineZh: (p) => `亲测 30 天，${p} 是我今年买过最值的东西`,
    headlineEn: (p) => `I tested ${p} for 30 days — best purchase this year`,
  },
  tech: {
    hookZh: () => `当科技开始理解你，一切都不一样了。`,
    hookEn: () => `When technology starts to understand you, everything changes.`,
    revealZh: (p) => `${p}，用硬核科技重新定义体验。`,
    revealEn: (p) => `${p} — redefining the experience with serious engineering.`,
    ctaZh: (p) => `现在体验 ${p}，进入下一代的日常。`,
    ctaEn: (p) => `Experience ${p} now. Step into what's next.`,
    painWord: '低效', painWordEn: 'inefficiency',
    lifestyleZh: '让智能，无缝融入你的每一个场景。',
    lifestyleEn: 'Intelligence, seamlessly woven into every scene of your day.',
    proofZh: (p) => `${p} 已通过多项专业实验室认证，参数即实力。`,
    proofEn: (p) => `${p} is lab-certified. The specs speak for themselves.`,
    headlineZh: (p) => `${p}：把未来，装进现在`,
    headlineEn: (p) => `${p}: The future, available today`,
  },
  emotional: {
    hookZh: () => `你有多久，没有好好为自己停下来了？`,
    hookEn: () => `When was the last time you truly paused for yourself?`,
    revealZh: (p) => `${p}，在每一个疲惫的时刻，接住你。`,
    revealEn: (p) => `${p} is there to catch you, in every tired moment.`,
    ctaZh: (p) => `把 ${p} 带回家，也把那份温柔留给自己。`,
    ctaEn: (p) => `Bring ${p} home — and keep a little gentleness for yourself.`,
    painWord: '疲惫', painWordEn: 'exhaustion',
    lifestyleZh: '生活的答案，藏在这些被认真对待的小事里。',
    lifestyleEn: 'Life\'s answers hide in the small things done with care.',
    proofZh: () => `无数个真实的夜晚，它陪伴了无数个认真生活的人。`,
    proofEn: () => `Countless real nights, alongside countless people who care.`,
    headlineZh: (p) => `${p}：给认真生活的你，一个温柔的答案`,
    headlineEn: (p) => `${p}: A gentle answer for the life you work hard for`,
  },
  sales: {
    hookZh: (p) => `别划走！今天这个${p}，错过真的会后悔。`,
    hookEn: (p) => `Don't scroll away! You'll regret missing ${p} today.`,
    revealZh: (p) => `${p} 重磅来袭——今天直播间价格直接打下来！`,
    revealEn: (p) => `${p} is here — and today's price is unbeatable!`,
    ctaZh: () => `库存不多，点击下方链接，限时优惠立即抢！`,
    ctaEn: () => `Limited stock — tap the link below and grab yours now!`,
    painWord: '纠结', painWordEn: 'hesitation',
    lifestyleZh: '到手就能用，效果立竿见影。',
    lifestyleEn: 'Works right out of the box — instant results.',
    proofZh: () => `全网热销 100,000+ 件，回购率高到离谱。`,
    proofEn: () => `100,000+ sold — with a crazy repurchase rate.`,
    headlineZh: (p) => `${p} 限时钜惠：错过今天，再等一年`,
    headlineEn: (p) => `${p} flash deal: miss today, wait a year`,
  },
  brand: {
    hookZh: () => `每一天，都值得更好的开始。`,
    hookEn: () => `Every day deserves a better beginning.`,
    revealZh: (p) => `${p}，与你一起，把热爱做到极致。`,
    revealEn: (p) => `${p}. Pursuing what we love, together.`,
    ctaZh: (p) => `${p}，长期主义者的选择。`,
    ctaEn: (p) => `${p}. The choice of those who play the long game.`,
    painWord: '琐碎', painWordEn: 'the mundane',
    lifestyleZh: '在城市的每个角落，见证每一份认真。',
    lifestyleEn: 'In every corner of the city, honoring every effort.',
    proofZh: (p) => `十年如一日的品质坚持，让${p}成为千万家庭的信赖。`,
    proofEn: (p) => `A decade of consistency has made ${p} a name millions trust.`,
    headlineZh: (p) => `${p}：认真，是我们唯一的捷径`,
    headlineEn: (p) => `${p}: Dedication is our only shortcut`,
  },
};

// 每种风格的画面语言（用于分镜画面描述）
const STYLE_VISUALS = {
  luxury: {
    hookZh: (p) => `纯黑空间中，一束顶光缓缓亮起，${p}的轮廓在光影交界处若隐若现，金属与材质细节泛着微光`,
    revealZh: (p) => `${p}置于大理石台面中央，镜头环绕，光线如流水般扫过产品表面，尽显工艺质感`,
    ctaZh: (p) => `产品与品牌标识居中呈现，深色背景中一缕暖光收束，画面极简克制`,
    hookEn: (p) => `In a pure black space, a single top light slowly rises, revealing the silhouette of ${p}, metal and material details glinting softly`,
    revealEn: (p) => `${p} placed on a marble surface, camera orbiting as light sweeps across its surface like water, showcasing craftsmanship`,
    ctaEn: (p) => `Product and brand logo centered, a warm beam of light converging in the dark, minimal and restrained`,
  },
  ugc: {
    hookZh: (p) => `博主手持手机自拍视角，在明亮的客厅里表情惊喜地举起${p}，画面自然真实`,
    revealZh: (p) => `第一视角开箱：双手拆开${p}包装，凑近镜头展示细节，室内自然光`,
    ctaZh: () => `博主对镜头竖起大拇指，指向屏幕下方，画面角落弹出购买标签`,
    hookEn: (p) => `Creator selfie POV in a bright living room, holding up ${p} with a genuinely surprised expression, natural authentic look`,
    revealEn: (p) => `First-person unboxing: hands opening the ${p} package, bringing it close to camera to show details, natural indoor light`,
    ctaEn: () => `Creator gives a thumbs up to camera, pointing to the bottom of the screen, purchase tag popping up in the corner`,
  },
  tech: {
    hookZh: (p) => `深邃的暗色空间，蓝紫色光束扫过，${p}悬浮缓转，周围环绕全息数据光效`,
    revealZh: (p) => `${p}在粒子光流中完成拼装成型，核心部件以爆炸图展开再合拢，未来感十足`,
    ctaZh: (p) => `${p}正面特写，背景霓虹光线汇聚成品牌标识，界面元素依次点亮`,
    hookEn: (p) => `Deep dark space, blue-violet light beams sweeping, ${p} floating and rotating slowly, surrounded by holographic data effects`,
    revealEn: (p) => `${p} assembling itself within particle light streams, core components exploding apart then reassembling, deeply futuristic`,
    ctaEn: (p) => `Close-up of ${p}, neon lights converging into the brand logo behind it, UI elements lighting up in sequence`,
  },
  emotional: {
    hookZh: () => `黄昏的窗边，逆光剪影，一个人望向窗外，光斑柔和，空气中漂浮着微尘`,
    revealZh: (p) => `暖色台灯下，双手轻轻捧起${p}，浅景深虚化背景，画面温柔细腻`,
    ctaZh: (p) => `一家人的笑脸与${p}同框，金色夕阳光晕铺满画面，镜头缓缓拉远`,
    hookEn: () => `By the window at dusk, a backlit silhouette gazing outside, soft light flecks, dust floating in the air`,
    revealEn: (p) => `Under a warm desk lamp, hands gently holding ${p}, shallow depth of field blurring the background, tender and delicate`,
    ctaEn: (p) => `Smiling family in frame with ${p}, golden sunset glow filling the screen, camera slowly pulling away`,
  },
  sales: {
    hookZh: (p) => `高饱和度背景前，${p}被快速甩入画面定格，价格标签与“限时”字样弹跳出现`,
    revealZh: (p) => `${p}多角度快切展示，配合优惠信息大字卡，节奏密集充满张力`,
    ctaZh: () => `倒计时数字翻动，购买按钮放大闪烁，箭头指向屏幕下方`,
    hookEn: (p) => `Against a high-saturation backdrop, ${p} slams into frame with a freeze, price tag and "limited time" text bouncing in`,
    revealEn: (p) => `Rapid multi-angle cuts of ${p} with bold promo text cards, dense and punchy pacing`,
    ctaEn: () => `Countdown numbers flipping, buy button pulsing larger, arrows pointing to the bottom of the screen`,
  },
  brand: {
    hookZh: () => `清晨的城市航拍，阳光洒在街道上，人们开始一天的生活，画面开阔明亮`,
    revealZh: (p) => `不同职业的人们在各自场景中使用${p}，画面串联成蒙太奇，真实而有温度`,
    ctaZh: (p) => `广角大场景中人群渐远，${p}品牌标识浮现于天空之上，气质大气收尾`,
    hookEn: () => `Aerial view of the city at dawn, sunlight washing over the streets as people begin their day, wide and bright`,
    revealEn: (p) => `People of different walks of life using ${p} in their own scenes, cut together as a montage, real and warm`,
    ctaEn: (p) => `Wide shot as the crowd recedes, the ${p} brand logo rising above the skyline, an expansive close`,
  },
};

/* ---------------- 工具 ---------------- */

const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (min, max) => min + Math.random() * (max - min);

/** 从原始文案中粗提取候选卖点短句（mock 用的轻量启发式） */
function extractPhrases(rawText) {
  // 英文句号仅在后跟空白/行尾时视为句子边界，避免切断 "3.0" 这类版本号
  const sentences = (rawText || '').split(/[。！？；;!?\n\r]+|\.(?=\s|$)/);
  const out = [];
  for (const raw of sentences) {
    const s = raw.trim().replace(/^[,，、\s]+/, '').replace(/[,，、\s]+$/, '');
    if (!s) continue;
    if (s.length > 42) {
      // 过长的句子按逗号两两拼接成短语
      const parts = s.split(/[，,]/).map((p) => p.trim()).filter((p) => p.length >= 4);
      for (let i = 0; i < parts.length; i += 2) {
        const seg = parts.slice(i, i + 2).join('，');
        if (seg.length >= 6 && seg.length <= 42) out.push(seg);
      }
    } else if (s.length >= 6) {
      out.push(s);
    }
    if (out.length >= 6) break;
  }
  return out.slice(0, 6);
}

function pickAudience(brief) {
  if (brief.audience) return brief.audience;
  return brief.language === 'en' ? 'busy modern professionals' : '忙碌的都市人';
}

function productName(brief) {
  if (brief.productName) return brief.productName;
  return brief.language === 'en' ? 'this product' : '这款产品';
}

/* ========================================================================
 * 文案润色
 * ====================================================================== */

export function buildCopy(brief) {
  const zh = brief.language !== 'en';
  const p = productName(brief);
  const a = pickAudience(brief);
  const L = STYLE_LINES[brief.style] || STYLE_LINES.brand;
  const S = STYLE_DEFS[brief.style] || STYLE_DEFS.brand;
  const phrases = extractPhrases(brief.rawText);

  const sellingPoints = phrases.length
    ? phrases.slice(0, 4)
    : zh
      ? [`${p}核心体验显著优于同类产品`, '细节工艺与材质经得起近距离审视', '开箱即用，无需学习成本', '售后与品质保障完善']
      : [`${p} clearly outperforms alternatives`, 'Craftsmanship that holds up to close inspection', 'Works out of the box, zero learning curve', 'Solid warranty and quality assurance'];

  const painPoints = zh
    ? [`${a}长期被「${L.painWord}」消耗，缺少真正省心的选择`, '同类产品要么华而不实，要么体验割裂', '想要好体验，往往意味着高昂溢价']
    : [`${a} are worn down by ${L.painWordEn}, with no truly effortless option`, 'Alternatives are either all show or fragmented in experience', 'A great experience usually comes with a heavy premium'];

  const body = zh
    ? `${L.hookZh(p)}\n\n${p}，专为${a}打造。${sellingPoints[0]}${sellingPoints[1] ? `；${sellingPoints[1]}` : ''}。${L.lifestyleZh}\n\n${L.ctaZh(p)}`
    : `${L.hookEn(p)}\n\n${p} is built for ${a}. ${sellingPoints[0]}${sellingPoints[1] ? `; ${sellingPoints[1].toLowerCase?.() || sellingPoints[1]}` : ''}. ${L.lifestyleEn}\n\n${L.ctaEn(p)}`;

  return {
    headline: zh ? L.headlineZh(p) : L.headlineEn(p),
    body,
    sellingPoints,
    painPoints,
    cta: zh ? L.ctaZh(p) : L.ctaEn(p),
    tone: zh ? S.tone : S.toneEn,
  };
}

/* ========================================================================
 * 脚本 & 分镜生成
 * ====================================================================== */

function beatNarration(beat, brief, copy) {
  const zh = brief.language !== 'en';
  const p = productName(brief);
  const a = pickAudience(brief);
  const L = STYLE_LINES[brief.style] || STYLE_LINES.brand;
  const sp = copy.sellingPoints;

  const map = {
    hook: zh ? L.hookZh(p) : L.hookEn(p),
    pain: zh
      ? `${a}的一天，总是被「${L.painWord}」填满。你值得一个更好的答案。`
      : `A day in the life of ${a} is filled with ${L.painWordEn}. You deserve a better answer.`,
    reveal: zh ? L.revealZh(p) : L.revealEn(p),
    feature: zh
      ? `${sp[0] || '每一处细节'}——这不是参数，是每天都能感受到的差别。`
      : `${sp[0] || 'Every detail'} — not just a spec, but a difference you feel every day.`,
    feature2: zh
      ? `不止于此。${sp[1] || '更多细节'}，让体验再进一步。`
      : `And there's more. ${sp[1] || 'More thoughtful details'} take the experience even further.`,
    lifestyle: zh ? L.lifestyleZh : L.lifestyleEn,
    proof: zh ? L.proofZh(p) : L.proofEn(p),
    cta: zh ? L.ctaZh(p) : L.ctaEn(p),
  };
  return map[beat] || '';
}

function beatSubtitle(beat, brief, copy) {
  const narr = beatNarration(beat, brief, copy);
  // 字幕取旁白的精简版
  const zh = brief.language !== 'en';
  const clean = narr.replace(/\n+/g, ' ');
  if (clean.length <= 26) return clean;
  const cut = clean.slice(0, 24);
  return cut + (zh ? '……' : '...');
}

function beatVisual(beat, brief) {
  const zh = brief.language !== 'en';
  const p = productName(brief);
  const a = pickAudience(brief);
  const V = STYLE_VISUALS[brief.style] || STYLE_VISUALS.brand;

  const custom = {
    hook: zh ? V.hookZh(p) : V.hookEn(p),
    reveal: zh ? V.revealZh(p) : V.revealEn(p),
    cta: zh ? V.ctaZh(p) : V.ctaEn(p),
  };
  if (custom[beat]) return custom[beat];

  const generic = {
    pain: zh
      ? `快节奏剪辑：${a}在拥挤地铁、深夜办公室、杂乱桌面间切换，神情疲惫，色调偏冷`
      : `Fast-paced cuts: ${a} moving between a crowded subway, a late-night office and a cluttered desk, visibly tired, cool color tone`,
    feature: zh
      ? `微距镜头缓缓扫过${p}的关键部位，材质纹理与工作状态清晰可见，配合功能图标浮现`
      : `Macro lens gliding across the key parts of ${p}, textures and working state clearly visible, feature icons fading in`,
    feature2: zh
      ? `${p}在真实使用场景中的第二核心功能演示，画面明快，节奏紧凑`
      : `Demonstration of the second key feature of ${p} in a real scene, bright and tightly paced`,
    lifestyle: zh
      ? `一组生活化镜头：清晨、通勤、工作、夜晚，${p}自然融入${a}的每个场景`
      : `A series of lifestyle shots: morning, commute, work, night — ${p} woven naturally into every scene of ${a}'s day`,
    proof: zh
      ? `真实用户笑脸特写快切，叠加评分星级与好评弹幕，氛围可信温暖`
      : `Quick cuts of real smiling users, star ratings and review snippets overlaid, warm and credible`,
  };
  return generic[beat] || '';
}

export function buildScript(brief, copy) {
  const zh = brief.language !== 'en';
  const p = productName(brief);
  const S = STYLE_DEFS[brief.style] || STYLE_DEFS.brand;
  const plan = DURATION_PLANS[brief.duration] || DURATION_PLANS[30];

  const scenes = plan.beats.map((beat, i) => {
    const meta = BEAT_META[beat];
    return {
      beat,
      index: i + 1,
      title: zh ? meta.zh.title : meta.en.title,
      duration: plan.durations[i],
      visual: beatVisual(beat, brief),
      narration: beatNarration(beat, brief, copy),
      subtitle: beatSubtitle(beat, brief, copy),
      emotion: zh ? meta.zh.emotion : meta.en.emotion,
      camera: zh ? meta.camera.zh : meta.camera.en,
      cameraEn: meta.cameraEn,
    };
  });

  return {
    title: zh
      ? `《${copy.headline}》 ${plan.total} 秒${S.label}广告`
      : `"${copy.headline}" — ${plan.total}s ${S.labelEn} Ad`,
    logline: zh
      ? `以「${S.label}」风格，用 ${scenes.length} 个镜头讲述 ${p} 如何解决目标用户的核心痛点，并在结尾完成行动转化。`
      : `In a ${S.labelEn.toLowerCase()} style, ${scenes.length} shots tell how ${p} solves the core pain of the audience, closing with a clear call to action.`,
    bgm: S.bgm,
    voice: zh ? '成熟沉稳 / 亲切自然（依风格自动匹配）' : 'Warm professional voiceover (auto-matched to style)',
    totalDuration: plan.total,
    scenes,
  };
}

/* ========================================================================
 * Mock 图片生成（SVG 占位图）
 * ====================================================================== */

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function mockImageDataUrl(scene, brief) {
  const S = STYLE_DEFS[brief.style] || STYLE_DEFS.brand;
  const [c1, c2] = S.grad;
  const p = productName(brief);
  const no = String(scene.index).padStart(2, '0');
  const visualShort = (scene.visual || '').slice(0, 34);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.72" cy="0.3" r="0.7">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <rect width="1280" height="720" fill="url(#glow)"/>
  <circle cx="1050" cy="160" r="210" fill="#ffffff" opacity="0.05"/>
  <circle cx="1120" cy="560" r="120" fill="#ffffff" opacity="0.04"/>
  <rect x="56" y="56" width="1168" height="608" fill="none" stroke="#ffffff" stroke-opacity="0.16" stroke-width="2" rx="18"/>
  <text x="88" y="150" font-family="Arial, 'PingFang SC', sans-serif" font-size="26" letter-spacing="8" fill="#ffffff" opacity="0.55">SCENE ${no} · ${esc(scene.duration)}s</text>
  <text x="88" y="236" font-family="Arial, 'PingFang SC', sans-serif" font-size="58" font-weight="bold" fill="#ffffff" opacity="0.95">${esc(scene.title)}</text>
  <text x="88" y="300" font-family="Arial, 'PingFang SC', sans-serif" font-size="26" fill="#ffffff" opacity="0.6">${esc(visualShort)}…</text>
  <text x="88" y="606" font-family="Arial, 'PingFang SC', sans-serif" font-size="24" fill="#ffffff" opacity="0.5">${esc(p)} · ${esc(S.label)} · AI 预览占位图</text>
  <path d="M600 380 l84 48 -84 48 z" fill="#ffffff" opacity="0.22"/>
  <circle cx="632" cy="428" r="86" fill="none" stroke="#ffffff" stroke-opacity="0.22" stroke-width="3"/>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

/* ========================================================================
 * Mock 产品图修饰（Canvas 实调色：按风格叠加色调 / 对比 / 暗角）
 * ====================================================================== */

function gradeImage(imageUrl, styleDef) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const scale = Math.min(1, 1600 / img.naturalWidth);
        const c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * scale);
        c.height = Math.round(img.naturalHeight * scale);
        const ctx = c.getContext('2d');

        // 基础调色
        ctx.filter = 'contrast(1.08) saturate(1.16) brightness(1.04)';
        ctx.drawImage(img, 0, 0, c.width, c.height);
        ctx.filter = 'none';

        // 按视频风格叠加色调（柔光混合）
        const [c1, c2] = styleDef.grad;
        const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
        grad.addColorStop(0, c1);
        grad.addColorStop(1, c2);
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, c.width, c.height);

        // 商业感暗角
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        const r = Math.hypot(c.width, c.height) / 2;
        const vg = ctx.createRadialGradient(c.width / 2, c.height / 2, r * 0.55, c.width / 2, c.height / 2, r * 1.05);
        vg.addColorStop(0, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,0.30)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, c.width, c.height);

        resolve(c.toDataURL('image/jpeg', 0.92));
      } catch (e) {
        reject(e);
      }
    };
    img.onerror = () => reject(new Error('图片加载失败，无法修饰'));
    img.src = imageUrl;
  });
}

/* ========================================================================
 * Mock 视频任务（异步状态机）
 * ====================================================================== */

const videoTasks = new Map();
let taskSeq = 0;

function advanceTask(taskId) {
  const t = videoTasks.get(taskId);
  if (!t || t.status === 'done' || t.status === 'failed') return;

  if (t.status === 'pending') {
    t.status = 'generating';
    t.progress = 4;
  } else if (t.status === 'generating') {
    t.progress = Math.min(100, t.progress + rand(9, 22));
    if (t.progress >= 100) {
      // 约 12% 概率模拟失败，便于演示失败与重试链路
      if (Math.random() < 0.12 && !t.retried) {
        t.status = 'failed';
        t.progress = 0;
        t.error = 'mock: 渲染节点超时（模拟失败，可重试）';
      } else {
        t.status = 'done';
        t.progress = 100;
        t.url = `mock://video/${taskId}.mp4`;
      }
      return;
    }
  }
  t.timer = setTimeout(() => advanceTask(taskId), rand(420, 900));
}

/* ========================================================================
 * Provider 实例
 * ====================================================================== */

export const mockProvider = registerProvider({
  id: 'mock',
  name: 'AdCraft Mock Engine',
  kinds: ['text', 'image', 'video'],
  ready: true,

  async generateCopy(brief) {
    await delay(rand(500, 900));
    return buildCopy(brief);
  },

  async generateScript(brief, copy) {
    await delay(rand(650, 1100));
    return buildScript(brief, copy);
  },

  async generateImage(prompt, options = {}) {
    await delay(rand(500, 1300));
    return {
      url: mockImageDataUrl(options.scene, options.brief),
      meta: { provider: 'mock', prompt },
    };
  },

  async enhanceImage(image, options = {}) {
    // 模拟后台修饰耗时 + 真实 Canvas 调色，让效果肉眼可见
    await delay(rand(700, 1400));
    const styleDef = STYLE_DEFS[options.style] || STYLE_DEFS.brand;
    const url = await gradeImage(image, styleDef);
    return { url, meta: { provider: 'mock', style: styleDef.id } };
  },

  async createVideoTask(prompt, image, options = {}) {
    const taskId = `mock_v${++taskSeq}_${Date.now().toString(36)}`;
    videoTasks.set(taskId, {
      taskId,
      status: 'pending',
      progress: 0,
      prompt,
      retried: !!options.isRetry,
    });
    setTimeout(() => advanceTask(taskId), rand(500, 1200));
    return { taskId };
  },

  async getVideoTask(taskId) {
    const t = videoTasks.get(taskId);
    if (!t) return { taskId, status: 'failed', progress: 0, error: 'task not found' };
    const { taskId: id, status, progress, url, error } = t;
    return { taskId: id, status, progress: Math.round(progress), url, error };
  },
});
