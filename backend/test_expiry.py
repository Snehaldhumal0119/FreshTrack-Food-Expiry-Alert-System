
from database import get_connection
from expiry_checker import check_expiry, get_dashboard_counts


# Connect to MySQL
connection = get_connection()

if connection:

    cursor = connection.cursor()

    # Retrieve all food products
    cursor.execute("SELECT * FROM food_products")

    products = cursor.fetchall()

    print("\n========== FOOD EXPIRY REPORT ==========\n")

    # Display each product's expiry status
    for product in products:

        product_id = product[0]
        product_name = product[1]
        expiry_date = product[5]

        status, remaining_days = check_expiry(expiry_date)

        print("Product ID:", product_id)
        print("Product Name:", product_name)
        print("Expiry Date:", expiry_date)
        print("Status:", status)
        print("Remaining Days:", remaining_days)
        print("---------------------------------------")

    # Display dashboard counts
    counts = get_dashboard_counts(products)

    print("\n========== DASHBOARD SUMMARY ==========")
    print("Total Products:", counts["total"])
    print("Expired Products:", counts["expired"])
    print("Expiring Soon:", counts["expiring_soon"])
    print("Fresh Products:", counts["fresh"])

    cursor.close()
    connection.close()

else:
    print("Database Connection Failed!")
