
const $ = id => document.getElementById(id);

const state = {
  projects: [],
  project: null,
  elements: [],
  blocks: [],
  selectedElement: null,
  activeCategory: "events",
  colorTarget: null,
  pendingColor: "#36CFFF"
};

const elementTypes = [
  { type: "button", name: "Кнопка", icon: "▣", desc: "Интерактивная кнопка" },
  { type: "text", name: "Текст", icon: "T", desc: "Надпись или заголовок" },
  { type: "toggle", name: "Переключатель", icon: "◉", desc: "Включение и выключение" },
  { type: "slider", name: "Ползунок", icon: "↔", desc: "Выбор значения" },
  { type: "image", name: "Изображение", icon: "▧", desc: "Картинка из файла" }
];

const categories = {
  events: {
    title: "События",
    color: "#A477FF",
    blocks: [
      ["tap", "Когда нажата кнопка", "Запускает сценарий при нажатии"],
      ["start", "При запуске проекта", "Срабатывает при старте"]
    ]
  },
  interface: {
    title: "Интерфейс",
    color: "#36CFFF",
    blocks: [
      ["color", "Изменить цвет", "Меняет цвет элемента"],
      ["text", "Изменить текст", "Задаёт новую надпись"],
      ["visibility", "Показать или скрыть", "Управляет видимостью"],
      ["size", "Изменить размер", "Меняет размер элемента"]
    ]
  },
  animation: {
    title: "Анимации",
    color: "#D18AFF",
    blocks: [
      ["fade", "Плавное появление", "Показывает элемент с анимацией"],
      ["move", "Перемещение", "Перемещает элемент"],
      ["scale", "Увеличение", "Плавно меняет размер"],
      ["pulse", "Пульсация", "Создаёт мягкий эффект пульсации"]
    ]
  },
  logic: {
    title: "Логика",
    color: "#FFB45E",
    blocks: [
      ["if", "Если условие", "Проверяет условие"],
      ["repeat", "Повторить", "Повторяет действие"],
      ["wait", "Подождать", "Добавляет задержку"]
    ]
  },
  messages: {
    title: "Сообщения",
    color: "#45D6A0",
    blocks: [
      ["message", "Показать сообщение", "Показывает текст пользователю"],
      ["notify", "Уведомление", "Выводит короткое уведомление"]
    ]
  }
};

const presets = [
  "#FFFFFF", "#DCE7F5", "#8B9AB4", "#27364D", "#111827", "#000000",
  "#FF5252", "#FF8A65", "#FFB74D", "#FFD54F", "#A5D66A", "#45D6A0",
  "#26C6DA", "#36CFFF", "#448AFF", "#536DFF", "#9575CD", "#BA68C8",
  "#964B00", "#795548", "#C2185B", "#F06292", "#607D8B", "#00A884"
];

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function safeColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(value)
    ? value.toUpperCase()
    : "#36CFFF";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function setSaveStatus(message) {
  $("saveStatus").textContent = "● " + message;
}

function saveData() {
  if (state.project) {
    state.project.elements = state.elements;
    state.project.blocks = state.blocks;
    state.project.updated = Date.now();
  }

  try {
    localStorage.setItem(
      "modlab_projects_v2",
      JSON.stringify(state.projects)
    );
    setSaveStatus("Сохранено");
  } catch (error) {
    setSaveStatus("Ошибка сохранения");
    showToast("Не удалось сохранить проект");
  }
}

function loadData() {
  try {
    const data = JSON.parse(
      localStorage.getItem("modlab_projects_v2") || "[]"
    );

    state.projects = Array.isArray(data) ? data : [];
  } catch {
    state.projects = [];
  }

  renderProjects();
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.remove("active");
  });

  $(id).classList.add("active");
  window.scrollTo(0, 0);
}

function openModal(title, subtitle, content) {
  $("modalTitle").textContent = title;
  $("modalSubtitle").textContent = subtitle;
  $("modalContent").innerHTML = content;
  $("modalBackdrop").classList.add("open");
  $("modalBackdrop").setAttribute("aria-hidden", "false");
}

function closeModal() {
  $("modalBackdrop").classList.remove("open");
  $("modalBackdrop").setAttribute("aria-hidden", "true");
}

