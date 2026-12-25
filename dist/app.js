"use strict";

const main = document.querySelector("#main");
const saveError = document.querySelector("#save-error");
const motion = document.querySelector("#motion");
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const key = "release-lab:v1";
const writingLabels = ["我真正想说的话", null, "我真正想做的事情", "感受是灵魂的语言。如果你想知道你对某些事物的真实看法，那么你应该看看你对它有什么样的感受。请在这里写下你的感受。"];
const observationLabels = ["我实际做了什么", "接下来发生了什么", "我观察到什么变化"];
const blankObservation = () => ({ date: "", answers: ["", "", ""] });
const blankState = () => ({ experiments: [], reduceMotion: false });
const uid = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);

let state = blankState();
try {
  const saved = localStorage.getItem(key);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed.experiments)) throw new Error("Invalid experiment data");
    state = parsed;
  }
} catch {
  saveError.hidden = false;
}

function t(chinese) {
  return state.language === "en" && Object.hasOwn(english, chinese) ? english[chinese] : chinese;
}

function counted(number, chinese, singular, plural) {
  if (state.language === "en") return number + " " + (number === 1 ? singular : plural);
  return number + " " + chinese;
}

const languageToggle = document.querySelector("#language-toggle");
const localizedChrome = Array.from(document.querySelectorAll("[data-i18n]"), node => [node, node.textContent]);
const description = document.querySelector('meta[name="description"]');
const originalDescription = description.content;

function updateLanguage() {
  const inEnglish = state.language === "en";
  document.documentElement.lang = inEnglish ? "en" : "zh-CN";
  document.title = t("放手，你的身后是整个宇宙");
  description.content = t(originalDescription);
  document.querySelector(".top-nav").setAttribute("aria-label", t("主导航"));
  for (const [node, original] of localizedChrome) node.textContent = t(original);
  languageToggle.textContent = inEnglish ? "中文" : "EN";
  languageToggle.lang = inEnglish ? "zh-CN" : "en";
  languageToggle.setAttribute("aria-label", inEnglish ? "切换到中文" : "Switch to English");
  musicToggle.setAttribute("aria-label", t("静音背景音乐"));
  updateMusicToggle();
  updateMotion();
}

languageToggle.addEventListener("click", () => {
  state.language = state.language === "en" ? "zh-CN" : "en";
  save();
  updateLanguage();
  // Keep transient forms and submitted lists mounted during a language change.
  const form = main.querySelector(".hero-release");
  if (form) {
    for (const node of main.querySelectorAll("[data-message]")) {
      node.textContent = t(node.dataset.message);
    }
    const sky = main.querySelector(".home-universe");
    sky?.setAttribute("aria-label", t(sky.dataset.description));
    const card = main.querySelector(".attempt-card");
    card?.setAttribute("aria-label", card.querySelector("h2").textContent);
    form.dispatchEvent(new Event("languagechange"));
  } else render();
  languageToggle.focus();
});

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    saveError.hidden = true;
    return true;
  } catch {
    saveError.hidden = false;
    return false;
  }
}

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = value;
  return node;
}

function message(node, key) {
  node.dataset.message = key;
  node.textContent = t(key);
  return node;
}

function button(label, className, action) {
  const node = element("button", className, label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function link(label, className, href) {
  const node = element("a", className, label);
  node.href = href;
  return node;
}

function field(label, value, update, options = {}) {
  const wrapper = element("label", "field");
  const control = element(options.type ? "input" : "textarea");
  if (options.type) control.type = options.type;
  control.value = value;
  if (options.placeholder) control.placeholder = options.placeholder;
  control.addEventListener("input", () => {
    update(control.value);
    save();
  });
  wrapper.append(element("span", "", label));
  if (options.hint) {
    const hint = element("span", "help field-hint", options.hint);
    hint.id = uid();
    control.setAttribute("aria-describedby", hint.id);
    wrapper.append(hint);
  }
  wrapper.append(control);
  return wrapper;
}

function today() {
  const now = new Date();
  const pad = value => String(value).padStart(2, "0");
  return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join("-");
}

function displayedDate(value) {
  if (state.language !== "en") return value;
  const date = new Date(value + "T00:00:00");
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

function newWorry() {
  return { id: uid(), text: "", selected: false, released: false };
}

function startReflection() {
  location.hash = "reflection";
}

document.querySelector("#privacy").addEventListener("click", () => {
  document.querySelector("#privacy-dialog").showModal();
});

function reduced() {
  return systemMotion.matches || state.reduceMotion;
}

function updateMotion() {
  motion.setAttribute("aria-pressed", String(reduced()));
  motion.disabled = systemMotion.matches;
  motion.textContent = systemMotion.matches ? t("已跟随系统减少动态效果") : t("减少动态效果");
  document.body.classList.toggle("reduce-motion", reduced());
  drawCurrentSky?.();
}

motion.addEventListener("click", () => {
  state.reduceMotion = !state.reduceMotion;
  save();
  updateMotion();
});
systemMotion.addEventListener("change", updateMotion);

let disposeSky;
let drawCurrentSky;
const homeMusic = new Audio("cosmic-ambient.wav");
const musicToggle = document.querySelector("#music-toggle");
const backgroundToggle = document.querySelector("#background-toggle");
backgroundToggle.addEventListener("click", () => showBackground(backgroundToggle));
homeMusic.loop = true;
homeMusic.preload = "none";
homeMusic.volume = .65;

function playHomeMusic() {
  if (!state.musicMuted && homeMusic.paused) homeMusic.play().catch(() => {});
}

function updateMusicToggle() {
  const muted = Boolean(state.musicMuted);
  musicToggle.setAttribute("aria-pressed", String(muted));
  musicToggle.textContent = muted ? "🔇" : "🔊";
  musicToggle.title = muted ? t("取消静音") : t("静音背景音乐");
}

musicToggle.addEventListener("click", () => {
  state.musicMuted = !state.musicMuted;
  if (state.musicMuted) homeMusic.pause();
  else playHomeMusic();
  updateMusicToggle();
  save();
});
updateMusicToggle();

function retryHomeMusic() {
  if (!musicToggle.hidden && !main.querySelector(".release-universe[open]")) playHomeMusic();
}

document.querySelector(".brand").addEventListener("click", playHomeMusic);
document.addEventListener("click", retryHomeMusic);
document.addEventListener("pointerup", retryHomeMusic);
document.addEventListener("keydown", retryHomeMusic);

function render() {
  disposeSky?.();
  disposeSky = drawCurrentSky = undefined;
  main.replaceChildren();
  const route = location.hash.slice(1) || "home";
  const isReflection = route === "reflection" || state.experiments.some(item => route === "experiment/" + item.id);
  const isLibrary = !isReflection && (route === "experiments" || route.startsWith("experiment/"));
  if (isReflection) renderExperiment();
  else if (isLibrary) renderLibrary();
  else if (route === "preparation") renderPreparation();
  else renderHome();
  musicToggle.hidden = isLibrary;
  backgroundToggle.hidden = isLibrary;
  if (isLibrary) homeMusic.pause();
  else playHomeMusic();
  const room = main.querySelector(".cosmic-room");
  if (room) {
    const sky = element("canvas", "room-sky");
    sky.setAttribute("aria-hidden", "true");
    room.prepend(sky);
    const planetStream = route === "preparation" || isReflection;
    attachSky(sky, {
      planetStream,
      intensity: planetStream ? 1 : .47,
      drawScene: route === "preparation" ? paintPreparationSiddhartha : undefined
    });
  }
  window.scrollTo(0, 0);
  const heading = main.querySelector("h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function renderHome() {
  const hero = element("section", "hero");
  const sky = element("canvas", "sky home-universe");
  sky.tabIndex = 0;
  sky.dataset.description = "深空星野。拖动或使用方向键移动视野，按 Home 恢复视野。";
  sky.setAttribute("aria-label", t(sky.dataset.description));
  const content = element("div", "hero-content");
  const form = element("form", "hero-release");
  const prompt = message(element("label", "home-release-prompt"), "写下此刻让你不安的事，试着将暂时无法掌控的一切交给宇宙!");
  const input = element("textarea");
  input.id = "home-release-input";
  input.rows = 2;
  prompt.htmlFor = input.id;
  const release = message(element("button", "primary"), "交给宇宙");
  release.disabled = true;
  input.addEventListener("input", () => { release.disabled = !input.value.trim(); });
  form.append(prompt, input, release);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!input.value.trim()) return;
    showReleaseUniverse([input.value], input, true);
    form.reset();
    release.disabled = true;
  });
  content.append(
    message(element("h1", "visually-hidden"), "放手，你的身后是整个宇宙"),
    form,
    message(link("", "hero-continue", "#preparation"), "如果暂时放下了恐惧，你真正想过怎样的人生？")
  );
  hero.append(sky, content);
  main.append(hero);
  attachSky(sky, { interactive: true });
}

function showBackground(returnFocus) {
  const dialog = element("dialog", "background-dialog");
  const title = element("h2", "", t("创作背景"));
  title.id = "background-title";
  title.tabIndex = -1;
  dialog.setAttribute("aria-labelledby", title.id);
  const header = element("div", "background-header");
  header.append(title, button(t("关闭"), "secondary", () => dialog.close()));
  const story = element("div", "background-copy");
  story.tabIndex = 0;
  const paragraphs = [
    ["我是一个高敏感者。在现实生活中，我很容易陷入焦虑、内耗、恐惧与不安。"],
    ["在阅读了许多关于灵性成长作品之后，我开始有意识地觉察自己的内心，并在真实的生活中不断练习放手，慢慢感受到了一些变化。"],
    ["我们之所以不敢放手，或许是因为害怕放手之后，一切会失去控制。"],
    ["可是，别怕。"],
    ["你的身后，其实有一整个宇宙。", true],
    ["它已经存在了约138亿年。我们此刻所经历的一切，都是无数因素经过漫长演化与相互作用的结果。"],
    ["然而，我们却常常试图控制身边发生的一切，试图决定生命将以怎样的方式展开。当现实偏离我们的期待时，我们便容易陷入焦虑、恐惧与不安。"],
    ["也许，我们可以尝试另一种生活方式。"],
    ["放手，并不是放弃行动，而是放下对结果的过度执着；不是逃避现实，而是带着更多的开放与勇气去经历真实的人生。"],
    ["于是，我创造了这个网站。"],
    ["它既是我送给自己的一份礼物，也是一份送给所有曾经或正在经历恐惧与不安的人的礼物。"],
    ["我也仍然在练习放手。"],
    ["愿我们都能慢慢学会，不必掌控一切，也可以勇敢地生活。"],
    ["放手，你的身后是整个宇宙！", true]
  ];
  for (const [text, emphasized] of paragraphs) {
    const paragraph = element("p");
    if (emphasized) paragraph.append(element("strong", "", t(text)));
    else paragraph.textContent = t(text);
    story.append(paragraph);
  }
  dialog.append(header, story);
  dialog.addEventListener("close", () => {
    dialog.remove();
    if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }, { once: true });
  main.append(dialog);
  dialog.showModal();
  title.focus({ preventScroll: true });
}

function showSponsorship(returnFocus) {
  const dialog = element("dialog", "sponsorship-dialog");
  const title = element("h2", "", t("留下一颗星光"));
  title.id = "sponsorship-title";
  dialog.setAttribute("aria-labelledby", title.id);
  const header = element("div", "background-header");
  header.append(title, button(t("关闭"), "secondary", () => dialog.close()));
  const form = element("form", "sponsorship-form");
  const label = element("label", "field");
  const input = element("input");
  input.type = "text";
  input.inputMode = "decimal";
  input.autocomplete = "off";
  input.required = true;
  input.maxLength = 9;
  const amountLabel = element("span", "", t("赞助金额"));
  const minimum = element("span", "help");
  minimum.id = "sponsorship-minimum";
  input.setAttribute("aria-describedby", minimum.id);
  label.append(amountLabel, input, minimum);
  const submit = element("button", "primary", t("前往付款"));
  submit.type = "submit";
  submit.disabled = true;
  const status = element("p", "help sponsorship-status", t("正在查看付款是否可用…"));
  status.setAttribute("role", "status");
  form.append(
    label,
    element("p", "help", t("付款由 Stripe 处理。微信支付、支付宝、MobilePay 等付款方式以结账页实际显示为准。")),
    submit,
    status
  );
  dialog.append(header, form);

  const controller = new AbortController();
  let settings;
  let attempt;
  let submitting = false;
  dialog.addEventListener("close", () => {
    controller.abort();
    dialog.remove();
    if (returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
  }, { once: true });
  input.addEventListener("input", () => {
    input.setCustomValidity("");
    if (settings) status.textContent = settings.testMode ? t("当前为付款测试模式，不会实际扣款。") : "";
  });
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!settings || submitting) return;
    const text = input.value.trim().replace(",", ".");
    const amount = /^(?:\d{1,6}(?:\.\d{0,2})?|\.\d{1,2})$/.test(text) ? Math.round(Number(text) * 100) : 0;
    if (amount < settings.minimum) {
      input.setCustomValidity(t("请输入符合最低金额要求的数字，最多保留两位小数。"));
      input.reportValidity();
      return;
    }
    if (attempt?.amount !== amount) attempt = { amount, id: uid() };
    submitting = submit.disabled = input.readOnly = true;
    status.textContent = t("正在打开付款页面…");
    try {
      const response = await fetch("api/sponsorship", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ amount, currency: settings.currency, attemptId: attempt.id, language: document.documentElement.lang })
      });
      if (!response.ok) throw new Error("Checkout unavailable");
      const checkout = new URL((await response.json()).url);
      if (checkout.origin !== "https://checkout.stripe.com" || !checkout.pathname.startsWith("/c/pay/")) {
        throw new Error("Invalid checkout address");
      }
      if (dialog.open && dialog.isConnected && !controller.signal.aborted) {
        location.assign(checkout.href);
        return;
      }
    } catch {
      if (!controller.signal.aborted) {
        status.textContent = t("暂时无法打开付款页面，请稍后重试。");
        submitting = submit.disabled = input.readOnly = false;
      }
    }
  });

  main.append(dialog);
  dialog.showModal();
  input.focus({ preventScroll: true });
  loadSettings();

  async function loadSettings() {
    try {
      const response = await fetch("api/sponsorship", { signal: controller.signal });
      if (!response.ok) throw new Error("Sponsorship unavailable");
      const config = await response.json();
      if (!config.enabled) throw new Error("Sponsorship not configured");
      const formatter = new Intl.NumberFormat(document.documentElement.lang, { style: "currency", currency: config.currency });
      settings = config;
      amountLabel.textContent = t("赞助金额") + " (" + config.currency + ")";
      minimum.textContent = t("最低金额") + " " + formatter.format(config.minimum / 100);
      status.textContent = config.testMode ? t("当前为付款测试模式，不会实际扣款。") : "";
      submit.disabled = false;
    } catch {
      if (!controller.signal.aborted) status.textContent = t("赞助付款暂未开通。");
    }
  }
}

