const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();

const PORT = 3000;
const API_KEY = "e96201e0f5324b2e865d126bba46f8b0";
const STUDENT_ID = 1; // student_id "устанавливается сервером"

const DISHES_FILE = path.join(__dirname, "dishes7.json");
const DISHES_REMOTE =
    "https://raw.githubusercontent.com/evelinasemenova6789-ctrl/lab_web/main/dishes7.json";

// ---------- CORS ----------
app.use(function (req, res, next) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-API-Key");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
});

app.use(express.json());

// ---------- Данные ----------
let dishes = [];
let orders = [];
let nextOrderId = 1;

async function loadDishes() {
    let raw;

    if (fs.existsSync(DISHES_FILE)) {
        raw = JSON.parse(fs.readFileSync(DISHES_FILE, "utf8"));
        console.log("Блюда загружены из локального dishes7.json");
    } else {
        const response = await fetch(DISHES_REMOTE);
        if (!response.ok) throw new Error("Не удалось скачать блюда: " + response.status);
        raw = await response.json();
        fs.writeFileSync(DISHES_FILE, JSON.stringify(raw, null, 2));
        console.log("Блюда скачаны с GitHub и сохранены в dishes7.json");
    }

    dishes = raw.map(function (dish, index) {
        return Object.assign({}, dish, {
            id: dish.id !== undefined ? Number(dish.id) : index + 1
        });
    });
}

// ---------- Проверка API-ключа (для POST / PUT / DELETE) ----------
function requireKey(req, res, next) {
    const auth = req.get("Authorization") || "";
    const key = req.get("X-API-Key") || req.query.api_key || "";

    if (!auth.startsWith("Bearer ") && !key) {
        return res.status(401).json({ error: "API-ключ не передан" });
    }

    const bearer = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if ((bearer && bearer !== API_KEY) || (key && key !== API_KEY)) {
        return res.status(401).json({ error: "API-ключ неверный" });
    }

    next();
}

// ---------- Валидация заказа ----------
const REQUIRED_FIELDS = ["full_name", "email", "phone", "delivery_address", "delivery_type"];
const ALLOWED_FIELDS = [
    "full_name", "email", "subscribe", "phone", "delivery_address",
    "delivery_type", "delivery_time", "comment",
    "soup_id", "main_course_id", "salad_id", "drink_id", "dessert_id"
];
const DISH_ID_FIELDS = ["soup_id", "main_course_id", "salad_id", "drink_id", "dessert_id"];

function pickAllowed(body) {
    const result = {};
    ALLOWED_FIELDS.forEach(function (field) {
        if (body[field] !== undefined && body[field] !== null) {
            result[field] = body[field];
        }
    });
    return result;
}

function validateOrder(data, isFull) {
    if (isFull) {
        for (const field of REQUIRED_FIELDS) {
            if (data[field] === undefined || String(data[field]).trim() === "") {
                return "Не заполнено обязательное поле: " + field;
            }
        }
    }

    if (data.delivery_type !== undefined &&
        !["now", "by_time"].includes(data.delivery_type)) {
        return "delivery_type должен быть now или by_time";
    }

    const type = data.delivery_type;
    if (isFull && type === "by_time" && !data.delivery_time) {
        return "Для доставки ко времени нужно поле delivery_time";
    }

    for (const field of DISH_ID_FIELDS) {
        if (data[field] !== undefined) {
            const id = Number(data[field]);
            if (!dishes.some(function (d) { return d.id === id; })) {
                return "Блюдо не найдено: " + field + " = " + data[field];
            }
            data[field] = id;
        }
    }

    return null;
}

// ---------- Роутер API ----------
const api = express.Router();

// Блюда
api.get("/dishes", function (req, res) {
    res.json(dishes);
});

api.get("/dishes/:id", function (req, res) {
    const id = Number(req.params.id);
    const dish = dishes.find(function (d) { return d.id === id; });
    if (!dish) return res.status(404).json({ error: "Блюдо не найдено" });
    res.json(dish);
});

// Заказы
api.get("/orders", function (req, res) {
    res.json(orders);
});

api.get("/orders/:id", function (req, res) {
    const id = Number(req.params.id);
    const order = orders.find(function (o) { return o.id === id; });
    if (!order) return res.status(404).json({ error: "Заказ не найден" });
    res.json(order);
});

api.post("/orders", requireKey, function (req, res) {
    const data = pickAllowed(req.body || {});

    const error = validateOrder(data, true);
    if (error) return res.status(400).json({ error: error });

    const now = new Date().toISOString();
    const order = Object.assign({}, data, {
        id: nextOrderId++,
        student_id: STUDENT_ID,
        created_at: now,
        updated_at: now
    });

    orders.push(order);
    console.log("Заказ создан:", order);
    res.status(201).json(order);
});

api.put("/orders/:id", requireKey, function (req, res) {
    const id = Number(req.params.id);
    const order = orders.find(function (o) { return o.id === id; });
    if (!order) return res.status(404).json({ error: "Заказ не найден" });

    const data = pickAllowed(req.body || {});

    const error = validateOrder(data, false);
    if (error) return res.status(400).json({ error: error });

    Object.assign(order, data, { updated_at: new Date().toISOString() });

    if (order.delivery_type === "now") delete order.delivery_time;

    console.log("Заказ обновлён:", order);
    res.json(order);
});

api.delete("/orders/:id", requireKey, function (req, res) {
    const id = Number(req.params.id);
    const index = orders.findIndex(function (o) { return o.id === id; });
    if (index === -1) return res.status(404).json({ error: "Заказ не найден" });

    const removed = orders.splice(index, 1)[0];
    console.log("Заказ удалён:", removed);
    res.json(removed);
});

app.use("/labs/api", api);
app.use("/api", api);

// ---------- Статика (html / css / js) ----------
app.use(express.static(__dirname));

// ---------- Старт ----------
loadDishes()
    .then(function () {
        app.listen(PORT, function () {
            console.log("Сервер: http://localhost:" + PORT);
            console.log("Блюд: " + dishes.length);
        });
    })
    .catch(function (error) {
        console.error("Не удалось загрузить блюда:", error.message);
        process.exit(1);
    });