function renderProjects() {
  const list = $("projectList");
  list.innerHTML = "";

  $("projectCount").textContent = state.projects.length;
  $("emptyProjects").style.display =
    state.projects.length ? "none" : "flex";

  state.projects.forEach(project => {
    const card = document.createElement("button");
    card.className = "project-card";

    card.innerHTML = `
      <div class="project-symbol">◇</div>
      <b>${escapeHTML(project.name)}</b>
      <span>Проект · ${(project.elements || []).length} элементов</span>
    `;

    card.addEventListener("click", () => openProject(project.id));
    list.appendChild(card);
  });
}

function createProject() {
  openModal(
    "Новый проект",
    "Придумай название своей работе",
    `
      <div class="field">
        <div class="field-label">Название проекта</div>
        <input class="text-field" id="newProjectName"
          maxlength="40" placeholder="Например, My Interface">
      </div>
      <div class="modal-actions">
        <button class="modal-secondary" data-action="close">Отмена</button>
        <button class="modal-primary" id="createProjectConfirm">Создать проект</button>
      </div>
    `
  );

  $("createProjectConfirm").addEventListener("click", () => {
    const name = $("newProjectName").value.trim();

    if (!name) {
      showToast("Введи название проекта");
      return;
    }

    const project = {
      id: makeId(),
      name: name.slice(0, 40),
      elements: [],
      blocks: [],
      created: Date.now()
    };

    state.projects.unshift(project);
    saveData();
    renderProjects();
    closeModal();
    openProject(project.id);
    showToast("Проект создан!");
  });

  $("newProjectName").focus();
}

function openProject(id) {
  const project = state.projects.find(item => item.id === id);
  if (!project) return;

  state.project = project;
  state.elements = Array.isArray(project.elements)
    ? project.elements
    : [];
  state.blocks = Array.isArray(project.blocks)
    ? project.blocks
    : [];
  state.selectedElement = null;

  $("projectName").textContent = project.name;

  renderElements();
  renderProperties();
  renderScript();
  renderPreview();

  switchTab("design");
  showScreen("editorScreen");
}

function switchTab(tab) {
  document.querySelectorAll(".editor-tab").forEach(button => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });

  document.querySelectorAll(".editor-page").forEach(page => {
    page.classList.remove("active");
  });

  const pages = {
    design: "designPage",
    blocks: "blocksPage",
    preview: "previewPage"
  };

  $(pages[tab]).classList.add("active");

  if (tab === "preview") renderPreview();
}

function renderElements() {
  const list = $("elementList");
  list.innerHTML = "";

  $("elementCount").textContent = state.elements.length;
  $("emptyElements").style.display =
    state.elements.length ? "none" : "block";

  state.elements.forEach(element => {
    const type = elementTypes.find(item => item.type === element.type);
    const row = document.createElement("button");

    row.className = "element-row" +
      (state.selectedElement === element.id ? " selected" : "");

    row.innerHTML = `
      <span class="element-symbol">${type?.icon || "◇"}</span>
      <span>
        <b>${escapeHTML(element.name)}</b>
        <small>${type?.name || "Элемент"}</small>
      </span>
    `;

    row.addEventListener("click", () => {
      state.selectedElement = element.id;
      renderElements();
      renderProperties();
    });

    list.appendChild(row);
  });
}

function addElement(type) {
  const info = elementTypes.find(item => item.type === type);
  if (!info) return;

  const element = {
    id: makeId(),
    type,
    name: info.name,
    text: type === "button" ? "Новая кнопка" :
      type === "text" ? "Новый текст" :
      info.name,
    color: "#36CFFF",
    background: "#213B56",
    size: 16,
    opacity: 100,
    radius: 10,
    visible: true
  };

  state.elements.push(element);
  state.selectedElement = element.id;

  saveData();
  renderElements();
  renderProperties();
  renderPreview();
  closeModal();

  showToast("Элемент добавлен");
}

function openAddElement() {
  const cards = elementTypes.map(item => `
    <button class="choice-card" data-add-type="${item.type}">
      <span class="choice-icon">${item.icon}</span>
      <b>${item.name}</b>
      <span>${item.desc}</span>
    </button>
  `).join("");

  openModal(
    "Добавить элемент",
    "Выбери, что хочешь добавить",
    `<div class="choice-grid">${cards}</div>`
  );
}

function getSelectedElement() {
  return state.elements.find(item =>
    item.id === state.selectedElement
  );
}

