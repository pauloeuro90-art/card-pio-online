// Cart functionality
let cart = [];
let selectedPaymentMethod = null;

// Toggle Admin Login Modal
function toggleAdminLogin() {
    const modal = document.getElementById('adminLoginModal');
    if (modal.style.display === 'none' || modal.style.display === '') {
        modal.style.display = 'flex';
        // Focus on password input
        setTimeout(() => {
            document.getElementById('adminPassword').focus();
        }, 100);
    } else {
        modal.style.display = 'none';
    }
}

// Load products on page load
document.addEventListener('DOMContentLoaded', function() {
    const savedPromotions = loadPromotions();
    if (savedPromotions.length > 0) {
        updateWebsitePromotions(savedPromotions);
    }
    
    // Load all products from localStorage and update website
    loadAllProductsFromStorage();
    
    loadCartFromStorage();
    updateCartUI();
    
    // Initialize smooth scroll for navigation
    initializeSmoothScroll();
    
    // Add event listeners to all add-to-cart buttons
    const addToCartButtons = document.querySelectorAll('.add-to-cart-btn');
    addToCartButtons.forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Get data from onclick attribute
            const onclickAttr = this.getAttribute('onclick');
            const matches = onclickAttr.match(/addToCart\('([^']+)',\s*'([^']+)'\)/);
            
            if (matches && matches.length >= 3) {
                const name = matches[1];
                const price = matches[2];
                console.log('Button clicked:', name, price);
                addToCart(name, price);
            } else {
                console.error('Could not parse onclick attribute:', onclickAttr);
            }
        });
    });
});

function loadAllProductsFromStorage() {
    ['hamburguer', 'tapioca', 'salgados', 'cuscuz', 'bebida', 'sobremesa'].forEach(category => {
        const products = getProductsFromStorage(category);
        if (products.length > 0) {
            updateWebsiteProducts(category);
        }
    });
}

// Load cart from localStorage
function loadCartFromStorage() {
    const savedCart = localStorage.getItem('saborDeMaeCart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
}

// Save cart to localStorage
function saveCartToStorage() {
    localStorage.setItem('saborDeMaeCart', JSON.stringify(cart));
}

// Initialize animations on scroll
function initializeAnimations() {
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
            }
        });
    }, observerOptions);

    // Observe all menu items and sections
    document.querySelectorAll('.menu-item, .promo-item, .payment-method, .menu-section').forEach(el => {
        observer.observe(el);
    });
}

// Smooth scroll for navigation links
function initializeSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('href');
            const target = document.querySelector(targetId);
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// Add item to cart
function addToCart(name, price) {
    console.log('Adding to cart:', name, price); // Debug log
    
    // Prevent multiple rapid clicks
    if (window.isAddingToCart) {
        console.log('Already adding to cart, ignoring...');
        return;
    }
    
    window.isAddingToCart = true;
    
    // Check if item already exists in cart
    const existingItem = cart.find(cartItem => cartItem.name === name);
    if (existingItem) {
        existingItem.quantity++;
        console.log('Item already exists, quantity updated:', existingItem.quantity);
    } else {
        const item = {
            name: name,
            price: price,
            quantity: 1,
            id: Date.now()
        };
        cart.push(item);
        console.log('New item added to cart:', item);
    }

    console.log('Cart after adding:', cart);
    
    saveCartToStorage();
    updateCartUI();
    showNotification(`${name} adicionado ao carrinho!`);
    
    // Reset flag after a short delay
    setTimeout(() => {
        window.isAddingToCart = false;
    }, 500);
}

// Update cart UI
function updateCartUI() {
    console.log('Updating cart UI. Current cart:', cart);
    updateCartCount();
    updateCartModal();
}

// Update cart count in header
function updateCartCount() {
    const cartCount = document.getElementById('cartCount');
    const totalItems = cart.reduce((total, item) => total + item.quantity, 0);
    cartCount.textContent = totalItems;
    
    console.log('Cart count updated:', totalItems);
    
    // Show/hide cart count based on items
    if (totalItems > 0) {
        cartCount.style.display = 'flex';
    } else {
        cartCount.style.display = 'none';
    }
}

// Update cart modal
function updateCartModal() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Seu carrinho está vazio</p>
                <button onclick="closeCart()">Continuar Comprando</button>
            </div>
        `;
        cartTotal.textContent = 'R$ 0,00';
        return;
    }
    
    let cartHTML = '';
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = parseFloat(item.price.replace('R$', '').replace(',', '.').trim()) * item.quantity;
        total += itemTotal;
        
        cartHTML += `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${item.price}</div>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span class="quantity-value">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                    <button class="quantity-btn remove" onclick="removeFromCart(${item.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
    });
    
    cartItems.innerHTML = cartHTML;
    cartTotal.textContent = 'R$ ' + total.toFixed(2).replace('.', ',');
}

// Update item quantity
function updateQuantity(itemId, change) {
    const item = cart.find(item => item.id === itemId);
    if (item) {
        item.quantity += change;
        
        if (item.quantity <= 0) {
            removeFromCart(itemId);
        } else {
            saveCartToStorage();
            updateCartUI();
        }
    }
}

// Remove item from cart
function removeFromCart(itemId) {
    const itemIndex = cart.findIndex(item => item.id === itemId);
    if (itemIndex > -1) {
        const itemName = cart[itemIndex].name;
        cart.splice(itemIndex, 1);
        saveCartToStorage();
        updateCartUI();
        showNotification(`${itemName} removido do carrinho`);
    }
}

// Clear cart
function clearCart() {
    if (cart.length === 0) return;
    
    if (confirm('Tem certeza que deseja limpar o carrinho?')) {
        cart = [];
        saveCartToStorage();
        updateCartUI();
        showNotification('Carrinho limpo');
    }
}