function renderPreparation() {
  const page = element("section", "preparation cosmic-room");

  const content = element("div", "prep-content");
  const actions = element("div", "prep-actions");
  actions.append(button(t("走向自我"), "primary", startReflection));
  content.append(
    element("h1", "visually-hidden", t("实验准备")),
    element("p", "prep-statement", t("试着\n摘掉面具\n卸掉身份标签")),
    actions
  );
  page.append(content);
  main.append(page);
}

function renderLibrary() {
  const room = element("div", "library-room cosmic-room");
  const wrap = element("section", "wrap");
  const header = element("div", "page-head");
  header.append(element("h1", "", t("已保存的清单")), button(t("＋ 新建实验"), "primary", startReflection));
  wrap.append(header);
  if (!state.experiments.length) wrap.append(element("p", "panel muted", t("你还没有实验。新建一个实验，就可以开始写下你的想法。")));
  const list = element("div", "library-list");
  for (const experiment of state.experiments) {
    const card = element("article", "panel");
    const experimentLink = link("", "library-card", "#experiment/" + experiment.id);
    experimentLink.append(
      element("h2", "", experiment.title.trim() || t("未命名实验")),
      element("p", "help", t("创建于 ") + displayedDate(experiment.date)),
      element("p", "meta", counted(experiment.observations.length, "条观察", "observation", "observations") + " · " +
        counted(experiment.worries.filter(item => item.released).length, "颗星点", "star", "stars"))
    );
    card.append(experimentLink);
    const attempts = experiment.attempts ?? [];
    if (attempts.length) {
      const history = element("details", "attempt-history");
      history.append(element("summary", "", t("已保存的清单") + " · " + attempts.length));
      const entries = element("div", "entries");
      for (const attempt of attempts.slice().reverse()) {
        const entry = element("div", "entry");
        const date = element("time", "help", displayedDate(attempt.date));
        date.dateTime = attempt.date;
        entry.append(date, attemptList(attempt.text));
        entries.append(entry);
      }
      history.append(entries);
      card.append(history);
    }
    list.append(card);
  }
  wrap.append(list);
  room.append(wrap);
  main.append(room);
}