function renderProperties() {
  const container = $("propertiesContent");
  const element = getSelectedElement();

  if (!element) {
    container.innerHTML = `
      <div class="select-hint">
        <div class="hint-icon">◇</div>
        <b>Выбери элемент</b>
        <span>Его настройки появятся здесь.</span>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="field">
      <div class="field-label">Название слоя</div>
      <input class="text-field" id="propName"
        maxlength="40" value="${escapeHTML(element.name)}">
    </div>

    <div class="field">
      <div class="field-label">Текст элемента</div>
      <input class="text-field" id="propText"
        maxlength="100" value="${escapeHTML(element.text)}">
    </div>

    <div class="field">
      <div class="field-label">Цвет текста</div>
      <div class="color-preview-row">
        <div class="color-chip" style="background:${safeColor(element.color)}"></div>
        <button class="color-open" id="textColorButton">
          ${safeColor(element.color)}　✎
        </button>
      </div>
    </div>

    <div class="field">
      <div class="field-label">Цвет фона</div>
      <div class="color-preview-row">
        <div class="color-chip" style="background:${safeColor(element.background)}"></div>
        <button class="color-open" id="backgroundColorButton">
          ${safeColor(element.background)}　✎
        </button>
      </div>
    </div>

    <div class="field">
      <div class="field-label">
        Размер текста <span id="sizeValue">${element.size}px</span>
      </div>
      <input class="range-field" id="propSize" type="range"
        min="8" max="48" value="${element.size}">
    </div>

    <div class="field">
      <div class="field-label">
        Прозрачность <span id="opacityValue">${element.opacity}%</span>
      </div>
      <input class="range-field" id="propOpacity" type="range"
        min="0" max="100" value="${element.opacity}">
    </div>

    <div class="field">
      <div class="field-label">
        Скругление углов <span id="radiusValue">${element.radius}px</span>
      </div>
      <input class="range-field" id="propRadius" type="range"
        min="0" max="40" value="${element.radius}">
    </div>

    <div class="field">
      <label class="field-label">
        <span>Видимость элемента</span>
        <input type="checkbox" id="propVisible"
          ${element.visible ? "checked" : ""}>
      </label>
    </div>

    <div class="settings-actions">
      <button class="secondary-button" id="duplicateElement">Копировать</button>
      <button class="danger-button" id="deleteElement">Удалить</button>
    </div>
  `;

  $("propName").addEventListener("input", event => {
    element.name = event.target.value;
    renderElements();
    saveData();
  });

  $("propText").addEventListener("input", event => {
    element.text = event.target.value;
    renderPreview();
    saveData();
  });

  $("textColorButton").addEventListener("click", () => {
    openColorPicker("color");
  });

  $("backgroundColorButton").addEventListener("click", () => {
    openColorPicker("background");
  });

  $("propSize").addEventListener("input", event => {
    element.size = Number(event.target.value);
    $("sizeValue").textContent = element.size + "px";
    renderPreview();
    saveData();
  });

  $("propOpacity").addEventListener("input", event => {
    element.opacity = Number(event.target.value);
    $("opacityValue").textContent = element.opacity + "%";
    renderPreview();
    saveData();
  });

  $("propRadius").addEventListener("input", event => {
    element.radius = Number(event.target.value);
    $("radiusValue").textContent = element.radius + "px";
    renderPreview();
    saveData();
  });

  $("propVisible").addEventListener("change", event => {
    element.visible = event.target.checked;
    renderPreview();
    saveData();
  });

  $("deleteElement").addEventListener("click", () => {
    state.elements = state.elements.filter(item => item.id !== element.id);
    state.selectedElement = null;
    saveData();
    renderElements();
    renderProperties();
    renderPreview();
    showToast("Элемент удалён");
  });

  $("duplicateElement").addEventListener("click", () => {
    const copy = JSON.parse(JSON.stringify(element));
    copy.id = makeId();
    copy.name += " (копия)";
    state.elements.push(copy);
    state.selectedElement = copy.id;
    saveData();
    renderElements();
    renderProperties();
    renderPreview();
    showToast("Элемент скопирован");
  });
}

function openColorPicker(target) {
  const element = getSelectedElement();
  if (!element) return;

  state.colorTarget = target;
  state.pendingColor = safeColor(element[target]);

  const palette = presets.map(color => `
    <button class="palette-color ${color === state.pendingColor ? "selected" : ""}"
      data-palette-color="${color}"
      style="background:${color}" aria-label="${color}">
    </button>
  `).join("");

  openModal(
    "Палитра цветов",
    "Выбери цвет или введи HEX-код",
    `
      <div class="color-big-preview" id="colorBigPreview"
        style="background:${state.pendingColor}"></div>

      <div class="field">
        <div class="field-label">HEX-код цвета</div>
        <div class="hex-row">
          <input class="text-field" id="hexInput"
            maxlength="7" value="${state.pendingColor}"
            placeholder="#964B00">
        </div>
      </div>

      <div class="field-label">ГОТОВЫЕ ЦВЕТА</div>
      <div class="palette-grid">${palette}</div>

      <div class="modal-actions">
        <button class="modal-secondary" data-action="close">Отмена</button>
        <button class="modal-primary" id="applyColor">Применить</button>
      </div>
    `
  );

  $("hexInput").addEventListener("input", event => {
    const value = event.target.value.trim();

    if (/^#[0-9a-fA-F]{6}$/.test(value)) {
      state.pendingColor = value.toUpperCase();
      $("colorBigPreview").style.background = state.pendingColor;

      document.querySelectorAll(".palette-color").forEach(button => {
        button.classList.toggle(
          "selected",
          button.dataset.paletteColor === state.pendingColor
        );
      });
    }
  });

  $("modalContent").querySelectorAll("[data-palette-color]").forEach(button => {
    button.addEventListener("click", () => {
      state.pendingColor = button.dataset.paletteColor;
      $("hexInput").value = state.pendingColor;
      $("colorBigPreview").style.background = state.pendingColor;

      document.querySelectorAll(".palette-color").forEach(item => {
        item.classList.toggle("selected", item === button);
      });
    });
  });

  $("applyColor").addEventListener("click", () => {
    const value = $("hexInput").value.trim();

    if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
      showToast("Введи правильный HEX-код, например #964B00");
      return;
    }

    element[state.colorTarget] = value.toUpperCase();
    saveData();
    renderProperties();
    renderPreview();
    closeModal();
    showToast("Цвет изменён");
  });
}