// Open cart modal
function openCart() {
    document.getElementById('cartModal').style.display = 'block';
    updateCartModal();
}

// Close cart modal
function closeCart() {
    document.getElementById('cartModal').style.display = 'none';
}

// Go to payment from cart
function goToPayment() {
    if (cart.length === 0) {
        showNotification('Adicione itens ao carrinho primeiro!');
        return;
    }
    
    closeCart();
    openPaymentModal();
}

// Open payment modal
function openPaymentModal() {
    if (cart.length === 0) {
        showNotification('Adicione itens ao carrinho primeiro!');
        return;
    }
    
    document.getElementById('paymentModal').style.display = 'block';
    // Reset payment details
    document.getElementById('paymentDetails').innerHTML = '';
    selectedPaymentMethod = null;
    
    // Remove selected class from all options
    document.querySelectorAll('.payment-option').forEach(option => {
        option.classList.remove('selected');
    });
}

// Close payment modal
function closePaymentModal() {
    document.getElementById('paymentModal').style.display = 'none';
}

// Select payment method
function selectPaymentMethod(method) {
    selectedPaymentMethod = method;
    
    // Update UI to show selected option
    document.querySelectorAll('.payment-option').forEach(option => {
        option.classList.remove('selected');
    });
    
    // Add selected class to clicked option
    event.currentTarget.classList.add('selected');
    
    const paymentDetails = document.getElementById('paymentDetails');
    
    // Create payment details based on selected method
    let paymentInfo = '';
    
    switch(method) {
        case 'pix':
            paymentInfo = `
                <div class="payment-info">
                    <h3><i class="fas fa-qrcode"></i> Pagamento via PIX</h3>
                    <p>Escaneie o QR Code abaixo para pagar:</p>
                    <div class="qr-placeholder">
                        <img src="pix.jpg" alt="QR Code PIX" style="width: 200px; height: 200px; border-radius: 10px;">
                    </div>
                    <div class="pix-key-container">
                        <p><strong>Chave PIX:</strong> edilzosilvabatistista@gmail.com</p>
                        <button class="copy-pix-btn" onclick="copyPixKey()">
                            <i class="fas fa-copy"></i> Copiar Chave
                        </button>
                    </div>
                    <div class="delivery-info">
                        <p><strong>Taxa de entrega:</strong> R$ 5,00</p>
                    </div>
                    <div class="cart-summary">
                        <h4>Resumo do Pedido:</h4>
                        ${cart.map(item => `
                            <div class="cart-item">
                                <span>${item.name} x${item.quantity}</span>
                                <span>${item.price}</span>
                            </div>
                        `).join('')}
                        <div class="cart-subtotal">
                            <span>Subtotal:</span>
                            <span>${calculateSubtotal()}</span>
                        </div>
                        <div class="delivery-fee">
                            <span>Taxa de entrega:</span>
                            <span>R$ 5,00</span>
                        </div>
                        <div class="cart-total">
                            <strong>Total: ${calculateTotal()}</strong>
                        </div>
                    </div>
                    <button class="confirm-btn" onclick="confirmPayment()">Confirmar Pedido</button>
                </div>
            `;
            break;
        case 'cartao':
            paymentInfo = `
                <div class="payment-info">
                    <h3><i class="fas fa-credit-card"></i> Pagamento com Cartão</h3>
                    <div class="card-type-toggle">
                        <button class="card-type-option active" onclick="toggleCardType('debito')">Débito</button>
                        <button class="card-type-option" onclick="toggleCardType('credito')">Crédito</button>
                        <div class="card-type-slider debito" id="cardSlider"></div>
                    </div>
                    <div id="cardForm">
                        <form class="payment-form">
                            <input type="text" placeholder="Número do cartão" maxlength="19">
                            <input type="text" placeholder="Nome no cartão">
                            <div class="form-row">
                                <input type="text" placeholder="MM/AA" maxlength="5">
                                <input type="text" placeholder="CVV" maxlength="3">
                            </div>
                            <div id="parcelasContainer" style="display: none;">
                                <select>
                                    <option>1x sem juros</option>
                                    <option>2x sem juros</option>
                                    <option>3x sem juros</option>
                                </select>
                            </div>
                        </form>
                    </div>
                    <div class="delivery-info">
                        <p><strong>Taxa de entrega:</strong> R$ 5,00</p>
                    </div>
                    <div class="cart-summary">
                        <h4>Resumo do Pedido:</h4>
                        ${cart.map(item => `
                            <div class="cart-item">
                                <span>${item.name} x${item.quantity}</span>
                                <span>${item.price}</span>
                            </div>
                        `).join('')}
                        <div class="cart-subtotal">
                            <span>Subtotal:</span>
                            <span>${calculateSubtotal()}</span>
                        </div>
                        <div class="delivery-fee">
                            <span>Taxa de entrega:</span>
                            <span>R$ 5,00</span>
                        </div>
                        <div class="cart-total">
                            <strong>Total: ${calculateTotal()}</strong>
                        </div>
                    </div>
                    <button class="confirm-btn" onclick="confirmPayment()">Confirmar Pedido</button>
                </div>
            `;
            break;
    }
    
    paymentDetails.innerHTML = paymentInfo;
    
    // Add styles for payment forms
    const style = document.createElement('style');
    style.textContent = `
        .payment-info {
            text-align: center;
            margin-bottom: 2rem;
        }
        .payment-info h3 {
            color: #ff6b6b;
            margin-bottom: 1rem;
        }
        .payment-info i {
            margin-right: 10px;
        }
        .qr-placeholder {
            background: #f8f9fa;
            padding: 2rem;
            border-radius: 10px;
            margin: 1rem 0;
            border: 2px dashed #ff6b6b;
        }
        .pix-key-container {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #f8f9fa;
            padding: 1rem;
            border-radius: 10px;
            margin: 1rem 0;
            flex-wrap: wrap;
            gap: 1rem;
        }
        .copy-pix-btn {
            background: linear-gradient(135deg, #ff6b6b 0%, #ff8e53 100%);
            color: white;
            border: none;
            padding: 8px 16px;
            border-radius: 20px;
            cursor: pointer;
            font-size: 0.9rem;
            font-weight: 500;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .copy-pix-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(255,107,107,0.4);
        }
        .delivery-info {
            background: #ffe0e0;
            padding: 1rem;
            border-radius: 10px;
            margin: 1rem 0;
            border-left: 4px solid #ff6b6b;
        }
        .cart-subtotal {
            display: flex;
            justify-content: space-between;
            margin-bottom: 0.5rem;
            padding-bottom: 0.5rem;
            border-bottom: 1px solid #e9ecef;
            color: #666;
        }
        .delivery-fee {
            display: flex;
            justify-content: space-between;
            margin-bottom: 0.5rem;
            padding-bottom: 0.5rem;
            border-bottom: 1px solid #e9ecef;
            color: #666;
        }
        .payment-form {
            display: flex;
            flex-direction: column;
            gap: 1rem;
            margin-top: 1rem;
        }
        .payment-form input,
        .payment-form select {
            padding: 12px;
            border: 2px solid #e9ecef;
            border-radius: 8px;
            font-size: 16px;
            transition: border-color 0.3s ease;
        }
        .payment-form input:focus,
        .payment-form select:focus {
            outline: none;
            border-color: #ff6b6b;
        }
        .form-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 1rem;
        }
        .cart-summary {
            background: #f8f9fa;
            padding: 1.5rem;
            border-radius: 10px;
            margin-top: 1rem;
        }
        .cart-summary h4 {
            color: #333;
            margin-bottom: 1rem;
        }
        .cart-item {
            display: flex;
            justify-content: space-between;
            margin-bottom: 0.5rem;
            padding-bottom: 0.5rem;
            border-bottom: 1px solid #e9ecef;
        }
        .cart-total {
            margin-top: 1rem;
            padding-top: 1rem;
            border-top: 2px solid #ff6b6b;
            font-size: 1.2rem;
            color: #ff6b6b;
        }
        
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
    `;
    
    if (!document.querySelector('style[data-payment-form]')) {
        style.setAttribute('data-payment-form', 'true');
        document.head.appendChild(style);
    }
    
    // Format card number input
    const cardInput = paymentDetails.querySelector('input[placeholder*="Número do cartão"]');
    if (cardInput) {
        cardInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\s/g, '');
            let formattedValue = value.match(/.{1,4}/g)?.join(' ') || value;
            e.target.value = formattedValue;
        });
    }
    
    // Format expiry date input
    const expiryInput = paymentDetails.querySelector('input[placeholder*="MM/AA"]');
    if (expiryInput) {
        expiryInput.addEventListener('input', function(e) {
            let value = e.target.value.replace(/\D/g, '');
            if (value.length >= 2) {
                value = value.slice(0, 2) + '/' + value.slice(2, 4);
            }
            e.target.value = value;
        });
    }
}

