function renderDishes() {
    CATEGORIES.forEach(function (category) {
        const container = document.getElementById("grid-" + category);

        if (!container) return;

        container.innerHTML = "";

        dishes
            .filter(function (dish) {
                return dish.category === category;
            })
            .forEach(function (dish) {
                const card = createDishCard(dish, "Добавить", function () {
                    addDishToOrder(dish);
                });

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
    setupCheckoutPanel();

    try {
        await loadDishes();
        renderDishes();
        restoreOrder(order);
        updateOrderPanel();
    } catch (error) {
        console.error(error);
        showNotification("Не удалось загрузить меню. Попробуйте обновить страницу.");
    }
});
