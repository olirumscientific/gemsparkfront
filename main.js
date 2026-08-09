// --- GLOBAL STATE ---
const API_URL = 'https://gemsparkbackend.onrender.com';
// const API_URL = 'http://127.0.0.1:8000';
// Add this at the very top of your main.js file
const API_BASE_URL = 'https://gemsparkbackend.onrender.com';
// const API_BASE_URL = 'http://127.0.0.1:8000';
let quoteCart = JSON.parse(localStorage.getItem('quoteCart')) || [];
let allProductsCache = []; 

// --- UI HELPERS & NAVBAR ---
function toggleMenu() {
    document.getElementById('nav-links').classList.toggle('active');
}

function updateCartBadge() {
    const count = quoteCart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cart-count').innerText = count;
}

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerText = message;
    
    container.appendChild(toast);
    setTimeout(() => { toast.remove(); }, 3000);
}

// --- BOOT UP ---
async function initializeCatalog() {
    try {
        const response = await fetch(`${API_URL}/products`);
        allProductsCache = await response.json();
    } catch (error) {
        console.error("Could not load catalog on boot:", error);
    }
}

// --- ROUTING CORE LOGIC ---
function handleRouting() {
    if (allProductsCache.length === 0) return; 

    const hash = window.location.hash;

    if (!hash || hash === '' || hash === '#home' || hash === '#search') {
        navigateTo('home');
    } else if (hash === '#all-products') {
        navigateTo('all-products');
    } else if (hash === '#cart') {
        navigateTo('cart');
    } else if (hash === '#about') {
        navigateTo('about');
    } else if (hash === '#testimonials') {   // <-- ADDED THIS
        navigateTo('testimonials');          // <-- ADDED THIS
    } else if (hash.startsWith('#category-')) {
        const catId = parseInt(hash.replace('#category-', ''));
        filterCategory(catId);
    } else if (hash.startsWith('#product-')) {
        const prodId = parseInt(hash.replace('#product-', ''));
        viewProduct(prodId);
    }
}

// Listen for the user clicking the Back/Forward browser buttons
window.addEventListener('hashchange', handleRouting);


// --- PAGE VIEWS ---
function navigateTo(view) {
    const contentArea = document.getElementById('app-content');
    document.getElementById('nav-links').classList.remove('active'); 

    if (view === 'home') {
        renderHomePage();                    // <-- CLEANED THIS UP
    } 
    else if (view === 'all-products') {
        contentArea.innerHTML = `
            <h2 style="margin-bottom: 20px;">All Products</h2>
            <div id="product-list" class="product-grid"></div>
        `;
        renderProductCards(allProductsCache);
    }
    else if (view === 'cart') {
        renderCartPage(); 
    }
    else if (view === 'about') {
        renderAboutPage();
    }
    else if (view === 'testimonials') {      // <-- ADDED THIS
        renderTestimonialsPage();            // <-- ADDED THIS
    }
}

// --- CATALOG & FILTERING LOGIC ---
function renderProductCards(products) {
    const container = document.getElementById('product-list');
    container.innerHTML = ''; 

    if (products.length === 0) {
        container.innerHTML = "<p>No products found in this category.</p>";
        return;
    }

    products.forEach(product => {
        const card = document.createElement('div');
        card.className = 'product-card';
        card.style.cursor = 'pointer';
        
        // Make the card a flex column so the add-to-quote button always sits at the bottom
        card.style.display = 'flex';
        card.style.flexDirection = 'column';
        card.style.height = '100%';
        
        // Changes the URL hash to load the product page
        card.onclick = () => window.location.hash = `#product-${product.id}`;
        
        // --- NEW: Handle the comma-separated images string ---
        // Provide a fallback image just in case a product has no image uploaded yet
        let primaryImageUrl = 'assets/default-product.jpg'; 
        
        if (product.images && product.images.trim() !== '') {
            // Split the string by commas and take the very first image
            primaryImageUrl = product.images.split(',')[0].trim();
        }
        
        card.innerHTML = `
            <!-- Product Image -->
            <div style="width: 100%; height: 180px; overflow: hidden; border-radius: 8px; margin-bottom: 15px; background-color: #ffffff; display: flex; justify-content: center; align-items: center; border: 1px solid #f1f5f9;">
                <img src="${primaryImageUrl}" alt="${product.name}" style="max-width: 100%; max-height: 100%; object-fit: contain;">
            </div>
            
            <h3 style="margin-bottom: 15px; color: var(--primary-blue); font-size: 1.1rem; text-align: center;">${product.name}</h3>
            
            <!-- Button Container (margin-top: auto pushes it to the bottom) -->
            <div onclick="event.stopPropagation();" style="display: flex; gap: 10px; margin-top: auto; justify-content: center; align-items: center;">
                <input type="number" id="qty-${product.id}" value="1" min="1" style="width: 60px; padding: 8px; border: 1px solid #cbd5e1; border-radius: 4px; text-align: center; font-family: 'Inter', sans-serif; font-weight: bold;">
                <button class="btn-add-quote" style="margin-top: 0; padding: 8px 15px; width: auto;" onclick="addToQuote(${product.id}, '${product.name}')">Add to Quote</button>
            </div>
        `;
        
        container.appendChild(card);
    });
}

function filterCategory(categoryId) {
    document.getElementById('nav-links').classList.remove('active'); 
    const contentArea = document.getElementById('app-content');
    
    const categoryDetails = {
        1: { 
            title: "Cellular Assays", 
            desc: "Assay kits for your Cell Biology Research",
            img: "assets/cellular-banner.jpg" 
        },
        2: { 
            title: "Microscopy", 
            desc: "Advanced reagents and equipment for precise imaging",
            img: "assets/microscopy-banner.jpg" 
        },
        3: { 
            title: "Mycoplasma", 
            desc: "Reliable detection, elimination, and prevention solutions",
            img: "assets/mycoplasma-banner.jpg" 
        }
    };
    
    const currentCategory = categoryDetails[categoryId] || { 
        title: "Products", 
        desc: "Explore our catalog",
        img: "assets/default-banner.jpg"
    };
    
    // Inject the Banner and conditionally render the Microscopy comparison image
    contentArea.innerHTML = `
        <!-- Full-Bleed Dynamic Category Banner -->
        <div style="
            width: 100vw; 
            position: relative; 
            left: 50%; 
            right: 50%; 
            margin-left: -50vw; 
            margin-right: -50vw;
            box-sizing: border-box;
            background: linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%);
            background-size: cover;
            background-position: center;
            color: white; 
            padding: 80px 20px; 
            margin-bottom: 40px; 
            text-align: center; 
            box-shadow: 0 4px 10px rgba(0,0,0,0.2);">
            
            <h1 style="margin: 0 0 10px 0; color:#ffffff; font-size: 2.8rem; letter-spacing: 0.5px;">${currentCategory.title}</h1>
            <p style="margin: 0; font-size: 1.1rem; opacity: 0.9; max-width: 600px; margin-left: auto; margin-right: auto;">${currentCategory.desc}</p>
        </div>

        <!-- NEW: Microscopy-Specific Comparison Block -->
        ${categoryId === 2 ? `
            <div style="max-width: 1000px; margin: 0 auto 40px auto; background: white; padding: 30px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); text-align: center; border: 1px solid #e2e8f0;">
                <h3 style="color: var(--primary-blue); font-size: 1.5rem; margin-bottom: 10px;">Nova vs. Supernova Comparison</h3>
                <p style="color: var(--text-main); margin-bottom: 25px; font-size: 1.05rem;">Review the key differences between our liquid and hard-setting anti-fade mounting media to choose the right fit for your workflow.</p>
                
                <!-- UPDATE THE SRC ATTRIBUTE BELOW WITH YOUR ACTUAL IMAGE PATH -->
                <img src="Assets/supernova vs nova.jpg" alt="Microscopy Products Comparison" style="max-width: 100%; height: auto; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            </div>
        ` : ''}

        <!-- Product Grid -->
        <div id="product-list" class="product-grid"></div>
    `;
    
    const filteredProducts = allProductsCache.filter(p => p.category_id === categoryId);
    renderProductCards(filteredProducts);
}

