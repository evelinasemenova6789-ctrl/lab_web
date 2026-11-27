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

if (USE_MOCK) {
    console.warn("API_KEY не задан: заказы обрабатывает локальная заглушка.");

    const realFetch = window.fetch.bind(window);

    window.fetch = async function (url, options) {
        const address = String(url);
        const method = ((options && options.method) || "GET").toUpperCase();

        if (address.indexOf("/labs/api/orders") !== -1 && method === "POST") {
            let body = {};

            try {
                body = JSON.parse(options.body);
            } catch (error) {
                return mockResponse({ error: "Некорректный JSON" }, 400);
            }

            const required = ["full_name", "email", "phone", "delivery_address", "delivery_type", "drink_id"];
            const missing = required.filter(function (field) {
                return body[field] === undefined || body[field] === "";
            });

            if (missing.length) {
                return mockResponse({ error: "Не заполнены поля: " + missing.join(", ") }, 400);
            }

            if (body.delivery_type === "by_time" && !body.delivery_time) {
                return mockResponse({ error: "Укажите время доставки" }, 400);
            }

            console.log("Заказ (заглушка):", body);

            return mockResponse(Object.assign({ id: Date.now() }, body), 201);
        }

        return realFetch(url, options);
    };

    function mockResponse(body, status) {
        return new Response(JSON.stringify(body), {
            status: status || 200,
            headers: { "Content-Type": "application/json" }
        });
    }
}