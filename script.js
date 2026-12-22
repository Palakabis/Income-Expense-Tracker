
/* =========================================
   1. SELECTING HTML ELEMENTS
========================================= */

const transactionForm = document.getElementById("transaction-form");

const descriptionInput = document.getElementById("description");
const amountInput = document.getElementById("amount");
const typeInput = document.getElementById("type");
const categoryInput = document.getElementById("category");
const dateInput = document.getElementById("date");

const transactionList = document.getElementById("transaction-list");
const errorMessage = document.getElementById("error-message");

const emptyMessage = document.getElementById("empty-message");

const totalIncomeElement = document.getElementById("total-income");
const totalExpensesElement = document.getElementById("total-expenses");
const balanceElement = document.getElementById("balance");

const searchInput = document.getElementById("search-input");
const filterType = document.getElementById("filter-type");
/* =========================================
   2. INITIAL SETTINGS
========================================= */

const STORAGE_KEY = "myMoneyTracker";

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR"
});


/* =========================================
   3. LOAD DATA FROM LOCAL STORAGE
========================================= */

const loadTransactions = () => {

    try {

        const savedData = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
        );

        return Array.isArray(savedData) ? savedData : [];

    } catch (error) {

        console.error("Error loading transactions:", error);

        return [];
    }
};

// Store all transactions globally
let transactions = loadTransactions();

// Store the ID of the transaction being edited
let editingTransactionId = null;


/* =========================================
   4. SAVE DATA TO LOCAL STORAGE
========================================= */

const saveTransactions = () => {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(transactions)
        );

    } catch (error) {

        console.error("Error saving transactions:", error);

        showError("Unable to save data in this browser.");
    }
};


/* =========================================
   5. FORMAT CURRENCY
========================================= */

const formatCurrency = (amount) => {

    return currencyFormatter.format(amount);

};


/* =========================================
   6. SHOW ERROR MESSAGE
========================================= */

const showError = (message = "") => {

    errorMessage.textContent = message;

};


/* =========================================
   7. CALCULATE TOTAL INCOME
========================================= */

const calculateIncome = () => {

    return transactions

        .filter(({ type }) => type === "income")

        .reduce((total, { amount }) => total + amount, 0);

};


/* =========================================
   8. CALCULATE TOTAL EXPENSES
========================================= */

const calculateExpenses = () => {

    return transactions

        .filter(({ type }) => type === "expense")

        .reduce((total, { amount }) => total + amount, 0);

};


/* =========================================
   9. UPDATE FINANCIAL SUMMARY
========================================= */

const updateSummary = () => {

    const income = calculateIncome();

    const expenses = calculateExpenses();

    const balance = income - expenses;

    totalIncomeElement.textContent = formatCurrency(income);

    totalExpensesElement.textContent = formatCurrency(expenses);

    balanceElement.textContent = formatCurrency(balance);

};


/* =========================================
   10. DISPLAY TRANSACTIONS IN TABLE
========================================= */

const displayTransactions = () => {

    transactionList.innerHTML = "";

    // Get search text and selected filter
    const searchText = searchInput.value.toLowerCase().trim();
    const selectedType = filterType.value;

    // Filter transactions
    const filteredTransactions = transactions.filter((transaction) => {

        const matchesSearch =
            transaction.description.toLowerCase().includes(searchText) ||
            transaction.category.toLowerCase().includes(searchText);

        const matchesType =
            selectedType === "all" || transaction.type === selectedType;

        return matchesSearch && matchesType;
    });

    // Check whether any transactions match
    if (filteredTransactions.length === 0) {

        emptyMessage.style.display = "block";

        if (transactions.length === 0) {
            emptyMessage.textContent = "No transactions yet.";
        } else {
            emptyMessage.textContent = "No matching transactions found.";
        }

        return;
    }

    emptyMessage.style.display = "none";

    // Display filtered transactions
    filteredTransactions.forEach((transaction) => {

        const {
            id,
            description,
            amount,
            type,
            category,
            date
        } = transaction;

        const row = document.createElement("tr");

        const formattedDate = new Date(date + "T00:00:00")
            .toLocaleDateString("en-IN");

        const sign = type === "income" ? "+" : "-";

        row.innerHTML = `
            <td class="transaction-description"></td>
            <td class="transaction-category"></td>
            <td>${formattedDate}</td>
            <td class="${type}">${type}</td>
            <td class="${type}">
                ${sign}${formatCurrency(amount)}
            </td>
            <td>
                <button type="button" class="edit-btn">Edit</button>
                <button type="button" class="delete-btn">Delete</button>
            </td>
        `;

        // Add transaction information safely
        row.querySelector(".transaction-description").textContent =
            description;

        row.querySelector(".transaction-category").textContent =
            category;

        // Store transaction ID
        row.dataset.id = id;

        // Add row to table
        transactionList.appendChild(row);

    });

};


