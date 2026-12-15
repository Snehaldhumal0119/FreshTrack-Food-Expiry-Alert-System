

# FreshTrack – Food Expiry Alert System

## 1. Project Overview

FreshTrack is a Food Expiry Alert System developed to help users
manage food products and monitor their expiry dates.

The system helps identify fresh, expiring-soon and expired
products. It also provides weekly expiry alerts to help users
manage food inventory and reduce food wastage.

## 2. Technologies Used

- Frontend: HTML, CSS, JavaScript
- Backend: Core Python
- Database: MySQL
- API: Python HTTP Server and REST API endpoints
- Database Connectivity: MySQL Connector for Python

## 3. Main Features

- Add new food products.
- View all food products.
- Update existing product details.
- Delete food products.
- Search products by name.
- Filter products by category.
- Filter products by expiry status.
- Display fresh products.
- Identify expired products.
- Identify products expiring within seven days.
- Dashboard with product statistics.
- Category-wise food icons.
- Purchase date and expiry date management.

## 4. Project Screenshots
### Add Food Product

![Add Product](screenshots\Add Food Product.png)

### Dashboard

![Dashboard](screenshots\Dashboard.png)

### Expiry Alerts

![Expiry Alerts](screenshots\Expiry Alerts.png)

### Food Inventory

![Food Inventory](screenshots\Food Inventory.png)



## 5. Project Folder Structure

```text
Food_Expiry_Alert_System/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── expiry_checker.py
│   ├── test_connection.py
│   └── test_expiry.py
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
│
├── database/
│   └── food_expiry_db.sql
│
├── screenshots/
│   
│   ├── Add Food Product.png
│   ├── Dashboard.png
│   ├── Expiry Alerts.png
│   └── Food-Inventory.png
│
├── README.md
└── .gitignore
```

## 6. Database Details

Database Name: food_expiry_db

Table Name: food_products

Main fields:
- product_id
- product_name
- category
- quantity
- purchase_date
- expiry_date
- created_at

## 7. API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/foods | Get all food products |
| POST | /api/foods | Add a new product |
| PUT | /api/foods/{id} | Update a product |
| DELETE | /api/foods/{id} | Delete a product |

## 8. How to Run the Project

### Requirements

- Python
- MySQL Server
- MySQL Connector for Python
- Web Browser

### Step 1: Set up the database

Create the MySQL database using the SQL file:

database/food_expiry_db.sql

Configure your MySQL connection settings in the backend.

### Step 2: Install Python dependency

```bash
pip install mysql-connector-python
```

### Step 3: Run the backend

Open the terminal inside the backend folder:

```bash
python main.py
```

### Step 4: Open the application

Visit:

http://127.0.0.1:8000

## 9. Expected Outcome

FreshTrack provides a simple interface for managing food
inventory, tracking expiry dates and identifying products
that need attention.

## 10. Developer

Snehal Dhumal

