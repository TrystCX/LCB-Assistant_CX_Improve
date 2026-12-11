const SEEN_KEY = "lcb-assistant.onboarding.v1";
const find = (selector) => document.querySelector(selector);
const opened = (id) => Boolean(document.getElementById(id)?.open);
const closeButton = (id) => '#' + id + ' [data-close-dialog]';
const roleButton = "#openOperatorPickerButton";
const useItem = '#useCounterItem';

function guideSteps({ read, mapNode }) {
  const floor = (roman) => '.floor-tab[data-floor="' + roman + '"]';
  const closes = (id) => () => !opened(id);
  const ready = (selector) => () => {
    const control = find(selector);
    return control && !control.hidden && !control.disabled;
  };
  const hasSelectedItem = (id) => () => read().selectedItem === id;
  const prep = () => read().preparing && read().main;
  const deploymentTarget = () => find("#autoDistributeHunter:not([hidden], :disabled)")
    || find("#hunterStagingTray:not([hidden], :empty)");
  const firstCounterSlot = () => find('#counterSlots button:not(:disabled)[aria-pressed="false"]') || find('#counterSlots button:not(:disabled)');
  return [
    {
      title: "选择安全层", target: floor("I"),
      text: "点击Ⅰ层。第一层是安全区，不刷新追猎者。指引里的操作会直接应用到当前地图，可随时跳过或退出。",
      done: () => read().floor === 1 && !read().transition,
    },
    {
      title: "进入追猎楼层", target: floor("II"),
      text: "点击Ⅱ层进入准备阶段。赛季使用「沉沦者的黑流树海」N10 或更高难度。",
      done: () => read().floor === 2 && !read().transition,
    },
    {
      title: "选对构造", target: "#constructionSelect",
      text: "用这个下拉框选择与游戏画面一致的构造。选定后地图会切换到对应布局。",
      done: (before) => read().construction !== before.construction && !read().transition,
    },
    {
      title: "抽取本层追猎者", target: () => opened("hunterGachaDialog") ? find("#gachaStage") : find("#preparationHunterDrawButton"),
      text: () => opened("hunterGachaDialog")
        ? "等待滚轮停住。结果展示后，抽取窗口会自动关闭。"
        : "点击抽取按钮。本层的追猎者棋子和规则会随抽取结果出现。",
      available: () => prep() && !find("#preparationHunterDrawButton").hidden,
      done: () => !opened("hunterGachaDialog") && read().revealed,
      action: "#preparationHunterDrawButton",
    },
    {
      title: "查看本层规则", target: "#hunterInfoDock",
      text: "这里显示抽到的追猎者和规则。不同追猎者的移动方式和速度可能不同。",
      available: () => prep() && read().revealed,
    },
    {
      title: "部署追猎者", target: deploymentTarget,
      text: () => deploymentTarget()?.id === "autoDistributeHunter"
        ? "点击「自动分布」，把追猎者放到规则指定的位置。也可以直接把左侧棋子拖到节点。"
        : "把左侧棋子拖到地图上。也可以先点击棋子，再点击要放置的位置。",
      available: () => prep() && !ready("#startHunterSession")() && Boolean(deploymentTarget()),
      done: ready("#startHunterSession"),
    },
    {
      title: "正式开始", target: "#startHunterSession",
      text: "部署完成后点击「正式开始」。左侧会显示作战回合和当前行动方。",
      available: () => prep() && ready("#startHunterSession")(),
      done: () => !read().preparing,
    },
    {
      title: "在地图上走一步", target: () => mapNode("move"),
      text: "点击框中的可达节点移动。每走一步，追猎者会按自己的规则行动。大多数追猎者会持续朝你靠近。",
      available: () => !read().preparing && Boolean(mapNode("move")),
      done: (before) => read().player !== before.player && !read().moving,
    },
    {
      title: "看回合和追猎状态", target: "#mapBattleStatus",
      text: () => read().pursued
        ? "当前已被追上。按赛季规则立即放弃剩余行动力，进入追猎作战。"
        : "这里显示作战回合和行动方。被追猎者追上时必须放弃剩余行动力，进入追猎作战。手动控制时可点地图指定追猎者的目标。",
      available: () => !read().preparing,
    },
    {
      title: "战斗掉血后抽道具", target: "#drawCounterItem",
      text: "在游戏里因战斗损失生命值后，可以抽取反制道具。点击「抽取道具」，获得的道具会放到地图右上角。",
      done: (before) => read().items !== before.items && find("#counterDrawOverlay").hidden,
    },
    {
      title: "查看道具栏", target: () => firstCounterSlot() || find("#counterSlots"),
      text: () => firstCounterSlot()
        ? "点击道具查看用法。道具栏最多同时持有三件。"
        : "抽到的道具会放在这里。最多同时持有三件。",
      done: () => Boolean(read().selectedItem),
      action: "#counterSlots button:not(:disabled)",
      available: () => Boolean(firstCounterSlot()),
    },
    {
      title: "部署地雷", target: useItem,
      text: "点击「部署地雷」进入选点。追猎者经过地雷时会停下并眩晕两回合。玩家落在地雷上会拆除它。",
      available: () => hasSelectedItem("mine")() && ready(useItem)(),
      done: () => read().placingMine,
    },
    {
      title: "选择布雷节点", target: () => mapNode("mine"),
      text: "点击框中的空闲节点放置地雷。部署成功后，地雷图标会出现在该格。",
      available: () => read().placingMine && Boolean(mapNode("mine")),
      done: (before) => read().items !== before.items,
    },
    {
      title: "投掷闪光弹", target: useItem,
      text: "点击「投掷闪光弹」，使范围内的追猎者眩晕两个回合。",
      available: () => hasSelectedItem("flash")() && ready(useItem)(),
      done: (before) => read().items !== before.items,
    },
    {
      title: "使用反制道具",
      target: "#counterSlots",
      text: "闪光弹可以让范围内的追猎者眩晕两个回合。不死图腾在被追上时自动抵消一次追猎，并保护接下来两个回合。",
    },
    {
      title: "右键编辑节点", target: () => mapNode("edit"),
      text: "如果地图节点与游戏画面不符，右键框中的节点。也可聚焦节点后按 Shift+F10。",
      available: () => Boolean(mapNode("edit")),
      done: () => Boolean(find("#nodeContextMenu:not([hidden]):not(.actor-context-menu)")),
    },
    {
      title: "更换节点类型", target: '#nodeContextMenu .node-context-option[aria-label="诡意行商"]:not(.is-current)',
      text: "点击「诡意行商」。这会替换原位置的图标和类型，可用相同方法修正其他节点。",
      available: () => Boolean(find("#nodeContextMenu:not([hidden]):not(.actor-context-menu)")),
      action: "#nodeContextMenu .node-context-option",
    },
    {
      title: "快捷导入截图", target: "#quickPasteSyncButton",
      text: "点击「快捷粘贴」可直接读取剪贴板图片并同步；也可点击「识别工作台」导入本地截图或核对节点。",
      done: () => (opened("recognitionDialog") && read().recognitionMode === "screenshot")
        || Boolean(read().recognitionSnapshot),
    },
    {
      title: "核对识别并同步", target: "#applyRecognitionButton",
      text: "高置信度结果会自动同步。也可核对楼层与构造后点「同步到地图」，或先框选游戏区域。地图只更新节点，玩家棋子由你操作。",
      available: () => opened("recognitionDialog"),
      done: (before) => read().recognitionSnapshot !== before.recognitionSnapshot,
    },
    {
      title: "返回地图", target: closeButton("recognitionDialog"),
      text: "关闭识别工作台，回到地图查看节点。",
      available: () => opened("recognitionDialog"),
      done: closes("recognitionDialog"),
    },
    {
      title: "打开窗口连接", target: "#recognitionWorkbenchButton",
      text: "打开「识别工作台」，将识别来源切到「窗口画面」（或在工作台开关切为「快捷同步窗口」）。",
      available: () => !read().monitoring,
      done: () => opened("recognitionDialog") && read().recognitionMode === "auto",
    },
    {
      title: "选择游戏窗口", target: "#windowSourceSelect",
      text: "选择打开了游戏的窗口或屏幕。列表缺少目标时，先点「刷新窗口」。浏览器可能要求授权共享。",
      available: () => opened("recognitionDialog") && read().recognitionMode === "auto",
      done: () => Boolean(find("#windowSourceSelect").value),
    },
    {
      title: "连接来源", target: "#toggleMonitorButton",
      text: "点击「连接来源」。如果画面带窗口边框，可先用「预览并框选来源」。",
      available: () => opened("recognitionDialog") && read().recognitionMode === "auto",
      done: () => read().monitoring && !opened("recognitionDialog"),
    },
    {
      title: "关闭窗口工作台", target: closeButton("recognitionDialog"),
      text: "现在可以关闭工作台并继续。需要时可从顶部快捷按钮或工作台重新连接窗口。",
      available: () => opened("recognitionDialog"),
      done: closes("recognitionDialog"),
    },
    {
      title: "同步当前画面", target: "#quickPasteSyncButton",
      text: "让游戏停在地图上，在工作台开关处于「快捷同步窗口」时点击顶部「立即同步」或按 Ctrl+Shift+F8 更新节点。",
      available: () => read().monitoring,
      done: (before) => read().recognitionSnapshot !== before.recognitionSnapshot,
    },
    {
      title: "打开角色选择", target: roleButton,
      text: "点击工具栏的「角色」，打开图文角色与皮肤选择面板。",
      done: () => opened("operatorPickerDialog"),
    },
    {
      title: "打开导入新角色", target: "#importOperatorAssetsButton",
      text: "点击左下角「+ 导入新角色…」。准备透明 WebM 文件，按「角色-皮肤-动作」命名。",
      available: () => opened("operatorPickerDialog"),
      done: () => opened("assetToolsDialog"),
    },
    {
      title: "选择动画文件", target: "#chooseAssetFilesButton",
      text: "点击「批量选择素材文件」。选完后核对识别出的角色、皮肤与动作。",
      available: () => opened("assetToolsDialog"),
      done: () => Boolean(find("#assetBatchClassification > div")),
    },
    {
      title: "处理并保存动画", target: "#processAssetButton",
      text: "点击「开始处理」。系统会生成白边并保存。处理完成后，可以在角色面板里选择角色。",
      available: () => opened("assetToolsDialog") && Boolean(find("#assetBatchClassification > div")),
      done: (before) => find("#assetProcessStatus").textContent !== before.assetStatus
        && /导入完成/.test(find("#assetProcessStatus").textContent),
    },
    {
      title: "关闭素材管理", target: closeButton("assetToolsDialog"),
      text: "关闭素材管理，回到地图选择角色。",
      available: () => opened("assetToolsDialog"),
      done: closes("assetToolsDialog"),
    },
    {
      title: "选择角色", target: roleButton,
      text: "点击工具栏的「角色」，打开角色选择面板。",
      done: () => opened("operatorPickerDialog"),
    },
    {
      title: "应用角色和皮肤", target: "#confirmOperatorSelectionMenu",
      text: "在上方选好角色和皮肤，点击「确认切换」。地图上的玩家棋子会播放对应动作。",
      available: () => opened("operatorPickerDialog"),
      done: closes("operatorPickerDialog"),
      action: "#confirmOperatorSelectionMenu",
    },
    {
      title: "可以开始了", target: "#mapPhaseTitle",
      text: "随时打开「使用指引」，点击标题旁的「点击进行新手指引」即可重看。",
    },
  ];
}