function renderCategories() {
  $("categoryTitle").textContent =
    categories[state.activeCategory].title;

  document.querySelectorAll(".category").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.category === state.activeCategory
    );
  });

  const container = $("availableBlocks");
  container.innerHTML = "";

  categories[state.activeCategory].blocks.forEach(block => {
    const button = document.createElement("button");
    button.className = "library-block";
    button.style.setProperty(
      "--block-color",
      categories[state.activeCategory].color
    );

    button.innerHTML = `
      <b>${escapeHTML(block[1])}</b>
      <span>${escapeHTML(block[2])}</span>
    `;

    button.addEventListener("click", () => addBlock(block));
    container.appendChild(button);
  });
}

function addBlock(block) {
  const info = categories[state.activeCategory];

  state.blocks.push({
    id: makeId(),
    type: block[0],
    name: block[1],
    category: state.activeCategory,
    value: block[0] === "color" ? "#964B00" :
      block[0] === "wait" ? "1" :
      block[0] === "repeat" ? "3" : "",
    target: ""
  });

  saveData();
  renderScript();
  showToast("Блок добавлен");
}

function renderScript() {
  const container = $("scriptBlocks");
  container.innerHTML = "";

  $("emptyScript").style.display =
    state.blocks.length ? "none" : "flex";

  state.blocks.forEach(block => {
    const info = categories[block.category] || categories.events;
    const item = document.createElement("div");

    item.className = "script-block";
    item.style.setProperty("--block-color", info.color);

    let config = "";

    if (["color", "text", "message", "notify", "wait", "repeat", "move", "scale"].includes(block.type)) {
      config = `
        <div class="block-config">
          <input data-block-value="${block.id}"
            value="${escapeHTML(block.value)}"
            placeholder="Значение блока">
        </div>
      `;
    }

    if (["color", "text", "visibility", "fade", "move", "scale", "pulse"].includes(block.type)) {
      config += `
        <div class="block-config">
          <input data-block-target="${block.id}"
            value="${escapeHTML(block.target)}"
            placeholder="Название целевого элемента (необязательно)">
        </div>
      `;
    }

    item.innerHTML = `
      <div class="script-block-top">
        <b>${escapeHTML(block.name)}</b>
        <button class="block-remove" data-remove-block="${block.id}">×</button>
      </div>
      ${config}
    `;

    container.appendChild(item);
  });

  container.querySelectorAll("[data-block-value]").forEach(input => {
    input.addEventListener("input", event => {
      const block = state.blocks.find(item =>
        item.id === event.target.dataset.blockValue
      );
      if (!block) return;
      block.value = event.target.value;
      saveData();
    });
  });

  container.querySelectorAll("[data-block-target]").forEach(input => {
    input.addEventListener("input", event => {
      const block = state.blocks.find(item =>
        item.id === event.target.dataset.blockTarget
      );
      if (!block) return;
      block.target = event.target.value;
      saveData();
    });
  });

  container.querySelectorAll("[data-remove-block]").forEach(button => {
    button.addEventListener("click", () => {
      state.blocks = state.blocks.filter(item =>
        item.id !== button.dataset.removeBlock
      );
      saveData();
      renderScript();
      showToast("Блок удалён");
    });
  });
}

