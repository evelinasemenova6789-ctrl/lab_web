const orderFieldIds = {
    soup: "soup_id",
    mainDish: "main_course_id",
    salad: "salad_id",
    drink: "drink_id",
    dessert: "dessert_id"
};

const compositionLabels = {
    soup: "Суп",
    mainDish: "Основное блюдо",
    salad: "Салат/стартер",
    drink: "Напиток",
    dessert: "Десерт"
};

const DELIVERY_NOW_TEXT = "Как можно скорее (с 7:00 до 23:00)";

function createIcon(inner) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        inner + "</svg>";
}

const icons = {
    view: createIcon(
        '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>' +
        '<circle cx="12" cy="12" r="3"></circle>'
    ),
    edit: createIcon(
        '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>'
    ),
    remove: createIcon(
        '<polyline points="3 6 5 6 21 6"></polyline>' +
        '<path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>' +
        '<path d="M10 11v6"></path><path d="M14 11v6"></path>' +
        '<path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>'
    )
};

let orders = [];

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

async function apiRequest(url, options) {
    const response = await fetch(url, options);

    let data = null;

    try {
        data = await response.json();
    } catch (error) {
        data = null;
    }

    if (!response.ok) {
        const message = data && data.error
            ? data.error
            : "Ошибка сервера: HTTP " + response.status;
        throw new Error(message);
    }

    return data;
}

function jsonRequest(method, payload) {
    return {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    };
}

function pad(value) {
    return String(value).padStart(2, "0");
}

function parseDate(value) {
    const time = new Date(String(value || "").replace(" ", "T")).getTime();
    return Number.isNaN(time) ? null : time;
}

function formatDateTime(value) {
    const time = parseDate(value);

    if (time === null) {
        return value ? String(value) : "—";
    }

    const date = new Date(time);

    return pad(date.getDate()) + "." + pad(date.getMonth() + 1) + "." + date.getFullYear() +
        " " + pad(date.getHours()) + ":" + pad(date.getMinutes());
}

function formatPrice(value) {
    return value + " ₽";
}

function isTimeInPast(value) {
    const now = new Date();
    const parts = value.split(":").map(Number);
    return parts[0] * 60 + parts[1] < now.getHours() * 60 + now.getMinutes();
}

function getDeliveryText(order) {
    if (order.delivery_type === "by_time") {
        return String(order.delivery_time || "").slice(0, 5) || "—";
    }

    return DELIVERY_NOW_TEXT;
}

function findDish(id) {
    return dishes.find(function (dish) {
        return Number(dish.id) === Number(id);
    });
}

function getOrderItems(order) {
    return CATEGORIES
        .filter(function (category) {
            const id = order[orderFieldIds[category]];
            return id !== null && id !== undefined;
        })
        .map(function (category) {
            const id = order[orderFieldIds[category]];
            return { category: category, id: id, dish: findDish(id) };
        });
}

function getItemName(item) {
    return item.dish ? item.dish.name : "Блюдо №" + item.id;
}

function getOrderTotal(order) {
    return getOrderItems(order).reduce(function (sum, item) {
        return sum + (item.dish ? item.dish.price : 0);
    }, 0);
}

function sortOrders() {
    return orders.slice().sort(function (a, b) {
        return (parseDate(b.created_at) || 0) - (parseDate(a.created_at) || 0) || b.id - a.id;
    });
}

function createCell(text, className) {
    return createElement("td", className, text);
}

function createIconButton(name, label, className, handler) {
    const button = createElement("button", "icon-btn" + (className ? " " + className : ""));
    button.type = "button";
    button.title = label;
    button.setAttribute("aria-label", label);
    button.innerHTML = icons[name];
    button.addEventListener("click", handler);
    return button;
}

function createActionsCell(order) {
    const cell = document.createElement("td");
    const actions = createElement("div", "order-actions");

    actions.append(
        createIconButton("view", "Подробнее", "", function () {
            showOrderDetails(order);
        }),
        createIconButton("edit", "Редактирование", "", function () {
            showOrderEditor(order);
        }),
        createIconButton("remove", "Удаление", "danger", function () {
            showOrderRemoval(order);
        })
    );

    cell.appendChild(actions);
    return cell;
}

function createOrderRow(order, number) {
    const row = document.createElement("tr");

    const names = getOrderItems(order).map(function (item) {
        return getItemName(item);
    }).join(", ");

    row.append(
        createCell(String(number)),
        createCell(formatDateTime(order.created_at)),
        createCell(names || "—", "col-composition"),
        createCell(formatPrice(getOrderTotal(order))),
        createCell(getDeliveryText(order)),
        createActionsCell(order)
    );

    return row;
}

