const order = {
    soup: null,
    mainDish: null,
    salad: null,
    drink: null,
    dessert: null
};

const summaryLabels = {
    soup: { title: "Суп", empty: "Не выбран" },
    mainDish: { title: "Главное блюдо", empty: "Не выбрано" },
    salad: { title: "Салат/стартер", empty: "Не выбран" },
    drink: { title: "Напиток", empty: "Не выбран" },
    dessert: { title: "Десерт", empty: "Не выбран" }
};

const idFields = {
    soup: "soup_id",
    mainDish: "main_course_id",
    salad: "salad_id",
    drink: "drink_id",
    dessert: "dessert_id"
};

function renderOrderCards() {
    const grid = document.getElementById("order-dishes");
    grid.innerHTML = "";

    CATEGORIES.forEach(function (category) {
        const dish = order[category];
        if (!dish) return;

        const card = createDishCard(dish, "Удалить", function () {
            removeDish(category, card);
        });

        grid.appendChild(card);
    });

    toggleEmptyMessage();
}

function removeDish(category, card) {
    order[category] = null;
    saveOrder(order);
    card.remove();
    updateSummary();
    toggleEmptyMessage();
}

function toggleEmptyMessage() {
    document.getElementById("empty-message").hidden = hasAnyDish(order);
}

function updateSummary() {
    const summary = document.getElementById("order-summary");
    summary.innerHTML = "";

    CATEGORIES.forEach(function (category) {
        const dish = order[category];
        const label = summaryLabels[category];

        const item = document.createElement("div");
        item.className = "summary-item";

        const title = document.createElement("b");
        title.textContent = label.title;

        const value = document.createElement("span");

        if (dish) {
            value.textContent = dish.name + " " + dish.price + " ₽";
        } else {
            value.textContent = label.empty;
            value.className = "not-selected";
        }

        item.append(title, value);
        summary.appendChild(item);
    });

    const total = document.createElement("div");
    total.className = "summary-item";

    const totalTitle = document.createElement("b");
    totalTitle.textContent = "Стоимость заказа";

    const totalValue = document.createElement("span");
    totalValue.textContent = calcTotal(order) + " ₽";

    total.append(totalTitle, totalValue);
    summary.appendChild(total);
}

function isTimeInPast(value) {
    const now = new Date();
    const parts = value.split(":").map(Number);
    return parts[0] * 60 + parts[1] < now.getHours() * 60 + now.getMinutes();
}

function buildPayload(form) {
    const data = new FormData(form);
    const deliveryType = data.get("delivery_type");

    const payload = {
        full_name: data.get("full_name").trim(),
        email: data.get("email").trim(),
        subscribe: form.elements.subscribe.checked ? 1 : 0,
        phone: data.get("phone").trim(),
        delivery_address: data.get("delivery_address").trim(),
        delivery_type: deliveryType
    };

    if (deliveryType === "by_time") {
        payload.delivery_time = data.get("delivery_time");
    }

    const comment = data.get("comment").trim();
    if (comment) {
        payload.comment = comment;
    }

    CATEGORIES.forEach(function (category) {
        if (order[category]) {
            payload[idFields[category]] = order[category].id;
        }
    });

    return payload;
}

async function sendOrder(payload) {
    const response = await fetch(ORDERS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });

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

function setupForm() {
    const form = document.getElementById("order-form");
    const submitButton = document.getElementById("submit-btn");
    const deliveryRadios = document.querySelectorAll('input[name="delivery_type"]');
    const deliveryGroup = document.getElementById("delivery-time-group");
    const deliveryInput = document.getElementById("delivery-time");

    deliveryRadios.forEach(function (radio) {
        radio.addEventListener("change", function () {
            const byTime = document.querySelector(
                'input[name="delivery_type"]:checked'
            ).value === "by_time";

            deliveryGroup.hidden = !byTime;
            deliveryInput.required = byTime;
        });
    });

    form.addEventListener("reset", function () {
        setTimeout(function () {
            deliveryGroup.hidden = true;
            deliveryInput.required = false;
        }, 0);
    });

    form.addEventListener("submit", async function (event) {
        event.preventDefault();

        if (!validateLunch(order)) {
            showNotification(getValidationMessage(order));
            return;
        }

        const deliveryType = new FormData(form).get("delivery_type");

        if (deliveryType === "by_time" && isTimeInPast(deliveryInput.value)) {
            showNotification("Время доставки не может быть раньше текущего времени.");
            return;
        }

        submitButton.disabled = true;

        try {
            await sendOrder(buildPayload(form));

            clearSavedOrder();

            CATEGORIES.forEach(function (category) {
                order[category] = null;
            });

            form.reset();
            renderOrderCards();
            updateSummary();

            showNotification("Заказ успешно оформлен! Спасибо 🎉");
        } catch (error) {
            console.error(error);
            showNotification("Не удалось оформить заказ: " + error.message);
        } finally {
            submitButton.disabled = false;
        }
    });
}

document.addEventListener("DOMContentLoaded", async function () {
    setupForm();
    updateSummary();
    toggleEmptyMessage();

    try {
        await loadDishes();
        restoreOrder(order);
        renderOrderCards();
        updateSummary();
    } catch (error) {
        console.error(error);
        showNotification("Не удалось загрузить данные заказа. Попробуйте обновить страницу.");
    }
});
