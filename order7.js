const categoryNames = {
    soup: "Суп",
    mainDish: "Главное блюдо",
    salad: "Салат",
    drink: "Напиток",
    dessert: "Десерт"
};

const order = {
    soup: null,
    mainDish: null,
    salad: null,
    drink: null,
    dessert: null
};

const validLunches = [
    ["soup", "mainDish", "salad", "drink"],
    ["soup", "mainDish", "drink"],
    ["soup", "salad", "drink"],
    ["mainDish", "salad", "drink"],
    ["mainDish", "drink"]
];

function addDishToOrder(dish) {
    order[dish.category] = dish;
    updateOrder();
}

function updateOrder() {
    const summary = document.getElementById("order-summary");
    const categories = Object.keys(order);

    let total = 0;

    summary.innerHTML = "";

    categories.forEach(function (category) {
        const dish = order[category];
        const hiddenInput = document.getElementById("hidden-" + category);

        if (hiddenInput) {
            hiddenInput.value = dish ? dish.name : "";
        }

        if (!dish) return;

        total += dish.price;

        const item = document.createElement("div");
        item.className = "order-item";

        const name = document.createElement("span");
        name.textContent = categoryNames[category] + ": " + dish.name;

        const price = document.createElement("span");
        price.textContent = dish.price + " ₽";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-dish";
        removeButton.textContent = "×";
        removeButton.setAttribute("aria-label", "Удалить блюдо");

        removeButton.addEventListener("click", function () {
            order[category] = null;
            updateOrder();

            document.querySelectorAll(
                '.dish-item[data-category="' + category + '"]'
            ).forEach(function (card) {
                card.classList.remove("selected");
            });
        });

        item.append(name, price, removeButton);
        summary.appendChild(item);
    });

    if (total === 0) {
        summary.innerHTML =
            '<p class="order-empty">Ничего не выбрано</p>';
    } else {
        const totalElement = document.createElement("p");
        totalElement.className = "order-total";
        totalElement.textContent = "Итого: " + total + " ₽";
        summary.appendChild(totalElement);
    }
}

function validateLunch() {
    const selected = Object.keys(order).filter(function (category) {
        return order[category] !== null && category !== "dessert";
    });

    return validLunches.some(function (lunch) {
        return lunch.length === selected.length &&
            lunch.every(function (category) {
                return selected.includes(category);
            });
    });
}

function getValidationMessage() {
    const selected = Object.keys(order).filter(function (category) {
        return order[category] !== null && category !== "dessert";
    });

    if (selected.length === 0) {
        return "Ничего не выбрано. Выберите блюда для заказа.";
    }

    const selectedSet = new Set(selected);

    let bestLunch = validLunches[0];
    let bestScore = Infinity;

    validLunches.forEach(function (lunch) {
        const missing = lunch.filter(function (category) {
            return !selectedSet.has(category);
        });

        const extra = selected.filter(function (category) {
            return !lunch.includes(category);
        });

        const score = missing.length + extra.length;

        if (score < bestScore) {
            bestScore = score;
            bestLunch = lunch;
        }
    });

    const missing = bestLunch
        .filter(function (category) {
            return !selectedSet.has(category);
        })
        .map(function (category) {
            return categoryNames[category].toLowerCase();
        });

    const extra = selected.filter(function (category) {
        return !bestLunch.includes(category);
    });

    let message = "Состав заказа не соответствует ни одному варианту ланча.";

    if (missing.length) {
        message += " Добавьте: " + missing.join(", ") + ".";
    }

    if (extra.length) {
        message += " Уберите лишнее: " +
            extra.map(function (category) {
                return categoryNames[category].toLowerCase();
            }).join(", ") + ".";
    }

    return message;
}

function showNotification(message) {
    const overlay = document.createElement("div");
    overlay.className = "notification-overlay";

    const modal = document.createElement("div");
    modal.className = "notification-modal";

    const text = document.createElement("p");
    text.textContent = message;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Окей 👌";

    button.addEventListener("click", function () {
        overlay.remove();
    });

    overlay.addEventListener("click", function (event) {
        if (event.target === overlay) {
            overlay.remove();
        }
    });

    modal.append(text, button);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
}

document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("order-form");

    const deliveryRadios = document.querySelectorAll(
        'input[name="delivery_time_type"]'
    );

    const deliveryGroup = document.getElementById("delivery-time-group");
    const deliveryInput = document.getElementById("delivery-time");

    deliveryRadios.forEach(function (radio) {
        radio.addEventListener("change", function () {
            const specified = document.querySelector(
                'input[name="delivery_time_type"]:checked'
            ).value === "specified";

            deliveryGroup.hidden = !specified;
            deliveryInput.required = specified;
        });
    });

    form.addEventListener("submit", function (event) {
        if (!validateLunch()) {
            event.preventDefault();
            showNotification(getValidationMessage());
        }
    });

    form.addEventListener("reset", function () {
        Object.keys(order).forEach(function (category) {
            order[category] = null;
        });

        setTimeout(function () {
            updateOrder();

            document.querySelectorAll(".dish-item.selected").forEach(
                function (card) {
                    card.classList.remove("selected");
                }
            );

            deliveryGroup.hidden = true;
            deliveryInput.required = false;
        }, 0);
    });
});