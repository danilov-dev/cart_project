const productCount = document.querySelector('.js-product-count'); // Количество товаров
const subtotal = document.querySelector('.js-subtotal'); // сумма без скидки
const checkoutBtn = document.querySelector('.js-checkout-btn');
const applyPromoBtn = document.querySelector('.js-applyPromo-btn');
const totalPrice = document.querySelector('.js-total'); // Итоговая цена
const promocodeInput = document.getElementById('promocode'); // Ввод промокода
const discount = document.querySelector('.js-discount'); // отображение скидки
const cartItems = document.querySelector('.cart__items'); // Контейнер корзины
const offersItems = document.querySelector('.offers'); // Контейнер предложений
const summaryItems = document.querySelector('.cart-summary__container');

class Product {
    constructor(id, name, category, price, imgLink, isOffer = true) {
        this.id = id;
        this.name = name;
        this.category = category;
        this.price = price;
        this.imgLink = imgLink;
        this.count = 0;
        this.isOffer = isOffer;
        this.totalPrice = this.price * this.count;

    }


    updateTotalPrice() {
        this.totalPrice = this.price * this.count;
    }

}

class OfferManager {
    constructor() {
        this.offers = [];
        this.loadOffers();
    }

    loadOffers() {
        this.offers = [
            new Product(
                1,
                "Беспроводные наушники",
                "Электроника",
                10500,
                "https://i-store.net/_sh/73/7328.jpg",
                true
            ),
            new Product(
                2,
                "Зарядный кабель USB-C",
                "Аксессуары",
                590,
                "https://xchesser.ru/media/Goods/Product/2018-02-19/item_0081bafcdb9ba4ab091a156059a13908_0.png",
                true
            ),
            new Product(
                3,
                "Зарядное устройство",
                "Аксессуары",
                1500,
                "https://ir.ozone.ru/s3/multimedia-u/c1000/6176046294.jpg",
                true
            ),
            new Product(
                4,
                "Чехол для телефона",
                "Аксессуары",
                890,
                "https://iceapple.ru/image/catalog/!%D1%87%D0%B5%D1%85%D0%BE%D0%BB15/goluboysvetlo.png",
                true
            )
        ];
    }

    getOffer(id) {
        return this.offers.find(offer => offer.id === id);
    }

    getAllOffers() {
        if (!this.offers) {
            this.loadOffers();
        }
        return [...this.offers];
    }
}

class CartManager {
    constructor() {
        this.products = [];
        this.listeners = [];
        this.discount = 0;
        this.validPromoCodes = {
            'SALE10': 0.1,
            'SALE15': 0.15,
            'SALE20': 0.2,
            'SALE50': 0.5,
        };
    }

    addProduct(offer) {
        if (!offer) throw new Error('Такого товара нет');

        const existingProduct = this.products.find(p => p.id === offer.id);

        if (existingProduct) {
            existingProduct.count += 1;
            existingProduct.updateTotalPrice();
            this.notify('update', existingProduct);
        } else {
            const cartItem = new Product(
                offer.id,
                offer.name,
                offer.category,
                offer.price,
                offer.imgLink,
                false
            );
            cartItem.count = 1;
            cartItem.updateTotalPrice();
            this.products.push(cartItem);
            this.notify('add', cartItem);
        }

        this.notify('summaryChange');
    }

    removeProduct(id) {
        const index = this.products.findIndex(prod => prod.id === id);
        if (index === -1) return;

        this.products.splice(index, 1);
        this.notify('remove', { id: id })
        this.notify('summaryChange');
    }

    changeQuantity(id, delta) {
        const product = this.products.find(prod => prod.id === id);
        if (!product) return;

        product.count += delta;

        if (product.count < 1) {
            this.removeProduct(id);
            return;
        }

        product.updateTotalPrice();
        this.notify('update', product);
        this.notify('summaryChange');

    }