// Toggle card type (debito/credito)
function toggleCardType(type) {
    const options = document.querySelectorAll('.card-type-option');
    const slider = document.getElementById('cardSlider');
    const parcelasContainer = document.getElementById('parcelasContainer');
    
    // Update active state
    options.forEach(option => option.classList.remove('active'));
    event.target.classList.add('active');
    
    // Update slider position
    slider.className = 'card-type-slider ' + type;
    
    // Show/hide parcelas for crédito
    if (type === 'credito') {
        parcelasContainer.style.display = 'block';
    } else {
        parcelasContainer.style.display = 'none';
    }
    
    // Update payment method
    selectedPaymentMethod = type === 'credito' ? 'credito' : 'debito';
}

// Show notification
function showNotification(message) {
    console.log('Showing notification:', message); // Debug log
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #28a745 0%, #20c997 100%);
        color: white;
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 5px 20px rgba(40, 167, 69, 0.4);
        z-index: 3000;
        animation: slideInRight 0.3s ease;
        font-weight: 500;
    `;

    document.body.appendChild(notification);

    // Remove notification after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Calculate cart subtotal (without delivery)
function calculateSubtotal() {
    let subtotal = 0;
    cart.forEach(item => {
        const price = parseFloat(item.price.replace('R$', '').replace(',', '.').trim());
        subtotal += price * item.quantity;
    });
    
    return 'R$ ' + subtotal.toFixed(2).replace('.', ',');
}

// Calculate cart total (with delivery fee)
function calculateTotal() {
    let subtotal = 0;
    cart.forEach(item => {
        const price = parseFloat(item.price.replace('R$', '').replace(',', '.').trim());
        subtotal += price * item.quantity;
    });
    
    // Add delivery fee
    const deliveryFee = 5.00;
    const total = subtotal + deliveryFee;
    
    return 'R$ ' + total.toFixed(2).replace('.', ',');
}

// Copy PIX key to clipboard
function copyPixKey() {
    const pixKey = 'edilzosilvabatistista@gmail.com';
    
    navigator.clipboard.writeText(pixKey).then(function() {
        showNotification('Chave PIX copiada com sucesso!');
    }).catch(function(err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = pixKey;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showNotification('Chave PIX copiada com sucesso!');
    });
}

// Admin Functions
let currentAdminTab = 'promotions';
let isLoggedIn = false;
let isProcessingLogin = false;

function openAdmin() {
    if (!isLoggedIn) {
        showLoginFormInHero();
    } else {
        document.getElementById('adminSection').style.display = 'block';
    }
}

function closeAdmin() {
    document.getElementById('adminSection').style.display = 'none';
}

function showLoginFormInHero() {
    // Show the login modal
    document.getElementById('loginModal').style.display = 'block';
}

function closeLoginModal() {
    document.getElementById('loginModal').style.display = 'none';
}

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.admin-tab-content').forEach(tab => {
        tab.style.display = 'none';
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Show selected tab and add active class
    let tabId;
    switch(tabName) {
        case 'promotions':
            tabId = 'promotionsTab';
            break;
        case 'products':
            tabId = 'productsTab';
            break;
        case 'drinks':
            tabId = 'drinksTab';
            break;
        case 'desserts':
            tabId = 'dessertsTab';
            break;
        default:
            tabId = tabName + 'Tab';
    }
    
    const selectedTab = document.getElementById(tabId);
    if (selectedTab) {
        selectedTab.style.display = 'block';
    }
    
    // Add active class to clicked tab
    const clickedTab = event.target;
    if (clickedTab) {
        clickedTab.classList.add('active');
    }
    
    currentAdminTab = tabName;
}

function showLoginModal() {
    // Remove any existing login modal
    const existingModal = document.querySelector('.login-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    const loginModal = document.createElement('div');
    loginModal.className = 'login-modal';
    loginModal.innerHTML = `
        <div class="login-container">
            <div class="login-form">
                <h3><i class="fas fa-lock"></i> Acesso Restrito</h3>
                <p>Digite a senha para acessar o painel administrativo</p>
                <input type="password" id="adminPassword" class="login-input" placeholder="Senha de acesso">
                <button class="login-btn" onclick="login()">
                    <i class="fas fa-sign-in-alt"></i> Entrar
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(loginModal);
    
    // Focus on password input
    setTimeout(() => {
        document.getElementById('adminPassword').focus();
    }, 100);
}