function renderOrders() {
    const loading = document.getElementById("orders-loading");
    const empty = document.getElementById("orders-empty");
    const wrap = document.getElementById("orders-table-wrap");
    const body = document.getElementById("orders-body");
    const sorted = sortOrders();

    body.innerHTML = "";

    sorted.forEach(function (order, index) {
        body.appendChild(createOrderRow(order, index + 1));
    });

    loading.hidden = true;
    empty.hidden = sorted.length > 0;
    wrap.hidden = sorted.length === 0;
}

function openModal(title, content, buttons) {
    const overlay = createElement("div", "modal-overlay");
    const dialog = createElement("div", "modal-window");
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    dialog.setAttribute("aria-label", title);
    dialog.tabIndex = -1;

    const header = createElement("div", "modal-header");
    const heading = createElement("h3", "modal-title", title);
    const closeButton = createElement("button", "modal-close", "×");
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Закрыть");
    header.append(heading, closeButton);

    const body = createElement("div", "modal-body");
    body.appendChild(content);

    const footer = createElement("div", "modal-footer");

    function handleKey(event) {
        if (event.key === "Escape") {
            close();
        }
    }

    function close() {
        document.removeEventListener("keydown", handleKey);
        document.body.classList.remove("modal-open");
        overlay.remove();
    }

    const modal = { close: close };

    buttons.forEach(function (config) {
        const button = createElement(
            "button",
            "modal-btn" + (config.className ? " " + config.className : ""),
            config.label
        );
        button.type = "button";
        button.addEventListener("click", function () {
            config.onClick(modal, button);
        });
        footer.appendChild(button);
    });

    closeButton.addEventListener("click", close);
    document.addEventListener("keydown", handleKey);

    dialog.append(header, body, footer);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);
    document.body.classList.add("modal-open");
    dialog.focus();

    return modal;
}

function createInfoRow(label, value) {
    const row = createElement("div", "info-row");
    row.append(
        createElement("span", "info-label", label),
        createElement("span", "info-value", value)
    );
    return row;
}

function createFormRow(labelText, control) {
    const row = createElement("div", "form-row");
    const label = createElement(control.id ? "label" : "span", "info-label", labelText);

    if (control.id) {
        label.htmlFor = control.id;
    }

    row.append(label, control);
    return row;
}

function createInput(type, name, value, required) {
    const input = createElement("input", "edit-input");
    input.type = type;
    input.name = name;
    input.id = "edit-" + name;
    input.value = value;
    input.required = required;
    return input;
}