    applyPromoCode(code) {
        const normalizedCode = code.toUpperCase().trim();
        const discountPercent = this.validPromoCodes[normalizedCode];

        if (discountPercent !== undefined) {
            this.discount = discountPercent;
            this.notify('discountChange');
            this.notify('summaryChange');
            return { success: true, discount: discountPercent * 100 };
        } else {
            return { success: false, message: 'Неверный промокод' };
        }
    }

    getCartSummary() {
        const totalItems = this.products.reduce((sum, product) => sum + product.count, 0);
        const subtotalAmount = this.products.reduce((sum, product) => sum + product.totalPrice, 0);
        const discountAmount = subtotalAmount * this.discount;
        const totalAmount = subtotalAmount - discountAmount;

        return {
            totalItems,
            subtotal: subtotalAmount,
            discountAmount,
            discountPercent: this.discount * 100,
            total: totalAmount,
            products: [...this.products],
        };
    }

    getProductById(id) {
        return this.products.find(p => p.id === id);
    }

    clearCart() {
        this.products = [];
        this.discount = 0;
        this.notify('clear');
        this.notify('summaryChange');
    }


    addListener(callback) {
        this.listeners.push(callback);
    }

    removeListener(callback) {
        this.listeners = this.listeners.filter(listener => listener !== callback);
    }

    notify(event, data = null) {
        this.listeners.forEach(listener => listener(event, data));
    }
}

class Renderer {
    constructor(cartContainer, offerContainer, summaryContainer) {
        this.cartContainer = cartContainer;
        this.offerContainer = offerContainer;
        this.summaryContainer = summaryContainer;
        this.summaryElements = {
            count: document.querySelector('.js-product-count'),
            subtotal: document.querySelector('.js-subtotal'),
            total: document.querySelector('.js-total'),
            discount: document.querySelector('.js-discount'),
            shipping: document.querySelector('.js-shipping'),
        };
    }

    renderProduct(product) {
        const productElement = this.createProductElement(product);
        const emptyCartElem = this.cartContainer.querySelector('.empty-cart');
        if (emptyCartElem) {
            emptyCartElem.remove();
        }
        this.cartContainer.appendChild(productElement);
        return productElement;
    }

    updateProduct(product) {
        const element = this.cartContainer.querySelector(`[data-prod-id="${product.id}"]`);
        if (!element) return null;

        const quantityInput = element.querySelector('.js-quantity-input');
        const totalPriceSpan = element.querySelector('.cart-item__total-value');

        if (quantityInput) {
            quantityInput.value = product.count;
        }
        if (totalPriceSpan) {
            totalPriceSpan.textContent = product.totalPrice;
        }

        return element;
    }

    removeProduct(id) {
        const element = this.cartContainer.querySelector(`[data-prod-id="${id}"]`);
        if (element) {
            element.classList.add('removing');

            setTimeout(() => {
                if (element.parentNode) {
                    element.remove();
                }
            }, 300);
        }
    }

    renderOffer(offer, onAddCallback) {
        const offerElement = this.createOfferElement(offer);
        const addButton = offerElement.querySelector('.js-add-to-cart');

        if (addButton && onAddCallback) {
            addButton.addEventListener('click', () => onAddCallback(offer.id));
        }
        return offerElement;
    }

    renderAllOffers(offers, onAddCallback) {
        this.offerContainer.innerHTML = '';
        offers.forEach(offer => {
            const offerElement = this.renderOffer(offer, onAddCallback);
            this.offerContainer.appendChild(offerElement);
        });
    }

    updateCartSummary(summary) {
        if (!summary) return;

        this.summaryElements.count.textContent = `(${summary.totalItems})`;
        this.summaryElements.subtotal.textContent = `${summary.subtotal.toFixed(2)} ₽`;
        this.summaryElements.total.textContent = `${summary.total.toFixed(2)} ₽`;

        if (summary.discountAmount > 0) {
            this.summaryElements.discount.textContent = `-${summary.discountAmount.toFixed(2)} ₽`;
            this.summaryElements.discount.style.color = 'red';
        } else {
            this.summaryElements.discount.textContent = `-0 ₽`;
            this.summaryElements.discount.style.color = '';
        }

        if (summary.subtotal >= 3000) {
            this.summaryElements.shipping.textContent = 'Бесплатно';
            this.summaryElements.shipping.style.color = 'green';
        } else {
            this.summaryElements.shipping.textContent = '300 ₽';
            this.summaryElements.shipping.style.color = '';
        }
    }