function login() {
    if (isProcessingLogin) return; // Prevent multiple clicks
    
    isProcessingLogin = true;
    const password = document.getElementById('adminPassword').value;
    
    if (password === 'pauloeur007qwe') {
        isLoggedIn = true;
        // Close login modal
        document.getElementById('adminLoginModal').style.display = 'none';
        // Clear password field
        document.getElementById('adminPassword').value = '';
        // Open admin section
        document.getElementById('adminSection').style.display = 'block';
        showNotification('Acesso autorizado!');
        loadProducts(); // Load products after successful login
    } else {
        showNotification('Senha incorreta!');
        document.getElementById('adminPassword').value = '';
        document.getElementById('adminPassword').focus();
    }
    
    setTimeout(() => {
        isProcessingLogin = false;
    }, 1000);
}

function showLoginForm() {
    const loginSection = document.getElementById('adminLoginSection');
    const loginForm = document.getElementById('loginForm');
    
    if (loginSection.style.display === 'none') {
        loginSection.style.display = 'block';
        loginForm.style.display = 'block';
        document.getElementById('adminPasswordHero').focus();
    }
}

function hideLoginForm() {
    const loginSection = document.getElementById('adminLoginSection');
    
    setTimeout(() => {
        drinkList.innerHTML = drinks.map(product => `
            <div class="sidebar-product-item">
                <span class="product-name">${product.name}</span>
                <span class="product-price">${product.price}</span>
                <button class="edit-product-btn" onclick="editSidebarDrink(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-product-btn" onclick="deleteSidebarDrink(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    }, 500);
}

// Load desserts in sidebar
function loadSidebarDesserts() {
    const dessertList = document.getElementById('sidebar-desserts-list');
    dessertList.innerHTML = '<p class="loading">Carregando sobremesas...</p>';
    
    const desserts = getProductsFromStorage('sobremesa');
    
    setTimeout(() => {
        dessertList.innerHTML = desserts.map(product => `
            <div class="sidebar-product-item">
                <span class="product-name">${product.name}</span>
                <span class="sidebar-product-price">${product.price}</span>
                <button class="edit-product-btn" onclick="editSidebarDessert(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-product-btn" onclick="deleteSidebarDessert(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('');
    }, 500);
}

// Edit product in sidebar
function editSidebarProduct(productId) {
    const products = getProductsFromStorage('hamburguer');
    const product = products.find(p => p.id === productId);
    
    if (product) {
        const newName = prompt('Editar nome do produto:', product.name);
        const newPrice = prompt('Editar preço:', product.price);
        
        if (newName && newPrice) {
            product.name = newName;
            product.price = newPrice;
            saveProductToStorage('hamburguer', productId, newName, newPrice);
        }
        
        loadSidebarProducts();
        showNotification('Produto atualizado!');
    }
}

// Delete product from sidebar
function deleteSidebarProduct(productId) {
    if (confirm('Tem certeza que deseja excluir este produto?')) {
        const products = getProductsFromStorage('hamburguer');
        const filtered = products.filter(p => p.id !== productId);
        saveProductToStorage('hamburguer', 0, '', '');
        loadSidebarProducts();
        showNotification('Produto excluído!');
    }
}

// Edit promo in sidebar
function editSidebarPromo(promoId) {
    const promotions = loadPromotions();
    const promo = promotions.find(p => p.id === promoId);
    
    if (promo) {
        const newTitle = prompt('Editar título da promoção:', promo.title);
        const newBadge = prompt('Editar tipo da promoção:', promo.badge);
        const newDescription = prompt('Editar descrição:', promo.description);
        const newOriginalPrice = prompt('Editar preço original:', promo.originalPrice);
        const newCurrentPrice = prompt('Editar preço promocional:', promo.currentPrice);
        
        if (newTitle && newBadge && newDescription && newOriginalPrice && newCurrentPrice) {
            promo.title = newTitle;
            promo.badge = newBadge;
            promo.description = newDescription;
            promo.originalPrice = newOriginalPrice;
            promo.currentPrice = newCurrentPrice;
            savePromotions();
            loadSidebarPromotions();
            showNotification('Promoção atualizada!');
        }
    }
}

// Delete promo from sidebar
function deleteSidebarPromo(promoId) {
    if (confirm('Tem certeza que deseja excluir esta promoção?')) {
        const promotions = loadPromotions();
        const filtered = promotions.filter(p => p.id !== promoId);
        savePromotions();
        loadSidebarPromotions();
        showNotification('Promoção excluída!');
    }
}

// Edit drink in sidebar
function editSidebarDrink(drinkId) {
    const drinks = getProductsFromStorage('bebida');
    const drink = drinks.find(d => d.id === drinkId);
    
    if (drink) {
        const newName = prompt('Editar nome da bebida:', drink.name);
        const newPrice = prompt('Editar preço:', drink.price);
        
        if (newName && newPrice) {
            drink.name = newName;
            drink.price = newPrice;
            saveProductToStorage('bebida', drinkId, newName, newPrice);
        }
        
        loadSidebarDrinks();
        showNotification('Bebida atualizada!');
    }
}

// Delete drink from sidebar
function deleteSidebarDrink(drinkId) {
    if (confirm('Tem certeza que deseja excluir esta bebida?')) {
        const drinks = getProductsFromStorage('bebida');
        const filtered = drinks.filter(d => d.id !== drinkId);
        saveProductToStorage('bebida', 0, '', '');
        loadSidebarDrinks();
        showNotification('Bebida excluída!');
    }
}

// Edit dessert in sidebar
function editSidebarDessert(dessertId) {
    const desserts = getProductsFromStorage('sobremesa');
    const dessert = desserts.find(d => d.id === dessertId);
    
    if (dessert) {
        const newName = prompt('Editar nome da sobremesa:', dessert.name);
        const newPrice = prompt('Editar preço:', dessert.price);
        
        if (newName && newPrice) {
            dessert.name = newName;
            dessert.price = newPrice;
            saveProductToStorage('sobremesa', dessertId, newName, newPrice);
        }
        
        loadSidebarDesserts();
        showNotification('Sobremesa atualizada!');
    }
}

// Delete dessert from sidebar
function deleteSidebarDessert(dessertId) {
    if (confirm('Tem certeza que deseja excluir esta sobremesa?')) {
        const desserts = getProductsFromStorage('sobremesa');
        const filtered = desserts.filter(d => d.id !== dessertId);
        saveProductToStorage('sobremesa', 0, '', '');
        loadSidebarDesserts();
        showNotification('Sobremesa excluída!');
    }
}

function logout() {
    isLoggedIn = false;
    document.getElementById('adminSection').style.display = 'none';
    document.getElementById('adminLogoutBtn').style.display = 'none'; // Hide logout button
    showNotification('Sessão encerrada!');
}

function addNewProduct(category) {
    let listId;
    
    // Map category to correct list ID
    switch(category) {
        case 'hamburguer':
            listId = 'hamburguer-list';
            break;
        case 'tapioca':
            listId = 'tapioca-list';
            break;
        case 'salgados':
            listId = 'salgados-list';
            break;
        case 'cuscuz':
            listId = 'cuscuz-list';
            break;
        case 'bebida':
            listId = 'bebidas-list';
            break;
        case 'sobremesa':
            listId = 'sobremesas-list';
            break;
        default:
            listId = category + '-list';
    }
    
    const productList = document.getElementById(listId);
    if (!productList) {
        console.error('Product list not found:', listId);
        return;
    }
    
    const newId = Date.now();
    
    const newProduct = document.createElement('div');
    newProduct.className = 'product-item';
    newProduct.setAttribute('data-product-id', newId);
    
    newProduct.innerHTML = `
        <div class="product-info">
            <input type="text" class="product-name" placeholder="Nome do produto" value="">
            <input type="text" class="product-price" placeholder="Preço" value="">
            <div class="product-image-upload">
                <label for="product-image-${newId}" class="image-upload-label">
                    <i class="fas fa-camera"></i> Adicionar Foto
                </label>
                <input type="file" id="product-image-${newId}" class="product-image-input" accept="image/*" onchange="handleImageUpload(event, ${newId})">
                <div class="image-preview" id="preview-${newId}"></div>
            </div>
        </div>
        <div class="product-actions">
            <button class="save-product-btn" onclick="saveProduct(${newId}, '${category}')">
                <i class="fas fa-save"></i>
            </button>
            <button class="delete-product-btn" onclick="deleteProduct(${newId})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    productList.appendChild(newProduct);
    showNotification('Novo produto adicionado!');
}

function saveProduct(productId, category) {
    const productItem = document.querySelector(`[data-product-id="${productId}"]`);
    const name = productItem.querySelector('.product-name').value;
    const price = productItem.querySelector('.product-price').value;
    
    if (name && price) {
        // Convert to display format
        const formattedPrice = price.startsWith('R$') ? price : `R$ ${price}`;
        
        // Update display in admin panel
        productItem.innerHTML = `
            <div class="product-info">
                <span class="product-name">${name}</span>
                <span class="product-price">${formattedPrice}</span>
            </div>
            <div class="product-actions">
                <button class="edit-product-btn" onclick="editProduct(${productId})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-product-btn" onclick="deleteProduct(${productId})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;
        
        // Save to localStorage
        saveProductToStorage(category, productId, name, formattedPrice);
        
        // Update admin panel
        updateAdminPanel(category);
        
        showNotification('Produto salvo!');
    } else {
        showNotification('Preencha todos os campos!');
    }
}

