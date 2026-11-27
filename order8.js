const order = {
    soup: null,
    mainDish: null,
    salad: null,
    drink: null,
    dessert: null
};

function addDishToOrder(dish) {
    order[dish.category] = dish;
    saveOrder(order);
    updateOrderPanel();
}

function updateOrderPanel() {
    const panel = document.getElementById("checkout-panel");
    const totalElement = document.getElementById("checkout-total");
    const link = document.getElementById("checkout-link");

    document.querySelectorAll(".dish-item").forEach(function (card) {
        const dish = order[card.dataset.category];
        const selected = Boolean(dish) && String(dish.id) === card.dataset.id;
        card.classList.toggle("selected", selected);
    });

    panel.hidden = !hasAnyDish(order);

    totalElement.textContent = calcTotal(order) + " ₽";

    const valid = validateLunch(order);
    link.classList.toggle("disabled", !valid);
    link.setAttribute("aria-disabled", String(!valid));
}

function setupCheckoutPanel() {
    const link = document.getElementById("checkout-link");

    link.addEventListener("click", function (event) {
        if (!validateLunch(order)) {
            event.preventDefault();
            showNotification(getValidationMessage(order));
        }
    });
}