const possibleIllegalActsInChinese = [
  /(?:殺人|杀人)(?!游戏|遊戲|电影|電影|小说|小說)|谋杀|謀殺|绑架|綁架|纵火|縱火|投毒|敲诈|敲詐|勒索|抢劫|搶劫|盗窃|盜竊|偷(?:钱|錢|车|車|东西|東西|手机|手機|税|稅)|诈骗|詐騙|洗钱|洗錢|行贿|行賄|贩毒|販毒|走私|酒后驾车|酒後駕車|酒[驾駕]|醉[驾駕]|伪造(?:证件|證件|签名|簽名)|(?:故意|打算|准备|準備|想要)伤害他人|(?:故意|打算|準備|想要)傷害他人/u,
  /(?:非法|违法|違法)(?:入侵|交易|闯入|闖入|拘禁|持枪|持槍|集资|集資|行为|行為)|(?:打算|计划|計畫|准备|準備|我要|我想)(?:做|干|幹|从事|從事)?(?:违法|違法|犯罪)/u,
  /(?:打算|计划|計畫|准备|準備|我要|我想|我会|我會)(?:去|要|把)?(?:打人|揍|伤害|傷害|砸(?:车|車|对方|對方|他|她))|恶意破坏|惡意破壞/u
];
const possibleIllegalActsInEnglish = [
  /\b(?:murder|kidnap(?:ping)?|robbery|arson|extortion|blackmail|burglary|shoplifting|vandalism|money laundering|drug trafficking|drunk driving|tax evasion|identity theft|bribery|fraud)\b|\b(?:kill|assault|rob|attack|beat up)\s+(?:someone|somebody|people|them|him|her|my\s+\w+|a\s+(?:person|bank|store))\b|\b(?:steal|stole|forge|forged)\s+(?:(?:a|an|the|my|their|someone(?:'s)?)\s+)?(?:money|car|bike|phone|cash|documents?|passports?|id|signature)\b/iu,
  /\b(?:drive|driving)\s+(?:while\s+)?(?:drunk|intoxicated|under the influence)\b|\b(?:commit|plan to commit|going to commit)\s+(?:a crime|an illegal act)\b/iu
];

const illegalActReminder = "宇宙提醒你，这段文字可能涉及违法行为，请不要付诸行动。试着想一想，有没有安全、合法的做法。";

function mayDescribeIllegalAct(text) {
  const normalized = text.normalize("NFKC").replace(/\p{Cf}/gu, "");
  const compact = normalized.replace(/\s+/gu, "");
  const spaced = normalized.replace(/\s+/gu, " ");
  return possibleIllegalActsInChinese.some(pattern => pattern.test(compact))
    || possibleIllegalActsInEnglish.some(pattern => pattern.test(spaced));
}

function renderExperiment() {
  const room = element("section", "experiment-room cosmic-room");
  const content = element("div", "prep-content");
  const form = element("form", "hero-release");
  const label = element("label", "field");
  const input = element("textarea");
  input.rows = 2;
  input.autocomplete = "off";
  const reminder = element("p", "attempt-reminder");
  reminder.id = "attempt-reminder";
  reminder.setAttribute("role", "status");
  input.setAttribute("aria-describedby", reminder.id);
  label.append(message(element("span"), "此刻，在这片只属于你的宇宙里，你真正想说什么，又想做什么？"), input);
  const attempt = button(t("我愿尝试"), "primary");
  attempt.type = "submit";
  attempt.disabled = true;
  const inputGroup = element("div", "attempt-input");
  inputGroup.append(label, reminder);
  function updateReminder() {
    const text = input.value.trim();
    const flagged = mayDescribeIllegalAct(text);
    const message = flagged ? t(illegalActReminder) : "";
    const action = t(flagged ? "查看这段文字" : "我愿尝试");
    if (reminder.textContent !== message) reminder.textContent = message;
    attempt.disabled = !text;
    if (attempt.textContent !== action) attempt.textContent = action;
    return flagged;
  }
  input.addEventListener("input", updateReminder);
  form.addEventListener("languagechange", updateReminder);
  form.append(inputGroup, attempt);
  form.addEventListener("submit", event => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    const flagged = updateReminder();
    form.reset();
    updateReminder();
    showAttemptDelivery(room, text, input, flagged);
  });
  content.append(
    message(element("h1", "visually-hidden"), "实验记录"),
    form
  );
  room.append(content);
  main.append(room);

  function clearReflection() {
    form.reset();
    updateReminder();
    room.querySelector(".attempt-delivery")?.remove();
  }
  window.addEventListener("pagehide", clearReflection);
  const previousDispose = disposeSky;
  disposeSky = () => {
    window.removeEventListener("pagehide", clearReflection);
    clearReflection();
    previousDispose?.();
  };
}

function attemptList(text) {
  const list = element("ul", "attempt-list");
  for (const line of text.split("\n").map(item => item.trim()).filter(Boolean)) list.append(element("li", "", line));
  return list;
}

function showAttemptDelivery(room, text, returnFocus, flagged) {
  room.querySelector(".attempt-delivery")?.remove();
  const layer = element("div", "attempt-delivery");
  const planet = element("canvas", "attempt-planet");
  planet.width = planet.height = 72;
  planet.setAttribute("aria-hidden", "true");
  const frames = planetSurfaces[Math.floor(Math.random() * planetSurfaces.length)];
  const card = element("section", "attempt-card");
  card.setAttribute("role", "dialog");
  const title = flagged ? "本次写下的想法" : "我愿尝试的清单";
  card.setAttribute("aria-label", t(title));
  const constellation = element("div", "attempt-constellation");
  constellation.setAttribute("aria-hidden", "true");
  constellation.append(
    element("span", "attempt-star", "✦"),
    element("span", "attempt-moon"),
    element("span", "attempt-ringed-planet"),
    element("span", "attempt-star", "✦")
  );
  const list = attemptList(text);
  text = "";
  const actions = element("div", "attempt-actions");
  const status = element("p", "attempt-copy-status");
  status.setAttribute("role", "status");
  const copy = message(button("", "secondary", async () => {
    const lines = Array.from(list.children, item => item.textContent).join("\n");
    try {
      await navigator.clipboard.writeText(lines);
      message(status, "已复制到剪贴板");
    } catch {
      if (!layer.isConnected) return;
      const range = document.createRange();
      range.selectNodeContents(list);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      message(status, "无法自动复制，请手动复制清单内容。");
    }
  }), "复制清单");
  const close = message(button("", "primary", finish), "完成");
  actions.append(copy, close);
  card.append(
    constellation,
    message(element("h2"), title),
    list,
    message(element("p", "attempt-closing"), flagged ? illegalActReminder : "不如去真实的人生试一试吧！如果你感到失控和害怕，记得放手交给宇宙！"),
    actions,
    status
  );
  layer.append(planet, card);
  room.append(layer);
  layer.addEventListener("keydown", event => {
    if (event.key === "Escape") dismiss();
  });

  const still = reduced();
  const context = planet.getContext("2d");
  const started = performance.now();
  let frame;
  function spin(now) {
    if (!layer.isConnected || !context || now-started >= 1550) return;
    context.clearRect(0, 0, 72, 72);
    context.drawImage(makePlanetTexture(frames, Math.floor((now-started)/70) % planetSpinFrames), 0, 0, 72, 72);
    if (!still) frame = requestAnimationFrame(spin);
  }
  if (!still && planet.animate) {
    spin(started);
    const bounds = layer.getBoundingClientRect();
    const side = Math.random() < .5 ? -1 : 1;
    const startX = side * bounds.width * (.45 + Math.random() * .2);
    const startY = -bounds.height * (.3 + Math.random() * .3);
    planet.animate([
      { transform: `translate(${startX}px, ${startY}px) scale(.22) rotate(${side * -40}deg)`, opacity: 0 },
      { opacity: 1, offset: .15 },
      { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1, offset: .78 },
      { transform: "translate(0, 0) scale(.8)", opacity: 0 }
    ], { duration: 1550, easing: "cubic-bezier(.22, .7, .25, 1)" });
    card.animate([
      { transform: "translateY(12px) scale(.96)", opacity: 0 },
      { transform: "none", opacity: 1 }
    ], { duration: 750, delay: 1550, easing: "cubic-bezier(.2, .8, .25, 1.05)", fill: "backwards" });
    setTimeout(() => {
      if (layer.isConnected && !layer.inert) close.focus({ preventScroll: true });
    }, 1600);
  } else {
    close.focus({ preventScroll: true });
  }

  function finish() {
    if (layer.inert) return;
    cancelAnimationFrame(frame);
    list.replaceChildren();
    status.textContent = "";
    returnFocus.form.reset();
    const content = room.querySelector(".prep-content");
    const ending = element("div", "journey-ending");
    const farewell = element("h1", "journey-farewell");
    farewell.tabIndex = -1;
    farewell.append(
      element("span", "", t("谢谢你的这次宇宙之旅。")),
      element("span", "", t("愿你的人生之旅更加轻松，自在。"))
    );
    ending.append(farewell, link(t("返回首页"), "journey-home", "#home"));
    room.classList.add("is-finished");
    room.append(ending);
    for (const node of [layer, content]) {
      node.inert = true;
      if (still || !node.animate) node.remove();
      else node.animate([{opacity:1}, {opacity:0}], {
        duration: 950, easing: "ease-in-out", fill: "forwards"
      }).onfinish = () => node.remove();
    }
    if (!still && farewell.animate) {
      Array.from(farewell.children).forEach((line, i) => {
        line.animate([{opacity:0}, {opacity:1}], {
          duration: 1500, delay: 1000 + i*1250, easing: "ease-in-out", fill: "backwards"
        });
      });
    }
    farewell.focus({preventScroll:true});
  }

  function dismiss() {
    if (layer.inert) return;
    cancelAnimationFrame(frame);
    layer.remove();
    returnFocus.focus({ preventScroll: true });
  }
}

function renderExperimentRecord(experiment) {
  const room = element("div", "experiment-room cosmic-room");
  const wrap = element("section", "wrap");
  const header = element("div", "page-head");
  header.append(element("h1", "", t("实验记录")));
  const title = field(t("实验项目"), experiment.title, value => { experiment.title = value; }, {
    type: "text", placeholder: t("写下当下生活中让你困惑，焦虑和不断内耗的一件事。"),
    hint: t("文字只保存在此浏览器，不会上传。")
  });
  title.classList.add("title-field");
  wrap.append(link(t("返回清单"), "back", "#experiments"), header, title);
  const columns = element("div", "columns");
  const writing = element("section", "panel");
  writing.append(element("h2", "", t("写下此刻")));
  const next = element("section", "panel next");
  const nextHeading = element("h2", "", t("回到真实的生活去做实验，尝试说我想说的话，做我想做的事情。"));
  nextHeading.tabIndex = -1;
  const observations = renderObservations(experiment);
  next.append(nextHeading,
    field(t("今天，我愿意先试哪一小步？（可选）"), experiment.smallStep ?? "", value => {
      experiment.smallStep = value;
    }));
  // Keep each draft in its original storage slot when changing the display order.
  [3, 0, 2].forEach(i => {
    writing.append(field(t(writingLabels[i]), experiment.writing[i] ?? "", value => {
      experiment.writing[i] = value;
    }));
  });

  const worries = element("section", "panel");
  const worryLabel = t("我恐惧的和我担心的");
  const group = element("fieldset", "worry-group");
  const list = element("div", "worry-list");
  const toolbar = element("div", "toolbar");
  const orbit = element("div", "orbit");
  const sky = element("canvas", "sky");
  sky.setAttribute("aria-hidden", "true");
  orbit.append(sky);
  const note = element("div", "orbit-note");
  const count = element("span", "meta");
  count.setAttribute("role", "status");
  const details = element("details", "help");
  const releasedList = element("ul", "released-list");
  details.append(element("summary", "", t("查看已放手的条目")), releasedList);
  const release = button(t("交给宇宙"), "primary", () => {
    const selected = experiment.worries.filter(item => item.selected && item.text.trim() && !item.released);
    if (!selected.length) return;
    experiment.undo.push(selected.map(item => item.id));
    selected.forEach(item => { item.released = true; item.selected = false; });
    save();
    refreshWorries();
    showReleaseUniverse(selected.map(item => item.text), nextHeading, false, selected.map(item => item.id));
  });
  const undo = button(t("撤销上次放手"), "secondary", () => {
    const batch = experiment.undo.pop() || [];
    experiment.worries.filter(item => batch.includes(item.id)).forEach(item => {
      item.released = false;
      item.selected = true;
    });
    save();
    refreshWorries();
    release.focus();
  });
  worries.append(element("h2", "", t("交给宇宙")), element("p", "help", t("我还没有说我真正想说的话，做我真正想做的事，我在恐惧什么，我又在控制什么。")));
  const add = button(t("＋ 添加条目"), "secondary", () => {
    const item = newWorry();
    experiment.worries.push(item);
    appendWorry(item).focus();
    save();
  });
  group.append(element("legend", "", worryLabel), list, add);
  worries.append(group);
  toolbar.append(release);
  note.append(count, undo);
  worries.append(element("p", "help worry-help", t("勾选你无法控制的事情。")), toolbar, orbit, note, details);

  function updateRelease() {
    release.disabled = !experiment.worries.some(item => !item.released && item.selected && item.text.trim());
  }

  function appendWorry(item) {
    const row = element("div", "worry");
    const check = element("input");
    check.type = "checkbox";
    check.checked = item.selected;
    const input = element("textarea");
    input.value = item.text;
    input.placeholder = t("写下一件事……");
    input.setAttribute("aria-label", worryLabel);
    function labelCheck() {
      check.setAttribute("aria-label", item.text.trim() ? t("标记为无法控制：") + item.text.trim() : t("标记这条为无法控制"));
    }
    labelCheck();
    check.addEventListener("change", () => {
      item.selected = check.checked;
      save();
      updateRelease();
    });
    input.addEventListener("input", () => {
      item.text = input.value;
      labelCheck();
      save();
      updateRelease();
    });
    const remove = button("×", "remove", () => {
      experiment.worries = experiment.worries.filter(worry => worry.id !== item.id);
      row.remove();
      save();
      updateRelease();
      add.focus();
    });
    remove.setAttribute("aria-label", t("移除此条"));
    row.append(check, input, remove);
    list.append(row);
    return input;
  }

  function refreshWorries() {
    list.replaceChildren();
    const released = experiment.worries.filter(item => item.released);
    experiment.worries.filter(item => !item.released).forEach(appendWorry);
    releasedList.replaceChildren(...released.map(item => element("li", "", item.text)));
    details.hidden = !released.length;
    undo.hidden = !experiment.undo.length;
    count.textContent = released.length ? counted(released.length, "条已化作星点", "item released as a star", "items released as stars") : "";
    orbit.hidden = !released.length;
    note.hidden = !released.length;
    updateRelease();
    drawCurrentSky?.();
  }

  columns.append(writing, worries);
  wrap.append(columns, next, observations);
  room.append(wrap);
  main.append(room);
  attachSky(sky, { getReleased: () => experiment.worries.filter(item => item.released) });
  refreshWorries();
}

function focusSection(heading) {
  heading.focus({ preventScroll: true });
  heading.scrollIntoView({ block: "start", behavior: reduced() ? "auto" : "smooth" });
}

function renderObservations(experiment) {
  const section = element("section", "panel observations");
  const heading = element("h2", "", t("我是我人生的观察者"));
  const entries = element("div", "entries");
  const form = element("form");
  const status = element("p", "help");
  status.setAttribute("role", "status");
  const date = field(t("观察日期"), experiment.draft.date || today(), value => {
    experiment.draft.date = value;
  }, { type: "date" });
  date.classList.add("date-field");
  const dateInput = date.querySelector("input");
  dateInput.required = true;
  const fields = element("div", "observation-fields");
  const submit = element("button", "primary", t("添加观察记录"));
  function updateSubmit() {
    submit.disabled = !experiment.draft.answers.some(answer => answer.trim());
    status.textContent = "";
  }
  observationLabels.forEach((label, index) => {
    fields.append(field(t(label), experiment.draft.answers[index], value => {
      experiment.draft.answers[index] = value;
      if (dateInput.value) experiment.draft.date = dateInput.value;
      updateSubmit();
    }));
  });
  const actions = element("div", "toolbar");
  actions.append(submit);
  form.append(date, fields, actions);
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (submit.disabled || !dateInput.value) return;
    experiment.observations.unshift({ date: dateInput.value, answers: [...experiment.draft.answers] });
    experiment.draft = blankObservation();
    dateInput.value = today();
    fields.querySelectorAll("textarea").forEach(input => { input.value = ""; });
    save();
    updateSubmit();
    showEntries();
    status.textContent = t("已添加观察记录");
    dateInput.focus();
  });
  function showEntries() {
    entries.replaceChildren();
    const sorted = [...experiment.observations].sort((a, b) => b.date.localeCompare(a.date));
    for (const item of sorted) {
      const article = element("article", "entry");
      const time = element("time", "meta", displayedDate(item.date));
      time.dateTime = item.date;
      const answers = element("dl");
      item.answers.forEach((answer, index) => {
        if (answer.trim()) answers.append(element("dt", "", t(observationLabels[index])), element("dd", "", answer));
      });
      article.append(time, answers);
      entries.append(article);
    }
  }
  updateSubmit();
  showEntries();
  section.append(heading, element("p", "help", t("可以随时回来，按日期记下新的观察。")), form, status, entries);
  return section;
}

const releaseBirthTime = 2.45;
const releaseMergeTime = releaseBirthTime + 3.8;
const homeReleaseBlendTime = 3.3;
const homeReleasedPlanets = [];
let homeReleaseOpen = false;
let homeReleaseCount = 0;

function releasePosition(id) {
  let seed = 2907;
  for (const char of id) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
  const random = seeded(seed);
  const angle = random() * Math.PI * 2;
  const radius = .19 + random() * .18;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius, seed };
}

function releaseCloud(position) {
  const random = seeded(position.seed);
  return Array.from({ length: 58 }, (_, index) => {
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const radius = .43 * Math.sqrt((index + .5) / 58);
    return {
      x: Math.cos(angle) * radius + position.x * .13,
      y: Math.sin(angle) * radius + position.y * .13,
      delay: random() * .32,
      size: .48 + random() ** 2.4 * 1.42,
      light: .44 + random() * .56,
      color: ["#e9f2ff", "#a6ceff", "#ffe0ae"][Math.floor(random() * 3)]
    };
  });
}

