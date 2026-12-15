
const API_URL = "/api/foods";

let allFoods = [];

// ======================================
// CATEGORY ICONS
// ======================================

function getCategoryIcon(category) {
    const icons = {
        Dairy: "🥛",
        Fruits: "🍎",
        Vegetables: "🥦",
        Bakery: "🍞",
        Beverages: "🧃",
        Grains: "🌾",
        Meat: "🥩",
        Snacks: "🍿",
        "Frozen Food": "🧊",
        Other: "🍱"
    };

    return icons[category] || "🍱";
}


// ======================================
// ESCAPE DATABASE VALUES
// ======================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// ======================================
// DATE FORMATTING
// ======================================

function formatDate(dateValue) {
    if (!dateValue) return "-";

    const parts = String(dateValue).slice(0, 10).split("-");

    if (parts.length !== 3 || parts.some(part => !part)) {
        return "-";
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    const date = new Date(year, month - 1, day);

    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month - 1 ||
        date.getDate() !== day
    ) {
        return "-";
    }

    return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


// ======================================
// CALCULATE REMAINING DAYS
// ======================================

function getRemainingDays(expiryDate) {
    if (!expiryDate) return 0;

    const parts = String(expiryDate).slice(0, 10).split("-");

    if (parts.length !== 3 || parts.some(part => !part)) {
        return 0;
    }

    const expiry = Date.UTC(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2])
    );

    const today = new Date();

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    return Math.round((expiry - todayUTC) / 86400000);
}


// ======================================
// PRODUCT STATUS
// ======================================

function getFoodStatus(food) {
    const days = Number(
        food.remaining_days ?? getRemainingDays(food.expiry_date)
    );

    if (days < 0) return "Expired";
    if (days <= 7) return "Expiring Soon";

    return "Fresh";
}


function getStatusClass(status) {
    if (status === "Expired") return "status-expired";

    if (status === "Expiring Soon") return "status-soon";

    return "status-fresh";
}


function getDaysLabel(food) {
    const days = Number(
        food.remaining_days ?? getRemainingDays(food.expiry_date)
    );

    if (days < 0) {
        return `${Math.abs(days)} days overdue`;
    }

    if (days === 0) {
        return "Expires today";
    }

    return `${days} days left`;
}


// ======================================
// TOAST NOTIFICATIONS
// ======================================

function showToast(message, type = "success") {
    const toast = document.getElementById("toast");

    if (!toast) return;

    toast.textContent = message;

    toast.className =
        type === "error"
            ? "toast show error"
            : "toast show";

    setTimeout(() => {
        toast.className = "toast";
    }, 3000);
}


// ======================================
// LOAD PRODUCTS FROM PYTHON BACKEND
// ======================================

async function loadFoods() {
    const tableBody = document.getElementById("food-table-body");

    try {
        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="empty-message">
                        Loading products...
                    </td>
                </tr>
            `;
        }

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to fetch products");
        }

        const data = await response.json();

        allFoods = Array.isArray(data.foods)
            ? data.foods
            : [];

        updateDashboard();

        displayWeeklyExpiry(allFoods);

        filterFoods();

    } catch (error) {
        console.error("Loading error:", error);

        if (tableBody) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="empty-message">
                        Unable to load products.
                        Please check your Python backend.
                    </td>
                </tr>
            `;
        }

        const weeklyList =
            document.getElementById("weekly-expiry-list");

        if (weeklyList) {
            weeklyList.innerHTML = `
                <p class="empty-message">
                    Unable to load expiry information.
                </p>
            `;
        }

        showToast("Unable to load products", "error");
    }
}


// ======================================
// UPDATE DASHBOARD STATISTICS
// ======================================

function updateDashboard() {
    const counts = {
        total: allFoods.length,
        fresh: 0,
        soon: 0,
        expired: 0
    };

    allFoods.forEach(food => {
        const status = getFoodStatus(food);

        if (status === "Expired") {
            counts.expired++;
        } else if (status === "Expiring Soon") {
            counts.soon++;
        } else {
            counts.fresh++;
        }
    });

    document.getElementById("total-count").textContent =
        counts.total;

    document.getElementById("fresh-count").textContent =
        counts.fresh;

    document.getElementById("soon-count").textContent =
        counts.soon;

    document.getElementById("expired-count").textContent =
        counts.expired;

    const productTotal =
        document.getElementById("product-total");

    if (productTotal) {
        productTotal.textContent =
            `${counts.total} Products`;
    }
}


// ======================================
// WEEKLY EXPIRY ALERT
// Products expiring within 7 days
// ======================================