    showEmptyCart() {
        this.cartContainer.innerHTML = `
            <div class="empty-cart">
                <img src="./static/images/empty-cart.png" alt="Пустая корзина" width="100">
                <p>Ваша корзина пуста</p>
                <p class="empty-cart-hint">Добавьте товары из рекомендованных предложений</p>
            </div>
        `;
    }

    showMessage(text, type = 'info') {
        const message = document.querySelector('.cart-message');
        if (message) {
            message.remove();
        }

        const messageDiv = document.createElement('div');
        messageDiv.className = `cart-message cart-message--${type}`;
        messageDiv.textContent = text;

        this.summaryContainer.appendChild(messageDiv);

        setTimeout(() => {
            messageDiv.classList.add('removing');
            setTimeout(() => {
                if (messageDiv.parentNode) {
                    messageDiv.remove();
                }
            }, 300);
        }, 3000);
    }

    showPromoSuccess(discountPercent) {
        this.showMessage(`Промокод применен! Скидка ${discountPercent}%`, 'success');
    }

    showPromoError(message) {
        this.showMessage(message, 'error');
    }

    createProductElement(product) {
        const article = document.createElement('article');
        article.className = "cart-item";
        article.dataset.prodId = product.id;
        article.innerHTML = `
            <div class="cart-item__prod-card">
                <div class="cart-item__image">
                    <img src="${product.imgLink}" alt="${product.name}">
                </div>
                <div class="cart-item__info">
                    <h3 class="cart-item__title">${product.name}</h3>
                    <h4 class="cart-item__category">${product.category}</h4>
                </div>
                <div class="cart-item__price-single">
                    <span class="cart-item__price-value">${product.price}</span> ₽
                </div>
                <div class="cart-item__quantity">
                    <button class="cart-item_btn--decrease decrease-quantity" type="button" aria-label="Уменьшить">−</button>
                    <input type="number" class="cart-item__input js-quantity-input" value="${product.count}" min="1" max="100" aria-label="Количество товара">
                    <button class="cart-item__btn--increase increase-quantity" type="button" aria-label="Увеличить">+</button>
                </div>
                <div class="cart-item__price-total">
                    <span class="cart-item__total-value">${product.totalPrice}</span> ₽
                </div>
            </div>
            <button class="cart-item_remove js-remove-item" type="button" aria-label="Удалить товар">Удалить</button>
        `;
        return article;
    }

    createOfferElement(offer) {
        const article = document.createElement('article');
        article.className = "offer-card";
        article.dataset.offerId = offer.id;
        article.innerHTML = `
            <div class="offer__image">
                <img src="${offer.imgLink}" alt="${offer.name}">
            </div>
            <div class="offer__info">
                <h3>${offer.name}</h3>
                <p class="offer__price">${offer.price.toLocaleString()} ₽</p>
                <button class="js-add-to-cart" type="button">В корзину</button>
            </div>
        `;
        return article;
    }
}


class CartController {
    constructor(productManager, offerManager, renderer) {
        this.productManager = productManager;
        this.offerManager = offerManager;
        this.renderer = renderer;

        this.setupDataListener();
        this.setupEventListener();
        this.init();

    }

    init() {
        const offers = this.offerManager.getAllOffers();
        this.renderer.renderAllOffers(offers, (id) => this.addProductToCart(id));
        this.updateCartView();

    }