function renderPreview() {
  const screen = $("previewScreen");
  screen.innerHTML = "";

  const visibleElements = state.elements.filter(item => item.visible);

  if (!visibleElements.length) {
    screen.innerHTML = `
      <div class="preview-placeholder">
        Добавь элементы во вкладке «Дизайн»
      </div>
    `;
    return;
  }

  visibleElements.forEach(element => {
    const item = document.createElement("div");
    item.className = "preview-element";
    item.style.color = safeColor(element.color);
    item.style.background = safeColor(element.background);
    item.style.fontSize = Math.min(48, Math.max(8, element.size)) + "px";
    item.style.opacity = Math.min(100, Math.max(0, element.opacity)) / 100;
    item.style.borderRadius = Math.min(40, Math.max(0, element.radius)) + "px";

    if (element.type === "button") {
      item.style.textAlign = "center";
      item.style.fontWeight = "700";
      item.textContent = element.text;
      item.addEventListener("click", () => {
        showToast("Тестовое нажатие кнопки");
      });
    } else if (element.type === "text") {
      item.textContent = element.text;
    } else if (element.type === "toggle") {
      item.textContent = "◉ " + element.text;
      item.style.cursor = "pointer";
      item.addEventListener("click", () => {
        item.style.opacity = item.style.opacity === "0.45" ? "1" : "0.45";
      });
    } else if (element.type === "slider") {
      item.textContent = element.text;
      const range = document.createElement("input");
      range.type = "range";
      range.style.width = "100%";
      item.appendChild(range);
    } else if (element.type === "image") {
      item.textContent = "▧ " + element.text;
      item.style.textAlign = "center";
    }

    screen.appendChild(item);
  });
}

function saveCurrentProject() {
  if (!state.project) return;

  saveData();
  renderProjects();
  showToast("Проект сохранён");
}

function bindEvents() {
  $("newProjectBtn").addEventListener("click", createProject);
  $("backHome").addEventListener("click", () => {
    saveData();
    renderProjects();
    showScreen("homeScreen");
  });

  $("addElementBtn").addEventListener("click", openAddElement);
  $("saveBtn").addEventListener("click", saveCurrentProject);
  $("editorSave").addEventListener("click", saveCurrentProject);

  $("refreshPreview").addEventListener("click", () => {
    renderPreview();
    showToast("Предпросмотр обновлён");
  });

  $("clearBlocks").addEventListener("click", () => {
    if (!state.blocks.length) {
      showToast("Сценарий уже пуст");
      return;
    }

    state.blocks = [];
    saveData();
    renderScript();
    showToast("Сценарий очищен");
  });

  document.querySelectorAll(".editor-tab").forEach(button => {
    button.addEventListener("click", () => {
      switchTab(button.dataset.tab);
    });
  });

  document.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
      state.activeCategory = button.dataset.category;
      renderCategories();
    });
  });

  $("closeModal").addEventListener("click", closeModal);

  $("modalBackdrop").addEventListener("click", event => {
    if (event.target === $("modalBackdrop")) closeModal();
  });

  $("modalContent").addEventListener("click", event => {
    const closeButton = event.target.closest('[data-action="close"]');
    if (closeButton) closeModal();

    const addButton = event.target.closest("[data-add-type]");
    if (addButton) addElement(addButton.dataset.addType);
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeModal();
  });
}

function startApp() {
  bindEvents();
  loadData();
  renderCategories();
  renderElements();
  renderProperties();
  renderScript();
  renderPreview();
}

startApp();
