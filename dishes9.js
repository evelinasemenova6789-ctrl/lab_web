const API_BASE = "http://lab8-api.std-900.ist.mospolytech.ru";
const API_KEY = "";
const USE_MOCK = !API_KEY;

const GITHUB_DISHES_URL =
    "https://raw.githubusercontent.com/evelinasemenova6789-ctrl/lab_web/main/dishes7.json";

const DISHES_URL = USE_MOCK
    ? GITHUB_DISHES_URL
    : API_BASE + "/labs/api/dishes?api_key=" + encodeURIComponent(API_KEY);

const ORDERS_URL = API_BASE + "/labs/api/orders?api_key=" + encodeURIComponent(API_KEY);

let dishes = [];

function orderUrl(id) {
    return API_BASE + "/labs/api/orders/" + id + "?api_key=" + encodeURIComponent(API_KEY);
}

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

const MOCK_ORDERS_KEY = "mockOrders";
const MOCK_SEQ_KEY = "mockOrdersSeq";
const MOCK_ORDERS_LIMIT = 10;
const MOCK_STUDENT_ID = 1;

const MOCK_REQUIRED_FIELDS = [
    "full_name",
    "email",
    "phone",
    "delivery_address",
    "delivery_type",
    "drink_id"
];

const MOCK_WRITABLE_FIELDS = [
    "full_name",
    "email",
    "subscribe",
    "phone",
    "delivery_address",
    "delivery_type",
    "delivery_time",
    "comment",
    "soup_id",
    "main_course_id",
    "salad_id",
    "drink_id",
    "dessert_id"
];

function mockPad(value) {
    return String(value).padStart(2, "0");
}

function mockTimestamp() {
    const now = new Date();

    return now.getFullYear() + "-" + mockPad(now.getMonth() + 1) + "-" + mockPad(now.getDate()) +
        "T" + mockPad(now.getHours()) + ":" + mockPad(now.getMinutes()) + ":" + mockPad(now.getSeconds());
}

function mockResponse(body, status) {
    return new Response(JSON.stringify(body), {
        status: status || 200,
        headers: { "Content-Type": "application/json" }
    });
}

function mockReadOrders() {
    try {
        const raw = localStorage.getItem(MOCK_ORDERS_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        return [];
    }
}

function mockWriteOrders(list) {
    localStorage.setItem(MOCK_ORDERS_KEY, JSON.stringify(list));
}

function mockNextId() {
    const next = (Number(localStorage.getItem(MOCK_SEQ_KEY)) || 0) + 1;
    localStorage.setItem(MOCK_SEQ_KEY, String(next));
    return next;
}

function mockParseBody(options) {
    try {
        const parsed = JSON.parse(options && options.body);
        return parsed && typeof parsed === "object" ? parsed : null;
    } catch (error) {
        return null;
    }
}

function mockPickFields(source) {
    const result = {};

    MOCK_WRITABLE_FIELDS.forEach(function (field) {
        if (Object.prototype.hasOwnProperty.call(source, field)) {
            result[field] = source[field];
        }
    });

    return result;
}

function mockValidate(order, checkTime) {
    const missing = MOCK_REQUIRED_FIELDS.filter(function (field) {
        return order[field] === undefined || order[field] === null || order[field] === "";
    });

    if (missing.length) {
        return "Не заполнены обязательные поля: " + missing.join(", ");
    }

    if (order.delivery_type !== "now" && order.delivery_type !== "by_time") {
        return "Недопустимое значение delivery_type";
    }

    if (order.delivery_type === "by_time") {
        const match = /^(\d{2}):(\d{2})$/.exec(String(order.delivery_time || ""));

        if (!match) {
            return "Укажите время доставки в формате ЧЧ:ММ";
        }

        const minutes = Number(match[1]) * 60 + Number(match[2]);

        if (minutes < 420 || minutes > 1380 || minutes % 5 !== 0) {
            return "Доступное время доставки: с 7:00 до 23:00 с шагом 5 минут";
        }

        const now = new Date();

        if (checkTime && minutes < now.getHours() * 60 + now.getMinutes()) {
            return "Время доставки не может быть раньше текущего времени";
        }
    }

    return null;
}

function mockHandle(method, id, options) {
    const list = mockReadOrders();

    if (method === "GET" && id === null) {
        return mockResponse(list);
    }

    if (method === "POST" && id === null) {
        const body = mockParseBody(options);

        if (!body) {
            return mockResponse({ error: "Некорректный JSON" }, 400);
        }

        if (list.length >= MOCK_ORDERS_LIMIT) {
            return mockResponse({
                error: "Нельзя иметь больше " + MOCK_ORDERS_LIMIT + " заказов одновременно. Удалите один из прежних заказов."
            }, 400);
        }

        const order = Object.assign({
            subscribe: 0,
            delivery_time: null,
            comment: null,
            soup_id: null,
            main_course_id: null,
            salad_id: null,
            dessert_id: null
        }, mockPickFields(body));

        const error = mockValidate(order, true);

        if (error) {
            return mockResponse({ error: error }, 400);
        }

        if (order.delivery_type === "now") {
            order.delivery_time = null;
        }

        const timestamp = mockTimestamp();

        const created = Object.assign({ id: mockNextId() }, order, {
            created_at: timestamp,
            updated_at: timestamp,
            student_id: MOCK_STUDENT_ID
        });

        list.push(created);
        mockWriteOrders(list);

        return mockResponse(created, 201);
    }

    if (id === null) {
        return mockResponse({ error: "Метод не поддерживается" }, 405);
    }

    const index = list.findIndex(function (item) {
        return item.id === id;
    });

    if (index === -1) {
        return mockResponse({ error: "Заказ не найден" }, 404);
    }

    if (method === "GET") {
        return mockResponse(list[index]);
    }

    if (method === "PUT") {
        const body = mockParseBody(options);

        if (!body) {
            return mockResponse({ error: "Некорректный JSON" }, 400);
        }

        const merged = Object.assign({}, list[index], mockPickFields(body));
        const error = mockValidate(merged, Object.prototype.hasOwnProperty.call(body, "delivery_time"));

        if (error) {
            return mockResponse({ error: error }, 400);
        }

        if (merged.delivery_type === "now") {
            merged.delivery_time = null;
        }

        merged.updated_at = mockTimestamp();
        list[index] = merged;
        mockWriteOrders(list);

        return mockResponse(merged);
    }

    if (method === "DELETE") {
        const removed = list.splice(index, 1)[0];
        mockWriteOrders(list);

        return mockResponse(removed);
    }

    return mockResponse({ error: "Метод не поддерживается" }, 405);
}

if (USE_MOCK) {
    const realFetch = window.fetch.bind(window);

    window.fetch = async function (url, options) {
        const target = new URL(String(url), window.location.href);
        const match = target.pathname.match(/\/labs\/api\/orders(?:\/(\d+))?\/?$/);

        if (!match) {
            return realFetch(url, options);
        }

        const method = ((options && options.method) || "GET").toUpperCase();

        return mockHandle(method, match[1] ? Number(match[1]) : null, options);
    };
}