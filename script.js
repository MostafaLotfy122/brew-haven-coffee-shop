
//  GLOBAL VARIABABLES (for storing)
let cart = []; // Stores items added to cart
let currentCustomerName = "";// Stores current customer name
let currentCustomerPhone = "";
let menuItemsData = {}; // Store menu items data 
let swiperInstance = null; // hold Swiper slider
let currentRating = 5;// Default star rating 
let appliedPromo = null;// Stores promo code
let currentDiscount = 0; // Stores discount amount from promo codes
let favorites = [];

// SPIN WHEEL VARIABLES
let wheelCanvas = null;// the WHEEL
let currentRotation = 0;//rotation angle start form 0 
let spinning = false; //check if the wheel spin or not
const SPIN_SEGMENTS = [
    { name: "🍰 Free Cheesecake", value: "Free Cheesecake", itemId: "cheesecake", itemName: "Cheesecake", color: "#e74c3c" },
    { name: "🍫 Free Brownie", value: "Free Brownie", itemId: "brownie", itemName: "Brownie", color: "#9b59b6" },
    { name: "🥐 Free Croissant", value: "Free Croissant", itemId: "croissant", itemName: "Croissant", color: "#f39c12" },
    { name: "🧁 Free Muffin", value: "Free Muffin", itemId: "muffin", itemName: "Muffin", color: "#e67e22" },
    { name: "🍪 Free Cookie", value: "Free Cookie", itemId: "cookie", itemName: "Cookie", color: "#1abc9c" },
    { name: "🍰 Free Chocolate Cake", value: "Free Chocolate Cake", itemId: "chocolateCake", itemName: "Chocolate Cake", color: "#8e44ad" }
];
// Function to show a notification message on screen
function showMessage(message, type = "success") {
    let existingMsg = document.querySelector(".stock-message");
    if (existingMsg) existingMsg.remove();// If a message already exists, remove it first
    
    let msgDiv = document.createElement("div");
    msgDiv.className = "stock-message " + type; // "stock-message success"
    msgDiv.innerHTML = message; // Put the message text inside the div
    document.body.appendChild(msgDiv);
    
    setTimeout(function() { // Wait 3 seconds then remove the message automatically
        if (msgDiv) msgDiv.remove();
    }, 3000);
}
//to protect the website from HTML and JavaScript code entered by users.
function escapeHtml(text) {
    if (!text) return '';
    return text.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}
// PHONE VALIDATION 
function validatePhoneNumber(phone) { //checks if a phone number is valid
    // Convert the phone number to a string and remove spaces and dashes
    // Example: "010-123 4567" -> "0101234567"
    let cleanPhone = phone.toString().replace(/[\s\-]/g, '');

    if (cleanPhone.startsWith('0')) { // Check if phone number starts with 0
        cleanPhone = cleanPhone.substring(1); // so Remove the first 0 

    }
     // ^ = start of string, \d = digits only (0-9), {6,15} = length between 6 and 15 digits, $ = end of string
    const phoneRegex = /^\d{6,15}$/;
    return { isValid: phoneRegex.test(cleanPhone), cleaned: cleanPhone }; //save the cleaned verion that without spaces, dashes, or leading 0
}

// STAR RATING 
function setRating(rating) {
    currentRating = rating;//Store the selected rating in a global variable
    let ratingInput = document.getElementById("reviewRating"); // Get the input element that stores rating value
    if (ratingInput) ratingInput.value = rating;// If input exists, update value with the selected rating

    for (let i = 1; i <= 5; i++) {
        //find star rating section, look inside star icons, pick star number then it will store
        let star = document.querySelector(`.star-rating i[data-rating="${i}"]`); 
        if (star) {
            if (i <= rating) {//If user selected rating = 4, Stars 1,2,3,4 will be filled
                //  - fas = Font Awesome Solid (filled icon)
                //  - fa-star = star icon
                star.className = "fas fa-star";//Fill the star
            } else {
                star.className = "far fa-star";//Empty the star
            }
        }
    }
}

//QR CODE FUNCTIONS 
function openQRModal() {// Function to open qr
    const modal = document.getElementById("qrModal");// Get modal element
    const modalImg = document.getElementById("qrModalImage");// Get image inside the modal
    modalImg.src = "images/menu-qr.png";
    modalImg.onerror = function() { //If image fails to load (error happens)
        //if any thing happen in qr api generatre new one
        this.src = "https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=https://brewhaven.com/menu.pdf";
    };
    modal.style.display = "flex";//css display
    document.body.style.overflow = "hidden";// Disable scrolling on the background page 
}

function closeQRModal() {// Function to close the QR 
    const modal = document.getElementById("qrModal");
    modal.style.display = "none";// close the qr
    document.body.style.overflow = "auto";// Enable scrolling again on the page
}

//function downloadMenuPDF() {
  //  window.open("menu.pdf", "_blank");  // Open PDF file in a new browser tab

//}

// Detect clicks anywhere on the window to close the qr
window.onclick = function(event) {
    const modal = document.getElementById("qrModal");
    if (event.target === modal) closeQRModal(); // If user clicked exactly on the background close
};

// SPIN WHEEL FUNCTIONS 

// Opens the spin wheel modal
async function openSpinModal() {
    // Check if admin disabled the spin wheel
    const adminToggle = localStorage.getItem("spinWheelGlobal");
    if (adminToggle === "false") { // If admin turned it off, stop everything
        showMessage("🎡 Spin wheel is currently disabled by admin. Try again later!", "error");
        return;
    }

    // Check if this user is allowed to spin today
    const canSpin = await checkSpinEnabledForUser();
    if (!canSpin) { // If user already spin today, block access
        showMessage("🎡 You've already spun today! Come back tomorrow!", "error");
        return;
    } 
    
    
    document.getElementById("spinResult").innerHTML = "";// Clear previous result
    
    // Show the spin modal (make it visible)
    document.getElementById("spinModal").style.display = "flex"; 
    initWheelCanvas();
}

// CLOSE SPIN MODAL
function closeSpinModal() {
    // Clear previous spin result text
    document.getElementById("spinResult").innerHTML = "";
    // Hide the spin modal
    document.getElementById("spinModal").style.display = "none";
}

function initWheelCanvas() {
    const canvas = document.getElementById("wheelCanvas");
    if (!canvas) return;
    wheelCanvas = canvas;
    drawWheel();
}

// DRAW WHEEL
function drawWheel() {
    if (!wheelCanvas) return; // If canvas is not ready, stop
    const ctx = wheelCanvas.getContext("2d");// Get drawing (2D graphics)
    const size = wheelCanvas.width;// Get canvas size
    const center = size / 2;  //center point of circle
    const radius = size / 2 - 5; // Radius of the wheel
    const angleStep = (Math.PI * 2) / SPIN_SEGMENTS.length; // Angle size of each segment
    
    ctx.clearRect(0, 0, size, size); // Clear old drawing
    
    // Draw each segment (slice of the wheel)
    for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
        const startAngle = i * angleStep + currentRotation; // Start angle of segment
        const endAngle = startAngle + angleStep; // End angle of segment
        ctx.beginPath(); // Start drawing path
        ctx.fillStyle = SPIN_SEGMENTS[i].color; // Set color of segment
        ctx.moveTo(center, center);
        ctx.arc(center, center, radius, startAngle, endAngle);// Draw arc (slice)
        ctx.fill(); // Fill the slice with color
        ctx.save();
        ctx.translate(center, center);// Move origin to center of wheel
        ctx.rotate(startAngle + angleStep / 2);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 14px Poppins";
        ctx.shadowBlur = 0;
        let text = SPIN_SEGMENTS[i].name.slice(0, 8); // Take only first 8 characters of text
        ctx.fillText(text, radius * 0.65, 8); // Draw text inside segment
        ctx.restore();
    }
    
    // Draw center white circle
    ctx.beginPath();
    ctx.fillStyle = "#fff";
    ctx.arc(center, center, 20, 0, 2 * Math.PI);
    ctx.fill();
    // Draw inner orange circle
    ctx.fillStyle = "#f3961c";
    ctx.arc(center, center, 12, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw pointer arrow on top
    ctx.beginPath();
    ctx.moveTo(center - 10, 10);
    ctx.lineTo(center + 10, 10);
    ctx.lineTo(center, 25);
    ctx.fillStyle = "#ff4444";
    ctx.fill();
}