function createRadio(name, value, text, checked) {
    const label = createElement("label", "radio-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = value;
    input.checked = checked;
    label.append(input, createElement("span", "", text));
    return { label: label, input: input };
}

function appendComposition(container, order) {
    container.appendChild(createElement("h4", "modal-section-title", "Состав заказа"));

    getOrderItems(order).forEach(function (item) {
        const value = item.dish
            ? item.dish.name + " (" + formatPrice(item.dish.price) + ")"
            : getItemName(item);

        container.appendChild(createInfoRow(compositionLabels[item.category], value));
    });

    container.appendChild(
        createElement("p", "modal-total", "Стоимость: " + formatPrice(getOrderTotal(order)))
    );
}

function showOrderDetails(order) {
    const content = createElement("div", "modal-content");

    content.append(
        createInfoRow("Дата оформления", formatDateTime(order.created_at)),
        createElement("h4", "modal-section-title", "Доставка"),
        createInfoRow("Имя получателя", order.full_name || "—"),
        createInfoRow("Адрес доставки", order.delivery_address || "—"),
        createInfoRow("Время доставки", getDeliveryText(order)),
        createInfoRow("Телефон", order.phone || "—"),
        createInfoRow("Email", order.email || "—"),
        createElement("h4", "modal-section-title", "Комментарий"),
        createElement("p", "modal-text", order.comment || "—")
    );

    appendComposition(content, order);

    openModal("Просмотр заказа", content, [
        {
            label: "Ок",
            onClick: function (modal) {
                modal.close();
            }
        }
    ]);
}

function showOrderEditor(order) {
    const form = createElement("form", "edit-form");

    form.addEventListener("submit", function (event) {
        event.preventDefault();
    });

    const nameInput = createInput("text", "full_name", order.full_name || "", true);
    const addressInput = createInput("text", "delivery_address", order.delivery_address || "", true);
    const phoneInput = createInput("tel", "phone", order.phone || "", true);
    const emailInput = createInput("email", "email", order.email || "", true);
    const timeInput = createInput(
        "time",
        "delivery_time",
        String(order.delivery_time || "").slice(0, 5),
        false
    );

    timeInput.min = "07:00";
    timeInput.max = "23:00";
    timeInput.step = "300";

    const commentArea = createElement("textarea", "edit-textarea");
    commentArea.name = "comment";
    commentArea.rows = 3;
    commentArea.value = order.comment || "";
    commentArea.setAttribute("aria-label", "Комментарий");

    const isByTime = order.delivery_type === "by_time";
    const nowRadio = createRadio("delivery_type", "now", "Как можно скорее", !isByTime);
    const timedRadio = createRadio("delivery_type", "by_time", "Ко времени", isByTime);
    const typeGroup = createElement("div", "radio-list");
    typeGroup.append(nowRadio.label, timedRadio.label);

    function syncTimeField() {
        const byTime = timedRadio.input.checked;
        timeInput.disabled = !byTime;
        timeInput.required = byTime;
    }

    nowRadio.input.addEventListener("change", syncTimeField);
    timedRadio.input.addEventListener("change", syncTimeField);
    syncTimeField();

    form.append(
        createInfoRow("Дата оформления", formatDateTime(order.created_at)),
        createElement("h4", "modal-section-title", "Доставка"),
        createFormRow("Имя получателя", nameInput),
        createFormRow("Адрес доставки", addressInput),
        createFormRow("Тип доставки", typeGroup),
        createFormRow("Время доставки", timeInput),
        createFormRow("Телефон", phoneInput),
        createFormRow("Email", emailInput),
        createElement("h4", "modal-section-title", "Комментарий"),
        commentArea
    );

    appendComposition(form, order);

    async function applyChanges(modal, button) {
        if (!form.reportValidity()) {
            return;
        }

        const byTime = timedRadio.input.checked;

        const values = {
            full_name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            phone: phoneInput.value.trim(),
            delivery_address: addressInput.value.trim(),
            delivery_type: byTime ? "by_time" : "now",
            comment: commentArea.value.trim()
        };

        if (!values.full_name || !values.email || !values.phone || !values.delivery_address) {
            showNotification("Заполните все обязательные поля.");
            return;
        }

        const current = {
            full_name: order.full_name || "",
            email: order.email || "",
            phone: order.phone || "",
            delivery_address: order.delivery_address || "",
            delivery_type: order.delivery_type === "by_time" ? "by_time" : "now",
            comment: order.comment || ""
        };

        const changes = {};

        Object.keys(values).forEach(function (key) {
            if (values[key] !== current[key]) {
                changes[key] = values[key];
            }
        });

        if (byTime && timeInput.value !== String(order.delivery_time || "").slice(0, 5)) {
            changes.delivery_time = timeInput.value;
        }

        if (Object.keys(changes).length === 0) {
            modal.close();
            showNotification("Данные заказа не изменились.");
            return;
        }

        if (changes.delivery_time && isTimeInPast(changes.delivery_time)) {
            showNotification("Время доставки не может быть раньше текущего времени.");
            return;
        }

        button.disabled = true;

        try {
            const updated = await apiRequest(orderUrl(order.id), jsonRequest("PUT", changes));
            const merged = Object.assign(
                {},
                order,
                changes,
                updated && typeof updated === "object" ? updated : {}
            );

            orders = orders.map(function (item) {
                return item.id === order.id ? merged : item;
            });

            modal.close();
            renderOrders();
            showNotification("Заказ успешно изменён");
        } catch (error) {
            console.error(error);
            showNotification("Не удалось изменить заказ: " + error.message);
        } finally {
            button.disabled = false;
        }
    }

    openModal("Редактирование заказа", form, [
        {
            label: "Отмена",
            onClick: function (modal) {
                modal.close();
            }
        },
        {
            label: "Сохранить",
            className: "success",
            onClick: applyChanges
        }
    ]);
}

function showOrderRemoval(order) {
    const content = createElement(
        "p",
        "modal-question",
        "Вы уверены, что хотите удалить заказ?"
    );

    openModal("Удаление заказа", content, [
        {
            label: "Отмена",
            onClick: function (modal) {
                modal.close();
            }
        },
        {
            label: "Да",
            className: "danger",
            onClick: async function (modal, button) {
                button.disabled = true;

                try {
                    await apiRequest(orderUrl(order.id), { method: "DELETE" });

                    orders = orders.filter(function (item) {
                        return item.id !== order.id;
                    });

                    modal.close();
                    renderOrders();
                    showNotification("Заказ успешно удалён");
                } catch (error) {
                    console.error(error);
                    showNotification("Не удалось удалить заказ: " + error.message);
                } finally {
                    button.disabled = false;
                }
            }
        }
    ]);
}

async function loadOrders() {
    const data = await apiRequest(ORDERS_URL, {
        method: "GET",
        headers: {
            "Content-Type": "application/json", "X-API-Key": API_KEY, "Authorization": "Bearer " + API_KEY
        }
    });
    orders = Array.isArray(data) ? data : [];
}

document.addEventListener("DOMContentLoaded", async function () {
    try {
        await loadDishes();
        await loadOrders();
        renderOrders();
    } catch (error) {
        console.error(error);
        document.getElementById("orders-loading").hidden = true;
        showNotification("Не удалось загрузить заказы: " + error.message);
    }
});