function deleteProduct(productId) {
    const productItem = document.querySelector(`[data-product-id="${productId}"]`);
    const category = getCurrentCategory();
    
    productItem.remove();
    
    // Remove from localStorage
    removeProductFromStorage(category, productId);
    
    // Update admin panel
    updateAdminPanel(category);
    
    showNotification('Produto removido!');
}

function editProduct(productId) {
    const productItem = document.querySelector(`[data-product-id="${productId}"]`);
    const name = productItem.querySelector('.product-name').textContent;
    const price = productItem.querySelector('.product-price').textContent;
    
    // Get existing image if any
    const existingImage = productItem.querySelector('.admin-product-image img');
    const currentImage = existingImage ? existingImage.src : null;
    
    // Convert to edit mode
    productItem.innerHTML = `
        <div class="product-info">
            <input type="text" class="product-name" value="${name}" placeholder="Nome do produto">
            <input type="text" class="product-price" value="${price}" placeholder="Preço">
            <div class="product-image-upload">
                <label for="edit-product-image-${productId}" class="image-upload-label">
                    <i class="fas fa-camera"></i> Alterar Foto
                </label>
                <input type="file" id="edit-product-image-${productId}" class="product-image-input" accept="image/*" onchange="handleImageUpload(event, ${productId})">
                <div class="image-preview" id="preview-${productId}">
                    ${currentImage ? `<img src="${currentImage}" alt="Current" style="max-width: 100px; max-height: 100px; border-radius: 5px;">` : ''}
                </div>
            </div>
        </div>
        <div class="product-actions">
            <button class="save-product-btn" onclick="saveProduct(${productId}, '${getCurrentCategory()}')">
                <i class="fas fa-save"></i>
            </button>
            <button class="delete-product-btn" onclick="deleteProduct(${productId})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
}

function getCurrentCategory() {
    const activeTab = document.querySelector('.admin-tab.active');
    if (activeTab) {
        const tabText = activeTab.textContent.trim();
        if (tabText === 'Promoções') return 'promocoes';
        if (tabText === 'Produtos') return 'hamburguer';
        if (tabText === 'Bebidas') return 'bebida';
        if (tabText === 'Sobremesas') return 'sobremesa';
        // Check which subcategory is active within products tab
        const activeSubcategory = document.querySelector('.product-category.active');
        if (activeSubcategory) {
            const subcategoryText = activeSubcategory.querySelector('h4').textContent.trim();
            if (subcategoryText.includes('Salgados')) return 'salgados';
            if (subcategoryText.includes('Cuscuz')) return 'cuscuz';
            if (subcategoryText.includes('Tapiocas')) return 'tapioca';
        }
    }
    return 'hamburguer';
}

// Handle image upload
function handleImageUpload(event, productId) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.getElementById(`preview-${productId}`);
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview" style="max-width: 100px; max-height: 100px; border-radius: 5px;">`;
            preview.setAttribute('data-image', e.target.result);
        };
        reader.readAsDataURL(file);
    }
}