    setupDataListener() {
        this.productManager.addListener((event, data) => {
            switch (event) {
                case 'add':
                    this.renderer.renderProduct(data);
                    break;
                case 'update':
                    this.renderer.updateProduct(data);
                    break;
                case 'remove':
                    this.renderer.removeProduct(data.id);
                    break;
                case 'summaryChange':
                    this.updateCartView(data);
                    break;
            }
        });
    }

    setupEventListener() {
        cartItems.addEventListener('click', (e) => {
            const productElement = e.target.closest('[data-prod-id]');

            if (!productElement) return;

            const id = parseInt(productElement.dataset.prodId);

            if (e.target.classList.contains('js-remove-item')) {
                this.productManager.removeProduct(id);
            }
            else if (e.target.classList.contains('decrease-quantity')) {
                this.productManager.changeQuantity(id, -1);
            }
            else if (e.target.classList.contains('increase-quantity')) {
                this.productManager.changeQuantity(id, 1);
            }
        });

        cartItems.addEventListener('change', (e) => {
            if (!e.target.classList.contains('js-quantity-input')) return;

            const productElement = e.target.closest('[data-prod-id]');
            if (!productElement) return;

            const id = parseInt(productElement.dataset.prodId);
            const newQuantity = parseInt(e.target.value);

            if (isNaN(newQuantity) || newQuantity < 1) {
                e.target.value = 1;
                this.productManager.changeQuantity(id, 0);
                return;
            }

            const product = this.productManager.getProductById(id);
            if (product) {
                const delta = newQuantity - product.count;
                this.productManager.changeQuantity(id, delta);
            }
        });

        applyPromoBtn.addEventListener('click', () => this.applyPromoCode());
        promocodeInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                this.applyPromoCode();
            }
        });

        checkoutBtn.addEventListener('click', () => this.checkout());
    }

    addProductToCart(offerId) {
        const offer = this.offerManager.getOffer(offerId);
        if (offer) {
            this.productManager.addProduct(offer);
            this.showAddToCartAnimation(offerId);
        }
    }

    applyPromoCode() {
        const code = promocodeInput.value.trim();
        if (!code) {
            this.renderer.showPromoError('Введите промокод');
            return;
        }

        const result = this.productManager.applyPromoCode(code);

        if (result.success) {
            this.renderer.showPromoSuccess(result.discount);
            promocodeInput.value = '';
        } else {
            this.renderer.showPromoError(result.message);
        }
    }

    updateCartView() {
        const summary = this.productManager.getCartSummary();
        this.renderer.updateCartSummary(summary);

        if (summary.totalItems === 0) {
            this.renderer.showEmptyCart();
        }

        checkoutBtn.disabled = summary.totalItems === 0;
        checkoutBtn.style.opacity = summary.totalItems === 0 ? '0.5' : '1';
    }

    showAddToCartAnimation(offerId) {
        const offerElement = document.querySelector(`[data-offer-id="${offerId}"]`);
        if (!offerElement) return;

        const button = offerElement.querySelector('button');
        if (!button) return;

        button.classList.add('added');

        const originalText = button.textContent;
        button.textContent = 'Добавлено!';
        button.style.backgroundColor = 'lightgreen';

        setTimeout(() => {
            button.textContent = originalText;
            button.style.backgroundColor = '';
            button.classList.remove('added')
        }, 1500);
    }

    checkout() {
        const summary = this.productManager.getCartSummary();

        if (summary.totalItems === 0) {
            this.renderer.showMessage('Добавьте товары в корзину', 'error');
            return;
        }

        this.renderer.showMessage(`Заказ оформлен на сумму ${summary.total.toFixed(2)} ₽`, 'success');

        setTimeout(() => {
            this.productManager.clearCart();
        }, 2000);
    }
}

class CartApp {
    static init() {
        const cartManager = new CartManager();
        const offerManager = new OfferManager();
        const renderer = new Renderer(cartItems, offersItems, summaryItems);

        const cartController = new CartController(cartManager, offerManager, renderer);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    CartApp.init();
});