/* =========================================
   11. UPDATE COMPLETE DASHBOARD
========================================= */

const updateDashboard = () => {

    updateSummary();

    displayTransactions();

};


/* =========================================
   12. ADD NEW TRANSACTION
========================================= */


const addTransaction = (event) => {

    event.preventDefault();

    // Get values from form
    const description = descriptionInput.value.trim();
    const amount = Number(amountInput.value);
    const type = typeInput.value;
    const category = categoryInput.value;
    const date = dateInput.value;

    // Validate fields
    if (
        !description ||
        !amountInput.value.trim() ||
        !type ||
        !category ||
        !date
    ) {
        showError("Please fill in all the fields.");
        return;
    }

    // Validate amount
    if (!Number.isFinite(amount) || amount <= 0) {
        showError("Please enter a valid amount greater than zero.");
        return;
    }

    // Check whether we are editing or adding
    if (editingTransactionId !== null) {

        // Update existing transaction
        transactions = transactions.map((transaction) => {

            if (transaction.id === editingTransactionId) {

                return {
                    ...transaction,
                    description,
                    amount,
                    type,
                    category,
                    date
                };

            }

            return transaction;

        });

    } else {

        // Create a new transaction
        const newTransaction = {
            id: crypto.randomUUID(),
            description,
            amount,
            type,
            category,
            date
        };

        transactions = [...transactions, newTransaction];

    }

    // Save updated data
    saveTransactions();

    // Refresh dashboard
    updateDashboard();
     
    // Reset editing mode
    editingTransactionId = null;

    // Reset form
    transactionForm.reset();

    // Restore original button text
    transactionForm.querySelector("button[type='submit']").textContent =
        "Add Transaction";

    // Set today's date
    dateInput.value = new Date().toLocaleDateString("en-CA");

    // Clear error message
    showError();

};


/* =========================================
   EDIT TRANSACTION
========================================= */

const editTransaction = (event) => {

    const editButton = event.target.closest(".edit-btn");

    if (!editButton) {
        return;
    }

    const transactionRow = editButton.closest("tr");

    const transactionId = transactionRow.dataset.id;

    const selectedTransaction = transactions.find(
        ({ id }) => id === transactionId
    );

    if (!selectedTransaction) {
        return;
    }

    // Store the ID of the transaction being edited
    editingTransactionId = transactionId;

    // Fill the form with existing transaction details
    descriptionInput.value = selectedTransaction.description;

    amountInput.value = selectedTransaction.amount;

    typeInput.value = selectedTransaction.type;

    categoryInput.value = selectedTransaction.category;

    dateInput.value = selectedTransaction.date;

    // Change button text
    transactionForm.querySelector("button[type='submit']").textContent =
        "Update Transaction";

    // Clear previous errors
    showError();

    // Bring the form into view
    transactionForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

};


/* =========================================
   13. DELETE TRANSACTION
========================================= */

const deleteTransaction = (event) => {

    const deleteButton = event.target.closest(".delete-btn");

    if (!deleteButton) {

        return;
    }


    const transactionItem = deleteButton.closest("tr");

    const transactionId = transactionItem.dataset.id;


    // Check whether transaction exists

    const transactionExists = transactions.find(
        ({ id }) => id === transactionId
    );

    if (!transactionExists) {

        return;
    }


    // Remove selected transaction

    transactions = transactions.filter(
        ({ id }) => id !== transactionId
    );


    // Save updated data

    saveTransactions();

    updateDashboard();

};


/* =========================================
   14. SET TODAY'S DATE
========================================= */

dateInput.value = new Date().toLocaleDateString("en-CA");


/* =========================================
   15. EVENT LISTENERS
========================================= */

// Handle form submission

transactionForm.addEventListener(
    "submit",
    addTransaction
);


// Handle delete button clicks

transactionList.addEventListener(
    "click",
    deleteTransaction
);

// Handles edit button clicks

transactionList.addEventListener(
    "click",
    editTransaction
);

searchInput.addEventListener("input", displayTransactions);

filterType.addEventListener("change", displayTransactions);

/* =========================================
   16. INITIAL DASHBOARD DISPLAY
========================================= */

updateDashboard();