// --- SINGLE PRODUCT VIEW ---
function viewProduct(productId) {
    document.getElementById('nav-links').classList.remove('active'); 
    const contentArea = document.getElementById('app-content');
    
    const product = allProductsCache.find(p => p.id === productId);
    if (!product) {
        contentArea.innerHTML = `<h2 style="color: red; text-align: center; padding: 40px;">Product not found</h2>`;
        return;
    }

    window.currentProductImages = product.images ? product.images.split(',') : ['images/placeholder.jpg'];
    window.currentImageIndex = 0; 

    const subTitle = product.subtitle || "Premium Laboratory Reagent";
    const downloadPath = product.download_link || "#";

    let variantSelectHTML = '';
    let initialCatNo = `OS-PROD-${product.id}`; 
    let initialPrice = 0;

    if (product.variants && product.variants.length > 0) {
        initialCatNo = product.variants[0].catalog_number;
        initialPrice = product.variants[0].price;
        const initialVariantId = product.variants[0].id;
        
        const buttonsHTML = product.variants.map((v, index) => {
            const isActive = index === 0;
            const bg = isActive ? '#eff6ff' : 'white';
            const border = isActive ? '2px solid var(--primary-blue)' : '1px solid #cbd5e1';
            const color = isActive ? 'var(--primary-blue)' : 'var(--text-main)';
            const fw = isActive ? '700' : '500';
            
            return `
                <button type="button" 
                        class="variant-btn-${product.id}" 
                        onclick="selectVariant(${product.id}, ${v.id}, '${v.catalog_number}', '${v.size_name}', ${v.price}, this)"
                        style="padding: 10px 16px; border-radius: 6px; cursor: pointer; transition: all 0.2s; background: ${bg}; border: ${border}; color: ${color}; font-weight: ${fw}; font-size: 0.95rem; font-family: inherit;">
                    ${v.size_name}
                </button>
            `;
        }).join('');

        variantSelectHTML = `
            <div style="display: flex; flex-direction: column; margin-bottom: 20px;">
                <label style="font-size: 0.75rem; font-weight: 700; color: var(--dark-slate); margin-bottom: 8px; display: block;">AVAILABLE SIZES</label>
                <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                    ${buttonsHTML}
                </div>
                <!-- Hidden inputs to store all variant data -->
                <input type="hidden" id="variant-id-${product.id}" value="${initialVariantId}">
                <input type="hidden" id="variant-size-${product.id}" value="${product.variants[0].size_name}">
                <input type="hidden" id="variant-price-${product.id}" value="${initialPrice}">
            </div>
        `;
    }

    contentArea.innerHTML = `
        <div class="product-details-container" style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: 1fr 1fr; gap: 40px; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
            
            <div style="position: relative; border-radius: 8px; overflow: hidden; min-height: 400px; display: flex; align-items: center; justify-content: center; background: #f8fafc; border: 1px solid #e2e8f0;" id="carousel-display-area">
                <img id="carousel-main-img" src="${window.currentProductImages[0]}" style="width: 100%; height: 100%; object-fit: contain; background: white;" alt="${product.name}">
                <button onclick="prevImage()" style="position: absolute; left: 15px; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.9); border: 1px solid #e2e8f0; border-radius: 50%; width: 45px; height: 45px; cursor: pointer; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">&#10094;</button>
                <button onclick="nextImage()" style="position: absolute; right: 15px; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,0.9); border: 1px solid #e2e8f0; border-radius: 50%; width: 45px; height: 45px; cursor: pointer; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">&#10095;</button>
                <div id="carousel-caption" style="position: absolute; bottom: 0; left: 0; right: 0; background: rgba(15, 23, 42, 0.8); color: white; padding: 15px 40px; text-align: center; font-size: 0.95rem; font-weight: 500; backdrop-filter: blur(4px);">
                    ${window.currentImageCaptions ? window.currentImageCaptions[0] || "" : ""}
                </div>
            </div>
            
            <div class="product-details-container" style="display: flex; flex-direction: column; justify-content: space-between;">
                <div>
                    <span id="display-catno-${product.id}" style="color: var(--text-light); font-size: 0.9rem; font-weight: 700; letter-spacing: 0.5px;">CAT NO. ${initialCatNo}</span>
                    <h1 style="font-size: 2.5rem; margin: 5px 0 10px 0; color: var(--primary-blue); font-family: 'Montserrat';">${product.name}</h1>
                    
                    ${subTitle ? `<p style="font-style: italic; color: var(--accent-blue); margin-bottom: 15px; font-weight: 500; font-size: 1.1rem;">${subTitle}</p>` : ''}
                    
                    <!-- NEW: Dynamic Price Display -->
                    <!--<div id="display-price-${product.id}" style="font-size: 1.8rem; font-weight: 700; color: var(--dark-slate); margin-bottom: 20px;">
                        ₹${initialPrice.toLocaleString('en-IN')}
                    </div>-->

                    ${product.description ? `<p style="color: var(--text-main); line-height: 1.6; font-size: 1rem; margin-bottom: 25px;">${product.description}</p>` : ''}
                </div>
                
                <div style="display: flex; flex-direction: column; gap: 15px; margin-top: auto;">
                    <div style="background: white; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; display: flex; flex-direction: column;">
                        ${variantSelectHTML} 

                        <div style="display: flex; gap: 15px; align-items: flex-end;">
                            <div style="display: flex; flex-direction: column; gap: 5px;">
                                <label style="font-size: 0.75rem; font-weight: 700; color: var(--dark-slate);">QUANTITY</label>
                                <input type="number" id="qty-${product.id}" value="1" min="1" style="width: 80px; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; text-align: center; font-weight: bold; font-size: 1rem; box-sizing: border-box; height: 45px;">
                            </div>
                            <button style="flex: 1; height: 45px; background: white; border: 1px solid var(--primary-blue); color: var(--primary-blue); font-size: 0.95rem; font-weight: 600; border-radius: 4px; cursor: pointer; box-sizing: border-box; transition: all 0.2s;" onclick="addToQuote(${product.id}, '${product.name}')">
                                Add to Quote Cart
                            </button>
                        </div>
                    </div>
                    <a href="${downloadPath}" target="_blank" onclick="showToast('Downloading document...', 'success')" style="display: flex; align-items: center; justify-content: center; gap: 8px; background: var(--primary-blue); color: white; border: 1px solid var(--primary-blue); border-radius: 8px; font-size: 0.95rem; font-weight: 600; text-align: center; text-decoration: none; box-sizing: border-box; transition: all 0.2s; padding: 15px; width: 100%;">
                        📄 Download Full Protocol Datasheet (PDF)
                    </a>
                </div>
            </div>
        </div>
    `;
}

