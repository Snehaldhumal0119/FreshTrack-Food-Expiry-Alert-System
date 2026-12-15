
import json
import re
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

from database import get_connection
from expiry_checker import check_expiry, get_dashboard_counts


# Project folders
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

HOST = "127.0.0.1"
PORT = 8000


class FoodExpiryHandler(SimpleHTTPRequestHandler):

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(FRONTEND_DIR), **kwargs)

    # Send JSON response
    def send_json(self, data, status=200):
        response = json.dumps(data, default=str).encode("utf-8")

        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(response)))
        self.end_headers()
        self.wfile.write(response)

    # Read JSON request body
    def read_json(self):
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length)

        if not body:
            return {}

        return json.loads(body.decode("utf-8"))

    # GET: Display all food products
    def do_GET(self):
        parsed_url = urlparse(self.path)

        if parsed_url.path == "/api/foods":
            search = parse_qs(parsed_url.query).get("search", [""])[0]

            connection = get_connection()

            if connection is None:
                self.send_json(
                    {"error": "Database connection failed"},
                    500
                )
                return

            try:
                cursor = connection.cursor()

                if search:
                    query = """
                        SELECT * FROM food_products
                        WHERE product_name LIKE %s
                        OR category LIKE %s
                        ORDER BY expiry_date ASC
                    """
                    keyword = f"%{search}%"
                    cursor.execute(query, (keyword, keyword))
                else:
                    cursor.execute(
                        "SELECT * FROM food_products ORDER BY expiry_date ASC"
                    )

                products = cursor.fetchall()

                counts = get_dashboard_counts(products)

                foods = []

                for product in products:
                    status, remaining_days = check_expiry(product[5])

                    foods.append({
                        "product_id": product[0],
                        "product_name": product[1],
                        "category": product[2],
                        "quantity": product[3],
                        "purchase_date": product[4],
                        "expiry_date": product[5],
                        "created_at": product[6],
                        "status": status,
                        "remaining_days": remaining_days
                    })

                self.send_json({
                    "foods": foods,
                    "counts": counts
                })

            except Exception as e:
                self.send_json({"error": str(e)}, 500)

            finally:
                if connection.is_connected():
                    cursor.close()
                    connection.close()

        else:
            super().do_GET()

    # POST: Add a new food product
    def do_POST(self):
        if urlparse(self.path).path != "/api/foods":
            self.send_json({"error": "Endpoint not found"}, 404)
            return

        try:
            data = self.read_json()

            product_name = data.get("product_name")
            category = data.get("category", "")
            quantity = int(data.get("quantity", 0))
            purchase_date = data.get("purchase_date") or None
            expiry_date = data.get("expiry_date")

            if not product_name or not product_name.strip():
                self.send_json(
                    {"error": "Product name is required"},
                    400
                )
                return

            if quantity <= 0:
                self.send_json(
                    {"error": "Quantity must be greater than zero"},
                    400
                )
                return

            if not expiry_date:
                self.send_json(
                    {"error": "Expiry date is required"},
                    400
                )
                return

            # Validate date formats
            from datetime import date

            date.fromisoformat(expiry_date)

            if purchase_date:
                date.fromisoformat(purchase_date)

            connection = get_connection()

            if connection is None:
                self.send_json(
                    {"error": "Database connection failed"},
                    500
                )
                return

            try:
                cursor = connection.cursor()

                query = """
                    INSERT INTO food_products
                    (product_name, category, quantity, purchase_date, expiry_date)
                    VALUES (%s, %s, %s, %s, %s)
                """

                cursor.execute(
                    query,
                    (
                        product_name.strip(),
                        category,
                        quantity,
                        purchase_date,
                        expiry_date
                    )
                )

                connection.commit()

                self.send_json({
                    "message": "Food product added successfully",
                    "product_id": cursor.lastrowid
                }, 201)

            finally:
                connection.close()

        except (ValueError, TypeError, json.JSONDecodeError) as e:
            self.send_json({"error": f"Invalid input: {e}"}, 400)

        except Exception as e:
            self.send_json({"error": str(e)}, 500)

    # PUT: Update an existing food product
    def do_PUT(self):
        match = re.fullmatch(r"/api/foods/(\d+)", urlparse(self.path).path)

        if not match:
            self.send_json({"error": "Invalid product URL"}, 404)
            return

        product_id = int(match.group(1))

        try:
            data = self.read_json()

            allowed_fields = {
                "product_name",
                "category",
                "quantity",
                "purchase_date",
                "expiry_date"
            }

            updates = {
                key: value
                for key, value in data.items()
                if key in allowed_fields
            }

            if not updates:
                self.send_json(
                    {"error": "No valid fields provided for update"},
                    400
                )
                return

            if "quantity" in updates:
                updates["quantity"] = int(updates["quantity"])

                if updates["quantity"] <= 0:
                    self.send_json(
                        {"error": "Quantity must be greater than zero"},
                        400
                    )
                    return

            if "expiry_date" in updates and updates["expiry_date"]:
                from datetime import date
                date.fromisoformat(updates["expiry_date"])

            if "purchase_date" in updates and updates["purchase_date"]:
                from datetime import date
                date.fromisoformat(updates["purchase_date"])

            if "product_name" in updates:
                if not str(updates["product_name"]).strip():
                    self.send_json(
                        {"error": "Product name cannot be empty"},
                        400
                    )
                    return

            connection = get_connection()

            if connection is None:
                self.send_json(
                    {"error": "Database connection failed"},
                    500
                )
                return

            try:
                cursor = connection.cursor()

                set_clause = ", ".join(
                    f"{field} = %s" for field in updates
                )

                query = f"""
                    UPDATE food_products
                    SET {set_clause}
                    WHERE product_id = %s
                """

                values = list(updates.values()) + [product_id]

                cursor.execute(query, values)
                connection.commit()

                if cursor.rowcount == 0:
                    cursor.execute(
                        "SELECT product_id FROM food_products WHERE product_id = %s",
                        (product_id,)
                    )

                    if cursor.fetchone() is None:
                        self.send_json(
                            {"error": "Product not found"},
                            404
                        )
                        return

                self.send_json({
                    "message": "Food product updated successfully"
                })

            finally:
                connection.close()

        except (ValueError, TypeError, json.JSONDecodeError) as e:
            self.send_json({"error": f"Invalid input: {e}"}, 400)

        except Exception as e:
            self.send_json({"error": str(e)}, 500)

    # DELETE: Delete a food product
    def do_DELETE(self):
        match = re.fullmatch(r"/api/foods/(\d+)", urlparse(self.path).path)

        if not match:
            self.send_json({"error": "Invalid product URL"}, 404)
            return

        product_id = int(match.group(1))

        connection = get_connection()

        if connection is None:
            self.send_json(
                {"error": "Database connection failed"},
                500
            )
            return

        try:
            cursor = connection.cursor()

            cursor.execute(
                "DELETE FROM food_products WHERE product_id = %s",
                (product_id,)
            )

            connection.commit()

            if cursor.rowcount == 0:
                self.send_json(
                    {"error": "Product not found"},
                    404
                )
                return

            self.send_json({
                "message": "Food product deleted successfully"
            })

        except Exception as e:
            self.send_json({"error": str(e)}, 500)

        finally:
            connection.close()


# Start the server
if __name__ == "__main__":
    server = ThreadingHTTPServer((HOST, PORT), FoodExpiryHandler)

    print("Food Expiry Alert System backend is running!")
    print(f"Website: http://{HOST}:{PORT}")
    print(f"API: http://{HOST}:{PORT}/api/foods")
    print("Press CTRL+C to stop the server.")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
    finally:
        server.server_close()
