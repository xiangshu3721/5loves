// public/result-kit.js 的历史记录“分享结果”（爱的 5 种语言）：
// - save 时随记录存下的 shareKey，能在 rk.cloud.links.v1 里找到有效链接的记录才显示复制按钮；
// - 点复制拿到的是点击时现查的链接，剪贴板失败时有兜底，提示文案分成功/失败。
// 5loves 不配 shareKeyOf：云端 key 里含 30 个原始选择，记录里只有 5 项汇总分，推不出来，
// 所以旧记录（没存 key）不显示按钮，只有修复后新交卷的记录能再分享。
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const KEY_A = "loves5:丽丽:A,B,C,D,E,A,B,C,D,E,A,B,C,D,E,A,B,C,D,E,A,B,C,D,E,A,B,C,D,E:6-5-7-4-8";
const KEY_C = "loves5:翔叔:A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A,A:5-5-5-5-10";
const URL_A = "https://xiangshu3721.github.io/5loves/r/#rptA123.secretAAA";
const URL_D = "https://xiangshu3721.github.io/5loves/r/#rptD456.secretDDD";

function memoryStorage() {
  const data = new Map();
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null; },
    setItem(key, value) { data.set(key, String(value)); },
    removeItem(key) { data.delete(key); },
  };
}

async function loadKit(copied) {
  const source = await readFile(new URL("../public/result-kit.js", import.meta.url), "utf8");
  const listeners = {};
  const created = [];
  function makeEl(tag) {
    const el = {
      tagName: String(tag).toUpperCase(),
      className: "", innerHTML: "", textContent: "", value: "",
      style: {}, dataset: {}, children: [],
      setAttribute() {}, getAttribute() { return null; },
      appendChild(child) { this.children.push(child); return child; },
      removeChild() {},
      addEventListener(type, fn) { this._listeners = this._listeners || {}; this._listeners[type] = fn; },
      querySelector(sel) {
        if (sel === ".rk-toast") return created.find((c) => c.className === "rk-toast") || null;
        return null;
      },
      querySelectorAll() { return []; },
      focus() {}, select() {}, click() {},
    };
    created.push(el);
    return el;
  }
  const doc = {
    head: { appendChild() {} },
    body: { appendChild(child) { return child; }, removeChild() {} },
    documentElement: { style: {} },
    createElement: makeEl,
    execCommand() { return false; },
    addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
    querySelector(sel) {
      if (sel === ".rk-toast") return created.find((c) => c.className === "rk-toast") || null;
      if (sel === ".rk-dlg") return null;
      return null;
    },
    querySelectorAll() { return []; },
  };
  const win = {
    localStorage: memoryStorage(),
    navigator: { clipboard: { writeText: async (t) => { copied.push(t); } } },
    location: { hostname: "xiangshu3721.github.io", host: "xiangshu3721.github.io", pathname: "/5loves/" },
  };
  const factory = new Function("window", "document", "localStorage", "navigator", "location", source + "\n;return window.ResultKit;");
  const RK = factory(win, doc, win.localStorage, win.navigator, win.location);
  return { RK, win, doc, listeners, created };
}

function overlayHtml(created) {
  const ov = created.find((c) => c.className === "rk-ov");
  return ov ? ov.innerHTML : "";
}
function copyButtons(html) {
  return [...html.matchAll(/data-rk-copy="([^"]+)"/g)].map((m) => m[1]);
}
function clickOn(listeners, sel, id) {
  const btn = { getAttribute: () => id };
  const target = { closest: (s) => (s === sel ? btn : null) };
  const ev = { target, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {} };
  (listeners.click || []).forEach((fn) => fn(ev));
}
async function flush() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
}

function seedRecords(win) {
  const now = Date.now();
  const recA = { id: "recA", t: now - 86400000, title: "爱的 5 种语言", nick: "丽丽", shareKey: KEY_A, s: { headline: "我的主爱语：肯定的言词", sub: "", metrics: [], notes: [] } };
  const recB = { id: "recB", t: now - 172800000, title: "爱的 5 种语言", nick: "翔叔", s: { headline: "我的主爱语：精心的时刻 与 服务的行动", sub: "", metrics: [], notes: [] } };
  const recC = { id: "recC", t: now - 259200000, title: "爱的 5 种语言", nick: "翔叔", shareKey: KEY_C, s: { headline: "我的主爱语：服务的行动", sub: "", metrics: [], notes: [] } };
  const recD = { id: "recD", t: now - 345600000, title: "爱的 5 种语言", nick: "丽丽", shareKey: "kD", s: { headline: "我的主爱语：身体的接触", sub: "", metrics: [], notes: [] } };
  win.localStorage.setItem("rk.v1.5loves", JSON.stringify({ v: 1, items: [recA, recB, recC, recD] }));
  win.localStorage.setItem("rk.cloud.links.v1", JSON.stringify({ v: 1, items: {
    [KEY_A]: { reportId: "rptA123", reportUrl: URL_A, status: "active" },
    [KEY_C]: { reportId: "rptC", reportUrl: "https://example.invalid/c", status: "revoked" },
    kD: { reportId: "rptD456", reportUrl: URL_D, status: "active" },
  } }));
}

test("save 时存下 shareKey", async () => {
  const { RK } = await loadKit([]);
  RK.configure({ id: "5loves", title: "爱的 5 种语言" });
  const res = RK.save({ headline: "我的主爱语：肯定的言词", sub: "", metrics: [], notes: [] }, { shareKey: KEY_A });
  assert.equal(res.ok, true);
  assert.equal(RK.list()[0].shareKey, KEY_A);
  RK.save({ headline: "另一条", sub: "", metrics: [], notes: [] });
  assert.equal("shareKey" in RK.list()[0], false);
});

test("历史列表只给有有效链接的记录显示复制按钮", async () => {
  const { RK, win, created } = await loadKit([]);
  RK.configure({ id: "5loves", title: "爱的 5 种语言" });
  seedRecords(win);
  RK.showHistory();
  // recA：存下的 shareKey 有效；recD：存下的 shareKey 有效；
  // recB：旧记录没存 key；recC：存了 key 但链接已失效。
  assert.deepEqual(copyButtons(overlayHtml(created)), ["recA", "recD"]);
});

test("点复制拿到点击时现查的链接并提示已复制", async () => {
  const copied = [];
  const { RK, win, listeners, created, doc } = await loadKit(copied);
  RK.configure({ id: "5loves", title: "爱的 5 种语言" });
  seedRecords(win);
  RK.showHistory();
  clickOn(listeners, "[data-rk-copy]", "recA");
  await flush();
  assert.deepEqual(copied, [URL_A]);
  assert.equal(doc.querySelector(".rk-toast").textContent, "链接已复制");
});

test("详情页也有复制按钮，没有链接的记录不显示", async () => {
  const { RK, win, listeners, created } = await loadKit([]);
  RK.configure({ id: "5loves", title: "爱的 5 种语言" });
  seedRecords(win);
  RK.showHistory();
  clickOn(listeners, "[data-rk-open]", "recA");
  assert.deepEqual(copyButtons(overlayHtml(created)), ["recA"]);
  clickOn(listeners, "[data-rk-back]", "");
  clickOn(listeners, "[data-rk-open]", "recB");
  assert.deepEqual(copyButtons(overlayHtml(created)), []);
});
