
from datetime import date, datetime


def check_expiry(expiry_date):
    """
    Check the expiry status of a food product.
    """

    # Convert string date into a date object if necessary
    if isinstance(expiry_date, str):
        expiry_date = date.fromisoformat(expiry_date)

    elif isinstance(expiry_date, datetime):
        expiry_date = expiry_date.date()

    # Calculate remaining days
    today = date.today()
    remaining_days = (expiry_date - today).days

    # Identify expiry status
    if remaining_days < 0:
        status = "Expired"

    elif remaining_days <= 7:
        status = "Expiring Soon"

    else:
        status = "Fresh"

    return status, remaining_days


def get_dashboard_counts(products):
    """
    Calculate total, expired, expiring soon and fresh products.
    """

    total = len(products)
    expired = 0
    expiring_soon = 0
    fresh = 0

    for product in products:
        expiry_date = product[5]

        status, remaining_days = check_expiry(expiry_date)

        if status == "Expired":
            expired += 1

        elif status == "Expiring Soon":
            expiring_soon += 1

        else:
            fresh += 1

    return {
        "total": total,
        "expired": expired,
        "expiring_soon": expiring_soon,
        "fresh": fresh
    }