function showReleaseUniverse(texts, returnFocus, fromHome = false, ids = []) {
  const dialog = element("dialog", "release-universe");
  dialog.setAttribute("aria-label", fromHome
    ? t("交给宇宙。星光散开后，右下角会出现返回首页按钮。")
    : t("交给宇宙。第一颗星融入星空后，右下角会出现返回按钮。也可以点击画面或按 Esc 返回。"));
  const canvas = element("canvas", "release-sky");
  canvas.setAttribute("aria-hidden", "true");
  const close = button(t(fromHome ? "返回首页" : "返回实验"), "secondary release-close", () => dialog.close());
  dialog.append(canvas);
  let reflection;
  if (fromHome) {
    dialog.classList.add("is-home");
    dialog.addEventListener("cancel", event => event.preventDefault());
    reflection = element("p", "release-reflection");
    reflection.setAttribute("role", "status");
    dialog.append(reflection);
  } else {
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  }
  dialog.append(close);
  main.append(dialog);
  dialog.showModal();
  close.focus();
  if (fromHome) {
    homeReleaseOpen = true;
    homeMusic.pause();
  }
  const releaseMusic = new Audio("release-ambient.wav");
  releaseMusic.loop = true;
  releaseMusic.volume = .65;
  if (!state.musicMuted) releaseMusic.play().catch(() => {});

  const context = canvas.getContext("2d");
  if (!context) revealEnding();
  const started = performance.now();
  const released = texts.map((text, index) => {
    const position = releasePosition(ids[index] ?? "home-" + homeReleaseCount++);
    if (fromHome) return { text, particles: releasedMicroPlanets(position.seed) };
    return {
      text,
      ...position,
      cloud: releaseCloud(position),
      delay: index * 1.5,
      textHeight: index === 0 ? .626 : .54 + ((index - 1) % 3) * .13
    };
  });
  if (fromHome) {
    homeReleasedPlanets.push(...released.map(({ particles }) => ({ particles, started })));
    drawCurrentSky?.();
  }
  let frame;

  function revealEnding() {
    close.classList.add("is-visible");
    if (reflection && !reflection.textContent) {
      reflection.textContent = t("你不必掌控一切，一切都在宇宙中运转。");
    }
  }

  function paint(now) {
    if (!dialog.open || !dialog.isConnected || !context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const still = reduced();
    const time = (now - started) / 1000;
    if (still || time >= (fromHome ? homeReleaseBlendTime : releaseMergeTime)) revealEnding();
    if (width && height) {
      const elapsed = still ? 0 : (now - orbitStartedAt) * (fromHome ? homeOrbitSpeed : 1);
      const phase = still ? stillOrbitPhase : orbitPhase(elapsed);
      const approach = still ? 0 : universeApproach(now - (fromHome ? orbitStartedAt : started));
      const view = paintUniverse(context, width, height, .9, phase, 0, 0, approach);
      if (fromHome) view.planetTime = homePlanetTime(now, still);
      paintPlanets(context, width, height, view, .9, elapsed, fromHome);
      paintStardust(context, width, height, view, .9, phase);
      if (fromHome) {
        paintHomeReleasedPlanets(context, width, height, view, now, released);
      } else {
        const releaseTime = still ? released.at(-1).delay + releaseMergeTime : time;
        paintReleasedStars(context, width, height, released, releaseTime, view);
      }
    }
    if (!still) frame = requestAnimationFrame(paint);
  }

  const refresh = () => {
    cancelAnimationFrame(frame);
    paint(performance.now());
  };
  const observer = new ResizeObserver(refresh);
  observer.observe(canvas);
  systemMotion.addEventListener("change", refresh);
  universeStill.addEventListener("load", refresh);
  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    systemMotion.removeEventListener("change", refresh);
    universeStill.removeEventListener("load", refresh);
    releaseMusic.pause();
    if (fromHome) homeReleaseOpen = false;
    dialog.remove();
  }
  const previousDispose = disposeSky;
  disposeSky = () => {
    dispose();
    previousDispose?.();
  };
  dialog.addEventListener("close", () => {
    dispose();
    if (returnFocus.isConnected) {
      disposeSky = previousDispose;
      if (fromHome) {
        homeReleasedPlanets.length = 0;
        render();
        main.querySelector(".hero-release textarea")?.focus({ preventScroll: true });
        return;
      }
      focusSection(returnFocus);
    }
  }, { once: true });
  refresh();
}

function paintReleaseText(ctx, star, width, height, x, y, opacity, collapse) {
  const fontSize = Math.max(16, Math.min(26, width * .039));
  const lineHeight = fontSize * 1.55;
  ctx.save();
  ctx.font = fontSize + 'px "Microsoft YaHei", system-ui, sans-serif';
  if (star.layoutWidth !== width) {
    const maxWidth = Math.min(width * .72, 640);
    star.lines = [];
    for (const paragraph of star.text.split("\n")) {
      let line = "";
      for (const char of paragraph) {
        if (line && ctx.measureText(line + char).width > maxWidth) {
          star.lines.push(line);
          line = "";
        }
        line += char;
      }
      star.lines.push(line);
    }
    star.layoutWidth = width;
  }
  ctx.globalAlpha = opacity;
  ctx.fillStyle = "#f1f4ff";
  ctx.shadowColor = "#080d19";
  ctx.shadowBlur = 10;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const textBox = star.delay ? .12 : .27;
  const spacing = Math.min(lineHeight, height * textBox / star.lines.length);
  ctx.translate(x, y);
  const scale = spacing / lineHeight * (1 - collapse * .96);
  ctx.scale(scale, scale);
  star.lines.forEach((line, index) => ctx.fillText(line, 0, (index - (star.lines.length - 1) / 2) * lineHeight));
  ctx.restore();
}

function paintHomeReleasedPlanets(ctx, width, height, view, now, released = []) {
  const still = reduced();
  const [centerX, centerY] = homePlanetCenter(width, height, view);
  ctx.save();
  for (const batch of homeReleasedPlanets) {
    const age = (now - batch.started) / 1000;
    const progress = still ? 1 : Math.max(0, Math.min(1, age / homeReleaseBlendTime));
    const burstAt = .18;
    const burstX = width / 2 + (centerX - width / 2) * .55;
    const burstY = height * .45;
    if (progress < burstAt) {
      const text = released.find(star => star.particles === batch.particles);
      if (text) {
        const rise = (progress / burstAt) ** .8;
        const x = width / 2 + (burstX - width / 2) * rise;
        const y = height * .626 + (burstY - height * .626) * rise;
        paintReleaseText(ctx, text, width, height, x, y, 1 - rise * .22, rise * .57);
      }
      continue;
    }

    const burst = (progress - burstAt) / (1 - burstAt);
    const spread = 1 - (1 - burst) ** 3;
    const originX = burstX + (centerX - burstX) * burst;
    const originY = burstY + (centerY - burstY) * burst;
    const flash = (1 - burst) ** 5;
    if (flash > .02) {
      ctx.globalAlpha = flash * .6;
      glow(ctx, burstX, burstY, Math.min(width, height) * (.045 + spread * .16), "#fff8dacc", "#8ecbff00");
    }
    if (burst < 1) paintReleaseFirework(ctx, width, height, burstX, burstY, burst);
    for (const particle of batch.particles) {
      const phase = (particle.phase + view.planetTime / particle.period) % 1;
      const perspective = microPlanetPerspective(phase);
      const distance = perspective * spread;
      const x = originX + particle.x * width * distance;
      const y = originY + particle.y * height * distance;
      if (x < -15 || x > width + 15 || y < -15 || y > height + 15) continue;
      const size = particle.size * (.55 + perspective);
      const opacity = Math.min(1, phase * 10, (1 - phase) * 18);
      const trail = flash * .15;
      if (trail > .01) {
        ctx.globalAlpha = opacity * flash * .57;
        ctx.strokeStyle = particle.color;
        ctx.lineWidth = Math.min(1.4, size);
        ctx.beginPath();
        ctx.moveTo(x - (x - originX) * trail, y - (y - originY) * trail);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      ctx.globalAlpha = opacity;
      if (size > 1.1) glow(ctx, x, y, size * 3, particle.color + "70", particle.color + "00");
      dot(ctx, x, y, size, particle.color);
    }
  }
  ctx.restore();
}

function paintReleaseFirework(ctx, width, height, originX, originY, burst) {
  for (const spark of releaseFireworkSparks) {
    const age = (burst - spark.delay) / (1 - spark.delay);
    if (age <= 0) continue;
    const travel = 1 - (1 - age) ** 2.6;
    const dx = spark.x * width;
    const dy = spark.y * height;
    const x = originX + dx * travel;
    const y = originY + dy * travel;
    if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue;

    const flicker = .78 + .22 * Math.cos(age * 25 + spark.twinkle);
    const opacity = Math.min(1, age * 22) * (1 - age ** 2) * flicker;
    const trail = Math.max(0, travel - .065 * (1 - age) ** 1.5);
    ctx.globalAlpha = opacity * .58;
    ctx.strokeStyle = spark.color;
    ctx.lineWidth = spark.size * .72;
    ctx.beginPath();
    ctx.moveTo(originX + dx * trail, originY + dy * trail);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.globalAlpha = opacity;
    dot(ctx, x, y, spark.size * (1 - age * .55), spark.color);
  }
}

function paintReleasedStars(ctx, width, height, released, time, view) {
  for (const star of released) {
    const age = time - star.delay;
    if (age < 0) continue;
    const originX = width / 2;
    const originY = height * star.textHeight;
    const collapse = Math.max(0, Math.min(1, (age - 1) / (releaseBirthTime - 1)));
    const textOpacity = Math.min(1, age / .35) * (1 - collapse ** 2);
    if (textOpacity > 0) {
      paintReleaseText(ctx, star, width, height, originX, originY, textOpacity, collapse ** 2);
    }

    if (!collapse) continue;
    const progress = Math.max(0, Math.min(1, (age - releaseBirthTime) / (releaseMergeTime - releaseBirthTime)));
    const [targetX, targetY] = deepFieldPoint(view, width, height, star.x, star.y);
    const bend = Math.min(width, height) * (star.x > 0 ? -.13 : .13);
    function flightPoint(part) {
      const eased = part * part * (3 - 2 * part);
      const arc = Math.sin(eased * Math.PI);
      return [
        originX + (targetX - originX) * eased + bend * arc,
        originY + (targetY - originY) * eased - height * .13 * arc
      ];
    }

    const [x, y] = flightPoint(progress);
    paintReleaseCloud(ctx, width, height, view, star.cloud, progress, originX, originY);
    ctx.save();
    if (collapse < 1) {
      const reach = Math.min(width * .24, 145) * (1 - collapse) ** 1.5;
      ctx.globalAlpha = Math.sin(collapse * Math.PI) * .84;
      for (let i = 0; i < 18; i++) {
        const angle = i * 2.39996 + collapse * .8;
        const distance = reach * (.35 + (i % 5) * .15);
        dot(ctx, originX + Math.cos(angle) * distance, originY + Math.sin(angle) * distance * .53,
          .7 + (i % 3) * .3, "#c3d6ff");
      }
    }
    for (let i = 1; i <= 12 && progress < 1; i++) {
      const trail = progress - i * .014;
      if (trail <= 0) continue;
      const [trailX, trailY] = flightPoint(trail);
      ctx.globalAlpha = (1 - i / 13) * Math.sin(progress * Math.PI) * .75;
      dot(ctx, trailX, trailY, 1.8 - i * .09, "#afcfff");
    }
    ctx.globalAlpha = collapse;
    paintReleaseStar(ctx, x, y, 1.6 + 2.1 * (1 - progress) * collapse);
    ctx.restore();
  }
}

function paintReleaseCloud(ctx, width, height, view, cloud, progress, originX, originY) {
  if (progress <= 0) return;
  ctx.save();
  for (const star of cloud) {
    const travel = Math.min(1, (progress - star.delay) / (1 - star.delay));
    if (travel <= 0) continue;
    const eased = 1 - (1 - travel) ** 2;
    const [targetX, targetY] = deepFieldPoint(view, width, height, star.x, star.y);
    const bow = Math.sin(Math.PI * eased);
    const x = originX + (targetX - originX) * eased + star.y * width * .18 * bow;
    const y = originY + (targetY - originY) * eased - height * .1 * bow;
    ctx.globalAlpha = star.light * Math.min(1, travel * 5);
    if (star.size > 1.24) glow(ctx, x, y, star.size * 5, star.color + "63", star.color + "00");
    dot(ctx, x, y, star.size, star.color);
  }
  ctx.restore();
}

function paintReleaseStar(ctx, x, y, radius = 1.6) {
  glow(ctx, x, y, radius * 6, "#aaccffb0", "#aaccff00");
  dot(ctx, x, y, radius, "#f1f6ff");
}

function attachSky(canvas, { getReleased, intensity = 1, interactive = false, planetStream = interactive, drawScene } = {}) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const enteredAt = performance.now();
  const view = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  if (interactive) attachDeepFieldControls(canvas, target, refresh);
  let frame;
  let width;
  let height;
  let ratio;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    refresh();
  }
  function paint(timestamp) {
    if (!width || !height || (interactive && homeReleaseOpen)) return;
    const animate = !reduced();
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const ease = animate ? .11 : 1;
    view.x += (target.x - view.x) * ease;
    view.y += (target.y - view.y) * ease;
    const elapsed = animate ? (timestamp - orbitStartedAt) * (planetStream ? homeOrbitSpeed : 1) : 0;
    const phase = animate ? orbitPhase(elapsed) : stillOrbitPhase;
    const approach = animate && !getReleased ? universeApproach(timestamp - (planetStream ? orbitStartedAt : enteredAt)) : 0;
    const camera = paintUniverse(context, width, height, intensity, phase, view.x, view.y, approach);
    if (planetStream) camera.planetTime = homePlanetTime(timestamp, !animate);
    if (getReleased) paintSavedStars(context, width, height, getReleased(), camera);
    else {
      paintPlanets(context, width, height, camera, intensity, elapsed, planetStream);
      paintStardust(context, width, height, camera, intensity, phase);
      if (planetStream) paintHomeReleasedPlanets(context, width, height, camera, timestamp);
      drawScene?.(context, width, height, camera, animate ? (timestamp - enteredAt) / 1000 : Infinity);
    }
    if (animate && !canvas.parentElement.hidden) frame = requestAnimationFrame(paint);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    paint(performance.now());
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  universeStill.addEventListener("load", refresh);
  const previousDraw = drawCurrentSky;
  const previousDispose = disposeSky;
  drawCurrentSky = () => {
    previousDraw?.();
    refresh();
  };
  disposeSky = () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    universeStill.removeEventListener("load", refresh);
    previousDispose?.();
  };
}

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function attachDeepFieldControls(canvas, target, refresh) {
  let drag;
  function turn(x, y) {
    target.x = Math.max(-.29, Math.min(.29, target.x + x));
    target.y = Math.max(-.23, Math.min(.23, target.y + y));
    if (reduced()) refresh();
  }
  canvas.addEventListener("pointerdown", event => {
    if (drag || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add("is-dragging");
  });
  canvas.addEventListener("pointermove", event => {
    if (drag?.id !== event.pointerId) return;
    turn((event.clientX - drag.x) / Math.max(320, canvas.clientWidth),
      (event.clientY - drag.y) / Math.max(320, canvas.clientHeight));
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = undefined;
    canvas.classList.remove("is-dragging");
  });
  const directions = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] };
  canvas.addEventListener("keydown", event => {
    if (Object.hasOwn(directions, event.key)) {
      event.preventDefault();
      turn(...directions[event.key]);
    } else if (event.key === "Home") {
      event.preventDefault();
      target.x = target.y = 0;
      if (reduced()) refresh();
    }
  });
}

