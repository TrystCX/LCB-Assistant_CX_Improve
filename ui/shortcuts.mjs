export const actions = Object.freeze({
  guide: ["使用指引", "F1", '[data-open-dialog="helpDialog"]'],
  workbench: ["识别工作台", "Alt+R", "#recognitionWorkbenchButton"],
  hunters: ["选择追猎者", "Alt+H", '[data-open-dialog="hunterPickerDialog"]'],
  fit: ["完整地图视图", "Alt+M", "#fitButton"],
  fullscreen: ["地图窗口内全屏", "Alt+Enter", "#mapFullscreenButton"],
  undo: ["撤销移动", "Ctrl+Z", "#undoButton"],
  redo: ["重做移动", "Ctrl+Shift+Z", "#redoButton"],
  settings: ["快捷键设置", "Alt+K", '[data-open-dialog="shortcutsDialog"]']
});
const defaults = () => Object.fromEntries(Object.entries(actions).map(([id, [, key]]) => [id, key]));
const modifiers = ["Ctrl", "Alt", "Shift", "Meta"];
const reserved = new Set(["Ctrl+Shift+F8", "Alt+F4", "Ctrl+W", "Ctrl+R", "Ctrl+L", "Ctrl+T", "Ctrl+N", "Ctrl+F4", "Ctrl+Shift+T", "F5", "F11", "F12"]);
export function normalizeKey(value) {
  const tokens = String(value).toUpperCase().split("+");
  const key = tokens.pop();
  if (!/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|ENTER)$/.test(key) || new Set(tokens).size !== tokens.length ||
      !tokens.every(token => modifiers.some(mod => mod.toUpperCase() === token))) throw Error("请使用字母、数字、F1–F12 或带修饰键的 Enter。");
  const result = [...modifiers.filter(mod => tokens.includes(mod.toUpperCase())), key === "ENTER" ? "Enter" : key].join("+");
  if (result === "Enter" || reserved.has(result)) throw Error("该组合由系统、浏览器或窗口同步使用。");
  return result;
}
function fromEvent(event) {
  const key = event.code.replace(/^(?:Key|Digit)/, "");
  return [event.ctrlKey && "Ctrl", event.altKey && "Alt", event.shiftKey && "Shift", event.metaKey && "Meta", key].filter(Boolean).join("+");
}

export async function bindShortcuts() {
  const root = document.querySelector("#shortcutRows");
  const dialog = root.closest("dialog");
  const status = dialog.querySelector('[role="status"]');
  const storageKey = "lcb.shortcuts.v1";
  const desktop = window.LCBDesktop;
  let keys = defaults();
  try {
    const saved = desktop?.getShortcuts ? await desktop.getShortcuts() : JSON.parse(localStorage.getItem(storageKey) || "null");
    if (saved && typeof saved === "object") {
      const restored = Object.fromEntries(Object.keys(actions).map(id => [id, saved[id] === "" ? "" : normalizeKey(saved[id] ?? keys[id])]));
      if (new Set(Object.values(restored).filter(Boolean)).size === Object.values(restored).filter(Boolean).length) keys = restored;
    }
  } catch { status.textContent = "无法读取已存快捷键，已载入默认设置。"; }
  let recording = null;
  function render() {
    root.replaceChildren(...Object.entries(actions).map(([id, [label, , selector]]) => {
      const row = document.createElement("div");
      const name = document.createElement("span");
      const record = document.createElement("button");
      const clear = document.createElement("button");
      name.textContent = label;
      record.textContent = recording === id ? "请按新组合…" : keys[id] || "未设置";
      record.dataset.keyAction = id;
      record.setAttribute("aria-label", label + "，" + record.textContent);
      record.addEventListener("click", () => { recording = id; render(); root.querySelector('[data-key-action="'+id+'"]').focus(); });
      clear.textContent = "清除";
      clear.setAttribute("aria-label", "清除" + label + "快捷键");
      clear.addEventListener("click", () => command(["clear", id]).catch(showError));
      row.append(name, record, clear);
      const target = document.querySelector(selector);
      if (target) {
        if (keys[id]) target.setAttribute("aria-keyshortcuts", keys[id].replace("Ctrl", "Control"));
        else target.removeAttribute("aria-keyshortcuts");
      }
      return row;
    }));
  }
  async function command([op = "list", id, value, ...extra]) {
    if (op === "list") return Object.keys(actions).map(k => k+"  "+actions[k][0]+"  "+(keys[k] || "未设置")).join("\n");
    if (extra.length || !["set","clear","reset"].includes(op) || (op !== "reset" && !Object.hasOwn(actions,id)) ||
        (op === "reset" && id) || (op === "clear" && value)) throw Error("用法：bind list | set <操作> <按键> | clear <操作> | reset");
    let next = defaults();
    if (op !== "reset") {
      const key = op === "clear" ? "" : normalizeKey(value);
      const conflict = Object.keys(keys).find(k => k !== id && key && keys[k] === key);
      if (conflict) throw Error(actions[conflict][0]+" 已使用 "+key);
      next = { ...keys, [id]: key };
    }
    if (desktop?.setShortcuts) await desktop.setShortcuts(next);
    else localStorage.setItem(storageKey, JSON.stringify(next));
    keys = next;
    recording = null;
    render();
    status.textContent = op === "reset" ? "已恢复默认快捷键。" : actions[id][0]+" · "+(keys[id] || "未设置");
    return status.textContent;
  }
  const showError = error => { status.textContent = error.message; };
  dialog.addEventListener("close", () => { recording = null; render(); });
  document.querySelector("#shortcutReset").addEventListener("click", () => command(["reset"]).catch(showError));
  document.addEventListener("keydown", event => {
    if (event.isComposing) return;
    if (recording && dialog.open) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat || ["Control","Shift","Alt","Meta"].includes(event.key)) return;
      if (event.key === "Escape") { recording = null; render(); return; }
      command(["set", recording, fromEvent(event)]).catch(showError);
      return;
    }
    const target = event.target;
    const isTextEditable = (target instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "reset", "file"].includes(target.type))
      || target instanceof HTMLTextAreaElement
      || Boolean(target?.closest?.('[contenteditable="true"]'));
    if (event.defaultPrevented || document.querySelector("dialog[open]") || isTextEditable) return;
    const id = Object.keys(keys).find(k => keys[k] === fromEvent(event));
    if (!id) return;
    event.preventDefault();
    const button = document.querySelector(actions[id][2]);
    if (!event.repeat && !button?.disabled) button?.click();
  }, true);
  render();
  return command;
}