function saveProductToStorage(category, productId, name, price) {
    const products = getProductsFromStorage(category);
    
    // Get image data if exists
    const preview = document.getElementById(`preview-${productId}`);
    const imageData = preview ? preview.getAttribute('data-image') : null;
    
    // Check if product already exists
    const existingIndex = products.findIndex(p => p.id === productId);
    const productData = { id: productId, name, price, image: imageData };
    
    if (existingIndex >= 0) {
        // Update existing product
        products[existingIndex] = productData;
    } else {
        // Add new product
        products.push(productData);
    }
    
    localStorage.setItem(`products_${category}`, JSON.stringify(products));
    updateWebsiteProducts(category);
}

function updateWebsiteProducts(category) {
    const products = getProductsFromStorage(category);
    
    // Map category to correct section ID
    let sectionId;
    switch(category) {
        case 'hamburguer':
            sectionId = 'hamburguer';
            break;
        case 'tapioca':
            sectionId = 'tapioca';
            break;
        case 'salgados':
            sectionId = 'salgados';
            break;
        case 'cuscuz':
            sectionId = 'cuscuz';
            break;
        case 'bebida':
            sectionId = 'bebidas'; // Correct: plural to match HTML
            break;
        case 'sobremesa':
            sectionId = 'sobremesa';
            break;
        default:
            sectionId = category;
    }
    
    const menuGrid = document.querySelector(`#${sectionId} .menu-grid`);
    
    if (!menuGrid) return;
    
    // Clear existing products
    menuGrid.innerHTML = '';
    
    // Add all products from storage
    products.forEach(product => {
        const productElement = createWebsiteProductElement(category, product);
        menuGrid.appendChild(productElement);
    });
}

