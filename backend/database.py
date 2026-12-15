
import mysql.connector
from mysql.connector import Error


def get_connection():
    try:
        connection = mysql.connector.connect(
            host="localhost",
            user="root",
            password="Snehal@2001",
            database="food_expiry_db"
        )

        return connection

    except Error as e:
        print("Database connection error:", e)
        return None
