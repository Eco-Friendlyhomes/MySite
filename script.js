
function toggleMenu() {
    const navLinks = document.getElementById("navLinks");
    if (navLinks) navLinks.classList.toggle("open");
}

const CART_KEY = "ecoCart";

const PRODUCT_PRICES = {
    "Маленький дом": 1.92,
    "Средний дом": 14,
    "Большой дом": 35
};

function readCart() {
    try {
        const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");

        if (!Array.isArray(saved)) return [];

        return saved.map((item, index) => {
            if (typeof item === "string") {
                const name = Object.keys(PRODUCT_PRICES)
                    .find(key => item.includes(key)) || item;

                return {
                    id: `${Date.now()}-${index}`,
                    name,
                    price: PRODUCT_PRICES[name] || 0,
                    quantity: 1
                };
            }

            if (!item || typeof item !== "object") return null;

            const name = String(item.name || "Проект");

            return {
                id: String(item.id || `${Date.now()}-${index}`),
                name,
                price: Number.isFinite(Number(item.price))
                    ? Number(item.price)
                    : (PRODUCT_PRICES[name] || 0),
                quantity: Math.max(1, parseInt(item.quantity, 10) || 1)
            };
        }).filter(Boolean);

    } catch (error) {
        console.warn("Не удалось прочитать корзину:", error);
        return [];
    }
}

let selectedItems = readCart();

function saveCart() {
    try {
        localStorage.setItem(CART_KEY, JSON.stringify(selectedItems));
    } catch (error) {
        showToast("Не удалось сохранить корзину.");
    }

    updateCounterUI();
    renderCart();
}

function getCartCount() {
    return selectedItems.reduce(
        (sum, item) => sum + item.quantity, 0
    );
}

function formatPrice(value) {
    return Number(value).toLocaleString("ru-RU", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function updateCounterUI() {
    const counterEl = document.getElementById("counter");

    if (counterEl) {
        counterEl.textContent = getCartCount();
    }
}

function showToast(text) {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = text;
    toast.classList.add("show");

    window.clearTimeout(showToast.timeoutId);

    showToast.timeoutId = window.setTimeout(() => {
        toast.classList.remove("show");
    }, 3500);
}

function getProductPrice(productName, suppliedPrice) {
    if (
        Number.isFinite(Number(suppliedPrice)) &&
        suppliedPrice !== null &&
        suppliedPrice !== ""
    ) {
        return Number(suppliedPrice);
    }

    const product = Object.keys(PRODUCT_PRICES)
        .find(name => productName.includes(name));

    return product ? PRODUCT_PRICES[product] : 0;
}

function orderProduct(productName, suppliedPrice) {
    const name = Object.keys(PRODUCT_PRICES)
        .find(key => productName.includes(key)) || productName;

    const price = getProductPrice(productName, suppliedPrice);

    const existing = selectedItems.find(
        item => item.name === name
    );

    if (existing) {
        existing.quantity += 1;
    } else {
        selectedItems.push({
            id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
            name,
            price,
            quantity: 1
        });
    }

    saveCart();

    const msgEl = document.getElementById("message");

    if (msgEl) {
        msgEl.textContent = "Добавлено в заявку: " + name;
    }

    showToast("Добавлено в корзину: " + name);
}

function changeCartQuantity(index, change) {
    const item = selectedItems[index];

    if (!item) return;

    item.quantity += change;

    if (item.quantity <= 0) {
        selectedItems.splice(index, 1);
    }

    saveCart();
}

function removeCartItem(index) {
    if (index < 0 || index >= selectedItems.length) return;

    selectedItems.splice(index, 1);

    saveCart();

    showToast("Проект удалён из корзины");
}

function clearCart() {
    selectedItems = [];

    saveCart();

    showToast("Корзина очищена");
}

function renderCart() {
    const list = document.getElementById("cartItems");
    const totalEl = document.getElementById("cartTotal");
    const emptyEl = document.getElementById("cartEmpty");

    if (!list) return;

    list.replaceChildren();

    const isEmpty = selectedItems.length === 0;

    if (emptyEl) {
        emptyEl.hidden = !isEmpty;
    }

    selectedItems.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "cart-item";

        const details = document.createElement("div");
        details.className = "cart-item-details";

        const title = document.createElement("strong");
        title.textContent = item.name;

        const price = document.createElement("span");
        price.textContent =
            `${formatPrice(item.price)} млн ₸ за шт.`;

        details.append(title, price);

        const controls = document.createElement("div");
        controls.className = "cart-item-controls";

        const minus = document.createElement("button");
        minus.type = "button";
        minus.className = "cart-small-btn";
        minus.textContent = "−";
        minus.setAttribute(
            "aria-label",
            `Уменьшить количество: ${item.name}`
        );

        minus.addEventListener("click", () => {
            changeCartQuantity(index, -1);
        });

        const quantity = document.createElement("span");
        quantity.textContent = item.quantity;

        const plus = document.createElement("button");
        plus.type = "button";
        plus.className = "cart-small-btn";
        plus.textContent = "+";
        plus.setAttribute(
            "aria-label",
            `Увеличить количество: ${item.name}`
        );

        plus.addEventListener("click", () => {
            changeCartQuantity(index, 1);
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "cart-remove-btn";
        remove.textContent = "Удалить";

        remove.addEventListener("click", () => {
            removeCartItem(index);
        });

        controls.append(minus, quantity, plus, remove);

        row.append(details, controls);

        list.append(row);
    });

    const total = selectedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    if (totalEl) {
        totalEl.textContent = `${formatPrice(total)} млн ₸`;
    }

    const messageArea = document.getElementById("messageInput");

    if (messageArea && selectedItems.length) {
        messageArea.value =
            "Здравствуйте! Интересуют проекты: " +
            selectedItems
                .map(item => `${item.name} — ${item.quantity} шт.`)
                .join(", ") + ".";
    } else if (messageArea && !selectedItems.length) {
        messageArea.value = "";
    }
}

// КАЛЬКУЛЯТОР СТОИМОСТИ

function calculateTotal() {
    const houseSelect = document.getElementById("houseSelect");
    const solarOpt = document.getElementById("solarOpt");
    const interiorOpt = document.getElementById("interiorOpt");
    const totalPriceEl = document.getElementById("totalPrice");

    if (!houseSelect || !totalPriceEl) return;

    let total = Number(houseSelect.value) || 0;

    if (solarOpt && solarOpt.checked) {
        total += 1.2;
    }

    if (interiorOpt && interiorOpt.checked) {
        total += 1.5;
    }

    totalPriceEl.textContent = formatPrice(total);
}

// ОТПРАВКА ЗАЯВКИ

async function submitOrderForm(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');

    const nameEl = document.getElementById("name");
    const name = nameEl ? nameEl.value.trim() : "";

    const accessKey = "8cea2629-a5b1-4d94-9b1f-2911a9f01bce";

    if (!accessKey || accessKey === "8cea2629-a5b1-4d94-9b1f-2911a9f01bce") {
        showToast(
            "Корзина работает. Для отправки заявки добавьте ключ Web3Forms в script.js."
        );
        return;
    }