function displayWeeklyExpiry(foods) {
    const weeklyList =
        document.getElementById("weekly-expiry-list");

    const weeklyCount =
        document.getElementById("weekly-expiry-count");

    if (!weeklyList || !weeklyCount) return;

    const expiringFoods = foods
        .filter(food => {
            const days = Number(
                food.remaining_days ??
                getRemainingDays(food.expiry_date)
            );

            return days >= 0 && days <= 7;
        })
        .sort((a, b) => {
            const daysA = Number(
                a.remaining_days ??
                getRemainingDays(a.expiry_date)
            );

            const daysB = Number(
                b.remaining_days ??
                getRemainingDays(b.expiry_date)
            );

            return daysA - daysB;
        });

    weeklyCount.textContent =
        `${expiringFoods.length} Products`;

    if (expiringFoods.length === 0) {
        weeklyList.innerHTML = `
            <p class="no-expiry">
                🎉 No products are expiring this week!
            </p>
        `;

        return;
    }

    weeklyList.innerHTML = expiringFoods.map(food => `
        <div class="weekly-expiry-item">

            <div class="weekly-food-icon">
                ${getCategoryIcon(food.category)}
            </div>

            <div class="weekly-food-details">
                <h3>${escapeHTML(food.product_name)}</h3>

                <p>
                    Expiry: ${formatDate(food.expiry_date)}
                </p>
            </div>

            <span class="days-left">
                ${getDaysLabel(food)}
            </span>

        </div>
    `).join("");
}


// ======================================
// DISPLAY INVENTORY TABLE
// Supports both 8-column and 9-column
// inventory tables.
// ======================================