const universeStill = new Image();
universeStill.src = "euclid-deep-field.jpg";
const orbitDuration = 96000;
const homeOrbitSpeed = 2 / 3;
const orbitStartedAt = performance.now();
const stillOrbitPhase = 0;

function orbitPhase(elapsed) {
  return (elapsed % orbitDuration) / orbitDuration;
}

function universeApproach(elapsed) {
  const progress = Math.min(1, Math.max(0, elapsed / 3000));
  return 1 - (1 - progress) ** 3;
}

function homePlanetTime(timestamp, still) {
  return still ? 0 : Math.max(0, timestamp - orbitStartedAt);
}

const planetSpinFrames = 72;
const grain = Float32Array.from({ length: 65536 }, seeded(64213));
function spaceNoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const a = i & 255, b = (i + 1) & 255, c = (j & 255) << 8, d = ((j + 1) & 255) << 8;
  return (grain[c+a]*(1-u)+grain[c+b]*u)*(1-v)+(grain[d+a]*(1-u)+grain[d+b]*u)*v;
}

// Wrap longitude so the terrain stays continuous across the date line.
function terrainMap(surface, index) {
  const map = new Float32Array(256 * 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 256; x++) {
    const v = y + index * 147;
    const n = spaceNoise(x/16,v/16)*.5 + spaceNoise(x/8,v/8)*.26
      + spaceNoise(x/4,v/4)*.14 + spaceNoise(x/2,v/2)*.07 + spaceNoise(x,v)*.03;
    const turbulence = spaceNoise(x/8,v/3)*.65 + spaceNoise(x/2,v)*.35;
    const t = y + 5*n + 1.7*turbulence;
    let value = .36 + n*.84 + .3*turbulence;
    if (surface.bands) value = .89 + .15*Math.sin(t*.72) + .09*Math.sin(t*2.6)
      + .07*Math.sin(t*4.8) + .42*(turbulence-.5);
    if (surface.ice) value += .18 - .44*Math.exp(-Math.abs(n-.48)*115);
    if (surface.lava) value = .24 + n*.5 + 1.4*Math.exp(-Math.abs(n-.52)*60);
    map[y*256+x] = value;
  }
  if (surface.craters) {
    const random = seeded(84+index);
    for (let i=0; i<155; i++) {
      const cx = random()*256, cy = random()*128, r = 1 + random()**4*8;
      const rx = r / Math.max(.32,Math.sin(cy*Math.PI/128));
      for (let y=Math.max(0,Math.floor(cy-r*1.3)); y<Math.min(128,cy+r*1.3); y++)
        for (let x=Math.floor(cx-rx*1.3); x<cx+rx*1.3; x++) {
          const d = Math.hypot((x-cx)/rx,(y-cy)/r);
          if (d<1.3) map[y*256+(x&255)] *= .62 + .38*Math.min(1,d*d) + .34*Math.exp(-((d-1)**2)*55);
        }
    }
  }
  return map;
}
function prepareSurface(surface, index) {
  const map = terrainMap(surface, index);
  const atmosphere = surface.lava ? .08 : surface.craters ? .16 : surface.bands ? .66 : .45;
  const clouds = atmosphere > .4 ? new Uint8Array(map.length) : null;
  const relief = new Int8Array(map.length * 2);
  // Cache local slopes and wind-sheared cloud cover in longitude/latitude space.
  for (let y=0; y<128; y++) for (let x=0; x<256; x++) {
    const row=y*256, i=row+x;
    const strength=surface.bands ? 14 : surface.lava ? 12 : 54;
    relief[2*i]=(map[row+((x+1)&255)]-map[row+((x+255)&255)])*strength;
    relief[2*i+1]=(map[y<127 ? i+256 : i]-map[y>0 ? i-256 : i])*strength;
    if (clouds) {
      const v=y+index*137;
      const warp=spaceNoise(x/16,v/9)*8;
      const u=x+6*Math.sin(v*.24+warp*.45);
      const density=.54*spaceNoise(u/32,(v+warp)/10)
        + .31*spaceNoise(u/8,v/4) + .15*spaceNoise(u/2,v);
      clouds[i]=smoothFade((density-.51)/.28)*(surface.bands ? 86 : 142);
    }
  }
  return { ...surface, map, atmosphere, clouds, relief };
}

const planetSurfaces = [
  { color: [213, 159, 105], bands: true },
  { color: [74, 149, 230], bands: true },
  { color: [205, 101, 73] },
  { color: [127, 178, 159] },
  { color: [165, 151, 192] },
  { color: [92, 218, 226], bands: true },
  { color: [220, 204, 173] },
  { color: [193, 123, 203], bands: true },
  { color: [167, 214, 244], bands: true },
  { color: [251, 123, 67], lava: true },
  { color: [169, 157, 144], craters: true },
  { color: [235, 196, 125], bands: true },
  { color: [214, 236, 250], ice: true, craters: true },
  { color: [148, 214, 120], bands: true },
  { color: [196, 62, 74], lava: true },
  { color: [112, 104, 118], craters: true },
  { color: [246, 168, 188], bands: true },
  { color: [96, 196, 182], ice: true },
  { color: [226, 178, 98], craters: true },
  { color: [150, 132, 236], ice: true, bands: true },
  { color: [255, 214, 150], lava: true },
  { color: [88, 120, 210] }
].map(prepareSurface);

const planets = (() => {
  const random = seeded(743);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const count = 120;
  return Array.from({ length: count }, (_, index) => {
    const orbit = .12 + .36 * Math.sqrt((index + .5) / count);
    return {
      textures: planetSurfaces[index % planetSurfaces.length],
      angle: index * goldenAngle,
      spinPhase: ((index * goldenAngle) % (2 * Math.PI)) / (2 * Math.PI),
      spinPeriod: 6300 + (index % 17) * 370,
      orbit,
      period: 52000 + orbit * 158000 + random() * 27000,
      size: .0033 + random() ** 2.4 * .0139,
      tilt: (random() - .5) * .9,
      rings: index % 13 === 0
    };
  });
})();

const extraTinyPlanets = 258;
const mediumSmallPlanets = Array.from({ length: 22 }, (_, i) => ({
  orbit: .24 + ((i * 9) % 22) * .023,
  angle: .72 + i * Math.PI * (3 - Math.sqrt(5)),
  size: .012 + ((i * 7) % 22) * .001,
  surface: (i * 13 + 3) % planetSurfaces.length,
  distance: 1.08 + ((i * 5) % 22) * .016,
  rings: i % 4 === 1,
  tilt: .83 * Math.sin(i * 1.74)
}));
const smallPlanetStream = (() => {
  const random = seeded(97423);
  return [
    { count: 220, min: .0018, max: .004, limit: .006 },
    { count: 110, min: .004, max: .011, limit: .015 },
    { count: 22, min: .012, max: .021, limit: .027 }
  ].flatMap(({ count, min, max, limit }) => Array.from({ length: count }, (_, i) => ({
    orbit: .18 + .63 * Math.sqrt(random()),
    angle: random() * Math.PI * 2,
    size: min + random() * (max - min),
    radiusLimit: limit,
    surface: (i * 13 + 5) % planetSurfaces.length,
    distance: 1.12 + random() * .42,
    rings: random() < .13,
    tilt: (random() - .5) * 1.5
  })));
})();
const homePlanets = [
  { orbit: .12, size: .010, angle: 4.35, surface: 6, distance: 1.35 },
  { orbit: .16, size: .019, angle: 3.55, surface: 2, distance: 1.20 },
  { orbit: .19, size: .019, angle: .92, surface: 5, distance: 1.41 },
  { orbit: .22, size: .015, angle: 5.48, surface: 4, distance: 1.26 },
  { orbit: .25, size: .029, angle: 1.90, surface: 1, distance: 1.18 },
  { orbit: .29, size: .020, angle: 2.64, surface: 6, distance: 1.47 },
  { orbit: .34, size: .023, angle: 5.75, surface: 3, distance: 1.25 },
  { orbit: .37, size: .030, angle: 4.22, surface: 7, distance: 1.12, rings: true },
  { orbit: .40, size: .021, angle: .77, surface: 2, distance: 1.09 },
  { orbit: .45, size: .044, angle: .18, surface: 0, distance: .98, rings: true },
  { orbit: .56, size: .039, angle: 3.46, surface: 5, distance: 1.04, rings: true },
  { orbit: .69, size: .024, angle: 2.31, surface: 4, distance: 1.14 },
  { orbit: .21, size: .032, angle: 3.22, surface: 9, distance: 1.29 },
  { orbit: .30, size: .016, angle: 4.64, surface: 10, distance: 1.41 },
  { orbit: .33, size: .047, angle: 2.96, surface: 8, distance: 1.01, rings: true },
  { orbit: .42, size: .023, angle: 5.23, surface: 9, distance: 1.15 },
  { orbit: .47, size: .055, angle: 6.03, surface: 11, distance: 1.09 },
  { orbit: .52, size: .017, angle: 1.41, surface: 10, distance: 1.38 },
  { orbit: .61, size: .025, angle: 4.11, surface: 5, distance: 1.26 },
  { orbit: .73, size: .035, angle: 2.72, surface: 7, distance: 1.11, rings: true },
  { orbit: .26, size: .014, angle: 5.99, surface: 6, distance: 1.44 },
  { orbit: .39, size: .026, angle: 3.80, surface: 8, distance: 1.21 },
  { orbit: .58, size: .018, angle: .12, surface: 10, distance: 1.36 },
  { orbit: .64, size: .051, angle: 5.62, surface: 0, distance: 1.07, rings: true },
  { orbit: .19, size: .012, angle: 2.39, surface: 3, distance: 1.43 },
  { orbit: .43, size: .019, angle: 1.61, surface: 4, distance: 1.33 },
  { orbit: .55, size: .026, angle: 3.05, surface: 9, distance: 1.22 },
  { orbit: .66, size: .037, angle: .48, surface: 8, distance: 1.16, rings: true },
  { orbit: .71, size: .021, angle: 4.82, surface: 2, distance: 1.35 },
  { orbit: .76, size: .041, angle: 3.67, surface: 11, distance: 1.05, rings: true },
  { orbit: .43, size: .059, angle: .41, surface: 7, distance: 1.07, rings: true },
  { orbit: .49, size: .054, angle: 3.31, surface: 1, distance: 1.16 },
  { orbit: .46, size: .057, angle: 4.88, surface: 9, distance: 1.12 },
  { orbit: .50, size: .061, angle: 2.19, surface: 8, distance: 1.22, rings: true },
  ...(() => {
    const random = seeded(51827);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    return Array.from({ length: 136 + extraTinyPlanets }, (_, index) => ({
      orbit: .08 + .74 * Math.sqrt(random()),
      size: index < 306
        ? .0012 + random() ** 2.8 * (index < 136 ? .007 : .0025)
        : .0016 + random() ** 1.5 * .0024,
      angle: index * goldenAngle + random() * .6,
      // Distribute the new arrivals evenly across all 22 surface types.
      surface: index < 306 ? Math.floor(random() * planetSurfaces.length)
        : (index * 13) % planetSurfaces.length,
      distance: 1.12 + random() * .42,
      rings: random() < (index < 306 ? .08 : .16)
    }));
  })(),
  ...mediumSmallPlanets,
  ...smallPlanetStream
].map(({ surface, ...planet }, index, entries) => {
  const originalCount = entries.length - extraTinyPlanets - mediumSmallPlanets.length - smallPlanetStream.length;
  return {
    ...planet,
    textures: planetSurfaces[surface],
    tilt: planet.tilt ?? Math.sin(index * 2.4) * .48,
    spinPhase: (index * .618) % 1,
    spinPeriod: 6300 + index * 610,
    // Keep the original stream in phase and distribute the extra tiny planets independently.
    arrivalPhase: index < originalCount
      ? ((index * 7) % originalCount + .5) / originalCount
      : (index * .618033989) % 1,
    travelTime: 2.4 * (11000 + index * 613 % 6700)
  };
});

