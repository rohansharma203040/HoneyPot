import requests
import os, hashlib, json, secrets
from datetime import datetime, timedelta
from email.mime.text import MIMEText
import smtplib
from flask import Flask, request, make_response, render_template, redirect, url_for
from api import ALERT_RECEIVER_MAIL, SMTP_SENDER_EMAIL, SMTP_SENDER_PASSWORD


# -------------------------
# CONFIG
# -------------------------
WINDOW_MINUTES = 5
ATTEMPT_THRESHOLD = 3   # Allow login on 4th attempt
LOG_FILE = 'logs/honeypot_log.txt'

ALERT_RECEIVER = ALERT_RECEIVER_MAIL
SMTP_EMAIL = SMTP_SENDER_EMAIL                # Gmail sender
SMTP_PASSWORD = SMTP_SENDER_PASSWORD            # Gmail App password

if not os.path.exists("logs"):
    os.makedirs("logs")

# -------------------------
# HELPERS
# -------------------------
def send_email(subject, body, to_email):
    msg = MIMEText(body)
    msg["Subject"] = subject
    msg["From"] = SMTP_EMAIL
    msg["To"] = to_email
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.send_message(msg)
    except Exception as e:
        print("Email sending failed:", e)

def get_location(ip):
    try:
        res = requests.get(f"http://ip-api.com/json/{ip}").json()
        if res.get("status") == "success":
            return {
                "country": res.get("country", "Unknown"),
                "regionName": res.get("regionName", "Unknown"),
                "city": res.get("city", "Unknown"),
                "lat": res.get("lat", 0),
                "lon": res.get("lon", 0),
            }
        else:
            return {
                "country": "Unknown",
                "regionName": "Unknown",
                "city": "Unknown",
                "lat": 0,
                "lon": 0,
            }
    except Exception as e:
        return {
            "country": "Unknown",
            "regionName": "Unknown",
            "city": "Unknown",
            "lat": 0,
            "lon": 0,
        }


def client_ip():
    xff = request.headers.get("X-Forwarded-For", "")
    if xff:
        return xff.split(",")[0].strip()
    return request.remote_addr or "0.0.0.0"

def fingerprint_from_request(req):
    ip = client_ip()
    ua = req.headers.get("User-Agent", "")
    sticky = req.cookies.get("hp_sticky") or hashlib.sha256(os.urandom(32)).hexdigest()
    raw = f"{ip}|{ua}|{sticky}"
    fp = hashlib.sha256(raw.encode()).hexdigest()
    return fp, sticky, ip, ua

def log_action(ip, username, password, action, details=""):
    timestamp = datetime.utcnow().isoformat()
    loc = get_location(ip)
    log_line = (
        f"{timestamp},{ip},{username},{password},{action},{details},"
        f"{loc['country']},{loc['regionName']},{loc['city']},{loc['lat']},{loc['lon']}\n"
    )
    with open(LOG_FILE, "a") as f:
        f.write(log_line)

    # Email alert
    send_email(
        f"Honeypot Alert: {action}",
        f"""Time: {timestamp}
    IP: {ip}
    Username: {username}
    Password: {password}
    Action: {action}
    Details: {details}
    Location: {loc['city']}, {loc['regionName']}, {loc['country']}
    Lat/Lon: {loc['lat']}, {loc['lon']}""",
        ALERT_RECEIVER,
    )

def attempts_in_window(fp):
    """Count recent attempts from logs.txt"""
    window_start = datetime.utcnow() - timedelta(minutes=WINDOW_MINUTES)
    count = 0
    if not os.path.exists(LOG_FILE):
        return 0
    with open(LOG_FILE) as f:
        for line in f:
            try:
                timestamp_str, _, _, _, action, _ = line.strip().split(",", 5)
                ts = datetime.fromisoformat(timestamp_str)
                if ts >= window_start and action == "login_attempt" and fp in line:
                    count += 1
            except:
                continue
    return count


# -------------------------
# APP
# -------------------------
app = Flask(__name__)

@app.route("/")
def index():
    return redirect(url_for("login_page"))

@app.route("/login", methods=["GET"])
def login_page():
    fp, sticky, ip, ua = fingerprint_from_request(request)
    resp = make_response(render_template("login.html"))
    if "hp_sticky" not in request.cookies:
        resp.set_cookie("hp_sticky", sticky, max_age=60*60*24*365)
    return resp

@app.route("/login", methods=["POST"])
def login_submit():
    fp, sticky, ip, ua = fingerprint_from_request(request)
    username = request.form.get("username", "")
    password = request.form.get("password", "")

    # Log every attempt
    log_action(ip, username, password, "login_attempt", f"fp={fp}")

    count = attempts_in_window(fp)

    if count <= ATTEMPT_THRESHOLD:
        # Block first 3 attempts
        resp = make_response(render_template("login.html", error="Invalid username or password"))
        if "hp_sticky" not in request.cookies:
            resp.set_cookie("hp_sticky", sticky, max_age=60*60*24*365)
        return resp

    # 4th attempt -> allow login
    resp = make_response(redirect(url_for("shop_page")))
    if "hp_sticky" not in request.cookies:
        resp.set_cookie("hp_sticky", sticky, max_age=60*60*24*365)
    return resp

@app.route("/shop")
def shop_page():
    return render_template("shop.html")

@app.route("/payment", methods=["GET", "POST"])
def payment_page():
    fp, sticky, ip, ua = fingerprint_from_request(request)
    if request.method == "GET":
        return render_template("payment.html")
    # Fake logging of card info
    log_action(ip, request.form.get("card_name",""), request.form.get("card_number",""), "payment", f"fp={fp}")
    return render_template("shop.html", success="Order processed. Thank you!")

@app.route("/admin")
def admin_page():
    logs = []
    if os.path.exists(LOG_FILE):
        with open(LOG_FILE, "r") as f:
            for line in f:
                parts = line.strip().split(",")
                if len(parts) >= 10:
                    timestamp, ip, username, password, action, details, country, region, city, lat, lon = parts
                    logs.append({
                        "timestamp": timestamp,
                        "ip": ip,
                        "username": username,
                        "password": password,
                        "action": action,
                        "details": details,
                        "country": country,
                        "region": region,
                        "city": city,
                        "lat": float(lat),
                        "lon": float(lon)
                    })
    return render_template("admin.html", logs=logs)


# -------------------------
# RUN
# -------------------------
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