function createWebsiteProductElement(category, product) {
    const productDiv = document.createElement('div');
    productDiv.className = 'menu-item';
    
    // Determine icon/image based on category and custom image
    let iconHtml = '';
    if (product.image) {
        // Use custom uploaded image
        iconHtml = `<img src="${product.image}" alt="${product.name}" class="item-food-img">`;
    } else {
        // Use default icons
        switch(category) {
            case 'hamburguer':
                iconHtml = `<img src="https://via.placeholder.com/280x120/8B4513/ffffff?text=Hamb%C3%BArger" alt="${product.name}" class="item-food-img">`;
                break;
            case 'tapioca':
                iconHtml = `<img src="tapioca de frango.jpg" alt="${product.name}" class="item-food-img">`;
                break;
            case 'salgados':
                iconHtml = `<i class="fas fa-pizza-slice"></i>`;
                break;
            case 'cuscuz':
                iconHtml = `<i class="fas fa-bread-slice"></i>`;
                break;
            case 'bebida':
                iconHtml = `<i class="fas fa-glass-water"></i>`;
                break;
            case 'sobremesa':
                iconHtml = `<i class="fas fa-ice-cream"></i>`;
                break;
            default:
                iconHtml = `<i class="fas fa-utensils"></i>`;
        }
    }
    
    productDiv.innerHTML = `
        <div class="item-image">
            ${iconHtml}
        </div>
        <div class="item-info">
            <h3>${product.name}</h3>
            <p>Descrição do produto</p>
            <span class="price">${product.price}</span>
        </div>
    `;
    
    // Add single click event listener with proper scope
    productDiv.addEventListener('click', function(e) {
        e.stopPropagation();
        const itemName = this.querySelector('h3').textContent;
        const itemPrice = this.querySelector('.price').textContent;
        addToCart(itemName, itemPrice);
    });
    
    return productDiv;
}

function removeProductFromStorage(category, productId) {
    const products = getProductsFromStorage(category);
    const filtered = products.filter(p => p.id !== productId);
    localStorage.setItem(`products_${category}`, JSON.stringify(filtered));
    updateWebsiteProducts(category);
}

function getProductsFromStorage(category) {
    const saved = localStorage.getItem(`products_${category}`);
    return saved ? JSON.parse(saved) : [];
}