const microPlanetColors = ["#eff5ff", "#d0dfff", "#83ccff", "#65e7e9", "#d9b5ff", "#ffa5c7", "#ffbb64", "#fff0a2", "#b8ffcf", "#ff9a86", "#a99bff", "#9ff3ff"];

const releaseFireworkSparks = (() => {
  const random = seeded(34019);
  return Array.from({ length: 480 }, (_, index) => {
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const reach = .10 + .81 * Math.sqrt(random());
    return {
      x: Math.cos(angle) * reach,
      y: Math.sin(angle) * reach,
      delay: random() ** 2 * .16,
      size: .58 + random() ** 2 * 1.65,
      twinkle: random() * 2 * Math.PI,
      color: microPlanetColors[(index + Math.floor(angle / 12)) % microPlanetColors.length]
    };
  });
})();

const homeMicroPlanets = (() => {
  const random = seeded(24691);
  return Array.from({ length: 21600 }, () => ({
    x: (random() - .5) * 2,
    y: (random() - .5) * 2,
    phase: random(),
    period: 4200 + random() * 6200,
    size: .43 + random() ** 3 * 1.04,
    color: microPlanetColors[Math.floor(random() ** 1.4 * microPlanetColors.length)]
  }));
})();

function releasedMicroPlanets(seed) {
  const random = seeded(seed);
  return Array.from({ length: 36 }, (_, index) => {
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const distance = .17 + .63 * Math.sqrt(random());
    return {
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      phase: random(),
      period: 4200 + random() * 6200,
      size: .62 + random() ** 2 * 1.05,
      color: microPlanetColors[index % microPlanetColors.length]
    };
  });
}

function microPlanetPerspective(progress) {
  return .48 / (1.52 - progress * 1.43);
}

const preparationGifts = [
  { time: .85, y: -66, direction: -1, color: "#b397ff", seed: 5731, shape: "M-17 -5 Q-10 -13 0 -7 Q10 -13 17 -5 L14 5 Q9 12 0 5 Q-9 12 -14 5Z" },
  { time: 2.65, y: -94, direction: 1, color: "#f7c96f", seed: 7193, shape: "M-13 5 Q0 8 13 5 L16 -9 L8 -4 L0 -15 L-8 -4 L-16 -9Z" },
  { time: 4.50, y: -37, direction: -1, color: "#748b63", seed: 9641, shape: "M-8 -16 Q-19 -15 -22 -5 L-20 7 L-14 4 L-17 12 Q-8 16 0 13 Q8 16 17 12 L14 4 L20 7 L22 -5 Q19 -15 8 -16 L0 -8Z" }
].map(gift => ({ ...gift, path: new Path2D(gift.shape), stars: releasedMicroPlanets(gift.seed) }));

const preparationRobe = [
  ["#c88a60", "M-6 -54 L6 -54 L7 -50 Q14 -49 15 -44 L10 -37 L-10 -37 L-15 -44 Q-14 -49 -7 -50Z"],
  ["#a95035", "M-11 -51 Q-4 -46 14 -42 Q10 -33 14 -19 Q1 -15 -15 -19 Q-11 -26 -15 -41 Q-16 -46 -11 -51Z"],
  ["#e2a85c", "M-11 -51 Q-3 -45 14 -42 L12 -38 Q-4 -40 -15 -46 Q-14 -49 -11 -51Z"],
  ["#cd793d", "M-14 -43 Q-5 -37 11 -35 Q9 -28 12 -23 Q0 -26 -9 -19 L-13 -19 Q-10 -29 -14 -43Z"],
  ["#f0ba70", "M-11 -40 Q-3 -35 7 -34 Q-4 -34 -10 -37Z M-10 -22 Q-2 -26 9 -24 Q-2 -24 -8 -20Z"]
].map(([color, shape]) => [color, new Path2D(shape)]);

const preparationHair = [
  ["#2f2228", "M-17 -69 Q-22 -79 -17 -87 Q-12 -94 -6 -94 Q-8 -103 0 -105 Q8 -107 9 -96 Q18 -93 20 -84 Q22 -76 17 -69 L14 -75 Q15 -81 10 -84 Q3 -80 -2 -82 Q-8 -83 -11 -81 Q-15 -79 -15 -72Z"],
  ["#563a37", "M-16 -81 Q-12 -91 -3 -92 Q4 -93 8 -98 Q7 -91 1 -89 Q-7 -89 -16 -81Z M3 -88 Q12 -92 17 -83 Q12 -87 3 -88Z"],
  ["#866049", "M-4 -98 Q-4 -102 1 -103 Q-1 -101 -1 -98Z M-12 -86 Q-7 -90 0 -90 Q-6 -88 -12 -86Z"]
].map(([color, shape]) => [color, new Path2D(shape)]);

function preparationGiftPose(gift, age) {
  const lift = Math.max(0, Math.min(1, age / .48));
  const flight = Math.max(0, Math.min(1, (age - .48) / .64));
  return {
    x: gift.direction * (26 * lift + 77 * flight),
    y: gift.y - lift * 9 - Math.sin(flight * Math.PI * .79) * 41,
    turn: gift.direction * (.22 * lift + .86 * flight)
  };
}

function paintPreparationGift(ctx, gift, pose) {
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.turn);
  ctx.fillStyle = gift.color;
  ctx.strokeStyle = "#fff1c3";
  ctx.lineWidth = 1.4;
  ctx.fill(gift.path);
  ctx.stroke(gift.path);
  if (gift === preparationGifts[0]) {
    dot(ctx, -7, -2, 3, "#282340");
    dot(ctx, 7, -2, 3, "#282340");
  } else if (gift === preparationGifts[1]) {
    dot(ctx, 0, -4, 3.2, "#a574cd");
    dot(ctx, -.8, -5, 1.1, "#fff9e9");
    dot(ctx, -10, -1, 1.45, "#fff1b7");
    dot(ctx, 10, -1, 1.45, "#fff1b7");
  } else {
    for (const [x, y] of [[-10, -6], [9, -3], [-6, 7]]) {
      for (let petal = 0; petal < 5; petal++) {
        const angle = petal * Math.PI * .4;
        dot(ctx, x + Math.cos(angle) * 1.7, y + Math.sin(angle) * 1.7, 1, "#f5bfae");
      }
      dot(ctx, x, y, .9, "#ffe3a3");
    }
    dot(ctx, 0, -5, 1.8, "#ffe2a0");
    dot(ctx, 0, 4, 1, "#fff1d1");
  }
  ctx.restore();
}

const preparationRideDuration = 14;

function preparationRidePhase(time) {
  return Math.max(0, (time + preparationRideDuration * .08) / preparationRideDuration);
}

function preparationRiderPosition(width, height, streamX, streamY, time) {
  const phase = Math.min(1, preparationRidePhase(time));
  const perspective = planetStreamDepth(planetStreamDistance(phase, 1.18), -.12);
  const baseScale = Math.max(.68, Math.min(1.18, width / 510, height / 470));
  return {
    x: streamX + Math.min(width * .84, height * 1.65) * .101 * perspective,
    y: streamY - Math.min(width, height) * .049 * perspective,
    scale: baseScale * (.18 + perspective * .54)
  };
}

function paintPreparationRide(ctx) {
  const radius = 28;
  glow(ctx, 0, 0, 60, "#66d9efa0", "#7991ff00");

  function ring(start, end) {
    for (const [distance, color, weight] of [[1.38, "#8bd4f26c", 2.5], [1.55, "#aef8f5bd", 1.5], [1.73, "#b7a8ff78", 3], [1.88, "#e9c8ff92", .8]]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, radius * distance, radius * distance * .33, -.25, start, end);
      ctx.lineWidth = weight;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
  }

  ring(Math.PI, 2 * Math.PI);
  ctx.drawImage(makePlanetTexture(planetSurfaces[8], 0), -radius, -radius, radius * 2, radius * 2);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, 2 * Math.PI);
  ctx.clip();
  const clouds = ctx.createLinearGradient(-17, -23, 15, 24);
  clouds.addColorStop(0, "#99fff097");
  clouds.addColorStop(.42, "#4dabe64a");
  clouds.addColorStop(.70, "#805ad079");
  clouds.addColorStop(1, "#1a123790");
  ctx.fillStyle = clouds;
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
  ctx.rotate(-.25);
  ctx.lineCap = "round";
  for (const [y, edge, color, thickness] of [[-15, 23, "#cbffef85", 2.8], [-7, 30, "#8af8ed67", 2], [0, 30, "#cdb8ff70", 3.2], [9, 28, "#eaadff75", 1.4], [15, 25, "#8571db80", 2.5]]) {
    ctx.beginPath();
    ctx.moveTo(-edge, y);
    ctx.bezierCurveTo(-10, y + 8, 13, y + 4, edge, y - 4);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, radius - .5, Math.PI * .99, Math.PI * 1.67);
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = "#d0ffffd0";
  ctx.stroke();
  ring(0, Math.PI);
}

function preparationEase(progress) {
  const amount = Math.max(0, Math.min(1, progress));
  return amount ** 2 * (3 - 2 * amount);
}

function paintPreparationRiderLegs(ctx, time) {
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const swing = Math.sin(time * 2.4 + (side > 0 ? 1.7 : 0));
    const kick = Math.max(0, swing);
    const footX = side * 6.8 + swing * 1.6;
    const footY = -9 - kick * 4.5;
    ctx.strokeStyle = "#c88a60";
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(side * 5, -24);
    ctx.lineTo(side * 6.5, -18);
    ctx.lineTo(footX, footY);
    ctx.stroke();
    ctx.save();
    ctx.translate(footX, footY + 1.5);
    ctx.rotate(side * .32 - kick * side * .3);
    ctx.fillStyle = "#e9ad79";
    ctx.beginPath();
    ctx.ellipse(side * 1.2, 0, 4.4, 2.8, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();
  }
}