// --- NEW HELPER: Handles the Button Clicks and Price Change ---
window.selectVariant = function(productId, variantId, catNo, sizeName, price, clickedBtn) {
    const catDisplay = document.getElementById(`display-catno-${productId}`);
    if (catDisplay) catDisplay.innerText = `CAT NO. ${catNo}`;
    
    // NEW: Update Price UI
    const priceDisplay = document.getElementById(`display-price-${productId}`);
    if (priceDisplay) priceDisplay.innerText = `₹${price.toLocaleString('en-IN')}`;
    
    document.getElementById(`variant-id-${productId}`).value = variantId;
    document.getElementById(`variant-size-${productId}`).value = sizeName;
    document.getElementById(`variant-price-${productId}`).value = price; // Save price to hidden input
    
    const allBtns = document.querySelectorAll(`.variant-btn-${productId}`);
    allBtns.forEach(btn => {
        btn.style.background = 'white';
        btn.style.border = '1px solid #cbd5e1';
        btn.style.color = 'var(--text-main)';
        btn.style.fontWeight = '500';
    });
    
    clickedBtn.style.background = '#eff6ff';
    clickedBtn.style.border = '2px solid var(--primary-blue)';
    clickedBtn.style.color = 'var(--primary-blue)';
    clickedBtn.style.fontWeight = '700';
};

// Add this small helper right below viewProduct to change the CAT NO. when the dropdown is clicked
window.updateVariantDetails = function(productId) {
    const select = document.getElementById(`variant-${productId}`);
    if (select) {
        const selectedOption = select.options[select.selectedIndex];
        const catNo = selectedOption.getAttribute('data-cat');
        document.getElementById(`display-catno-${productId}`).innerText = `CAT NO. ${catNo}`;
    }
};
// Carousel State Management
window.currentImageIndex = 0;

// Carousel State Management
window.currentImageIndex = 0;
window.currentImageCaptions = [];
window.currentProductImages = []; // Will hold the array of image paths for the active product

window.nextImage = function() {
    if (window.currentProductImages.length === 0) return;
    
    // Move to the next image index, loop back to 0 if at the end
    window.currentImageIndex = (window.currentImageIndex + 1) % window.currentProductImages.length;

    
    // Update the image source in the DOM
    document.getElementById('carousel-main-img').src = window.currentProductImages[window.currentImageIndex];
    document.getElementById('carousel-caption').innerText = window.currentImageCaptions[window.currentImageIndex] || "";
};

window.prevImage = function() {
    if (window.currentProductImages.length === 0) return;
    
    // Move to the previous image index, loop to the end if at the beginning
    window.currentImageIndex = (window.currentImageIndex - 1 + window.currentProductImages.length) % window.currentProductImages.length;
    
    // Update the image source in the DOM
    document.getElementById('carousel-main-img').src = window.currentProductImages[window.currentImageIndex];
    document.getElementById('carousel-caption').innerText = window.currentImageCaptions[window.currentImageIndex] || "";
};

// Temporary placeholder data for your carousel. 
// Later, you can add an 'images' array to your SQLite database for each product.
// window.carouselData = [
//     { text: "🔬 Main Product View", caption: "Amber tubes ensure protection for light-sensitive fluorogenic dyes.", bg: "#f8fafc" },
//     { text: "📊 Viability Timeline", caption: "Assay results demonstrating cell viability over a 48-hour period.", bg: "#f1f5f9" },
//     { text: "📊 HEK293 Response", caption: "Fluorescence intensity in HEK293 cells treated with varying concentrations.", bg: "#e2e8f0" },
//     { text: "🖼️ Counterstain Overlay", caption: "Epifluorescence microscopy overlaid with Hoechst nuclear stain.", bg: "#cbd5e1" }
// ];

// window.updateCarousel = function() {
//     const displayArea = document.getElementById('carousel-display-area');
//     const mainText = document.getElementById('carousel-main-text');
//     const caption = document.getElementById('carousel-caption');
    
//     const current = window.carouselData[window.currentImageIndex];
    
//     // Update the UI
//     displayArea.style.background = current.bg;
//     mainText.innerText = current.text;
//     caption.innerText = current.caption;
// };

// window.nextImage = function() {
//     window.currentImageIndex = (window.currentImageIndex + 1) % window.carouselData.length;
//     window.updateCarousel();
// };

// window.prevImage = function() {
//     window.currentImageIndex = (window.currentImageIndex - 1 + window.carouselData.length) % window.carouselData.length;
//     window.updateCarousel();
// };

window.switchTab = function(tabName, productId) {
    const box = document.getElementById('tab-content-box');
    const product = allProductsCache.find(p => p.id === productId);
    
    const btns = {
        overview: document.getElementById('tab-btn-overview'),
        support: document.getElementById('tab-btn-support'),
        reviews: document.getElementById('tab-btn-reviews')
    };

    // Reset all tabs to inactive styles
    for (let key in btns) {
        if(btns[key]) {
            btns[key].style.background = 'transparent'; 
            btns[key].style.color = 'var(--text-light)';
            btns[key].style.borderTop = '2px solid transparent';
        }
    }

    // Activate selected tab
    if(btns[tabName]) { 
        btns[tabName].style.background = 'white'; 
        btns[tabName].style.color = 'var(--primary-blue)'; 
        btns[tabName].style.borderTop = '2px solid var(--primary-blue)';
    }

    // Load appropriate content
    if (tabName === 'overview') {
        box.innerHTML = product.specs_html || "<p>Data pending.</p>";
    } else if (tabName === 'support') {
        box.innerHTML = product.support_html || "<p>Support details pending.</p>";
    } else if (tabName === 'reviews') {
        // Hardcoded reviews HTML
        box.innerHTML = `
            <h4 style="margin-bottom: 15px; color: var(--dark-slate);">Researcher Feedback</h4>
            
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid var(--primary-blue);">
                <p style="font-style: italic; margin-bottom: 5px;">"Excellent reagent. Cleared our MCF7 line in 5 days without affecting growth rate. Highly recommended as an indigenous alternative."</p>
                <p style="font-size: 0.9rem; font-weight: 600; color: #475569;">— Postdoctoral Researcher, IISER Pune</p>
            </div>
            
            <div style="background: #f8fafc; padding: 15px; border-radius: 8px; border-left: 4px solid var(--primary-blue);">
                <p style="font-style: italic; margin-bottom: 5px;">"Reliable quality and fast shipping. The technical support team was highly responsive and helpful with our specific protocol needs."</p>
                <p style="font-size: 0.9rem; font-weight: 600; color: #475569;">— PhD Candidate, NCBS Bangalore</p>
            </div>
        `;
    }
}

