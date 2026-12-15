
from database import get_connection


connection = get_connection()

if connection:
    print("MySQL Database Connected Successfully!")

    cursor = connection.cursor()

    cursor.execute("SELECT * FROM food_products")

    records = cursor.fetchall()

    print("\nFood Products:")

    for record in records:
        print(record)

    cursor.close()
    connection.close()

else:
    print("Database Connection Failed!")