function paintPreparationRiderFace(ctx, headLift, tilt, gaze, blink, smile) {
  ctx.save();
  ctx.translate(0, -68 + headLift);
  ctx.rotate(tilt);
  ctx.translate(0, 68);
  ctx.fillStyle = "#ce8b64";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 16, -67, 3.2, 6.4, side * .16, 0, 2 * Math.PI);
    ctx.fill();
  }
  const skin = ctx.createRadialGradient(-6, -72, 1, 0, -68, 22);
  skin.addColorStop(0, "#f6cf9b");
  skin.addColorStop(1, "#c98960");
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -68, 16, 18, 0, 0, 2 * Math.PI);
  ctx.fill();
  for (const [color, path] of preparationHair) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const eyeX = side * 6.8 + gaze;
    ctx.strokeStyle = "#795047";
    ctx.lineWidth = .9;
    ctx.beginPath();
    ctx.moveTo(eyeX - 2.2, -72.4);
    ctx.quadraticCurveTo(eyeX, -74, eyeX + 2.2, -72.6);
    ctx.stroke();
    ctx.strokeStyle = ctx.fillStyle = "#39282b";
    ctx.beginPath();
    if (blink > .86) {
      ctx.moveTo(eyeX - 2.3, -67);
      ctx.quadraticCurveTo(eyeX, -65.7, eyeX + 2.3, -67);
      ctx.stroke();
    } else {
      ctx.ellipse(eyeX, -67, 2, 1.65 * (1 - blink), 0, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  ctx.beginPath();
  ctx.moveTo(-3, -60);
  ctx.quadraticCurveTo(0, -59 + smile, 3, -60);
  ctx.strokeStyle = "#8e4d44";
  ctx.lineWidth = 1.15;
  ctx.stroke();
  ctx.restore();
}

function paintPreparationSiddhartha(ctx, width, height, view, time) {
  const [streamX, streamY] = homePlanetCenter(width, height, view);
  const still = time === Infinity;
  const repeating = !still && preparationRidePhase(time) >= 1;
  const sceneTime = still ? preparationRideDuration * .78 : repeating
    ? (time + preparationRideDuration * .08) % preparationRideDuration - preparationRideDuration * .08
    : time;
  const phase = preparationRidePhase(sceneTime);
  const { x, y, scale } = preparationRiderPosition(width, height, streamX, streamY, sceneTime);
  ctx.save();
  ctx.globalAlpha = Math.min(1, phase / .18, (1 - phase) / .14);
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  paintPreparationRide(ctx);

  const motionTime = still ? 0 : time;
  const lean = Math.sin(motionTime * .9) * .035 - .03;
  paintPreparationRiderLegs(ctx, motionTime);
  ctx.translate(0, -26);
  ctx.rotate(lean);
  ctx.translate(0, 26);
  for (const [color, path] of preparationRobe) {
    ctx.fillStyle = color;
    ctx.fill(path);
  }

  const reaching = preparationGifts.find(gift => sceneTime >= gift.time - .30 && sceneTime < gift.time + .94);
  const actionAge = reaching ? sceneTime - reaching.time : 0;
  const attention = reaching ? preparationEase((actionAge + .30) / .22) * (1 - preparationEase((actionAge - .63) / .31)) : 0;
  const breath = Math.sin(motionTime * 2.05);
  const headLift = breath * 1.3 - attention * 1.8;
  const tilt = Math.sin(motionTime * 1.12) * .035 + attention * (reaching?.direction ?? 0) * .11;
  const gaze = Math.sin(motionTime * .79) * .65 + attention * (reaching?.direction ?? 0) * 1.5;
  const blinkClock = motionTime % 4.9;
  const blink = Math.max(0, 1 - Math.abs(blinkClock - 1.18) / .105, 1 - Math.abs(blinkClock - 4.22) / .09);
  paintPreparationRiderFace(ctx, headLift, tilt, gaze, blink, .45 + attention * .55);

  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const restX = side * 16;
    const restY = -24;
    const coatGrip = reaching === preparationGifts[2] ? 1 - preparationEase((actionAge - .36) / .22) : 0;
    const moving = reaching && (reaching.direction === side || coatGrip > 0);
    const pose = moving && preparationGiftPose(reaching, Math.min(actionAge, .67));
    const reach = moving ? attention * (reaching.direction === side ? 1 : coatGrip) : 0;
    const gripX = pose ? pose.x + (side * 13 - pose.x * .48) * coatGrip : restX;
    const gripY = pose ? pose.y + (reaching === preparationGifts[2] ? -5 : headLift) : restY;
    const handX = restX + (gripX - restX) * reach;
    const handY = restY + (gripY - restY) * reach;
    ctx.beginPath();
    ctx.moveTo(side * 11, -47 + breath * .55);
    const elbowX = side * (18 + 6 * reach);
    ctx.quadraticCurveTo(elbowX, -36 - 18 * reach, handX, handY);
    ctx.strokeStyle = "#d79a6f";
    ctx.lineWidth = 4.6;
    ctx.stroke();
    dot(ctx, handX, handY, 2.7, "#edb484");
  }

  for (let index = preparationGifts.length - 1; index >= 0; index--) {
    const gift = preparationGifts[index];
    const age = sceneTime - gift.time;
    if (age < 1.12) {
      const pose = preparationGiftPose(gift, age);
      if (index < 2) {
        const worn = 1 - preparationEase(age / .48);
        pose.y += headLift * worn;
        pose.turn += tilt * worn;
      }
      paintPreparationGift(ctx, gift, pose);
    }
  }
  ctx.restore();

  ctx.save();
  for (const gift of preparationGifts) {
    const age = sceneTime - gift.time - 1.12;
    if (age < 0 && !repeating) continue;
    const pose = preparationGiftPose(gift, 1.12);
    const blend = age < 0 ? 1 : Math.min(1, age / 1.45);
    const spread = 1 - (1 - blend) ** 3;
    const releasedFrom = preparationRiderPosition(width, height, streamX, streamY, gift.time + 1.12);
    const burstX = releasedFrom.x + pose.x * releasedFrom.scale;
    const burstY = releasedFrom.y + pose.y * releasedFrom.scale;
    if (blend < .5) {
      ctx.globalAlpha = (1 - blend * 2) ** 2;
      glow(ctx, burstX, burstY, 12 + spread * 25, gift.color + "df", gift.color + "00");
    }
    for (const star of gift.stars) {
      const phase = (star.phase + view.planetTime / star.period) % 1;
      const perspective = microPlanetPerspective(phase);
      const targetX = streamX + star.x * width * perspective;
      const targetY = streamY + star.y * height * perspective;
      const flare = Math.sin(Math.PI * blend) * 49 * releasedFrom.scale;
      const sx = burstX + (targetX - burstX) * spread + star.x * flare;
      const sy = burstY + (targetY - burstY) * spread + star.y * flare;
      const size = star.size * (.68 + perspective);
      const streamOpacity = Math.min(1, phase * 10, (1 - phase) * 18);
      if (repeating && blend < 1) {
        ctx.globalAlpha = streamOpacity * (1 - blend);
        dot(ctx, targetX, targetY, size, star.color);
      }
      if (sx < -10 || sx > width + 10 || sy < -10 || sy > height + 10) continue;
      ctx.globalAlpha = repeating ? blend * (1 - blend * (1 - streamOpacity)) : 1 - blend * (1 - streamOpacity);
      dot(ctx, sx, sy, size, star.color);
    }
  }
  ctx.restore();
}

