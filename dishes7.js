const DISHES_URL =
    "https://raw.githubusercontent.com/evelinasemenova6789-ctrl/lab_web/main/dishes7.json";

const ORDERS_URL = "https://httpbin.org/post";

let dishes = [];

function normalizeCategory(raw) {
    const key = String(raw || "").toLowerCase().replace(/[^a-z]/g, "");

    const map = {
        soup: "soup",
        maindish: "mainDish",
        maincourse: "mainDish",
        main: "mainDish",
        salad: "salad",
        starter: "salad",
        saladstarter: "salad",
        drink: "drink",
        dessert: "dessert"
    };

    return map[key] || raw;
}

function normalizeCount(count, category) {
    if (typeof count === "number" || /^\d+$/.test(String(count).trim())) {
        return count + (category === "drink" ? " мл" : " г");
    }

    return count;
}

async function loadDishes() {
    const response = await fetch(DISHES_URL);

    if (!response.ok) {
        throw new Error("Ошибка загрузки блюд: HTTP " + response.status);
    }

    const data = await response.json();

    dishes = data.map(function (dish, index) {
        const category = normalizeCategory(dish.category);

        return Object.assign({}, dish, {
            id: dish.id !== undefined ? dish.id : index + 1,
            category: category,
            price: Number(dish.price),
            count: normalizeCount(dish.count, category)
        });
    });

    return dishes;
}