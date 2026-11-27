function renderDishes() {
    const categories = ["soup", "mainDish", "salad", "drink", "dessert"];

    categories.forEach(function (category) {
        const container = document.getElementById("grid-" + category);

        if (!container) return;

        container.innerHTML = "";

        dishes
            .filter(function (dish) {
                return dish.category === category;
            })
            .forEach(function (dish) {
                const card = document.createElement("article");
                card.className = "dish-item";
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
                button.textContent = "Добавить";

                button.addEventListener("click", function () {
                    addDishToOrder(dish);

                    document.querySelectorAll(
                        '.dish-item[data-category="' + category + '"]'
                    ).forEach(function (item) {
                        item.classList.remove("selected");
                    });

                    card.classList.add("selected");
                });

                card.append(
                    image,
                    price,
                    title,
                    weight,
                    button
                );

                container.appendChild(card);
            });
    });

    setupFilters();
}

function setupFilters() {
    document.querySelectorAll("main section[data-category]").forEach(
        function (section) {
            const buttons = section.querySelectorAll(".filter-btn");
            const cards = section.querySelectorAll(".dish-item");

            buttons.forEach(function (button) {
                button.addEventListener("click", function () {
                    buttons.forEach(function (item) {
                        item.classList.remove("active");
                    });

                    button.classList.add("active");

                    const filter = button.dataset.filter;

                    cards.forEach(function (card) {
                        card.hidden =
                            filter !== "all" &&
                            card.dataset.kind !== filter;
                    });
                });
            });
        }
    );
}

document.addEventListener("DOMContentLoaded", async function () {
    try {
        await loadDishes();
        renderDishes();
    } catch (error) {
        console.error(error);
        showNotification("Не удалось загрузить меню. Попробуйте обновить страницу.");
    }
});