// --- CART LOGIC ---
function addToQuote(productId, productName) {
    const qtyInput = document.getElementById(`qty-${productId}`);
    const quantityToAdd = qtyInput ? parseInt(qtyInput.value) : 1;
    
    const variantIdInput = document.getElementById(`variant-id-${productId}`);
    const variantSizeInput = document.getElementById(`variant-size-${productId}`);
    const variantPriceInput = document.getElementById(`variant-price-${productId}`);
    
    let targetId = productId; 
    let targetName = productName;
    let targetPrice = 0;
    
    if (variantIdInput && variantSizeInput && variantPriceInput) {
        targetId = parseInt(variantIdInput.value);
        targetName = `${productName} (${variantSizeInput.value})`;
        targetPrice = parseFloat(variantPriceInput.value); // Grab price
    } else {
        const product = allProductsCache.find(p => p.id === productId);
        if (product && product.variants && product.variants.length > 0) {
            targetId = product.variants[0].id;
            targetName = `${productName} (${product.variants[0].size_name})`;
            targetPrice = product.variants[0].price; // Grab price
        }
    }

    const existingItem = quoteCart.find(item => item.id === targetId);
    
    if (existingItem) {
        existingItem.quantity += quantityToAdd;
    } else {
        // NEW: Push the price into the cart array so it can be calculated later
        quoteCart.push({ id: targetId, name: targetName, quantity: quantityToAdd, price: targetPrice });
    }
    
    localStorage.setItem('quoteCart', JSON.stringify(quoteCart));
    updateCartBadge();
    
    if (qtyInput) qtyInput.value = 1;
    showToast(`Added ${quantityToAdd}x ${targetName} to your quote request.`, 'success');
}

function changeQuantity(productId, change) {
    const item = quoteCart.find(i => i.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            quoteCart = quoteCart.filter(i => i.id !== productId);
        }
        localStorage.setItem('quoteCart', JSON.stringify(quoteCart));
        updateCartBadge();
        renderCartPage(); 
    }
}

// --- CART UI & SUBMISSION ---
function renderCartPage() {
    const contentArea = document.getElementById('app-content');
    
    contentArea.innerHTML = `
        <div class="dashboard-layout" style="margin-top: 0;">
            <section class="catalog-section">
                <h2 style="margin-bottom: 20px;">Review Your Request</h2>
                <div id="cart-items-container" style="background: white; padding: 20px; border-radius: 8px; border: 1px solid #e0e0e0;">
                </div>
            </section>
            
            <aside class="cart-sidebar">
    <div class="cart-container" style="background: white; padding: 25px; border-radius: 8px; border: 1px solid #e0e0e0; box-shadow: 0 2px 4px rgba(0,0,0,0.05);">
        <h3 style="margin-bottom: 20px; color: var(--primary-blue);">Lead Details</h3>
        
        <!-- ADD THIS FORM TAG -->
        <form id="quote-form" onsubmit="submitQuote(event);">
            <div class="form-group" style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 0.9rem;">Full Name / PI Name *</label>
                <input type="text" id="buyer-name" placeholder="Dr. Jane Doe" required style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-family: inherit;">
            </div>
            
            <div class="form-group" style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 0.9rem;">Official Email *</label>
                <input type="email" id="buyer-email" placeholder="lab@institution.edu" required style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-family: inherit;">
            </div>
            
            <div class="form-group" style="margin-bottom: 15px;">
                <label style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 0.9rem;">Institution / Company</label>
                <input type="text" id="buyer-company" placeholder="e.g. IISER Pune" style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-family: inherit;">
            </div>
            
            <div style="display: grid; grid-template-columns: 2fr 1fr; gap: 10px; margin-bottom: 20px;">
                <div class="form-group">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 0.9rem;">City *</label>
                    <input type="text" id="buyer-city" placeholder="City" required style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-family: inherit;">
                </div>
                <div class="form-group">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600; font-size: 0.9rem;">Pincode *</label>
                    <input type="text" id="buyer-pincode" placeholder="Pincode" required style="width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 4px; font-family: inherit;">
                </div>
            </div>

            <!-- Removed onclick, type remains submit -->
            <button id="submit-btn" onclick="submitQuote(event)" type="submit" style="width: 100%; background: var(--primary-blue); color: white; padding: 14px; border: none; border-radius: 4px; font-weight: 600; font-size: 1rem; cursor: pointer;">
                Submit Request
            </button>
        </form>
        <!-- END FORM TAG -->
        
    </div>
</aside>
        
        </div>
    `;

    const cartContainer = document.getElementById('cart-items-container');
    
    if (quoteCart.length === 0) {
        cartContainer.innerHTML = '<p style="color: var(--text-light);">Your quote cart is empty.</p>';
        document.getElementById('submit-btn').disabled = true;
        document.getElementById('submit-btn').style.background = '#cbd5e1';
        return;
    }

    // Un-disable the button if items exist
    document.getElementById('submit-btn').disabled = false;
    document.getElementById('submit-btn').style.background = 'var(--primary-blue)';

    quoteCart.forEach(item => {
        const row = document.createElement('div');
        row.style.display = 'flex';
        row.style.justifyContent = 'space-between';
        row.style.alignItems = 'center';
        row.style.padding = '15px 0';
        row.style.borderBottom = '1px solid #eee';
        
        row.innerHTML = `
            <span style="font-weight: 500; font-size: 1.1rem;">${item.name}</span>
            <div style="display: flex; align-items: center; gap: 12px;">
                <button type="button" class="qty-btn" onclick="changeQuantity(${item.id}, -1)">-</button>
                <span style="width: 25px; text-align: center; font-weight: bold;">${item.quantity}</span>
                <button type="button" class="qty-btn" onclick="changeQuantity(${item.id}, 1)">+</button>
                
                <!-- NEW: Delete Button -->
                <button type="button" onclick="removeItem(${item.id})" style="color: #ef4444; border: none; background: none; cursor: pointer; font-size: 1.2rem;" title="Remove Item">
                    🗑️
                </button>
            </div>
        `;
        cartContainer.appendChild(row);
    });
}
//commented because render +gmail not working adn we will us below emailjs
// async function submitQuote(event) {
//     // 1. Stop the page from blinking/reloading
//     if (event) {
//         event.preventDefault();
//     }

//     const name = document.getElementById('buyer-name').value;
//     const email = document.getElementById('buyer-email').value;
//     const city = document.getElementById('buyer-city').value;
//     const pincode = document.getElementById('buyer-pincode').value;
//     const company = document.getElementById('buyer-company').value;

//     if (!name || !email || !city || !pincode) {
//         showToast("Please fill in all contact details.", "error");
//         return;
//     }

//     if (quoteCart.length === 0) {
//         showToast("Your quote cart is empty.", "error");
//         return;
//     }