function updateAdminPanel(category) {
    const products = getProductsFromStorage(category);
    let listId;
    
    switch(category) {
        case 'hamburguer':
            listId = 'hamburguer-list';
            break;
        case 'tapioca':
            listId = 'tapioca-list';
            break;
        case 'bebida':
            listId = 'bebidas-list';
            break;
        case 'sobremesa':
            listId = 'sobremesas-list';
            break;
        default:
            listId = category + '-list';
    }
    
    const productList = document.getElementById(listId);
    if (productList) {
        productList.innerHTML = products.map(product => `
            <div class="product-item" data-product-id="${product.id}">
                <div class="product-info">
                    <span class="product-name">${product.name}</span>
                    <span class="product-price">${product.price}</span>
                </div>
                <div class="product-actions">
                    <button class="edit-product-btn" onclick="editProduct(${product.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="delete-product-btn" onclick="deleteProduct(${product.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
}

function loadProducts() {
    // Load existing products from website into admin panel
    loadExistingProducts('hamburguer', 'hamburguer-list');
    loadExistingProducts('tapioca', 'tapioca-list');
    loadExistingProducts('salgados', 'salgados-list');
    loadExistingProducts('cuscuz', 'cuscuz-list');
    loadExistingProducts('bebida', 'bebidas-list');
    loadExistingProducts('sobremesa', 'sobremesas-list');
}

function loadExistingProducts(category, listId) {
    const productList = document.getElementById(listId);
    if (!productList) return;
    
    // Get existing products from website
    const menuItems = document.querySelectorAll(`#${category} .menu-item`);
    const products = [];
    
    menuItems.forEach((item, index) => {
        const name = item.querySelector('h3').textContent;
        const price = item.querySelector('.price').textContent;
        const productId = Date.now() + index;
        
        // Get image if exists
        const img = item.querySelector('.item-food-img');
        const image = img ? img.src : null;
        
        products.push({ id: productId, name, price, image });
    });
    
    // If no products found in website, add default products for sobremesa
    if (products.length === 0 && category === 'sobremesa') {
        products.push(
            { id: Date.now() + 1, name: 'Pudim de Leite', price: 'R$ 12,90' },
            { id: Date.now() + 2, name: 'Mousse de Chocolate', price: 'R$ 10,90' }
        );
    }
    
    // Display products in admin panel
    productList.innerHTML = products.map(product => `
        <div class="product-item" data-product-id="${product.id}">
            <div class="product-info">
                <span class="product-name">${product.name}</span>
                <span class="product-price">${product.price}</span>
                ${product.image ? `<div class="admin-product-image"><img src="${product.image}" alt="${product.name}" style="max-width: 60px; max-height: 60px; border-radius: 5px;"></div>` : ''}
            </div>
            <div class="product-actions">
                <button class="edit-product-btn" onclick="editProduct(${product.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-product-btn" onclick="deleteProduct(${product.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Save to localStorage
    localStorage.setItem(`products_${category}`, JSON.stringify(products));
}

// Promotions functions
function loadPromotions() {
    const saved = localStorage.getItem('promotions');
    return saved ? JSON.parse(saved) : [];
}

function savePromotions() {
    const promoItems = document.querySelectorAll('.promo-item-edit');
    const promotions = [];
    
    promoItems.forEach(item => {
        const id = item.getAttribute('data-promo-id');
        const badge = item.querySelector('.promo-badge-input').value;
        const title = item.querySelector('.promo-title-input').value;
        const description = item.querySelector('.promo-desc-input').value;
        const originalPrice = item.querySelector('.original-price-input').value;
        const currentPrice = item.querySelector('.current-price-input').value;
        
        promotions.push({
            id,
            badge,
            title,
            description,
            originalPrice,
            currentPrice
        });
    });
    
    // Save to localStorage
    localStorage.setItem('promotions', JSON.stringify(promotions));
    
    // Update website promotions
    updateWebsitePromotions(promotions);
    
    showNotification('Promoções salvas com sucesso!');
}

function updateWebsitePromotions(promotions) {
    const promoGrid = document.querySelector('#promocoes .promo-grid');
    if (promoGrid) {
        promoGrid.innerHTML = promotions.map(promo => `
            <div class="promo-item">
                <div class="promo-badge">${promo.badge}</div>
                <h3>${promo.title}</h3>
                <p>${promo.description}</p>
                <div class="promo-price">
                    <span class="original-price">${promo.originalPrice}</span>
                    <span class="current-price">${promo.currentPrice}</span>
                </div>
            </div>
        `).join('');
    }
}

function removePromo(id) {
    const promoItem = document.querySelector(`[data-promo-id="${id}"]`);
    if (promoItem) {
        promoItem.remove();
        showNotification('Promoção removida!');
    }
}

function addNewPromo() {
    const promoManager = document.querySelector('.promo-manager');
    const newId = Date.now();
    
    const newPromo = document.createElement('div');
    newPromo.className = 'promo-item-edit';
    newPromo.setAttribute('data-promo-id', newId);
    
    newPromo.innerHTML = `
        <div class="promo-header">
            <input type="text" class="promo-badge-input" value="NOVA" placeholder="Tipo da promoção">
            <button class="remove-promo-btn" onclick="removePromo(${newId})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
        <input type="text" class="promo-title-input" value="" placeholder="Título da promoção">
        <textarea class="promo-desc-input" placeholder="Descrição da promoção"></textarea>
        <div class="promo-price-edit">
            <input type="text" class="original-price-input" value="" placeholder="Preço original">
            <input type="text" class="current-price-input" value="" placeholder="Preço promocional">
        </div>
    `;
    
    promoManager.appendChild(newPromo);
    showNotification('Nova promoção adicionada!');
}

function updateWebsiteProduct(category, productId, name, price) {
    // Find and update the product in the website
    const menuItems = document.querySelectorAll(`#${category} .menu-item`);
    menuItems.forEach(item => {
        const itemName = item.querySelector('h3').textContent;
        if (itemName === name) {
            item.querySelector('.price').textContent = price;
        }
    });
}

// Confirm payment
function confirmPayment() {
    if (cart.length === 0) {
        showNotification('Adicione itens ao carrinho primeiro!');
        return;
    }
    
    // Check if payment method is selected
    if (!selectedPaymentMethod) {
        showNotification('Selecione uma forma de pagamento!');
        return;
    }
    
    // Show payment confirmation modal
    showPaymentConfirmationModal();
}

function showPaymentConfirmationModal() {
    // Create confirmation modal
    const confirmationModal = document.createElement('div');
    confirmationModal.className = 'modal';
    confirmationModal.innerHTML = `
        <div class="modal-content">
            <span class="close" onclick="closePaymentConfirmationModal()">&times;</span>
            <h2><i class="fas fa-check-circle"></i> Confirmar Pagamento</h2>
            <div class="payment-confirmation">
                <p><strong>Forma de pagamento:</strong> ${selectedPaymentMethod === 'pix' ? 'PIX' : 'Cartão'}</p>
                <p><strong>Total do pedido:</strong> ${calculateTotal()}</p>
                <div class="confirmation-actions">
                    <button class="cancel-btn" onclick="closePaymentConfirmationModal()">
                        <i class="fas fa-times"></i> Cancelar
                    </button>
                    <button class="confirm-btn" onclick="processPayment()">
                        <i class="fas fa-check"></i> Confirmar Pagamento
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(confirmationModal);
}

function closePaymentConfirmationModal() {
    const modal = document.querySelector('.payment-confirmation-modal');
    if (modal) {
        modal.remove();
    }
}

function processPayment() {
    // Mark payment as confirmed
    localStorage.setItem('lastPaymentStatus', JSON.stringify({
        status: 'confirmed',
        method: selectedPaymentMethod,
        total: calculateTotal(),
        timestamp: new Date().toISOString(),
        items: cart
    }));
    
    // Show success message
    showNotification('Pagamento confirmado! Seu pedido está sendo preparado.');
    
    // Close confirmation modal
    closePaymentConfirmationModal();
    
    // Close payment modal
    closePaymentModal();
    
    // Clear cart
    cart = [];
    selectedPaymentMethod = null;
    saveCartToStorage();
    updateCartUI();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function checkPaymentStatus() {
    const lastPayment = localStorage.getItem('lastPaymentStatus');
    if (lastPayment) {
        const paymentData = JSON.parse(lastPayment);
        
        // Check if payment was confirmed in the last 5 minutes
        const paymentTime = new Date(paymentData.timestamp);
        const currentTime = new Date();
        const timeDiff = (currentTime - paymentTime) / (1000 * 60); // minutes
        
        if (timeDiff < 5 && paymentData.status === 'confirmed') {
            showNotification('Pagamento já confirmado recentemente. Por favor, aguarde.');
            return false;
        }
    }
    return true;
}

// Close modal when clicking outside
window.onclick = function(event) {
    const paymentModal = document.getElementById('paymentModal');
    const cartModal = document.getElementById('cartModal');
    
    if (event.target === paymentModal) {
        closePaymentModal();
    }
    
    if (event.target === cartModal) {
        closeCart();
    }
}

// Add keyboard navigation
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closePaymentModal();
        closeCart();
    }
});

// Mobile menu toggle (if needed in future)
function toggleMobileMenu() {
    const nav = document.querySelector('.nav ul');
    nav.classList.toggle('active');
}

// Add hover effects dynamically
document.querySelectorAll('.menu-item, .promo-item, .payment-method').forEach(item => {
    item.addEventListener('mouseenter', function() {
        this.style.transform = 'translateY(-5px)';
    });
    
    item.addEventListener('mouseleave', function() {
        this.style.transform = 'translateY(0)';
    });
});