// SPIN WHEEL
async function spinWheel() {
    if (spinning) return; // If already spinning stop 
    // Check if user already spin today
    const canSpin = await checkSpinEnabledForUser();
    if (!canSpin) {
        showMessage("You already used your daily spin!", "error");
        return;
    }
    
    // Check if admin disabled wheel
    const adminToggle = localStorage.getItem("spinWheelGlobal");
    if (adminToggle === "false") {
        showMessage("Spin wheel is currently disabled!", "error");
        return;
    }
    
    // Mark wheel as spin
    spinning = true;
    const spinBtn = document.getElementById("spinBtn");// Get spin button
    spinBtn.disabled = true;
    spinBtn.textContent = "Spinning..."; // Change text
    
    // Random number of full spins (8 to 16 rotations)
    const randomSpins = 8 + Math.random() * 8;
    // Random extra angle to land on different prizes
    const randomAngle = Math.random() * (Math.PI * 2);
    const targetRotation = currentRotation + (randomSpins * Math.PI * 2) + randomAngle;// Final target rotation
    
    const startTime = performance.now();
    const duration = 2500; // Spin duration (2.5 seconds)

    // Animation function (runs every frame)
    function animateSpin(now) {
        const elapsed = now - startTime; // Time passed
        const progress = Math.min(1, elapsed / duration);  // Progress from 0 to 1
        // Smooth stop effect
        const easeOut = 1 - Math.pow(1 - progress, 3);
        currentRotation = targetRotation * easeOut;// Update rotation
        drawWheel();
        
        // Keep animating if not finished
        if (progress < 1) {
            requestAnimationFrame(animateSpin);
        } else {
            finalizeSpin();
        }
    }
    
    requestAnimationFrame(animateSpin);
    
    // FINALIZE SPIN (CALCULATE WINNER)
    async function finalizeSpin() {
        // Normalize angle to 0-2PI
        let finalAngle = currentRotation % (Math.PI * 2);
        if (finalAngle < 0) finalAngle += Math.PI * 2; // If angle is negative, fix it to be positive
        
        const angleStep = (Math.PI * 2) / SPIN_SEGMENTS.length; // Angle size of each wheel segment
        
        // Find which segment the pointer points to (pointer is at top = -90 degrees)
        const pointerAngle = (Math.PI * 3) / 2; // 270 degrees (top)
        let winningIndex = 0;
        
        // Loop through all segments to find where pointer lands
        for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
            const segmentStart = i * angleStep; // Start angle of current segment
            const segmentEnd = segmentStart + angleStep; // End angle
            // Check if pointer is inside this segment
            if (pointerAngle >= segmentStart && pointerAngle < segmentEnd) {
                winningIndex = i; // store winning index
                break; // stop loop
            }
        }
        
        // Alternative: Calculate based on final rotation
        const adjustedAngle = (finalAngle + Math.PI * 1.5) % (Math.PI * 2);
        // Loop again using adjusted angle
        for (let i = 0; i < SPIN_SEGMENTS.length; i++) {
            const start = i * angleStep;
            const end = start + angleStep;
            // Check which segment contains adjusted angle
            if (adjustedAngle >= start && adjustedAngle < end) {
                winningIndex = i;
                break;
            }
        }
        // Get the winning prize object from array
        const prize = SPIN_SEGMENTS[winningIndex];
        await saveSpinResult(prize);// Save spin result in database
        
        // Build HTML message shown in spin result box
        let resultHtml = `<div style="text-align:center;">
            <h3>🎉 Congratulations! 🎉</h3>
            <p style="font-size:1.3rem;">You won: <strong style="color:#f3961c;">${prize.name}</strong></p>
            <p>🍰 FREE ${prize.itemName} added to your cart!</p>
            <p style="font-size:0.9rem;">✅ The free item has been automatically added to your cart!</p>
        </div>`;
        
        document.getElementById("spinResult").innerHTML = resultHtml;
        showMessage(`🎉 You won: ${prize.name}! Added to cart.`, "success");
        
        addFreeItemToCart(prize.itemId, prize.itemName);
        
        // Reset spin button UI
        spinBtn.disabled = false;
        spinBtn.textContent = "SPIN!";
        // Allow spinning again
        spinning = false;
    }
}


// Adds free prize item to cart
function addFreeItemToCart(itemId, itemName) {
    if (menuItemsData[itemId]) {
        addToCart(itemId, `🎁 FREE ${itemName} (Spin Win)`, 0);
        showMessage(`🎁 ${itemName} added to your cart for FREE!`, "success");
    } else { // If item not found in menu
        showMessage(`Could not add ${itemName} to cart. Item not found.`, "error");
    }
}

// Check if user already used daily spin
async function checkSpinEnabledForUser() {
    if (!currentCustomerPhone) return false; // If no phone number, user cannot spin
    const lastSpin = localStorage.getItem(`lastSpin_${currentCustomerPhone}`);// Get last spin date from local storage
    const today = new Date().toDateString();// Get today's date
    if (lastSpin === today) return false;// If already spun today → block
    return true;// Otherwise allow spin
}

// Save spin result to storage + database
async function saveSpinResult(prize) {
    const today = new Date().toDateString();// Get today's date
    localStorage.setItem(`lastSpin_${currentCustomerPhone}`, today);
    try {// Save in Firestore database (cloud storage)
        await db.collection("spinHistory").add({
            customerPhone: currentCustomerPhone,
            customerName: currentCustomerName,
            prize: prize.name,
            date: new Date()
        });
    } catch(e) { console.log("spin save error", e); } // If database fails, log error only
}

// Turn spin wheel ON/OFF for all users (admin control)
function toggleSpinWheelForUsers() {
    const isChecked = document.getElementById("spinWheelToggle").checked;// Get checkbox value (true/false)
    localStorage.setItem("spinWheelGlobal", isChecked);// Save setting in browser storage
    // Update UI text status
    document.getElementById("spinToggleStatus").innerHTML = isChecked ? "✓ Spin wheel is ACTIVE for customers" : "✗ Spin wheel is DISABLED for customers";
    showMessage(`Spin wheel ${isChecked ? "enabled" : "disabled"} for all customers`, "success");// Show confirmation message
}

// Reset all users' daily spin limit
function resetDailySpins() {
    // Get all keys from localStorage
    const keys = Object.keys(localStorage);
    keys.forEach(key => {// Loop through all keys
        if (key.startsWith("lastSpin_")) {// If key belongs to spin system
            
            localStorage.removeItem(key);
        }
    });
    showMessage("All user daily spins have been reset!", "success");
}

//SEARCH MENU FUNCTION
function searchMenuItems() {
    // Get text user typed in the search
    const searchTerm = document.getElementById("menuSearchInput").value.toLowerCase().trim();
    const originalMenu = document.querySelector(".menu-list");
    const searchResultsDiv = document.getElementById("search-results");
    
    // If user didn't type anything
    if (!searchTerm) {
        if (originalMenu) originalMenu.style.display = "flex";
        if (searchResultsDiv) searchResultsDiv.style.display = "none"; 
        return;
    }
    
    if (originalMenu) originalMenu.style.display = "none"; 
    if (searchResultsDiv) searchResultsDiv.style.display = "block";
    
    const allItems = [];
    for (const id in menuItemsData) {
        if (menuItemsData[id] && menuItemsData[id].name) {
            allItems.push({ id, ...menuItemsData[id] });
        }
    }
    
    const filtered = allItems.filter(item => item.name && item.name.toLowerCase().includes(searchTerm));
    
    if (filtered.length === 0) { 
        searchResultsDiv.innerHTML = '<div class="no-search-results"><i class="fas fa-search"></i><p>No items found matching "' + escapeHtml(searchTerm) + '"</p></div>';
        return;
    }
    
    let html = '<div class="search-results-header"><h3>🔍 Search Results (' + filtered.length + ')</h3></div>';
    filtered.forEach(item => { //lama yetdas 3al item yet7at fel cart
        html += `<div class="search-result-item" onclick="showItemCategoryAndAdd('${item.id}')">
            <span class="search-result-name">${escapeHtml(item.name)}</span>
            <span class="search-result-price">$${item.price.toFixed(2)}</span>
            <button class="order-item-btn" style="padding:4px 12px;" onclick="event.stopPropagation(); addToCart('${item.id}', '${escapeHtml(item.name)}', ${item.price})">Add</button>
        </div>`;
    });
    searchResultsDiv.innerHTML = html;
}

function clearSearch() {
    document.getElementById("menuSearchInput").value = "";
    searchMenuItems();
}

function showItemCategoryAndAdd(itemId) {
    clearSearch();
    const item = menuItemsData[itemId];
    if (item) {
        addToCart(itemId, item.name, item.price);
    }
}

//  WHATSAPP LOW STOCK ALERT 
const ADMIN_WHATSAPP = "YOUR_WHATSAPP_NUMBER";
async function checkLowStockAndWhatsApp(itemName, currentStock, itemId) {
    if (currentStock <= 5) {
        const alertKey = `whatsappSent_${itemId}`; 
        const alertSent = localStorage.getItem(alertKey);
        if (!alertSent) {
            localStorage.setItem(alertKey, "true");
            const message = `⚠️ BREW HAVEN STOCK ALERT ⚠️\n\nItem: ${itemName}\nRemaining Stock: ${currentStock}\nStatus: ${currentStock === 0 ? 'OUT OF STOCK!' : 'LOW STOCK (≤5 left)'}\n\nPlease restock immediately!`;
            sendWhatsAppAlert(message);
        }
    }
}