//     // --- NEW: Disable button and show loading state ---
//     const submitBtn = document.getElementById('submit-btn');
//     submitBtn.disabled = true;
//     submitBtn.innerText = "Sending...";
//     submitBtn.style.background = '#cbd5e1'; // Gray out the button
//     // --------------------------------------------------

//     const payload = {
//         name: name,
//         email: email,
//         company: company,
//         city: city,
//         pincode: pincode,
//         // Map 'qty' from your cart to 'quantity' for FastAPI
//         items: quoteCart.map(item => ({
//             id: item.id,            
//             quantity: item.quantity
//         }))
//     };

//     try {
//         const response = await fetch(`${API_BASE_URL}/api/quotes`, {
//             method: 'POST',
//             headers: { 'Content-Type': 'application/json' },
//             body: JSON.stringify(payload)
//         });

//         if (response.ok) {
//             showToast("Quote requested successfully!", "success");
            
//             // 2. Reset the HTML form fields
//             document.getElementById('quote-form').reset();
            
//             // 3. Clear cart and update UI
//             quoteCart = []; 
//             localStorage.setItem('quoteCart', JSON.stringify(quoteCart));
//             updateCartBadge();
            
//             // 4. Re-render the page (this automatically resets the button state)
//             renderCartPage(); 
//         } else {
//             showToast("Failed to submit quote.", "error");
//             // --- NEW: Re-enable button on failure ---
//             submitBtn.disabled = false;
//             submitBtn.innerText = "Submit Request";
//             submitBtn.style.background = 'var(--primary-blue)';
//         }
//     } catch (error) {
//         console.error("Error submitting quote:", error);
//         showToast("Network error. Please try again.", "error");
//         // --- NEW: Re-enable button on failure ---
//         submitBtn.disabled = false;
//         submitBtn.innerText = "Submit Request";
//         submitBtn.style.background = 'var(--primary-blue)';
//     }
// }
// --- NEW submitQuote FUNCTION (WITH EMAILJS) ---
async function submitQuote(event) {
    if (event) {
        event.preventDefault();
    }

    const name = document.getElementById('buyer-name').value;
    const email = document.getElementById('buyer-email').value;
    const city = document.getElementById('buyer-city').value;
    const pincode = document.getElementById('buyer-pincode').value;
    const company = document.getElementById('buyer-company').value || "Independent Researcher";

    if (!name || !email || !city || !pincode) {
        showToast("Please fill in all contact details.", "error");
        return;
    }

    if (quoteCart.length === 0) {
        showToast("Your quote cart is empty.", "error");
        return;
    }

    const submitBtn = document.getElementById('submit-btn');
    submitBtn.disabled = true;
    submitBtn.innerText = "Sending...";
    submitBtn.style.background = '#cbd5e1'; 

    // 1. Prepare data for Render Database
    const payload = {
        name: name,
        email: email,
        company: company,
        city: city,
        pincode: pincode,
        items: quoteCart.map(item => ({
            id: item.id,            
            quantity: item.quantity
        }))
    };

    // 2. Format cart items into a clean text list for the EmailJS template
    let emailItemsText = "";
    quoteCart.forEach(item => {
        emailItemsText += `${item.quantity}x ${item.name}\n`;
    });

    try {
        // --- ACTION 1: SAVE TO RENDER DATABASE ---
        const response = await fetch(`${API_BASE_URL}/api/quotes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error("Failed to save to database");
        }

        // --- ACTION 2: SEND EMAIL VIA EMAILJS ---
        // Ensure the keys here map exactly to your {{variables}} in the EmailJS template
        await emailjs.send(
            "service_x00vgxa",   // <-- Replace this from your EmailJS Dashboard
            "template_w58swuh",  // <-- Replace this from your EmailJS Dashboard
            {
                user_name: name,
                user_email: email,
                product_name: emailItemsText,
                message: `Institution: ${company} | Location: ${city}, ${pincode}` 
            }
        );

        // --- ACTION 3: UI SUCCESS RESET ---
        showToast("Quote requested successfully! Check your inbox.", "success");
        
        document.getElementById('quote-form').reset();
        quoteCart = []; 
        localStorage.setItem('quoteCart', JSON.stringify(quoteCart));
        updateCartBadge();
        renderCartPage(); 
        
    } catch (error) {
        console.error("Error submitting quote:", error);
        showToast("Network error. Please try again.", "error");
        submitBtn.disabled = false;
        submitBtn.innerText = "Submit Request";
        submitBtn.style.background = 'var(--primary-blue)';
    }
}

// --- SEARCH FUNCTIONALITY ---
function handleSearch(event) {
    const query = event.target.value.toLowerCase().trim();
    const contentArea = document.getElementById('app-content');
    
    // If they clear the search bar, just go back to the home view
    if (query === "") {
        window.location.hash = '#home';
        navigateTo('home');
        return;
    }

    // NEW: Update the URL to #search without triggering the router
    if (window.location.hash !== '#search') {
        window.history.pushState(null, null, '#search');
    }

    // Filter products by name or description
    const searchResults = allProductsCache.filter(p => 
        p.name.toLowerCase().includes(query) || 
        (p.description && p.description.toLowerCase().includes(query))
    );

    // Setup the screen for search results
    document.getElementById('nav-links').classList.remove('active');
    
    contentArea.innerHTML = `
        <h2 style="margin-bottom: 20px;">Search Results for "${query}"</h2>
        <div id="product-list" class="product-grid"></div>
    `;
    
    // Draw the matching products using your existing function!
    renderProductCards(searchResults);
}
function renderAboutPage() {
    const contentArea = document.getElementById('app-content');
    
    contentArea.innerHTML = `
        <style>
            /* Smooth Entrance Animations */
            @keyframes fadeSlideUp {
                from { opacity: 0; transform: translateY(30px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .animate-up {
                animation: fadeSlideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                opacity: 0;
            }
            .delay-1 { animation-delay: 0.1s; }
            .delay-2 { animation-delay: 0.2s; }
            .delay-3 { animation-delay: 0.3s; }
            .delay-4 { animation-delay: 0.4s; }

            /* Interactive Card Hover Effects */
            .impact-card {
                background: white;
                border: 1px solid #e2e8f0;
                border-radius: 12px;
                padding: 25px;
                transition: all 0.3s ease;
                box-shadow: 0 4px 6px rgba(0,0,0,0.02);
                height: 100%;
                box-sizing: border-box;
            }
            .impact-card:hover {
                transform: translateY(-8px);
                box-shadow: 0 15px 30px rgba(0,0,0,0.08);
                border-color: #93c5fd;
            }
            
            /* Gradient Text for emphasis */
            .text-gradient {
                background: linear-gradient(135deg, #1e40af, #3b82f6);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
            }
        </style>

        <div style="max-width: 1100px; margin: 0 auto; padding: 20px 20px 60px 20px; font-family: system-ui, -apple-system, sans-serif;">
            
            <!-- Hero Section -->
            <div class="animate-up" style="text-align: center; margin-bottom: 60px; padding: 60px 20px; background: #f8fafc; border-radius: 16px; border: 1px solid #e2e8f0; position: relative; overflow: hidden;">
                <div style="position: absolute; top: -50px; left: -50px; width: 200px; height: 200px; background: #dbeafe; border-radius: 50%; filter: blur(50px); opacity: 0.6;"></div>
                <div style="position: absolute; bottom: -50px; right: -50px; width: 200px; height: 200px; background: #e0f2fe; border-radius: 50%; filter: blur(50px); opacity: 0.6;"></div>
                
                <h1 style="color: #0f172a; font-size: 2.8rem; margin-bottom: 20px; position: relative; z-index: 1; letter-spacing: -0.5px;">
                    Accelerating India's Biotech <br><span class="text-gradient">Self-Reliance</span>
                </h1>
                <p style="color: #475569; font-size: 1.2rem; max-width: 700px; margin: 0 auto; line-height: 1.6; position: relative; z-index: 1;">
                    Olirum Scientific is developing high-quality, indigenous reagents and kits to streamline research workflows—ensuring rapid access to critical tools without the bottleneck of costly imports.
                </p>
            </div>

            <!-- Vision & Mission Grid -->
            <div class="animate-up delay-1" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 30px; margin-bottom: 60px;">
                <div style="background: white; padding: 35px; border-radius: 12px; border-top: 4px solid #3b82f6; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
                    <h3 style="color: #1e40af; font-size: 1.5rem; margin-bottom: 15px; margin-top: 0;">Our Vision</h3>
                    <p style="color: #334155; line-height: 1.7; font-size: 1.05rem; margin: 0;">
                        To transform India into a self-reliant hub for advanced life science research by replacing imported reagents with world-class, locally manufactured alternatives, ultimately contributing to breakthroughs in healthcare and biotechnology.
                    </p>
                </div>
                <div style="background: white; padding: 35px; border-radius: 12px; border-top: 4px solid #10b981; box-shadow: 0 4px 15px rgba(0,0,0,0.03);">
                    <h3 style="color: #047857; font-size: 1.5rem; margin-bottom: 15px; margin-top: 0;">Our Mission</h3>
                    <ul style="color: #334155; line-height: 1.7; font-size: 1.05rem; padding-left: 20px; margin: 0;">
                        <li style="margin-bottom: 8px;">Deliver high-performance, cost-effective reagents.</li>
                        <li style="margin-bottom: 8px;">Eradicate dependency on imported scientific products.</li>
                        <li style="margin-bottom: 8px;">Build strong collaborations with leading institutions.</li>
                        <li>Innovate toward next-generation biomedical technologies.</li>
                    </ul>
                </div>
            </div>

            <!-- The Market Impact Section -->
            <div class="animate-up delay-2" style="text-align: center; margin-bottom: 50px;">
                <h2 style="color: #0f172a; font-size: 2.2rem; margin-bottom: 10px;">Bridging the ₹3.67 Crore Gap</h2>
                <p style="color: #64748b; font-size: 1.1rem; max-width: 600px; margin: 0 auto 40px auto;">
                    Our current product portfolio directly replaces major imported dependencies in the Indian research ecosystem, strengthening the "Make in India" initiative.
                </p>

                <!-- Product Grid -->
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 25px; text-align: left;">
                    
                    <div class="impact-card">
                        <div style="color: #ef4444; font-weight: bold; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;">₹1.86 Cr Import Value</div>
                        <h4 style="color: #0f172a; font-size: 1.25rem; margin: 0 0 10px 0;">Mycoplasma qPCR Kit</h4>
                        <p style="color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0;">Gold-standard detection system with high sensitivity, enabling early prevention of contamination.</p>
                    </div>

                    <div class="impact-card">
                        <div style="color: #f59e0b; font-weight: bold; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;">₹80 Lakh Import Value</div>
                        <h4 style="color: #0f172a; font-size: 1.25rem; margin: 0 0 10px 0;">Mycoplasma Removal</h4>
                        <p style="color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0;">Designed to safely eliminate contamination, addressing a critical issue in research reproducibility.</p>
                    </div>

                    <div class="impact-card">
                        <div style="color: #8b5cf6; font-weight: bold; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;">₹70 Lakh Import Value</div>
                        <h4 style="color: #0f172a; font-size: 1.25rem; margin: 0 0 10px 0;">Confocal Mounting Media</h4>
                        <p style="color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0;">High-quality formulation enhancing fluorescence stability and structural clarity for advanced imaging.</p>
                    </div>

                    <div class="impact-card">
                        <div style="color: #3b82f6; font-weight: bold; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;">₹17 Lakh Import Value</div>
                        <h4 style="color: #0f172a; font-size: 1.25rem; margin: 0 0 10px 0;">DCFDA ROS Detection</h4>
                        <p style="color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0;">Accurate measurement of intracellular reactive oxygen species for oxidative stress and drug response.</p>
                    </div>

                    <div class="impact-card">
                        <div style="color: #10b981; font-weight: bold; font-size: 0.9rem; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 5px;">₹14 Lakh Import Value</div>
                        <h4 style="color: #0f172a; font-size: 1.25rem; margin: 0 0 10px 0;">Calcein AM Viability</h4>
                        <p style="color: #475569; font-size: 0.95rem; line-height: 1.5; margin: 0;">Reliable and efficient live-cell viability detection, optimized for high-throughput toxicity studies.</p>
                    </div>

                </div>
            </div>

            <!-- Future Direction Section (Dark Theme) -->
            <div class="animate-up delay-3" style="background: #0f172a; color: white; padding: 50px 40px; border-radius: 16px; display: grid; grid-template-columns: repeat(auto-fit, minmax(350px, 1fr)); gap: 40px; align-items: center; margin-top: 70px;">
                <div>
                    <div style="color: #38bdf8; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 10px;">Future Direction</div>
                    <h2 style="font-size: 2rem; margin: 0 0 20px 0; line-height: 1.2;">Advanced Precision Therapeutics</h2>
                    <p style="color: #94a3b8; line-height: 1.7; font-size: 1.05rem;">
                        Our long-term vision extends beyond reagents. We are actively developing a next-generation drug delivery platform for cancer treatment, engineered to transport both small molecule drugs and biological therapeutics (mRNA, DNA).
                    </p>
                </div>
                <div style="background: rgba(255,255,255,0.05); padding: 30px; border-radius: 12px; border: 1px solid rgba(255,255,255,0.1);">
                    <h4 style="font-size: 1.2rem; margin: 0 0 15px 0; color: #f8fafc;">Platform Objectives:</h4>
                    <ul style="color: #cbd5e1; line-height: 1.8; margin: 0; padding-left: 20px;">
                        <li>Enhance targeted cellular delivery</li>
                        <li>Improve overall treatment efficacy</li>
                        <li>Dramatically reduce off-target side effects</li>
                        <li>Contribute directly to the future of precision oncology</li>
                    </ul>
                </div>
            </div>

        </div>
    `;
}
function renderHomePage() {
    const contentArea = document.getElementById('app-content');
    
    contentArea.innerHTML = `
        <style>
            /* Crossfade Animation for Hero Background */
            @keyframes bannerFade {
                0%, 30% { background-image: linear-gradient(rgba(15,23,42,0.7), rgba(15,23,42,0.8)), url('./Assets/home/WT 48H woC ben-dcfda n7_Series002 Snapshot1_ch00.jpg'); }
                33%, 63% { background-image: linear-gradient(rgba(15,23,42,0.7), rgba(15,23,42,0.8)), url('./Assets/home/Optimum-0003 B.jpg'); }
                66%, 97% { background-image: linear-gradient(rgba(15,23,42,0.7), rgba(15,23,42,0.8)), url('./Assets/home/C1-microscopy.lif - Series001.jpg'); }
                100% { background-image: linear-gradient(rgba(15,23,42,0.7), rgba(15,23,42,0.8)), url('./Assets/home/Capture.PNG'); }
            }
            
            /* FULL BLEED Hero Banner */
            .hero-banner {
                height: 500px; 
                background-size: cover; 
                background-position: center;
                animation: bannerFade 15s infinite; 
                display: flex; 
                flex-direction: column;
                justify-content: center; 
                align-items: center; 
                text-align: center; 
                color: white;
                padding: 20px; 
                margin-bottom: 20px;
                /* Edge-to-edge trick */
                width: 100vw;
                position: relative;
                left: 50%;
                right: 50%;
                margin-left: -50vw;
                margin-right: -50vw;
            }
            
            /* Text Fade Animations */
            @keyframes fadeSlideUp {
                from { opacity: 0; transform: translateY(30px); }
                to { opacity: 1; transform: translateY(0); }
            }

            /* Short Text Ticker */
            .ticker-wrap {
                width: 100vw; 
                position: relative;
                left: 50%;
                right: 50%;
                margin-left: -50vw;
                margin-right: -50vw;
                overflow: hidden; 
                background-color: #eff6ff; 
                padding: 15px 0; 
                border-top: 1px solid #bfdbfe; 
                border-bottom: 1px solid #bfdbfe; 
                margin-bottom: 50px;
            }
            .ticker {
                display: inline-block; white-space: nowrap; animation: ticker 30s linear infinite;
            }
            @keyframes ticker {
                0% { transform: translate3d(0, 0, 0); }
                100% { transform: translate3d(-50%, 0, 0); }
            }
            .ticker-item {
                display: inline-block; padding: 0 40px; font-size: 1.05rem; color: #1e3a8a; font-weight: 500;
            }
            
            /* 3-Card Category Grid */
            .category-grid {
             display: grid;
             grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
             gap: 30px;
             margin-bottom: 50px;
             max-width: 1200px;
             margin-left: auto;
             margin-right: auto;
             padding: 0 20px;
            }

            .cat-card-detailed {
                min-width: 300px; background: white; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px;
                text-decoration: none; color: inherit; transition: all 0.3s ease; display: flex; flex-direction: column; align-items: center; text-align: center;
            }
            .cat-card-detailed:hover { transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05); border-color: #3b82f6; }
            
            /* Large Card Testimonial Marquee */
            .marquee-container {
                overflow: hidden; white-space: nowrap; position: relative; 
                width: 100vw;
                left: 50%;
                right: 50%;
                margin-left: -50vw;
                margin-right: -50vw;
                padding: 40px 0; background: #f8fafc; border-top: 1px solid #e2e8f0; border-bottom: 1px solid #e2e8f0;
            }
            .marquee-content {
                display: inline-block; animation: scroll-left-cards 35s linear infinite;
            }
            .marquee-container:hover .marquee-content { animation-play-state: paused; }
            @keyframes scroll-left-cards {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
            }
            .testimonial-card {
                display: inline-block; width: 400px; margin-right: 30px; padding: 25px;
                background: white; border-radius: 8px; box-shadow: 0 4px 6px rgba(0,0,0,0.02);
                white-space: normal; vertical-align: top; border: 1px solid #e2e8f0;
            }
        </style>

        <!-- 1. Animated Hero Banner -->
        <div class="hero-banner">
            <h1 style="font-size: 3.5rem; margin-bottom: 15px; animation: fadeSlideUp 1s ease-out;color: #ffffff;">Advancing Science that Delivers</h1>
            <p style="font-size: 1.2rem; max-width: 700px; margin-bottom: 30px; color: #e2e8f0; animation: fadeSlideUp 1s ease-out 0.2s backwards;">Discover our range of Cellular Assays, custom Microscopy Media and Contamination Control kits</p>
            <button onclick="window.location.hash = '#all-products'" style="background: #3b82f6; color: white; padding: 15px 40px; border: none; border-radius: 30px; font-weight: bold; font-size: 1.1rem; cursor: pointer; transition: background 0.3s; animation: fadeSlideUp 1s ease-out 0.4s backwards;" onmouseover="this.style.backgroundColor='#2563eb'" onmouseout="this.style.backgroundColor='#3b82f6'">
                Explore our Products &rarr;
            </button>
        </div>

        <!-- 3. Auto-Spaced Categories -->
        <h2 style="text-align: center; margin-top: 40px; margin-bottom: 30px; color: #0f172a;">Shop by Application</h2>
        <div class="category-grid">
            <a href="#category-1" class="cat-card-detailed">
                <div style="height: 120px; width: 120px; background: #d1fae5; border-radius: 50%; margin-bottom: 20px; display: flex; align-items: center; justify-content: center; font-size: 3rem;">🧫</div>
                <h3 style="margin-bottom: 10px; color: #1e40af;">Cellular Assays</h3>
                <p style="font-size: 0.95rem; color: #64748b;">Cell viability & ROS Detection</p>
            </a>
            
            <a href="#category-2" class="cat-card-detailed">
                <div style="height: 120px; width: 120px; background: #ede9fe; border-radius: 50%; margin-bottom: 20px; display: flex; align-items: center; justify-content: center; font-size: 3rem;">🔬</div>
                <h3 style="margin-bottom: 10px; color: #1e40af;">Microscopy</h3>
                <p style="font-size: 0.95rem; color: #64748b;">Mounting media for fluorescence microscopy</p>
            </a>
            
            <a href="#category-3" class="cat-card-detailed">
                <div style="height: 120px; width: 120px; background: #e0f2fe; border-radius: 50%; margin-bottom: 20px; display: flex; align-items: center; justify-content: center; font-size: 3rem;">🧪</div>
                <h3 style="margin-bottom: 10px; color: #1e40af;">Mycoplasma Control</h3>
                <p style="font-size: 0.95rem; color: #64748b;">PCR based detection kits</p>
            </a>
        </div>

        
    `;
}
function renderTestimonialsPage() {
    const contentArea = document.getElementById('app-content');
    
    contentArea.innerHTML = `
        <style>
            @keyframes fadeSlideUp {
                from { opacity: 0; transform: translateY(30px); }
                to { opacity: 1; transform: translateY(0); }
            }
            .fade-up {
                animation: fadeSlideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards;
                opacity: 0;
            }
            .review-box {
                background: white; border: 1px solid #e2e8f0; border-radius: 12px;
                padding: 35px; margin-bottom: 25px; box-shadow: 0 4px 6px rgba(0,0,0,0.02);
                border-left: 5px solid #3b82f6; transition: transform 0.3s;
            }
            .review-box:hover {
                transform: translateY(-5px); box-shadow: 0 10px 20px rgba(0,0,0,0.05);
            }
        </style>

        <div style="max-width: 1000px; margin: 0 auto; padding: 40px 20px; font-family: system-ui, -apple-system, sans-serif;">
            
            <div class="fade-up" style="text-align: center; margin-bottom: 50px;">
                <h1 style="color: #0f172a; font-size: 2.5rem; margin-bottom: 15px;">Trusted by India's Top Labs</h1>
                <p style="color: #64748b; font-size: 1.1rem; max-width: 600px; margin: 0 auto; line-height: 1.6;">
                    Hear directly from the principal investigators, postdoctoral researchers, and lab technicians who rely on Olirum Scientific reagents for their daily breakthroughs.
                </p>
            </div>

            <!-- Cellular Assays Section -->
            <div class="fade-up" style="animation-delay: 0.1s;">
                <h3 style="color: #1e40af; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px;">Cellular Assays & Viability</h3>
                
                <div class="review-box">
                    <div style="color: #f59e0b; font-size: 1.2rem; margin-bottom: 15px;">⭐⭐⭐⭐⭐</div>
                    <p style="font-size: 1.1rem; color: #334155; line-height: 1.7; font-style: italic; margin-bottom: 25px;">
                        "We transitioned entirely to Olirum's Calcein AM kit for our toxicology screening pipeline. The signal strength is identical to the US brand we previously used, but we save about 40% on costs and don't have to worry about dry ice sublimating in customs."
                    </p>
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 15px;">
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <div style="width: 45px; height: 45px; border-radius: 50%; background: #bbf7d0; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #166534; font-size: 1.1rem;">PK</div>
                            <div>
                                <div style="font-weight: bold; color: #0f172a;">Priya Kapoor</div>
                                <div style="font-size: 0.85rem; color: #64748b;">Senior Scientist, Biopharma Pvt Ltd</div>
                            </div>
                        </div>
                        <span style="font-size: 0.85rem; background: #f1f5f9; padding: 6px 12px; border-radius: 12px; color: #64748b; font-weight: 500;">Product: Calcein AM Viability</span>
                    </div>
                </div>
            </div>

            <!-- Contamination Control Section -->
            <div class="fade-up" style="animation-delay: 0.2s; margin-top: 40px;">
                <h3 style="color: #1e40af; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px;">Contamination Control</h3>
                
                <div class="review-box" style="border-left-color: #f59e0b;">
                    <div style="color: #f59e0b; font-size: 1.2rem; margin-bottom: 15px;">⭐⭐⭐⭐⭐</div>
                    <p style="font-size: 1.1rem; color: #334155; line-height: 1.7; font-style: italic; margin-bottom: 25px;">
                        "The Mycoplasma Removal Reagent from Olirum is a game-changer. We previously relied on imported alternatives that took 4 weeks to arrive. This worked identically and arrived in 48 hours."
                    </p>
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 15px;">
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <div style="width: 45px; height: 45px; border-radius: 50%; background: #bfdbfe; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #1e40af; font-size: 1.1rem;">AS</div>
                            <div>
                                <div style="font-weight: bold; color: #0f172a;">Dr. Amit Singh</div>
                                <div style="font-size: 0.85rem; color: #64748b;">Principal Investigator, IISER Pune</div>
                            </div>
                        </div>
                        <span style="font-size: 0.85rem; background: #f1f5f9; padding: 6px 12px; border-radius: 12px; color: #64748b; font-weight: 500;">Product: Mycoplasma Removal</span>
                    </div>
                </div>
            </div>

            <!-- Microscopy Section -->
            <div class="fade-up" style="animation-delay: 0.3s; margin-top: 40px;">
                <h3 style="color: #1e40af; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px;">Microscopy & Support</h3>
                
                <div class="review-box" style="border-left-color: #10b981;">
                    <div style="color: #f59e0b; font-size: 1.2rem; margin-bottom: 15px;">⭐⭐⭐⭐⭐</div>
                    <p style="font-size: 1.1rem; color: #334155; line-height: 1.7; font-style: italic; margin-bottom: 25px;">
                        "Their confocal mounting media preserves our fluorescence signals for weeks. The fact that we can talk directly to the R&D team in Pune when we have technical questions is an incredible advantage."
                    </p>
                    <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 15px;">
                        <div style="display: flex; align-items: center; gap: 15px;">
                            <div style="width: 45px; height: 45px; border-radius: 50%; background: #fbcfe8; display: flex; align-items: center; justify-content: center; font-weight: bold; color: #9d174d; font-size: 1.1rem;">NM</div>
                            <div>
                                <div style="font-weight: bold; color: #0f172a;">Dr. Neha Menon</div>
                                <div style="font-size: 0.85rem; color: #64748b;">Postdoctoral Fellow, NIPER</div>
                            </div>
                        </div>
                        <span style="font-size: 0.85rem; background: #f1f5f9; padding: 6px 12px; border-radius: 12px; color: #64748b; font-weight: 500;">Product: Confocal Mounting Media</span>
                    </div>
                </div>
            </div>

        </div>
    `;
}
function toggleSearch(event) {
    event.stopPropagation(); 
    const searchWrapper = document.getElementById('dynamic-search-wrapper');
    const searchInput = document.getElementById('dynamic-search-input');
    
    // Toggle the width of the wrapper container
    if (searchWrapper.style.width === '0px' || searchWrapper.style.width === '') {
        searchWrapper.style.width = '280px';
        searchWrapper.style.opacity = '1';
        searchWrapper.style.visibility = 'visible';
        searchInput.focus();
    } else {
        searchWrapper.style.width = '0';
        searchWrapper.style.opacity = '0';
        searchWrapper.style.visibility = 'hidden';
    }
}

// Close the search bar if clicking anywhere else on the page
document.addEventListener('click', function(event) {
    const searchWrapper = document.getElementById('dynamic-search-wrapper');
    const searchIcon = document.getElementById('search-icon-btn');
    const searchInput = document.getElementById('dynamic-search-input');
    
    // Only close if the click is outside the wrapper, input, and icon
    if (!searchWrapper.contains(event.target) && event.target !== searchIcon) {
        searchWrapper.style.width = '0';
        searchWrapper.style.opacity = '0';
        searchWrapper.style.visibility = 'hidden';
    }
});
function removeItem(productId) {
    // Keep only the items that DO NOT match the deleted product's ID
    quoteCart = quoteCart.filter(item => item.id !== productId);
    
    // FIX: Changed from updateCartCount() to updateCartBadge()
    updateCartBadge();
    
    renderCartPage(); 
}
// --- BOOT SEQUENCE ---
initializeCatalog().then(() => {
    updateCartBadge();
    // FIX: This now triggers the router instead of forcing the home page!
    handleRouting(); 
});