function displayFoods(foods) {
    const tableBody =
        document.getElementById("food-table-body");

    if (!tableBody) return;

    const table = tableBody.closest("table");

    const headerCount = table
        ? table.querySelectorAll("thead th").length
        : 0;

    const showPurchaseDate = headerCount >= 9;
    const columnCount = showPurchaseDate ? 9 : 8;

    if (foods.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="${columnCount}" class="empty-message">
                    No matching products found.
                </td>
            </tr>
        `;

        return;
    }

    tableBody.innerHTML = foods.map((food, index) => {
        const status = getFoodStatus(food);
        const statusClass = getStatusClass(status);

        return `
            <tr>
                <td>${index + 1}</td>

                <td class="product-name">
                    <span class="category-icon">
                        ${getCategoryIcon(food.category)}
                    </span>

                    ${escapeHTML(food.product_name)}
                </td>

                <td>
                    ${escapeHTML(food.category || "Other")}
                </td>

                <td>
                    ${escapeHTML(food.quantity)}
                </td>

                ${showPurchaseDate ? `
                    <td>
                        ${formatDate(food.purchase_date)}
                    </td>
                ` : ""}

                <td>
                    ${formatDate(food.expiry_date)}
                </td>

                <td>
                    ${getDaysLabel(food)}
                </td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${escapeHTML(status)}
                    </span>
                </td>

                <td>
                    <div class="action-buttons">

                        <button
                            class="edit-btn"
                            onclick="editFood(${Number(food.product_id)})">
                            Edit
                        </button>

                        <button
                            class="delete-btn"
                            onclick="deleteFood(${Number(food.product_id)})">
                            Delete
                        </button>

                    </div>
                </td>
            </tr>
        `;
    }).join("");
}


// ======================================
// SEARCH AND FILTER PRODUCTS
// ======================================

function filterFoods() {
    const searchInput =
        document.getElementById("search-input");

    const categoryFilter =
        document.getElementById("category-filter");

    const statusFilter =
        document.getElementById("status-filter");

    const searchValue = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const categoryValue = categoryFilter
        ? categoryFilter.value
        : "";

    const statusValue = statusFilter
        ? statusFilter.value
        : "";

    const filteredFoods = allFoods.filter(food => {

        const matchesSearch =
            String(food.product_name || "")
                .toLowerCase()
                .includes(searchValue);

        const matchesCategory =
            !categoryValue ||
            food.category === categoryValue;

        const matchesStatus =
            !statusValue ||
            getFoodStatus(food) === statusValue;

        return (
            matchesSearch &&
            matchesCategory &&
            matchesStatus
        );
    });

    displayFoods(filteredFoods);

    const productTotal =
        document.getElementById("product-total");

    if (productTotal) {
        productTotal.textContent =
            `${filteredFoods.length} Products displayed`;
    }
}


// ======================================
// ADD OR UPDATE FOOD PRODUCT
// ======================================

function setupFoodForm() {
    const foodForm =
        document.getElementById("food-form");

    if (!foodForm) return;

    foodForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        const productId =
            document.getElementById("product-id").value;

        const productName =
            document.getElementById("product-name").value.trim();

        const category =
            document.getElementById("category").value;

        const quantity =
            Number(document.getElementById("quantity").value);

        const purchaseDate =
            document.getElementById("purchase-date").value || null;

        const expiryDate =
            document.getElementById("expiry-date").value;

        if (!productName || !quantity || quantity < 1 || !expiryDate) {
            showToast(
                "Please enter all required product details",
                "error"
            );

            return;
        }

        if (purchaseDate && expiryDate < purchaseDate) {
            showToast(
                "Expiry date cannot be before purchase date",
                "error"
            );

            return;
        }

        const productData = {
            product_name: productName,
            category: category || "Other",
            quantity: quantity,
            purchase_date: purchaseDate,
            expiry_date: expiryDate
        };

        const submitButton =
            document.getElementById("submit-btn");

        if (submitButton) {
            submitButton.disabled = true;
        }

        const url = productId
            ? `${API_URL}/${productId}`
            : API_URL;

        const method = productId ? "PUT" : "POST";

        try {
            const response = await fetch(url, {
                method: method,

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(productData)
            });

            let result = {};

            try {
                result = await response.json();
            } catch (_) {
                result = {};
            }

            if (!response.ok) {
                throw new Error(
                    result.error ||
                    result.detail ||
                    "Unable to save product"
                );
            }

            showToast(
                productId
                    ? "Product updated successfully!"
                    : "Product added successfully!"
            );

            resetForm();

            await loadFoods();

        } catch (error) {
            console.error("Save error:", error);

            showToast(
                error.message || "Unable to save product",
                "error"
            );

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
            }
        }
    });
}


// ======================================
// EDIT FOOD PRODUCT
// ======================================

function editFood(id) {
    const food = allFoods.find(
        item => Number(item.product_id) === Number(id)
    );

    if (!food) {
        showToast("Product not found", "error");
        return;
    }

    document.getElementById("product-id").value =
        food.product_id;

    document.getElementById("product-name").value =
        food.product_name;

    document.getElementById("category").value =
        food.category || "";

    document.getElementById("quantity").value =
        food.quantity;

    document.getElementById("purchase-date").value =
        food.purchase_date
            ? String(food.purchase_date).slice(0, 10)
            : "";

    document.getElementById("expiry-date").value =
        String(food.expiry_date).slice(0, 10);

    const formHeading =
        document.getElementById("form-heading");

    if (formHeading) {
        formHeading.textContent =
            "✏️ Update Food Product";
    }

    const submitButton =
        document.getElementById("submit-btn");

    if (submitButton) {
        submitButton.textContent = "Update Product";
    }

    document.getElementById("add-product").scrollIntoView({
        behavior: "smooth"
    });

    showToast("Edit the product details and save");
}


// ======================================
// DELETE FOOD PRODUCT
// ======================================

async function deleteFood(id) {
    const confirmed = confirm(
        "Are you sure you want to delete this food product?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `${API_URL}/${id}`,
            {
                method: "DELETE"
            }
        );

        let result = {};

        try {
            result = await response.json();
        } catch (_) {
            result = {};
        }

        if (!response.ok) {
            throw new Error(
                result.error ||
                result.detail ||
                "Unable to delete product"
            );
        }

        showToast("Product deleted successfully!");

        await loadFoods();

    } catch (error) {
        console.error("Delete error:", error);

        showToast(error.message, "error");
    }
}


// ======================================
// RESET PRODUCT FORM
// ======================================

function resetForm() {
    const foodForm =
        document.getElementById("food-form");

    if (foodForm) {
        foodForm.reset();
    }

    const productId =
        document.getElementById("product-id");

    if (productId) {
        productId.value = "";
    }

    const formHeading =
        document.getElementById("form-heading");

    if (formHeading) {
        formHeading.textContent = "＋ Add Food Product";
    }

    const submitButton =
        document.getElementById("submit-btn");

    if (submitButton) {
        submitButton.textContent = "＋ Add Product";
    }
}


// ======================================
// CURRENT DATE
// ======================================

function displayCurrentDate() {
    const dateElement =
        document.getElementById("current-date");

    if (!dateElement) return;

    dateElement.textContent =
        new Date().toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}


// ======================================
// SEARCH AND FILTER EVENT LISTENERS
// ======================================

function setupFilterListeners() {
    const searchInput =
        document.getElementById("search-input");

    const categoryFilter =
        document.getElementById("category-filter");

    const statusFilter =
        document.getElementById("status-filter");

    if (searchInput) {
        searchInput.addEventListener("input", filterFoods);
    }

    if (categoryFilter) {
        categoryFilter.addEventListener("change", filterFoods);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", filterFoods);
    }

    const clearButton =
        document.getElementById("clear-btn");

    if (clearButton) {
        clearButton.addEventListener("click", resetForm);
    }
}


// ======================================
// SIDEBAR NAVIGATION
// ======================================

function setupSidebarNavigation() {
    document.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", function() {

            document.querySelectorAll(".nav-link").forEach(item => {
                item.classList.remove("active");
            });

            this.classList.add("active");
        });

    });
}


// ======================================
// START APPLICATION
// ======================================

document.addEventListener("DOMContentLoaded", function() {

    setupFoodForm();

    setupFilterListeners();

    setupSidebarNavigation();

    displayCurrentDate();

    loadFoods();

});
