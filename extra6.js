document.addEventListener('DOMContentLoaded', () => {
    const form =
        document.getElementById('order-form') ||
        document.getElementById('order_m');

    if (!form) return;

    const categories = [
        'soup',
        'mainDish',
        'salad',
        'drink',
        'dessert'
    ];

    const allowedCombinations = [
        ['soup', 'mainDish', 'salad', 'drink'],
        ['soup', 'mainDish', 'drink'],
        ['soup', 'salad', 'drink'],
        ['mainDish', 'salad', 'drink'],
        ['mainDish', 'drink']
    ];

    function getSelectedCategories() {
        return categories.filter(category => {
            const input =
                document.getElementById(`hidden-${category}`);

            return input && input.value.trim() !== '';
        });
    }

    function showModal(message) {
        const oldModal = document.querySelector('.order-error-overlay');
        if (oldModal) oldModal.remove();

        const overlay = document.createElement('div');
        overlay.className = 'order-error-overlay';

        const modal = document.createElement('div');
        modal.className = 'order-error-modal';

        const text = document.createElement('p');
        text.textContent = message;

        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Окей 👌';

        button.addEventListener('click', () => {
            overlay.remove();
        });

        modal.append(text, button);
        overlay.appendChild(modal);
        document.body.appendChild(overlay);
    }

    form.addEventListener('submit', event => {
        const selected = getSelectedCategories();

        if (selected.length === 0) {
            event.preventDefault();
            showModal('Ничего не выбрано. Выберите блюда для заказа.');
            return;
        }

        const isValid = allowedCombinations.some(combination => {
            return (
                combination.length ===
                selected.filter(category => category !== 'dessert').length &&
                combination.every(category => selected.includes(category))
            );
        });

        if (!isValid) {
            event.preventDefault();
            showModal(
                'Выбранный набор блюд не соответствует ни одному из пяти вариантов ланча. Измените состав заказа.'
            );
        }
    });

    // Эффект наведения на изображения блюд
    document.addEventListener('mouseover', event => {
        const image = event.target.closest(
            '.card_out img, .food_img, .dish-item img'
        );

        if (image) {
            image.style.transform = 'translateY(-5px) scale(1.04)';
        }
    });

    document.addEventListener('mouseout', event => {
        const image = event.target.closest(
            '.card_out img, .food_img, .dish-item img'
        );

        if (image) {
            image.style.transform = '';
        }
    });
});