function sendWhatsAppAlert(message) {
    const encodedMsg = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP}?text=${encodedMsg}`;
    window.open(whatsappUrl, '_blank'); 
    showMessage("📱 Low stock WhatsApp alert sent to admin!", "success");
}

//  FAVORITES FUNCTIONS
async function loadFavorites() {
    try {
        let userRef = db.collection("users").doc(currentCustomerPhone);
        let doc = await userRef.get();
        if (doc.exists && doc.data().favorites) {
            favorites = doc.data().favorites;
        } else {
            favorites = [];
        }
        displayFavoritesOnHome();
    } catch (error) {
        console.error("Error loading favorites:", error);
        favorites = [];
    }
}

async function saveFavorites() {
    try {
        await db.collection("users").doc(currentCustomerPhone).update({ favorites: favorites });
    } catch (error) {
        console.error("Error saving favorites:", error);
    }
}
// Add or remove item from favorites
function toggleFavorite(itemId, itemName, itemPrice) {
    let index = favorites.findIndex(f => f.id === itemId);
    if (index === -1) {
        favorites.push({ id: itemId, name: itemName, price: itemPrice });
        showMessage(`❤️ ${itemName} added to favorites!`, "success");
    } else {
        favorites.splice(index, 1);
        showMessage(`💔 ${itemName} removed from favorites!`, "success");
    }
    saveFavorites();
    displayFavoritesOnHome();
    refreshCurrentCategoryDisplay();
}
// Show favorites section on home page
function displayFavoritesOnHome() {
    let container = document.getElementById("favorites-list");
    let mainContainer = document.getElementById("favorites-container");
    
    if (!container) return;
    
    const homeSection = document.getElementById("home-section");
    const isHomeVisible = homeSection && homeSection.style.display !== "none";
    
    //Hide favorites if empty or not on home
    if (favorites.length === 0 || !isHomeVisible) {
        if (mainContainer) mainContainer.style.display = "none";
        return;
    }
    //Show favorites section
    if (mainContainer) mainContainer.style.display = "block"; 
    let html = '<div class="favorites-grid" style="display: flex; flex-wrap: wrap; gap: 30px; justify-content: center;">';
    for (let i = 0; i < favorites.length; i++) {
        let fav = favorites[i];
        html += `<div class="favorite-item">
            <button class="favorite-remove" onclick="toggleFavorite('${fav.id}', '${escapeHtml(fav.name)}', ${fav.price})"><i class="fas fa-times"></i></button>
            <h3>${escapeHtml(fav.name)}</h3>
            <p class="favorite-price">$${fav.price.toFixed(2)}</p>
            <button class="order-item-btn" onclick="addToCart('${fav.id}', '${escapeHtml(fav.name)}', ${fav.price}); showMenu();">Add to Cart</button>
        </div>`;
    }
    html += '</div>';
    container.innerHTML = html;
}

function refreshCurrentCategoryDisplay() {
    var itemsSection = document.getElementById("items-display-section"); 
    if (itemsSection && itemsSection.style.display === "block") {
        var currentCategory = getCurrentCategory();
        if (currentCategory) showCategoryItems(currentCategory);
    }
}

// ORDER  FUNCTIONS 
async function loadOrderHistory() {
    try {
        let allOrders = await db.collection("orders").get(); 
        let myOrders = [];
        allOrders.forEach(doc => {
            let order = doc.data();
            if (order.customerPhone === currentCustomerPhone || order.customerName === currentCustomerName) {
                myOrders.push({ id: doc.id, ...order }); 
            }
        });
        let container = document.getElementById("orderhistory-list");
        if (!container) return;
        if (myOrders.length === 0) {
            container.innerHTML = '<div class="empty-orders">No orders yet. Start ordering!</div>';
            return;
        }
        let html = '<div style="display:flex;flex-wrap:wrap;gap:20px;">';
        for (let i = 0; i < myOrders.length; i++) {
            let order = myOrders[i];
            let date = order.orderDate ? new Date(order.orderDate.toDate()).toLocaleString() : "Just now";
            html += `<div style="background:white;border-radius:20px;padding:20px;width:300px;">

                <h3>Order #${order.id.slice(-6)}</h3>     
                <p>📅 ${date}</p>                      
                <div style="margin:10px 0;padding:10px;background:#f9f9f9;border-radius:10px;">`;
            if (order.items && order.items.length > 0) {
                for (let j = 0; j < order.items.length; j++) {
                    html += `<div>${order.items[j].quantity} x ${escapeHtml(order.items[j].name)}</div>`;
                }
            }
            html += `</div><p style="color:var(--secondary-color);font-weight:bold;">Total: $${(order.totalAmount || 0).toFixed(2)}</p>
                <button onclick="shareOrder()" style="background:var(--secondary-color);color:white;border:none;padding:6px 12px;border-radius:20px;">Share</button>
            </div>`;
        }
        html += '</div>';
        container.innerHTML = html;
    } catch (error) {
        document.getElementById("orderhistory-list").innerHTML = '<div class="empty-orders">Error loading orders</div>';
    }
}
// Function to share order message
function shareOrder() {
    // Default message text
    let message = `☕ Brew Haven Order ☕\n\nThank you for choosing Brew Haven!`;
    if (navigator.share) {
        navigator.share({ title: "My Brew Haven Order", text: message });
    } else {
        navigator.clipboard.writeText(message);
        showMessage("Order details copied!", "success");
    }
}

async function loadActiveOffer() {
    try {
        const offersSnapshot = await db.collection("offers").where("activeUntil", ">", new Date()).get();
        const promosSnapshot = await db.collection("promoCodes").where("activeUntil", ">", new Date()).get();
        let offerTextDiv = document.getElementById("offer-text");
        if (!offerTextDiv) { 
            const buttonsDiv = document.querySelector(".hero-details .buttons");
            if (buttonsDiv) {/
                offerTextDiv = document.createElement("div");
                offerTextDiv.id = "offer-text";
                offerTextDiv.className = "offer-text";
                buttonsDiv.parentNode.insertBefore(offerTextDiv, buttonsDiv.nextSibling);
            }
        }
        let offerHTML = "";
        if (!offersSnapshot.empty) {
            const offer = offersSnapshot.docs[0].data(); 
            const expiryDate = offer.activeUntil.toDate(); 
            const hoursLeft = Math.max(0, Math.floor((expiryDate - new Date()) / (1000 * 60 * 60)));
            offerHTML += `<div class="offer-item">🔥 ${offer.message} ⏰ ${hoursLeft}h left</div>`;
        }
        if (!promosSnapshot.empty) {
            promosSnapshot.forEach(doc => {
                const promo = doc.data();
                const expiryDate = promo.activeUntil.toDate();
                const hoursLeft = Math.max(0, Math.floor((expiryDate - new Date()) / (1000 * 60 * 60)));
                offerHTML += `<div class="offer-item promo-offer">🏷️ ${promo.discount}% OFF! Use code: <strong>${promo.code}</strong> - ${promo.message} ⏰ ${hoursLeft}h left</div>`;
            });
        }
        if (offerTextDiv) {
            if (offerHTML) {
                offerTextDiv.innerHTML = `<div class="offer-text-content">${offerHTML}</div>`;
                offerTextDiv.style.display = "block";
            } else {
                offerTextDiv.style.display = "none";
            }
        }
    } catch (error) { console.error("Error loading offer:", error); }
}




//  PROMO CODE FUNCTIONS 
async function createPromoOffer() {
    const code = document.getElementById("promoCode")?.value.toUpperCase().trim();
    const discount = parseInt(document.getElementById("promoDiscount")?.value);
    const message = document.getElementById("promoMsg")?.value;
    const hours = parseInt(document.getElementById("promoHours")?.value) || 24;
    if (!code || !discount || !message) { showMessage("Please fill all fields", "error"); return; }
    const expiry = new Date(); expiry.setHours(expiry.getHours() + hours);
    try {
        await db.collection("promoCodes").add({ code, discount, message, activeUntil: expiry, createdAt: new Date() });
        showMessage(`Promo code "${code}" created! ${discount}% off for ${hours} hours`, "success");
        document.getElementById("promoCode").value = ""; document.getElementById("promoDiscount").value = ""; document.getElementById("promoMsg").value = "";
        loadActivePromos(); loadActiveOffer();
    } catch (error) { showMessage("Error creating promo: " + error.message, "error"); }
}

async function loadActivePromos() {
    try {
        const snapshot = await db.collection("promoCodes").where("activeUntil", ">", new Date()).get();
        const container = document.getElementById("active-promos-list");
        if (!container) return;
        
        if (snapshot.empty) { 
            container.innerHTML = '<div class="empty-promos"><i class="fas fa-ticket-alt"></i><p>No active promo codes</p><p>Create your first promo code above!</p></div>'; 
            return; 
        }
        
        let html = "";
        snapshot.forEach(doc => {
            const promo = doc.data();
            const expiryDate = promo.activeUntil.toDate();
            const hoursLeft = Math.max(0, Math.floor((expiryDate - new Date()) / (1000 * 60 * 60)));
            const minutesLeft = Math.floor(((expiryDate - new Date()) % (1000 * 60 * 60)) / (1000 * 60));
            let timeLeftText = hoursLeft > 0 ? `${hoursLeft}h ${minutesLeft}m left` : `${minutesLeft}m left`;
            
            html += `
                <div class="promo-item">
                    <div class="promo-info">
                        <div class="promo-code-badge">${escapeHtml(promo.code)}</div>
                        <div class="promo-discount">${promo.discount}% OFF</div>
                        <div class="promo-message-text">${escapeHtml(promo.message)}</div>
                        <div class="promo-expiry"><i class="fas fa-hourglass-half"></i> Expires in: ${timeLeftText}</div>
                    </div>
                    <button class="delete-promo" onclick="deletePromo('${doc.id}')">
                        <i class="fas fa-trash-alt"></i> Delete
                    </button>
                </div>
            `;
        });
        container.innerHTML = html;
    } catch (error) { 
        console.error("Error loading promos:", error);
        document.getElementById("active-promos-list").innerHTML = '<div class="empty-promos">Error loading promo codes</div>';
    }
}

async function deletePromo(promoId) { await db.collection("promoCodes").doc(promoId).delete(); showMessage("Promo code deleted", "success"); loadActivePromos(); loadActiveOffer(); }

async function applyPromoCode() {
    const code = document.getElementById("promoCodeInput")?.value.toUpperCase().trim();
    const messageDiv = document.getElementById("promo-message");
    if (!code) { if (messageDiv) { messageDiv.innerHTML = "Please enter a promo code"; messageDiv.className = "promo-message error"; } return; }
    try {
        const snapshot = await db.collection("promoCodes").where("code", "==", code).get();
        if (snapshot.empty) { if (messageDiv) { messageDiv.innerHTML = "❌ Invalid promo code"; messageDiv.className = "promo-message error"; } appliedPromo = null; currentDiscount = 0; displayCheckout(); return; }
        const promo = snapshot.docs[0].data();
        const expiryDate = promo.activeUntil.toDate();
        if (expiryDate < new Date()) { if (messageDiv) { messageDiv.innerHTML = "❌ This promo code has expired"; messageDiv.className = "promo-message error"; } appliedPromo = null; currentDiscount = 0; displayCheckout(); return; }
        appliedPromo = { id: snapshot.docs[0].id, ...promo };
        currentDiscount = promo.discount;
        if (messageDiv) { messageDiv.innerHTML = `✅ ${promo.discount}% discount applied! Code: ${promo.code}`; messageDiv.className = "promo-message success"; }
        displayCheckout();
    } catch (error) { console.error("Error applying promo:", error); }
}

// LOGIN FUNCTIONS 
async function saveUserToDatabase(name, phone) {
    try {
        const userRef = db.collection("users").doc(phone);
        await userRef.set({ name, phone, lastLogin: new Date() }, { merge: true });
        return true;
    } catch (error) { 
        console.error("Save user error:", error);
        return false; 
    }
}

async function checkExistingUser(phone, enteredName) {
    try {
        const userDoc = await db.collection("users").doc(phone).get();
        if (userDoc.exists) {
            const existingName = userDoc.data().name;
            if (existingName !== enteredName) {
                return { exists: true, mismatch: true, existingName: existingName };
            }
            return { exists: true, mismatch: false, existingName: existingName };
        }
        return { exists: false, mismatch: false, existingName: null };
    } catch (error) { 
        console.error("Check user error:", error);
        return { exists: false, mismatch: false, existingName: null }; 
    }
}
async function customerLogin() {
    console.log("customerLogin started");
    
    var name = document.getElementById("customerName").value.trim();
    var phone = document.getElementById("customerPhone").value.trim();
    var countryCode = document.getElementById("countryCode").value;
    
    console.log("Name:", name, "Phone:", phone);
    
    if (name == "" || phone == "") {
        showMessage("Please enter your name and phone number", "error");
        return false;
    }
    
    const validation = validatePhoneNumber(phone);
    if (!validation.isValid) {
        showMessage("Please enter a valid phone number (6-15 digits)", "error");
        return false;
    }
    
    const fullPhone = countryCode + validation.cleaned;
    console.log("Full phone:", fullPhone);
    
    try {
        const userCheck = await checkExistingUser(fullPhone, name);
        console.log("User check result:", userCheck);
        
        if (userCheck.exists && userCheck.mismatch) {
            showMessage(`❌ This phone number is already registered with a different name.`, "error");
            return false;
        }
        
        currentCustomerName = name;
        currentCustomerPhone = fullPhone;
        
        await saveUserToDatabase(name, fullPhone);
        console.log("User saved to database");
        
        document.getElementById("login-page").style.display = "none";
        document.getElementById("customer-website").style.display = "block";
        document.getElementById("welcome-message").innerHTML = '<h3><i class="fas fa-smile-wink"></i> أهلاً وسهلاً ' + escapeHtml(currentCustomerName) + '! Welcome to Brew Haven at Cairo Airport ☕🇪🇬</h3>';
        
        await loadMenuItems(); 
        await loadReviews(); 
        loadCartFromLocal(); 
        updateCartCount(); 
        loadActiveOffer(); 
        await loadFavorites();
        showHome();
        
        console.log("Login complete!");
        
    } catch (error) {
        console.error("Login error:", error);
        showMessage("Login failed: " + error.message, "error");
    }
    
    return false;
}
function showAdminLogin() { 
    document.getElementById("login-page").style.display = "none"; 
    document.getElementById("admin-login-page").style.display = "flex"; 
}

function showCustomerLogin() { 
    document.getElementById("admin-login-page").style.display = "none"; 
    document.getElementById("login-page").style.display = "flex"; 
}

async function adminLogin() {
    const email = document.getElementById("adminEmail").value;
    const password = document.getElementById("adminPassword").value;
    if (email !== "admin@brewhaven.com") { 
        showMessage("Access denied. Admin email required.", "error"); 
        return false; 
    }
    try {
        await auth.signInWithEmailAndPassword(email, password);
        document.getElementById("admin-login-page").style.display = "none";
        document.getElementById("admin-panel").style.display = "block";
        loadAdminDashboard();
        return false;
    } catch (error) { 
        showMessage("Login failed: " + error.message, "error"); 
        return false; 
    }
}

function logout() { 
    cart = []; 
    saveCartToLocal(); 
    updateCartCount(); 
    document.getElementById("customer-website").style.display = "none"; 
    document.getElementById("login-page").style.display = "flex"; 
    appliedPromo = null; 
    currentDiscount = 0; 
}

async function adminLogout() { 
    await auth.signOut(); 
    document.getElementById("admin-panel").style.display = "none"; 
    document.getElementById("login-page").style.display = "flex"; 
}

//  NAVIGATION FUNCTIONS 
function hideAllSections() { 
    var sections = ["home-section", "about-section", "menu-section", "reviews-section", "gallery-section", "contact-section", "items-display-section", "cart-section", "checkout-section", "owners-section", "why-section", "combos-section", "orderhistory-section"]; 
    for (var i = 0; i < sections.length; i++) { 
        var section = document.getElementById(sections[i]); 
        if (section) section.style.display = "none"; 
    }
    
    const favContainer = document.getElementById("favorites-container");
    if (favContainer) {
        favContainer.style.display = "none";
    }
}

function showHome() { 
    hideAllSections(); 
    document.getElementById("home-section").style.display = "block";
    document.getElementById("owners-section").style.display = "block";
    document.getElementById("why-section").style.display = "block";
    document.getElementById("combos-section").style.display = "block";
    loadActiveOffer();
    document.body.classList.add("home-page");
    displayFavoritesOnHome();
    closeMenu(); 
}

function showAbout() { 
    hideAllSections(); 
    document.getElementById("about-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    closeMenu(); 
}

function showMenu() { 
    hideAllSections(); 
    document.getElementById("menu-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    closeMenu(); 
}

function showReviews() { 
    hideAllSections(); 
    document.getElementById("reviews-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    closeMenu(); 
}

function showGallery() { 
    hideAllSections(); 
    document.getElementById("gallery-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    closeMenu(); 
}

function showContact() { 
    hideAllSections(); 
    document.getElementById("contact-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    const nameInput = document.getElementById("contactName"); 
    const phoneInput = document.getElementById("contactPhone"); 
    if (nameInput) nameInput.value = currentCustomerName; 
    if (phoneInput) phoneInput.value = currentCustomerPhone; 
    loadUserMessages(); 
    closeMenu(); 
}

function showCart() { 
    hideAllSections(); 
    document.getElementById("cart-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    displayCart(); 
    closeMenu(); 
}

function showOrderHistory() { 
    hideAllSections(); 
    document.getElementById("orderhistory-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    loadOrderHistory(); 
    closeMenu(); 
}

function proceedToCheckout() { 
    if (cart.length === 0) { 
        showMessage("Your cart is empty!", "error"); 
        return; 
    } 
    appliedPromo = null; 
    currentDiscount = 0; 
    hideAllSections(); 
    document.getElementById("checkout-section").style.display = "block"; 
    document.body.classList.remove("home-page");
    displayCheckout(); 
    closeMenu(); 
}

function openMenu() { document.body.classList.add("show-mobile-menu"); }
function closeMenu() { document.body.classList.remove("show-mobile-menu"); }

//  LOAD DATA 
async function loadMenuItems() {
    const snapshot = await db.collection("menuItems").get();
    menuItemsData = {};
    snapshot.forEach(doc => { menuItemsData[doc.id] = { id: doc.id, ...doc.data() }; });
    console.log("Menu loaded:", Object.keys(menuItemsData).length, "items");
}

async function loadReviews() {
    const snapshot = await db.collection("reviews").orderBy("date", "desc").get();
    const reviewsList = document.getElementById("reviews-list");
    if (!reviewsList) return;
    reviewsList.innerHTML = "";
    snapshot.forEach(doc => {
        const review = doc.data();
        const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        reviewsList.innerHTML += `<li class="review swiper-slide"><div class="review-avatar"><i class="fas fa-user-circle"></i></div><h3 class="name">${escapeHtml(review.name || "Anonymous")}</h3><div class="stars">${stars}</div><i class="feedback">"${escapeHtml(review.feedback)}"</i>${review.adminReply ? `<div class="admin-reply-customer"><strong>Admin Reply:</strong><p>${escapeHtml(review.adminReply)}</p></div>` : ''}</li>`;
    });
    if (swiperInstance) swiperInstance.destroy();
    swiperInstance = new Swiper('.slider-wrapper', { 
        loop: true, grabCursor: true, spaceBetween: 25, 
        pagination: { el: '.swiper-pagination', clickable: true, dynamicBullets: true }, 
        navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' }, 
        breakpoints: { 0: { slidesPerView: 1 }, 768: { slidesPerView: 2 }, 1024: { slidesPerView: 3 } } 
    });
}

//  SUBMIT REVIEW 
async function submitReview() {
    const name = document.getElementById("reviewUserName").value;
    const rating = currentRating;
    const feedback = document.getElementById("reviewFeedback").value;
    if (!name || !feedback) { showMessage("Please enter your name and review", "error"); return; }
    try {
        await db.collection("reviews").add({ name, rating, feedback, date: new Date(), adminReply: null, replyDate: null });
        showMessage("✅ Thank you for your review!", "success");
        document.getElementById("reviewUserName").value = "";
        document.getElementById("reviewFeedback").value = "";
        setRating(5);
        loadReviews();
    } catch (error) { showMessage("Error submitting review: " + error.message, "error"); }
}

// CONTACT MESSAGES 
async function submitContactMessage() {
    event.preventDefault(); // Prevent page reload
    
    const name = document.getElementById("contactName").value.trim();
    const phone = document.getElementById("contactPhone").value.trim();
    const message = document.getElementById("contactMessage").value.trim();
    
    if (!name || !phone || !message) {
        showMessage("Please fill all fields", "error");
        return false;
    }
    
    const customerName = currentCustomerName || name;
    const customerPhone = currentCustomerPhone || phone;
    
    try {
        await db.collection("contactMessages").add({ 
            name: name,
            phone: phone,
            customerName: customerName,
            customerPhone: customerPhone,
            message: message,
            date: new Date(), 
            replied: false, 
            adminReply: null, 
            replyDate: null 
        });
        
        showMessage("✅ Your message has been sent! We'll reply soon.", "success");
        document.getElementById("contactMessage").value = "";
        await loadUserMessages();
        
    } catch (error) { 
        console.error("Error sending message:", error);
        showMessage("Error sending message: " + error.message, "error");
    }
    
    return false;
}

async function loadUserMessages() {
    const messagesDiv = document.getElementById("user-messages-history");
    if (!messagesDiv) return;
    try {
        let allMessages = [];
        const phoneSnapshot = await db.collection("contactMessages").where("customerPhone", "==", currentCustomerPhone).get();
        phoneSnapshot.forEach(doc => allMessages.push({ id: doc.id, ...doc.data() }));
        const nameSnapshot = await db.collection("contactMessages").where("name", "==", currentCustomerName).get();
        nameSnapshot.forEach(doc => { if (!allMessages.some(m => m.id === doc.id)) allMessages.push({ id: doc.id, ...doc.data() }); });
        if (allMessages.length === 0) { messagesDiv.innerHTML = '<div class="no-messages">📭 No messages yet.</div>'; return; }
        allMessages.sort((a, b) => {
            let dateA = a.date ? a.date.toDate() : new Date(0);
            let dateB = b.date ? b.date.toDate() : new Date(0);
            return dateA - dateB;
        });
        let html = '';
        for (const msg of allMessages) {
            const date = msg.date ? new Date(msg.date.toDate()).toLocaleString() : 'Just now';
            html += `<div class="message-thread"><div class="user-message"><div class="message-header"><strong>You:</strong><span>${date}</span></div><div class="message-content">${escapeHtml(msg.message)}</div></div>`;
            if (msg.adminReply && msg.adminReply !== "") {
                html += `<div class="admin-message"><div class="message-header"><strong>Brew Haven Support:</strong></div><div class="message-content">${escapeHtml(msg.adminReply)}</div></div>`;
            } else {
                html += `<div class="pending-message">⏳ Awaiting admin reply...</div>`;
            }
            html += `</div>`;
        }
        messagesDiv.innerHTML = html;
    } catch (error) { messagesDiv.innerHTML = '<div class="no-messages">❌ Error loading messages.</div>'; }
}

//  CART FUNCTIONS
function saveCartToLocal() { localStorage.setItem("cart_" + currentCustomerName, JSON.stringify(cart)); }
function loadCartFromLocal() { const saved = localStorage.getItem("cart_" + currentCustomerName); cart = saved ? JSON.parse(saved) : []; }

function addToCartWithOptions(itemId, itemName, basePrice, portion, milk, sugar, category) {
    let priceMultiplier = 1;
    let customizedName = itemName;
    
    if (category === "hot" || category === "cold") {
        if (portion === "large") priceMultiplier = 1.5;
        else if (portion === "small") priceMultiplier = 0.7;
        customizedName = `${itemName} (${portion}, ${milk} milk, ${sugar} sugar)`;
    } else if (category === "refreshment") {
        if (portion === "large") priceMultiplier = 1.5;
        else if (portion === "small") priceMultiplier = 0.7;
        customizedName = `${itemName} (${portion})`;
    }
    
    let finalPrice = basePrice * priceMultiplier;
    addToCart(itemId, customizedName, finalPrice);
}

function addToCart(itemId, itemName, itemPrice) {
    const item = menuItemsData[itemId];
    if (!item && itemId !== undefined) { 
        for (var i = 0; i < cart.length; i++) {
            if (cart[i].id === itemId && cart[i].name === itemName) {
                cart[i].quantity++;
                saveCartToLocal(); 
                updateCartCount(); 
                updateCategoryDisplay();
                showMessage(itemName + " added to cart!", "success");
                return;
            }
        }
        cart.push({ id: itemId, name: itemName, price: itemPrice, quantity: 1 });
        saveCartToLocal(); 
        updateCartCount(); 
        updateCategoryDisplay();
        showMessage(itemName + " added to cart!", "success");
        return;
    }
    
    if (!item) { showMessage("Item not found!", "error"); return; }
    if (item.quantity <= 0 && itemPrice > 0) { showMessage(itemName + " is OUT OF STOCK!", "error"); return; }
    
    let currentCartQuantity = 0;
    for (var i = 0; i < cart.length; i++) { 
        if (cart[i].id === itemId && cart[i].name === itemName) { 
            currentCartQuantity = cart[i].quantity; 
            break; 
        } 
    }
    
    if (itemPrice > 0 && currentCartQuantity + 1 > item.quantity) { 
        showMessage("Only " + item.quantity + " " + itemName + " left!", "error"); 
        return; 
    }
    
    for (var i = 0; i < cart.length; i++) {
        if (cart[i].id === itemId && cart[i].name === itemName) {
            cart[i].quantity++;
            saveCartToLocal(); 
            updateCartCount(); 
            updateCategoryDisplay();
            showMessage(itemName + " added to cart! (" + cart[i].quantity + "/" + item.quantity + " left)", "success");
            return;
        }
    }
    
    cart.push({ id: itemId, name: itemName, price: itemPrice, quantity: 1 });
    saveCartToLocal(); 
    updateCartCount(); 
    updateCategoryDisplay();
    showMessage(itemName + " added to cart! (1/" + item.quantity + " left)", "success");
}

function updateCartCount() { 
    var count = 0; 
    for (var i = 0; i < cart.length; i++) count += cart[i].quantity; 
    const cartCountElem = document.getElementById("cart-count");
    if (cartCountElem) cartCountElem.innerHTML = count; 
}

function removeFromCart(index) { 
    cart.splice(index, 1); 
    saveCartToLocal(); 
    displayCart(); 
    updateCartCount(); 
    updateCategoryDisplay(); 
    showMessage("Item removed from cart", "success"); 
}

function updateQuantity(index, change) {
    const item = cart[index];
    const stockItem = menuItemsData[item.id];
    if (change > 0 && item.price > 0) {
        if (item.quantity + change > stockItem.quantity) { 
            showMessage("Only " + stockItem.quantity + " " + item.name + " available!", "error"); 
            return; 
        }
        item.quantity += change;
        showMessage(item.name + " quantity updated to " + item.quantity, "success");
    } else if (change > 0 && item.price === 0) {
        item.quantity += change;
        showMessage(item.name + " quantity updated to " + item.quantity, "success");
    } else if (change < 0) {
        if (item.quantity + change <= 0) { 
            removeFromCart(index); 
            return; 
        }
        item.quantity += change;
        showMessage(item.name + " quantity updated to " + item.quantity, "success");
    }
    saveCartToLocal(); 
    displayCart(); 
    updateCartCount(); 
    updateCategoryDisplay();
}

function displayCart() {
    var cartContent = document.getElementById("cart-content"), cartTotalSpan = document.getElementById("cart-total");
    if (!cartContent) return;
    if (cart.length === 0) { 
        cartContent.innerHTML = '<div class="empty-cart"><i class="fas fa-shopping-cart"></i><p>Your cart is empty</p></div>'; 
        if (cartTotalSpan) cartTotalSpan.innerHTML = "0.00"; 
        return; 
    }
    var html = '', total = 0;
    for (var i = 0; i < cart.length; i++) { 
        var item = cart[i], itemTotal = item.price * item.quantity; 
        total += itemTotal; 
        html += `<div class="cart-item"><div class="cart-item-info"><div class="cart-item-name">${escapeHtml(item.name)}</div><div class="cart-item-price">$${item.price.toFixed(2)} each</div></div><div class="cart-item-quantity"><button class="quantity-btn" onclick="updateQuantity(${i}, -1)">-</button><span>${item.quantity}</span><button class="quantity-btn" onclick="updateQuantity(${i}, 1)">+</button></div><div class="cart-item-total">$${itemTotal.toFixed(2)}</div><button class="remove-item" onclick="removeFromCart(${i})">Remove</button></div>`; 
    }
    cartContent.innerHTML = html; 
    if (cartTotalSpan) cartTotalSpan.innerHTML = total.toFixed(2);
}

function displayCheckout() {
    var checkoutContent = document.getElementById("checkout-content");
    if (!checkoutContent) return;
    let subtotal = 0;
    let orderHTML = `<div class="checkout-summary"><div class="customer-info-box"><h3>Customer Information</h3><p><strong>Name:</strong> ${escapeHtml(currentCustomerName)}</p><p><strong>Phone:</strong> ${escapeHtml(currentCustomerPhone)}</p></div><div class="order-items-box"><h3>Your Order</h3><table class="order-table"><thead><tr><th>Item</th><th>Quantity</th><th>Price</th><th>Subtotal</th><tr></thead><tbody>`;
    for (var i = 0; i < cart.length; i++) { 
        var item = cart[i], itemTotal = item.price * item.quantity; 
        subtotal += itemTotal; 
        orderHTML += `<tr><td><strong>${escapeHtml(item.name)}</strong></td><td>${item.quantity}</td><td>$${item.price.toFixed(2)}</td><td>$${itemTotal.toFixed(2)}</td></tr>`; 
    }
    
    let total = subtotal;
    let discountAmount = 0;
    
    if (appliedPromo && currentDiscount > 0) { 
        discountAmount = (subtotal * currentDiscount) / 100; 
        total = subtotal - discountAmount; 
        orderHTML += `<tr class="discount-row"><td colspan="3">Subtotal:</td><td>$${subtotal.toFixed(2)}</td></tr>
                      <tr class="discount-row"><td colspan="3">Promo Discount (${currentDiscount}%):</td><td>-$${discountAmount.toFixed(2)}</td></tr>`;
    }
    
    orderHTML += `</tbody><tfoot><tr><td colspan="3"><strong>Total</strong></td><td><strong>$${total.toFixed(2)}</strong></td></tr></tfoot></table>${appliedPromo ? `<div class="applied-promo">🎟️ Promo code "${appliedPromo.code}" applied! You saved $${discountAmount.toFixed(2)}</div>` : ''}</div><div class="pickup-message-box"><i class="fas fa-clock"></i><h3>⏰ Your order will be ready for pickup after 15 minutes!</h3><p>📍 Please come to our counter to collect your order.</p><p>🙏 Thank you for choosing Brew Haven!</p></div></div>`;
    checkoutContent.innerHTML = orderHTML;
}

async function saveOrderToDatabase(orderItems, subtotal, discountAmount, total, promoCode) {
    try { 
        await db.collection("orders").add({ 
            customerName: currentCustomerName, 
            customerPhone: currentCustomerPhone, 
            items: orderItems, 
            subtotal, 
            discountAmount, 
            discountPercent: currentDiscount || 0,
            promoCode, 
            totalAmount: total, 
            orderDate: new Date(), 
            estimatedPickup: new Date(Date.now() + 15 * 60000) 
        }); 
        return true; 
    } catch (error) { 
        console.error("Error saving order:", error); 
        return false; 
    }
}

async function confirmOrder() {
    if (cart.length === 0) { 
        showMessage("Your cart is empty!", "error"); 
        return; 
    }
    
    for (var i = 0; i < cart.length; i++) { 
        const item = cart[i]; 
        if (item.price > 0) {
            const stockItem = menuItemsData[item.id]; 
            if (!stockItem) { 
                showMessage("Error: " + item.name + " not found!", "error"); 
                return; 
            } 
            if (stockItem.quantity < item.quantity) { 
                showMessage(item.name + " only has " + stockItem.quantity + " left!", "error"); 
                return; 
            } 
        }
    }
    
    let subtotal = 0, orderItems = [];
    for (var i = 0; i < cart.length; i++) { 
        var item = cart[i], itemTotal = item.price * item.quantity; 
        subtotal += itemTotal; 
        orderItems.push({ 
            id: item.id, 
            name: item.name, 
            quantity: item.quantity, 
            price: item.price, 
            subtotal: itemTotal 
        }); 
        
        if (item.price > 0) {
            const itemRef = db.collection("menuItems").doc(item.id); 
            const itemDoc = await itemRef.get(); 
            const newQuantity = Math.max(0, itemDoc.data().quantity - item.quantity); 
            await itemRef.update({ quantity: newQuantity }); 
            menuItemsData[item.id].quantity = newQuantity; 
            await checkLowStockAndWhatsApp(item.name, newQuantity, item.id);
        }
    }
    
    let total = subtotal, discountAmount = 0, appliedCode = null;
    if (appliedPromo && currentDiscount > 0) { 
        discountAmount = (subtotal * currentDiscount) / 100; 
        total = subtotal - discountAmount; 
        appliedCode = appliedPromo.code; 
    }
    
    await saveOrderToDatabase(orderItems, subtotal, discountAmount, total, appliedCode);
    showMessage("✅ Order confirmed! Ready for pickup in 15 minutes!", "success");
    appliedPromo = null; 
    currentDiscount = 0;
    cart = []; 
    saveCartToLocal(); 
    updateCartCount(); 
    updateCategoryDisplay(); 
    loadActiveOffer(); 
    showHome();
}

function updateCategoryDisplay() {
    var itemsSection = document.getElementById("items-display-section");
    if (itemsSection && itemsSection.style.display === "block") {
        var currentCategory = getCurrentCategory();
        if (currentCategory) showCategoryItems(currentCategory);
    }
}

function getCurrentCategory() {
    var itemsContent = document.getElementById("items-content");
    if (!itemsContent) return null;
    var header = itemsContent.querySelector(".category-header h1");
    if (!header) return null;
    var title = header.innerText;
    if (title.includes("Hot Beverages")) return "hot";
    if (title.includes("Cold Beverages")) return "cold";
    if (title.includes("Refreshments")) return "refreshment";
    if (title.includes("Special Combos")) return "combos";
    if (title.includes("Desserts")) return "desserts";
    if (title.includes("Burger")) return "burger";
    return null;
}

// CATEGORY ITEMS
let itemPortions = {};
let itemMilk = {};
let itemSugar = {};

function setPortionForItem(itemId, portion, multiplier) {
    itemPortions[itemId] = portion;
    const row = document.getElementById(`item-row-${itemId}`);
    if (row) {
        const btns = row.querySelectorAll('.portion-btn');
        for (let i = 0; i < btns.length; i++) {
            btns[i].classList.remove("selected");
        }
        const selectedBtn = row.querySelector(`.portion-btn[data-portion="${portion}"]`);
        if (selectedBtn) selectedBtn.classList.add("selected");
    }
    let basePrice = menuItemsData[itemId].price;
    let newPrice = basePrice * multiplier;
    const priceSpan = document.getElementById(`price-${itemId}`);
    if (priceSpan) priceSpan.innerHTML = `$${newPrice.toFixed(2)}`;
}

function getPortionForItem(itemId) { return itemPortions[itemId] || "medium"; }
function setMilkForItem(itemId, milk) { itemMilk[itemId] = milk; }
function getMilkForItem(itemId) { return itemMilk[itemId] || "regular"; }
function setSugarForItem(itemId, sugar) { itemSugar[itemId] = sugar; }
function getSugarForItem(itemId) { return itemSugar[itemId] || "medium"; }

async function showCategoryItems(category) {
    hideAllSections();
    document.getElementById("items-display-section").style.display = "block";
    
    const categories = {
        hot: { title: "☕ Hot Beverages", ids: ["espresso", "americano", "latte", "cappuccino", "mocha", "hotChocolate"] },
        cold: { title: "🧊 Cold Beverages", ids: ["icedAmericano", "icedLatte", "coldBrew", "frappuccino", "icedMocha", "vanillaFrappe"] },
        refreshment: { title: "🍹 Refreshments", ids: ["lemonade", "icedTea", "mojito", "fruitPunch", "smoothie", "orangeJuice"] },
        combos: { title: "🍽️ Special Combos", ids: ["breakfastCombo", "lunchCombo", "coffeeDessert", "familyCombo"] },
        desserts: { title: "🍰 Desserts", ids: ["chocolateCake", "cheesecake", "croissant", "muffin", "cookie", "brownie"] },
        burger: { title: "🍔 Burger & Fries", ids: ["classicBurger", "cheeseBurger", "chickenBurger", "fries", "cheeseFries", "onionRings"] }
    };
    
    const selected = categories[category];
    let itemsHTML = `<div class="category-header"><h1>${selected.title}</h1></div><div class="items-list">`;
    
    for (const id of selected.ids) {
        const item = menuItemsData[id];
        if (item) {
            let isFavorite = false;
            for (let i = 0; i < favorites.length; i++) {
                if (favorites[i].id === id) {
                    isFavorite = true;
                    break;
                }
            }
            
            let stockIndicator = '';
            if (item.quantity <= 0) stockIndicator = '<span class="stock-indicator out">❌ Out of Stock</span>';
            else if (item.quantity <= 5) stockIndicator = '<span class="stock-indicator low">⚠️ Only ' + item.quantity + ' left</span>';
            else stockIndicator = '<span class="stock-indicator ok">✓ In Stock</span>';
            
            let portionHtml = '';
            let customizationHtml = '';
            let comboDescriptionHtml = '';
            
            if (category === "combos") {
                let comboDesc = "";
                if (id === "breakfastCombo") {
                    comboDesc = "🌅 Espresso + Croissant + Orange Juice";
                } else if (id === "lunchCombo") {
                    comboDesc = "🥪 Double Cheese Burger + Latte + Cookie";
                } else if (id === "coffeeDessert") {
                    comboDesc = "🍰 Hot Chocolate + Cheesecake";
                } else if (id === "familyCombo") {
                    comboDesc = "👨‍👩‍👧‍👦 4 Espresso + 4 Chocolate Cake";
                }
                comboDescriptionHtml = `<div class="combo-description">${comboDesc}</div>`;
            }
            
            if (category === "hot" || category === "cold") {
                portionHtml = `<div class="portion-selector-small">
                    <button class="portion-btn" data-portion="small" onclick="setPortionForItem('${id}', 'small', 0.7)">Small</button>
                    <button class="portion-btn selected" data-portion="medium" onclick="setPortionForItem('${id}', 'medium', 1)">Medium</button>
                    <button class="portion-btn" data-portion="large" onclick="setPortionForItem('${id}', 'large', 1.5)">Large</button>
                </div>`;
                customizationHtml = `<div class="customization-selector-small">
                    <select id="milk-${id}" onchange="setMilkForItem('${id}', this.value)">
                        <option value="regular">Regular Milk</option>
                        <option value="oat">Oat Milk (+$0.50)</option>
                        <option value="almond">Almond Milk (+$0.50)</option>
                    </select>
                    <select id="sugar-${id}" onchange="setSugarForItem('${id}', this.value)">
                        <option value="none">No Sugar</option>
                        <option value="low">Low Sugar</option>
                        <option value="medium" selected>Medium Sugar</option>
                        <option value="high">High Sugar</option>
                    </select>
                </div>`;
            } else if (category === "refreshment") {
                portionHtml = `<div class="portion-selector-small">
                    <button class="portion-btn" data-portion="small" onclick="setPortionForItem('${id}', 'small', 0.7)">Small</button>
                    <button class="portion-btn selected" data-portion="medium" onclick="setPortionForItem('${id}', 'medium', 1)">Medium</button>
                    <button class="portion-btn" data-portion="large" onclick="setPortionForItem('${id}', 'large', 1.5)">Large</button>
                </div>`;
            }
            
            itemsHTML += `<div class="item-row" id="item-row-${id}">
                <div class="item-info">
                    <span class="item-name">${escapeHtml(item.name)} ${stockIndicator}</span>
                    ${comboDescriptionHtml}
                </div>
                <span class="item-price" id="price-${id}">$${item.price.toFixed(2)}</span>
                <div class="item-actions">
                    ${portionHtml}
                    ${customizationHtml}
                    <button class="favorite-btn-item" onclick="toggleFavorite('${id}', '${escapeHtml(item.name)}', ${item.price})">
                        <i class="fas ${isFavorite ? 'fa-heart' : 'fa-heart-o'}"></i>
                    </button>
                    ${item.quantity > 0 ? `<button class="order-item-btn" onclick="addToCartWithOptions('${id}', '${escapeHtml(item.name)}', ${item.price}, getPortionForItem('${id}'), getMilkForItem('${id}'), getSugarForItem('${id}'), '${category}')">Add to Cart</button>` : `<button class="order-item-btn disabled" disabled>Out of Stock</button>`}
                </div>
            </div>`;
        }
    }
    itemsHTML += `</div>`;
    document.getElementById("items-content").innerHTML = itemsHTML;
    closeMenu();
}

// ADMIN FUNCTIONS 
let adminUnsubscribe = null;

async function loadAdminDashboard() {
    const itemsRef = db.collection("menuItems");
    if (adminUnsubscribe) adminUnsubscribe();
    adminUnsubscribe = itemsRef.onSnapshot((snapshot) => {
        const items = []; 
        let lowStock = 0, outStock = 0;
        snapshot.forEach(doc => { 
            const item = { id: doc.id, ...doc.data() }; 
            items.push(item); 
            if (item.quantity === 0) outStock++; 
            else if (item.quantity <= 5) lowStock++; 
        });
        document.getElementById("total-items").innerHTML = items.length;
        document.getElementById("low-stock-count").innerHTML = lowStock;
        document.getElementById("out-stock-count").innerHTML = outStock;
        let inventoryHTML = `<table class="inventory-table"><thead><tr><th>Item Name</th><th>Category</th><th>Stock</th><th>Update</th><th>Status</th></tr></thead><tbody>`;
        items.forEach(item => {
            let statusClass = '', statusText = '';
            if (item.quantity === 0) { statusClass = 'out-of-stock'; statusText = '❌ OUT OF STOCK'; }
            else if (item.quantity <= 5) { statusClass = 'low-stock'; statusText = '⚠️ LOW STOCK (' + item.quantity + ' left)'; }
            else { statusClass = 'in-stock'; statusText = '✅ IN STOCK'; }
            inventoryHTML += `<tr>
                <td><strong>${escapeHtml(item.name)}</strong></td>
                <td>${escapeHtml(item.category || '-')}</td>
                <td><input type="number" id="stock-${item.id}" value="${item.quantity}" min="0" class="stock-input"></td>
                <td><button class="update-btn" onclick="updateStock('${item.id}')">Update</button></td>
                <td class="${statusClass}">${statusText}</td>
            </tr>`;
        });
        inventoryHTML += `</tbody></table>`;
        document.getElementById("inventory-list").innerHTML = inventoryHTML;
    });
    loadReviewsForAdmin(); 
    loadContactMessagesForAdmin(); 
    loadCurrentOffer(); 
    loadUsersAndOrders(); 
    loadActivePromos();
    
    const savedSpinToggle = localStorage.getItem("spinWheelGlobal");
    const spinToggle = document.getElementById("spinWheelToggle");
    if (spinToggle) {
        spinToggle.checked = savedSpinToggle !== "false";
        document.getElementById("spinToggleStatus").innerHTML = savedSpinToggle !== "false" ? "✓ Spin wheel is ACTIVE for customers" : "✗ Spin wheel is DISABLED for customers";
    }
}

async function updateStock(itemId) { 
    const newStock = parseInt(document.getElementById(`stock-${itemId}`).value); 
    const itemRef = db.collection("menuItems").doc(itemId);
    const itemDoc = await itemRef.get();
    const itemName = itemDoc.data().name;
    await itemRef.update({ quantity: newStock }); 
    await checkLowStockAndWhatsApp(itemName, newStock, itemId);
    if (menuItemsData[itemId]) menuItemsData[itemId].quantity = newStock;
    showMessage(`Stock for ${itemName} updated to ${newStock}`, "success"); 
}

async function loadReviewsForAdmin() {
    const snapshot = await db.collection("reviews").orderBy("date", "desc").get();
    let html = "";
    snapshot.forEach(doc => {
        const review = doc.data();
        const stars = '★'.repeat(review.rating) + '☆'.repeat(5 - review.rating);
        html += `<div class="review-item"><strong>${escapeHtml(review.name || 'Anonymous')}</strong> ${stars}<br>"${escapeHtml(review.feedback)}"<br><small>${review.date ? new Date(review.date.toDate()).toLocaleString() : 'Recently'}</small>${review.adminReply ? `<div class="admin-reply">Admin: ${escapeHtml(review.adminReply)}</div>` : ''}<div><input type="text" id="reply-${doc.id}" placeholder="Write a reply..." value="${escapeHtml(review.adminReply || '')}"><button onclick="submitReply('${doc.id}')">${review.adminReply ? 'Update' : 'Reply'}</button></div></div>`;
    });
    document.getElementById("admin-reviews-list").innerHTML = html || "<p>No reviews yet.</p>";
}

async function submitReply(reviewId) { 
    const reply = document.getElementById(`reply-${reviewId}`).value; 
    if (!reply) { showMessage("Please enter a reply", "error"); return; }
    await db.collection("reviews").doc(reviewId).update({ adminReply: reply, replyDate: new Date() }); 
    showMessage("Reply posted!", "success"); 
    loadReviewsForAdmin(); 
    loadReviews(); 
}

async function loadContactMessagesForAdmin() {
    const snapshot = await db.collection("contactMessages").orderBy("date", "desc").get();
    let html = "";
    
    if (snapshot.empty) {
        html = "<p>No messages yet.</p>";
    }
    
    snapshot.forEach(doc => {
        const msg = doc.data();
        const date = msg.date ? new Date(msg.date.toDate()).toLocaleString() : 'Just now';
        
        html += `
            <div class="review-item">
                <strong>${escapeHtml(msg.name || msg.customerName)}</strong> 
                - ${escapeHtml(msg.phone || msg.customerPhone)}
                <br><small>${date}</small>
                <br>"${escapeHtml(msg.message)}"
                ${msg.adminReply ? `<div class="admin-reply">Admin: ${escapeHtml(msg.adminReply)}</div>` : ''}
                <div class="reply-input-group">
                    <input type="text" id="msg-reply-${doc.id}" placeholder="Write a reply..." 
                           value="${escapeHtml(msg.adminReply || '')}" class="reply-input">
                    <button onclick="submitMessageReply('${doc.id}')" class="reply-btn">
                        ${msg.adminReply ? 'Update' : 'Reply'}
                    </button>
                </div>
            </div>
        `;
    });
    
    document.getElementById("admin-messages-list").innerHTML = html;
}

async function submitMessageReply(messageId) { 
    const reply = document.getElementById(`msg-reply-${messageId}`).value; 
    if (!reply) { 
        showMessage("Please enter a reply", "error"); 
        return; 
    }
    
    try {
        await db.collection("contactMessages").doc(messageId).update({ 
            adminReply: reply, 
            replyDate: new Date(), 
            replied: true 
        }); 
        
        showMessage("Reply sent!", "success"); 
        loadContactMessagesForAdmin(); 
        
        // Also refresh user messages if customer is logged in
        if (document.getElementById("contact-section").style.display === "block") {
            loadUserMessages();
        }
        
    } catch (error) {
        console.error("Error sending reply:", error);
        showMessage("Error sending reply: " + error.message, "error");
    }
}

async function addOffer() { 
    const message = document.getElementById("offerMessage")?.value; 
    if (!message) { showMessage("Enter message", "error"); return; }
    const expiry = new Date(); 
    expiry.setHours(expiry.getHours() + 24); 
    await db.collection("offers").add({ message, activeUntil: expiry }); 
    showMessage("Offer published for 24 hours!", "success"); 
    document.getElementById("offerMessage").value = ""; 
    loadCurrentOffer(); 
    if (document.getElementById("customer-website").style.display === "block") loadActiveOffer(); 
}

async function loadCurrentOffer() { 
    const snapshot = await db.collection("offers").where("activeUntil", ">", new Date()).get(); 
    const container = document.getElementById("current-offer"); 
    if (container) container.innerHTML = !snapshot.empty ? `<strong>Current:</strong> ${snapshot.docs[0].data().message}` : "No active offer"; 
}

async function loadUsersAndOrders() {
    const usersSnapshot = await db.collection("users").get();
    let usersHTML = "<ul>";
    for (const userDoc of usersSnapshot.docs) { 
        const user = userDoc.data(); 
        const ordersSnapshot = await db.collection("orders").where("customerPhone", "==", userDoc.id).get(); 
        usersHTML += `<li><strong>${escapeHtml(user.name)}</strong> - ${escapeHtml(user.phone)} - Orders: ${ordersSnapshot.size}</li>`; 
    }
    usersHTML += "</ul>";
    document.getElementById("users-list").innerHTML = usersHTML;
    
    const ordersSnapshot = await db.collection("orders").orderBy("orderDate", "desc").limit(10).get();
    let ordersHTML = "<ul>";
    ordersSnapshot.forEach(doc => { 
        const order = doc.data(); 
        ordersHTML += `<li><strong>${escapeHtml(order.customerName)}</strong> - $${order.totalAmount} - ${order.orderDate?.toDate().toLocaleString() || 'Just now'}</li>`; 
    });
    ordersHTML += "</ul>";
    document.getElementById("orders-list").innerHTML = ordersHTML;
}

//  MAP FUNCTIONS 
function openMapModal() {
    const modal = document.getElementById("mapModal");
    if (modal) modal.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closeMapModal() {
    const modal = document.getElementById("mapModal");
    if (modal) modal.style.display = "none";
    document.body.style.overflow = "auto";
}

document.addEventListener("DOMContentLoaded", function() { 
    setRating(5);
    if (localStorage.getItem("spinWheelGlobal") === null) {
        localStorage.setItem("spinWheelGlobal", "true");
    }
    
    // CHECK FOR SESSION STORAGE ON PAGE LOAD
    if (sessionStorage.getItem("customerLoggedIn") === "true") {
        currentCustomerName = sessionStorage.getItem("customerName");
        currentCustomerPhone = sessionStorage.getItem("customerPhone");
        
        // Restore cart if exists
        const savedCart = sessionStorage.getItem("customerCart");
        if (savedCart && savedCart !== "[]") {
            cart = JSON.parse(savedCart);
            saveCartToLocal();
        }
        
        // Clear session storage
        sessionStorage.removeItem("customerLoggedIn");
        sessionStorage.removeItem("customerName");
        sessionStorage.removeItem("customerPhone");
        sessionStorage.removeItem("customerCart");
        
        // Hide login, show website
        document.getElementById("login-page").style.display = "none";
        document.getElementById("customer-website").style.display = "block";
        document.getElementById("welcome-message").innerHTML = '<h3><i class="fas fa-smile-wink"></i> أهلاً وسهلاً ' + escapeHtml(currentCustomerName) + '! Welcome to Brew Haven at Cairo Airport ☕🇪🇬</h3>';
        
        // Load all data
        loadMenuItems(); 
        loadReviews(); 
        updateCartCount(); 
        loadActiveOffer(); 
        loadFavorites();
        showHome();
    }
});