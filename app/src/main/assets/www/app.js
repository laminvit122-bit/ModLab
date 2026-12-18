const $ = s => document.querySelector(s);

const state = {
    projects: [],
    current: null,
    selected: null,
    blocks: []
};

function toast(message) {
    const el = $("#toast");
    el.textContent = message;
    el.classList.add("show");

    setTimeout(() => {
        el.classList.remove("show");
    }, 2000);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function showScreen(id) {
    ["warningScreen", "homeScreen", "editorScreen"]
        .forEach(s => $("#" + s).classList.add("hidden"));

    $("#" + id).classList.remove("hidden");
}

function saveDatabase() {
    try {
        localStorage.setItem(
            "modlab_projects",
            JSON.stringify(state.projects)
        );
    } catch (e) {
        toast("Недостаточно места для сохранения");
    }
}

function loadDatabase() {
    try {
        state.projects = JSON.parse(
            localStorage.getItem("modlab_projects") || "[]"
        );
    } catch (e) {
        state.projects = [];
    }

    renderProjects();
}

// FIRST LAUNCH

$("#accept").onchange = e => {
    $("#continue").disabled = !e.target.checked;
};

$("#continue").disabled = true;

$("#continue").onclick = () => {
    localStorage.setItem("modlab_accepted", "yes");
    showScreen("homeScreen");
};

// PROJECT LIST

function renderProjects() {
    const container = $("#projects");

    $("#projectCount").textContent = state.projects.length;

    if (!state.projects.length) {
        container.innerHTML = `
            <div class="empty">
                <div>▧</div>
                <b>Пока нет проектов</b>
                <p>Создай свой первый проект.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.projects.map(p => `
        <div class="project-card">
            <div>
                <b>${escapeHTML(p.name)}</b>
                <small>${escapeHTML(p.game)}</small>
            </div>

            <button class="primary small"
                data-open="${p.id}">
                Открыть
            </button>
        </div>
    `).join("");

    document.querySelectorAll("[data-open]").forEach(btn => {
        btn.onclick = () => openProject(btn.dataset.open);
    });
}

// CREATE PROJECT

function createProject() {
    $("#modalTitle").textContent = "Создание проекта";

    $("#modalBody").innerHTML = `
        <p class="muted">Название проекта</p>

        <input
            id="newProjectName"
            type="text"
            value="My First Project"
        >

        <p class="muted">Выбери игру</p>

        <button class="game-option" data-game="Demo Scene">
            ✦ Demo Scene — тестовая среда
        </button>

        <button class="game-option" data-game="Minecraft">
            ▦ Minecraft
        </button>

        <button class="game-option" data-game="Standoff 2">
            ◈ Standoff 2
        </button>

        <button class="game-option" data-game="Other">
            ＋ Другая игра
        </button>
    `;

    $("#modal").classList.remove("hidden");

    document.querySelectorAll("[data-game]").forEach(btn => {
        btn.onclick = () => {
            const name = $("#newProjectName").value.trim()
                || "Untitled Project";

            const project = {
                id: Date.now().toString(),
                name,
                game: btn.dataset.game,
                items: [],
                blocks: [],
                code: ""
            };

            state.projects.unshift(project);

            saveDatabase();
            closeModal();
            openProject(project.id);
        };
    });
}

function closeModal() {
    $("#modal").classList.add("hidden");
}

$("#createProject").onclick = createProject;
$("#closeModal").onclick = closeModal;

$("#modal").onclick = e => {
    if (e.target.id === "modal") closeModal();
};

// OPEN PROJECT

function openProject(id) {
    state.current = state.projects.find(p => p.id === id);

    if (!state.current) return;

    state.selected = null;
    state.blocks = state.current.blocks || [];

    $("#projectName").textContent = state.current.name;
    $("#gameName").textContent = state.current.game;
    $("#codeEditor").value = state.current.code || "";

    renderCanvas();
    renderProperties();
    renderBlocks();

    showScreen("editorScreen");
    switchPage("design");
}

// SAVE

function saveProject() {
    if (!state.current) return;

    state.current.blocks = state.blocks;
    state.current.code = $("#codeEditor").value;

    saveDatabase();
    renderProjects();

    toast("Проект сохранён");
}

$("#save").onclick = saveProject;

$("#back").onclick = () => {
    saveProject();
    showScreen("homeScreen");
};

// EDITOR NAVIGATION

function switchPage(page) {
    document.querySelectorAll(".tab").forEach(tab => {
        tab.classList.toggle(
            "active",
            tab.dataset.page === page
        );
    });

    ["design", "blocks", "code", "preview"].forEach(p => {
        $("#" + p + "Page").classList.toggle(
            "hidden",
            p !== page
        );
    });

    if (page === "preview") renderPreview();
}

document.querySelectorAll(".tab").forEach(tab => {
    tab.onclick = () => switchPage(tab.dataset.page);
});

// GUI BUILDER

const defaultLabels = {
    text: "Новый текст",
    button: "Новая кнопка",
    toggle: "Переключатель",
    slider: "Ползунок",
    tab: "Новая вкладка",
    image: "Изображение"
};

function addElement(type, imageData = "") {
    if (!state.current) return;

    const item = {
        id: Date.now().toString() + Math.random(),
        type,
        label: defaultLabels[type],
        color: "#10C7E8",
        image: imageData,
        enabled: false,
        value: 50
    };

    state.current.items.push(item);
    state.selected = item.id;

    renderCanvas();
    renderProperties();
}

document.querySelectorAll("[data-add]").forEach(btn => {
    btn.onclick = () => addElement(btn.dataset.add);
});

// IMAGE IMPORT

$("#addImage").onclick = () => {
    $("#imageInput").click();
};

$("#imageInput").onchange = e => {
    const file = e.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        toast("Выбери изображение");
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        toast("Изображение слишком большое. Максимум 2 МБ.");
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        addElement("image", reader.result);
        toast("Изображение добавлено");
    };

    reader.readAsDataURL(file);

    e.target.value = "";
};

// RENDER CANVAS

function renderCanvas() {
    const canvas = $("#canvas");

    canvas.innerHTML = "";

    if (!state.current.items.length) {
        canvas.innerHTML = `
            <div class="canvas-empty">
                Добавь первый элемент
            </div>
        `;
        return;
    }

    state.current.items.forEach(item => {
        const el = document.createElement("div");

        el.className = "gui-item";

        if (item.id === state.selected) {
            el.classList.add("selected");
        }

        el.dataset.id = item.id;

        if (item.type === "image") {
            const img = document.createElement("img");
            img.src = item.image;
            img.alt = item.label;
            el.appendChild(img);

        } else if (item.type === "toggle") {
            const label = document.createElement("span");
            label.textContent = item.label;

            const input = document.createElement("input");
            input.type = "checkbox";
            input.checked = item.enabled;

            input.onchange = () => {
                item.enabled = input.checked;
            };

            el.append(label, input);

        } else if (item.type === "slider") {
            const label = document.createElement("span");
            label.textContent = item.label;

            const input = document.createElement("input");
            input.type = "range";
            input.min = 0;
            input.max = 100;
            input.value = item.value;

            input.oninput = () => {
                item.value = Number(input.value);
            };

            el.append(label, input);

        } else {
            el.textContent = item.label;
        }

        el.style.borderColor = item.color;

        el.onclick = e => {
            e.stopPropagation();

            state.selected = item.id;

            renderCanvas();
            renderProperties();
        };

        canvas.appendChild(el);
    });
}

// ELEMENT PROPERTIES

function renderProperties() {
    const body = $("#propertiesContent");

    const item = state.current?.items.find(
        x => x.id === state.selected
    );

    if (!item) {
        body.textContent = "Выбери элемент на холсте.";
        return;
    }

    body.innerHTML = `
        <div class="property-grid">

            <label>
                Название

                <input
                    id="elementName"
                    type="text"
                    value="${escapeHTML(item.label)}"
                >
            </label>

            <label>
                Цвет

                <input
                    id="elementColor"
                    type="color"
                    value="${item.color}"
                >
            </label>

        </div>

        <p>Тип: ${item.type}</p>
    `;

    $("#elementName").oninput = e => {
        item.label = e.target.value;
        renderCanvas();
    };

    $("#elementColor").oninput = e => {
        item.color = e.target.value;
        renderCanvas();
    };
}

// DELETE ELEMENT

$("#deleteElement").onclick = () => {
    if (!state.selected || !state.current) return;

    state.current.items = state.current.items.filter(
        x => x.id !== state.selected
    );

    state.selected = null;

    renderCanvas();
    renderProperties();

    toast("Элемент удалён");
};

// VISUAL SCRIPTING

const blockTypes = [
    {
        value: "click",
        label: "При нажатии"
    },
    {
        value: "highlight",
        label: "Подсветить объект тестовой сцены"
    },
    {
        value: "changeColor",
        label: "Изменить цвет GUI"
    },
    {
        value: "message",
        label: "Показать сообщение"
    },
    {
        value: "scene",
        label: "Открыть тестовую сцену"
    }
];

function renderBlocks() {
    const container = $("#blockList");

    if (!state.blocks.length) {
        container.innerHTML = `
            <div class="empty">
                <b>Нет блоков</b>
                <p>Добавь первый блок.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = state.blocks.map((block, index) => `
        <div class="block-card ${block.kind}">

            <button data-remove="${index}">
                Удалить ×
            </button>

            <p>
                ${block.kind === "event" ? "СОБЫТИЕ" : "ДЕЙСТВИЕ"}
            </p>

            <select data-type="${index}">
                ${blockTypes.map(type => `
                    <option
                        value="${type.value}"
                        ${block.type === type.value ? "selected" : ""}
                    >
                        ${type.label}
                    </option>
                `).join("")}
            </select>

            <input
                data-value="${index}"
                value="${escapeHTML(block.value)}"
                placeholder="Название объекта или параметр"
            >

        </div>
    `).join("");

    document.querySelectorAll("[data-remove]").forEach(btn => {
        btn.onclick = () => {
            state.blocks.splice(Number(btn.dataset.remove), 1);
            renderBlocks();
        };
    });

    document.querySelectorAll("[data-type]").forEach(select => {
        select.onchange = () => {
            const block = state.blocks[Number(select.dataset.type)];

            block.type = select.value;
            block.kind = block.type === "click" ? "event" : "action";

            renderBlocks();
        };
    });

    document.querySelectorAll("[data-value]").forEach(input => {
        input.oninput = () => {
            state.blocks[Number(input.dataset.value)].value =
                input.value;
        };
    });
}

$("#addBlock").onclick = () => {
    const isFirst = state.blocks.length === 0;

    state.blocks.push({
        kind: isFirst ? "event" : "action",
        type: isFirst ? "click" : "highlight",
        value: ""
    });

    renderBlocks();
};

// PREVIEW

function renderPreview() {
    const gui = $("#previewGui");

    gui.innerHTML = "<b>MY MENU</b>";

    state.current.items.forEach(item => {
        const el = document.createElement("div");

        el.style.marginTop = "7px";
        el.style.color = item.color;
        el.textContent = item.label;

        gui.appendChild(el);
    });
}

function runPreview() {
    const stage = $("#stage");
    const log = $("#previewLog");

    const messages = [];

    stage.querySelectorAll(".demo-object").forEach(obj => {
        obj.style.outline = "none";
        obj.style.filter = "none";
    });

    state.blocks.forEach(block => {
        switch (block.type) {

            case "highlight":
                stage.querySelectorAll(".demo-object").forEach(obj => {
                    obj.style.outline = "3px solid red";
                    obj.style.filter = "drop-shadow(0 0 12px red)";
                });

                messages.push(
                    "Объекты демонстрационной сцены подсвечены."
                );
                break;

            case "changeColor":
                $("#previewGui").style.borderColor =
                    block.value || "#10C7E8";

                messages.push("Цвет GUI изменён.");
                break;

            case "message":
                messages.push(block.value || "Сценарий выполнен.");
                break;

            case "scene":
                messages.push("Тестовая сцена активна.");
                break;

            case "click":
                messages.push("Событие готово.");
                break;
        }
    });

    log.textContent = messages.length
        ? messages.join(" ")
        : "Предпросмотр запущен. Добавь действия в Visual Scripting.";
}

$("#runPreview").onclick = runPreview;

// EXTRA BUTTONS

$("#settings").onclick = () => {
    toast("Настройки появятся в следующей версии");
};

$("#library").onclick = () => {
    toast("Библиотека ассетов появится в следующей версии");
};

$("#help").onclick = () => {
    $("#modalTitle").textContent = "Помощь";

    $("#modalBody").innerHTML = `
        <p>
            1. Создай проект.<br>
            2. Выбери игру.<br>
            3. Добавь элементы GUI.<br>
            4. Настрой их свойства.<br>
            5. Собери сценарий.<br>
            6. Опробуй результат.
        </p>
    `;

    $("#modal").classList.remove("hidden");
};

// INITIALIZATION

loadDatabase();

if (localStorage.getItem("modlab_accepted") === "yes") {
    showScreen("homeScreen");
} else {
    showScreen("warningScreen");
}
