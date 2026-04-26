export class CartController {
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

        const originalText = button.textContent;
        button.textContent = 'Добавлено!';
        button.style.backgroundColor = 'green';

        setTimeout(() => {
            button.textContent = originalText;
            button.style.backgroundColor = '';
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