function paintHomeMicroPlanets(ctx, width, height, centerX, centerY, time, intensity) {
  const span = Math.min(width, height);
  ctx.save();
  for (const particle of homeMicroPlanets) {
    const progress = (particle.phase + time / particle.period) % 1;
    const perspective = microPlanetPerspective(progress);
    const dx = particle.x * width * perspective;
    const dy = particle.y * height * perspective;
    const x = centerX + dx;
    const y = centerY + dy;
    if (x < -12 || x > width + 12 || y < -12 || y > height + 12) continue;

    const radius = particle.size * (.36 + perspective * .48) * Math.min(1, span / 560 + .18);
    const opacity = intensity * .65 * Math.min(1, progress * 11, (1 - progress) * 20)
      * Math.min(.95, .23 + perspective * .36 + particle.size * .13);
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = opacity;
    if (radius < 1.05) {
      ctx.fillRect(x - radius / 2, y - radius / 2, radius, radius);
      continue;
    }

    const angle = Math.atan2(dy, dx);
    const length = radius * (1 + Math.min(1.45, perspective * .42));
    ctx.globalAlpha = opacity * .18;
    ctx.beginPath();
    ctx.ellipse(x, y, length * 1.7, radius * 1.55, angle, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(x, y, length, radius * .69, angle, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}

function homePlanetCenter(width, height, view) {
  return [
    width / 2 + (view.centerX - width / 2) * .88,
    height * .34 + (view.centerY - height / 2) * .88
  ];
}

function planetStreamDistance(phase, distance) {
  return 2.85 - phase * (3.01 - distance * .24);
}

function planetStreamDepth(distance, forward) {
  return 1 / Math.max(.16, distance - forward * .52);
}

function smoothFade(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

function projectStreamBody(planet, phase, centerX, centerY, width, height, span, orbitWidth) {
  const horizontal = Math.cos(planet.angle) * planet.orbit;
  const forward = Math.sin(planet.angle) * planet.orbit;
  const dx = orbitWidth * horizontal;
  const dy = span * (forward * .35 - horizontal * .065);
  const roomX = Math.max(1, dx < 0 ? centerX : width - centerX);
  const roomY = Math.max(1, dy < 0 ? centerY : height - centerY);
  const inverseDepth = planetStreamDistance(phase, planet.distance) - forward * .52;
  // Match perspective velocity at the transition, then ease close passes.
  const near = .85;
  const depth = inverseDepth >= near ? 1 / inverseDepth
    : (1 + Math.tanh((near - inverseDepth) / near)) / near;
  const scale = planet.size * depth ** 1.42;
  const limit = planet.radiusLimit ?? .155;
  const radius = span * limit * Math.tanh(scale / limit);
  const edge = depth * Math.max(Math.abs(dx) / roomX, Math.abs(dy) / roomY);
  // Only opacity changes at the boundary. The center crosses it at half brightness.
  const opacity = smoothFade(phase / .18) * smoothFade((1 - phase) / .075)
    * smoothFade((1.14 - edge) / .28);
  return { planet, depth, x: centerX + dx * depth, y: centerY + dy * depth, radius, opacity };
}

function projectHomePlanets(ctx, width, height, view, intensity) {
  const [centerX, centerY] = homePlanetCenter(width, height, view);
  paintHomeMicroPlanets(ctx, width, height, centerX, centerY, view.planetTime * .48, intensity);
  const span = Math.min(width, height);
  const orbitWidth = Math.min(width * .84, height * 1.65);
  const project = (orbit, angle, distance) => {
    const horizontal = Math.cos(angle) * orbit;
    const forward = Math.sin(angle) * orbit;
    const depth = planetStreamDepth(distance, forward);
    return {
      depth,
      x: centerX + orbitWidth * depth * horizontal,
      y: centerY + span * depth * (forward * .35 - horizontal * .065)
    };
  };

  ctx.save();
  ctx.lineWidth = 1.15;
  const tracks = Array.from({ length: 7 }, (_, index) => {
    const phase = (view.planetTime / 20160 + index / 7) % 1;
    return {
      orbit: .06 + phase * .72,
      distance: 1.08,
      opacity: Math.min(1, phase / .14, (1 - phase) / .24)
    };
  });
  for (const { orbit, distance, opacity = 1 } of tracks) {
    ctx.globalAlpha = intensity * .085 * opacity;
    for (let side = 0; side < 2; side++) {
      ctx.beginPath();
      ctx.strokeStyle = side === 0 ? "#a9cbff48" : "#a9cbff26";
      for (let step = 0; step <= 48; step++) {
        const { x, y } = project(orbit, (side + step / 48) * Math.PI, distance);
        if (step === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  ctx.globalAlpha = intensity;
  glow(ctx, centerX, centerY, span * .13, "#8ecbff83", "#519aff00");
  glow(ctx, centerX, centerY, span * .028, "#ffffff", "#8bcfff00");
  ctx.restore();

  return homePlanets.map(planet => {
    const phase = (planet.arrivalPhase + view.planetTime / planet.travelTime) % 1;
    return projectStreamBody(planet, phase, centerX, centerY, width, height, span, orbitWidth);
  });
}

const sphereGrids = new Map();
function sphereGrid(size) {
  if (sphereGrids.has(size)) return sphereGrids.get(size);
  const grid = [];
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x=(2*i+1)/size-1, y=(2*j+1)/size-1, d=x*x+y*y;
    if (d>=1) continue;
    const z=Math.sqrt(1-d);
    grid.push({x,y,z,offset:4*(j*size+i),u:Math.round(Math.atan2(x,z)*128/Math.PI),
      v:Math.floor(64+Math.asin(y)*128/Math.PI)*256,edge:Math.min(255,(1-d)*size*70)});
  }
  sphereGrids.set(size,grid);
  return grid;
}

// Reuse a single raster per body and resolution, independent of animation length.
function makePlanetTexture(surface, frame, angle=-2.4, size=96, body=surface) {
  const direction = Math.round(angle*48);
  let raster = body.raster;
  if (!raster || raster.size!==size) {
    const canvas=element("canvas");
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext("2d");
    raster=body.raster={canvas,ctx,size,image:ctx.createImageData(size,size)};
  }
  if (raster.frame===frame && raster.direction===direction) return raster.canvas;
  raster.frame=frame;
  raster.direction=direction;
  const lx=.89*Math.cos(direction/48), ly=.89*Math.sin(direction/48);
  const shift=Math.round(frame*256/planetSpinFrames);
  const {color,map,ice,lava,clouds,relief,atmosphere}=surface;
  const data=raster.image.data;
  for (const {x,y,z,u,v,offset,edge} of sphereGrid(size)) {
    const i=v+((u+shift)&255);
    const h=map[i];
    const cover=clouds ? clouds[i]/255 : 0;
    const facing=x*lx+y*ly;
    const incidence=facing+.455*z;
    const slope=(relief[i*2]*lx+relief[i*2+1]*ly)/128;
    const diffuse=Math.max(0,incidence-slope*z*Math.min(1,Math.max(0,incidence*6)));
    const light=.06+.99*Math.sqrt(diffuse)*(.64+.36*diffuse);
    const rim=(1-z)**3*Math.max(0,facing)*(.14+atmosphere);
    const cap=ice ? Math.min(1,Math.max(0,(Math.abs(y)+.21*h-.86)*6)) : 0;
    const emission=lava ? Math.max(0,h-.84)*.7 : 0;
    for(let c=0;c<3;c++){
      const tone=color[c]+(246-color[c])*cap;
      const albedo=tone*h*(1-cover)+(230+7*c)*cover;
      data[offset+c]=albedo*light+tone*emission+rim*(150+50*c)+c*3;
    }
    data[offset+3]=edge;
  }
  raster.ctx.putImageData(raster.image,0,0);
  return raster.canvas;
}
function paintPlanets(ctx, width, height, view, intensity, elapsed, fromHome = false) {
  const span = Math.min(width, height);
  const parallaxX = (view.centerX - width / 2) * 1.22;
  const parallaxY = (view.centerY - height / 2) * 1.22;
  const projected = fromHome ? projectHomePlanets(ctx, width, height, view, intensity) : planets.map(planet => {
    const angle = planet.angle + (elapsed % planet.period) / planet.period * Math.PI * 2;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    const depth = (1 + y * .27) * (1 + view.approach * .12);
    return {
      planet, depth,
      x: width / 2 + (width * planet.orbit * x + parallaxX) * depth,
      y: height * .43 + (height * planet.orbit * y * .75 + parallaxY) * depth,
      radius: span * planet.size * depth
    };
  });
  const [sunX,sunY] = fromHome ? homePlanetCenter(width,height,view) : [width/2+parallaxX,height*.43+parallaxY];
  projected.sort((a, b) => a.depth - b.depth);

  ctx.save();
  for (const { planet, depth, x, y, radius, opacity = 1 } of projected) {
    if (opacity <= 0) continue;
    const extent = radius * (planet.rings ? 2.1 : 1.35);
    if (x + extent < 0 || x - extent > width || y + extent < 0 || y - extent > height) continue;
    const alpha = intensity * opacity * Math.min(1, .39 + depth * .58);
    const lightAngle = Math.atan2(sunY-y,sunX-x);
    if (radius > 3) {
      ctx.globalAlpha = alpha * planet.textures.atmosphere * smoothFade((radius - 3) / 3);
      glow(ctx, x+radius*.24*Math.cos(lightAngle), y+radius*.24*Math.sin(lightAngle),
        radius*1.04, "#c4deff99", "#aecbff00");
    }
    const tilt = planet.tilt;
    const detail = smoothFade((radius - 1.5) / 1.5);
    if (detail < 1) {
      ctx.globalAlpha = alpha * (1 - detail);
      dot(ctx,x,y,radius,"rgb("+planet.textures.color.join(",")+")");
      if (!detail) continue;
    }
    ctx.globalAlpha = alpha * detail;
    if (planet.rings) paintPlanetRings(ctx, x, y, radius, tilt, Math.PI, 2 * Math.PI, lightAngle);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    const turns = (elapsed / (planet.spinPeriod * 1.45)) % 1;
    const spin = (1 + planet.spinPhase + turns) % 1;
    const texture = makePlanetTexture(planet.textures, Math.floor(spin*planetSpinFrames), lightAngle-tilt, radius<10?24:radius<36?72:160, planet);
    ctx.drawImage(texture, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
    if (planet.rings) paintPlanetRings(ctx, x, y, radius, tilt, 0, Math.PI, lightAngle);
  }
  ctx.restore();
}

function paintPlanetRings(ctx, x, y, radius, tilt, start, end, lightAngle) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  ctx.scale(radius,radius*.31);
  const dx=Math.cos(lightAngle-tilt), dy=Math.sin(lightAngle-tilt);
  const shadow=ctx.createLinearGradient(-dx*2,-dy*2,dx*2,dy*2);
  shadow.addColorStop(0,"#241c32");
  shadow.addColorStop(.24,"#645570");
  shadow.addColorStop(.42,"#c5b7a7");
  shadow.addColorStop(1,"#fff1cd");
  const alpha=ctx.globalAlpha;
  if (!start) {
    ctx.beginPath();
    ctx.arc(0,.15,1.52,0,Math.PI);
    ctx.strokeStyle="#100e2259";
    ctx.lineWidth=.32;
    ctx.stroke();
  }
  ctx.strokeStyle=shadow;
  const count=radius<12?9:48;
  for(let i=0;i<count;i++){
    const t=i/count;
    if ((t>.56 && t<.62) || (t>.82 && t<.85)) continue;
    ctx.globalAlpha=alpha*(t<.18?.28:t<.56?.83:.51)*(.78+.22*Math.cos(i*2.7));
    ctx.lineWidth=.88/count;
    ctx.beginPath();
    ctx.arc(0,0,1.18+t*.91,start,end);
    ctx.stroke();
  }
  ctx.restore();
}
const stardust = (() => {
  const random = seeded(513);
  return Array.from({ length: 64 }, () => ({
    angle: random() * Math.PI * 2,
    distance: .1 + random() * .6,
    depth: random(),
    size: .4 + random() ** 3 * 1.45,
    color: random() < .26 ? "#ffd8a0" : "#afdaff"
  }));
})();

function paintStardust(ctx, width, height, view, intensity, phase) {
  const angle = phase * Math.PI * 2;
  const centerX = width / 2 + (view.centerX - width / 2) * 1.65;
  const centerY = height / 2 + (view.centerY - height / 2) * 1.65;
  const span = Math.min(width, height);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = intensity * .22;
  glow(ctx, width * .21, height * .27, span * .69, "#527ec34f", "#527ec300");
  ctx.globalAlpha = intensity * .14;
  glow(ctx, width * .84, height * .64, span * .64, "#8c54954f", "#8c549500");

  for (const star of stardust) {
    const direction = star.angle + angle;
    const depth = (star.depth + phase) % 1;
    const fade = Math.min(1, depth * 7, (1 - depth) * 7);
    const distance = star.distance * (.68 + depth * .72 + view.approach * .2);
    const x = centerX + Math.cos(direction) * distance * width;
    const y = centerY + Math.sin(direction) * distance * height;
    if (x < 0 || x > width || y < 0 || y > height) continue;
    const radius = star.size * (.65 + depth * .75);
    ctx.globalAlpha = intensity * fade * (.18 + depth * .4);
    if (radius > 1.25) glow(ctx, x, y, radius * 4, star.color + "70", star.color + "00");
    dot(ctx, x, y, radius, star.color);
  }
  ctx.restore();
}

// Cache the dust field in galaxy coordinates to avoid flicker.
function makeDustVeil() {
  const canvas=element("canvas");
  canvas.width=1024;
  canvas.height=576;
  const ctx=canvas.getContext("2d");
  const image=ctx.createImageData(1024,576);
  for(let y=0;y<576;y++) for(let x=0;x<1024;x++){
    const u=x/75, v=y/75;
    const warp=spaceNoise(u*.7,v*.7)*1.6;
    let density=0;
    for(let f=1;f<=32;f*=2)
      density+=Math.abs(spaceNoise((u+warp)*f,v*f)-.5)/f;
    const cloud=Math.max(0,.82-density-.28*Math.abs(v-3.8+1.6*Math.sin(u+warp)));
    const violet=spaceNoise(u,v+42);
    const i=4*(y*1024+x);
    image.data[i]=2+cloud*(38+violet*95);
    image.data[i+1]=4+cloud*(90-45*violet);
    image.data[i+2]=13+cloud*166;
    image.data[i+3]=65+120*spaceNoise(u*.68,v*.68+75);
  }
  ctx.putImageData(image,0,0);
  return canvas;
}
let dustVeil;
function paintUniverse(ctx, width, height, intensity, phase, panX = 0, panY = 0, approach = 0) {
  const angle = (phase % 1) * Math.PI * 2;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const zoom = 1.025 + approach * .006;
  const imageHeight = Math.hypot(width, height) * zoom;
  const imageWidth = imageHeight * 16 / 9;
  const limitX = (imageWidth - width * Math.abs(cos) - height * Math.abs(sin)) / 2;
  const limitY = (imageHeight - height * Math.abs(cos) - width * Math.abs(sin)) / 2;
  const travelX = panX * width * cos + panY * height * sin;
  const travelY = -panX * width * sin + panY * height * cos;
  const offsetX = Math.max(-limitX, Math.min(limitX, travelX));
  const offsetY = Math.max(-limitY, Math.min(limitY, travelY));
  const centerX = width / 2 + offsetX * cos - offsetY * sin;
  const centerY = height / 2 + offsetX * sin + offsetY * cos;

  if (universeStill.naturalWidth) {
    ctx.save();
    ctx.globalAlpha = intensity;
    ctx.translate(centerX, centerY);
    ctx.rotate(angle);
    ctx.drawImage(universeStill, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
    dustVeil ??= makeDustVeil();
    ctx.drawImage(dustVeil, -imageWidth / 2, -imageHeight / 2, imageWidth, imageHeight);
    ctx.restore();
  }
  return { centerX, centerY, zoom, cos, sin, approach };
}

function deepFieldPoint(view, width, height, x, y) {
  const dx = x * width * view.zoom;
  const dy = y * height * view.zoom;
  return [view.centerX + dx * view.cos - dy * view.sin, view.centerY + dx * view.sin + dy * view.cos];
}

function dot(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx, x, y, radius, inner, outer) {
  const fill = ctx.createRadialGradient(x, y, 0, x, y, radius);
  fill.addColorStop(0, inner);
  fill.addColorStop(1, outer);
  ctx.fillStyle = fill;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function paintSavedStars(ctx, width, height, released, view) {
  for (const item of released) {
    const position = releasePosition(item.id);
    const [x, y] = deepFieldPoint(view, width, height, position.x, position.y);
    paintReleaseStar(ctx, x, y);
  }
}

updateLanguage();
render();
window.addEventListener("hashchange", render);