function placeCard(card, box, width, height) {
  const margin = 10;
  const gap = 22;
  const clamp = (value, limit) => Math.max(margin, Math.min(value, limit - margin));
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  if (!box) return { x: (width - w) / 2, y: height - h - margin };
  const middleX = (box.left + box.right) / 2;
  const middleY = (box.top + box.bottom) / 2;
  const x = clamp(middleX - w / 2, width - w);
  const y = clamp(middleY - h / 2, height - h);
  if (box.top >= h + gap + margin) return { x, y: box.top - gap - h, ax: middleX, ay: box.top - 2, angle: 90 };
  if (height - box.bottom >= h + gap + margin) return { x, y: box.bottom + gap, ax: middleX, ay: box.bottom + 2, angle: 270 };
  if (width - box.right >= w + gap + margin) return { x: box.right + gap, y, ax: box.right + 2, ay: middleY, angle: 180 };
  if (box.left >= w + gap + margin) return { x: box.left - gap - w, y, ax: box.left - 2, ay: middleY, angle: 0 };
  return middleY < height / 2
    ? { x, y: height - h - margin, ax: middleX, ay: box.bottom + 2, angle: 270 }
    : { x, y: margin, ax: middleX, ay: box.top - 2, angle: 90 };
}

export function bindOnboarding({ guide, read, mapNode }) {
  const overlay = find("#onboardingOverlay");
  const card = find("#onboardingCard");
  const frame = find("#onboardingHighlight");
  const arrow = find("#onboardingArrow");
  const title = find("#onboardingTitle");
  const progress = find("#onboardingProgress");
  const status = find("#onboardingInstruction");
  const skip = find("#onboardingSkip");
  const next = find("#onboardingNext");
  const steps = guideSteps({ read, mapNode });
  let index = -1;
  let before;
  let acted;
  let timer;
  let lastTarget;
  let previousFocus;

  function moveOverlay(host) {
    if (overlay.parentElement === host && overlay.matches(":popover-open")) return;
    overlay.hidePopover();
    host.append(overlay);
    overlay.showPopover();
  }

  function place(target, needsAction) {
    const modal = [...document.querySelectorAll("dialog:modal")].at(-1);
    moveOverlay(modal || document.fullscreenElement || document.body);
    if (modal && !modal.contains(target)) target = null;
    if (lastTarget !== target) {
      lastTarget = target;
      target?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    const rect = target?.getBoundingClientRect();
    const padding = 5;
    const box = rect?.width && rect?.height && target.checkVisibility({ visibilityProperty: true }) ? {
      left: Math.max(0, rect.left - padding), right: Math.min(width, rect.right + padding),
      top: Math.max(0, rect.top - padding), bottom: Math.min(height, rect.bottom + padding),
    } : null;
    const visible = box && box.right > box.left && box.bottom > box.top;
    frame.hidden = !visible;
    arrow.hidden = !visible;
    frame.toggleAttribute("data-onboarding-action", Boolean(visible && needsAction
      && !target.matches("#gachaStage, [data-hunter-input]")));
    if (visible) {
      frame.style.cssText = 'left:' + box.left + 'px;top:' + box.top + 'px;width:' + (box.right - box.left) + 'px;height:' + (box.bottom - box.top) + 'px';
    }
    const { x, y, ax, ay, angle } = placeCard(card, visible ? box : null, width, height);
    card.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px';
    if (visible) {
      arrow.style.cssText = 'left:' + ax + 'px;top:' + ay + 'px;rotate:' + angle + 'deg';
    }
  }

  function update() {
    const step = steps[index];
    if (!step) return;
    const text = typeof step.text === "function" ? step.text() : step.text;
    if (status.textContent !== text) status.textContent = text;
    const target = typeof step.target === "function" ? step.target() : find(step.target);
    place(target, Boolean(step.done || step.action));
    if ((step.done || step.action) && (!step.action || acted) && (!step.done || step.done(before))) {
      advance();
    }
  }

  function advance() {
    do { index += 1; } while (steps[index]?.available && !steps[index].available());
    const step = steps[index];
    if (!step) { stop(); return; }
    before = read();
    acted = false;
    lastTarget = undefined;
    title.textContent = step.title;
    progress.textContent = "新手指引 " + (index + 1) + " / " + steps.length;
    skip.hidden = !(step.done || step.action);
    next.hidden = !skip.hidden;
    next.textContent = index === steps.length - 1 ? "完成指引" : "下一步";
    update();
  }

  function start() {
    if (index >= 0) return;
    previousFocus = guide.open ? find('[data-open-dialog="helpDialog"]') : document.activeElement;
    if (guide.open) guide.close();
    try { localStorage.setItem(SEEN_KEY, "seen"); } catch { /* optional storage */ }
    advance();
    title.focus({ preventScroll: true });
    timer = window.setInterval(update, 60);
  }

  function stop() {
    index = -1;
    window.clearInterval(timer);
    overlay.hidePopover();
    document.body.append(overlay);
    if (!find("dialog:modal")) previousFocus?.focus({ preventScroll: true });
  }

  find("#reopenOnboarding").addEventListener("click", start);
  find("#onboardingExit").addEventListener("click", stop);
  next.addEventListener("click", advance);
  skip.addEventListener("click", advance);
  document.addEventListener("click", (event) => {
    const action = steps[index]?.action;
    if (action && event.target.closest?.(action)) acted = true;
  }, true);

  return function showOnFirstVisit() {
    let seen;
    try { seen = localStorage.getItem(SEEN_KEY) === "seen"; } catch { /* optional storage */ }
    if (!seen && !find("dialog[open]")) start();
  };
}
