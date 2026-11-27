const CATEGORIES = ["soup", "mainDish", "salad", "drink", "dessert"];
const STORAGE_KEY = "lunchOrder";

const categoryNames = {
    soup: "Суп",
    mainDish: "Главное блюдо",
    salad: "Салат",
    drink: "Напиток",
    dessert: "Десерт"
};

const validLunches = [
    ["soup", "mainDish", "salad", "drink"],
    ["soup", "mainDish", "drink"],
    ["soup", "salad", "drink"],
    ["mainDish", "salad", "drink"],
    ["mainDish", "drink"]
];

function getSavedOrder() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
        return {};
    }
}

function saveOrder(order) {
    const ids = {};

    CATEGORIES.forEach(function (category) {
        if (order[category]) {
            ids[category] = order[category].id;
        }
    });

    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
}

function clearSavedOrder() {
    localStorage.removeItem(STORAGE_KEY);
}

function restoreOrder(order) {
    const saved = getSavedOrder();

    CATEGORIES.forEach(function (category) {
        order[category] = null;

        const id = saved[category];
        if (id === undefined || id === null) return;

        const dish = dishes.find(function (item) {
            return Number(item.id) === Number(id) && item.category === category;
        });

        if (dish) {
            order[category] = dish;
        }
    });
    saveOrder(order);
}

function calcTotal(order) {
    return CATEGORIES.reduce(function (sum, category) {
        return sum + (order[category] ? order[category].price : 0);
    }, 0);
}

function hasAnyDish(order) {
    return CATEGORIES.some(function (category) {
        return order[category];
    });
}

function getSelectedWithoutDessert(order) {
    return CATEGORIES.filter(function (category) {
        return order[category] && category !== "dessert";
    });
}

function validateLunch(order) {
    const selected = getSelectedWithoutDessert(order);

    return validLunches.some(function (lunch) {
        return lunch.length === selected.length &&
            lunch.every(function (category) {
                return selected.includes(category);
            });
    });
}

function getValidationMessage(order) {
    const selected = getSelectedWithoutDessert(order);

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

function createDishCard(dish, buttonLabel, onButtonClick) {
    const card = document.createElement("article");
    card.className = "dish-item";
    card.dataset.id = dish.id;
    card.dataset.category = dish.category;
    card.dataset.kind = dish.kind || "";

    const image = document.createElement("img");
    image.className = "food-img";
    image.src = dish.image;
    image.alt = dish.name;
    image.loading = "lazy";

    const price = document.createElement("p");
    price.className = "dish-price";
    price.textContent = dish.price + " ₽";

    const title = document.createElement("h3");
    title.className = "dish-title";
    title.textContent = dish.name;

    const weight = document.createElement("p");
    weight.className = "dish-weight";
    weight.textContent = dish.count;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "dish-add-btn";
    button.textContent = buttonLabel;

    button.addEventListener("click", function () {
        onButtonClick(dish, card);
    });

    card.append(image, price, title, weight, button);

    return card;
}
