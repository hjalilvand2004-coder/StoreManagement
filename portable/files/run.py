"""StoreManagement Portable - Runner
این فایل توسط start.bat اجرا می‌شود و سرور FastAPI را روی پورت 8000 بالا می‌آورد.
"""
import sys
import os
import time
import webbrowser
import threading

# مسیر backend را به sys.path اضافه کن تا importها کار کنند
HERE = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(HERE, "app", "backend")
sys.path.insert(0, BACKEND)
os.chdir(BACKEND)

PORT = 8000
HOST = "0.0.0.0"  # دسترسی از شبکه محلی؛ روی خود سرور از localhost استفاده کنید


def open_browser():
    """مرورگر را بعد از چند ثانیه باز کن تا سرور آماده شده باشد."""
    time.sleep(2.5)
    url = f"http://localhost:{PORT}/"
    try:
        webbrowser.open(url)
        print(f"\n[OK] مرورگر باز شد: {url}\n")
    except Exception:
        print(f"\n[!] مرورگر باز نشد. دستی باز کنید: {url}\n")


def main():
    print("=" * 60)
    print("  StoreManagement v3.2 - نسخه قابل حمل (Portable)")
    print("  FastAPI Backend + React Frontend + SQLite Database")
    print("=" * 60)
    print()

    # بررسی دسترسی بودن پورت
    import socket
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind((HOST, PORT))
        sock.close()
    except OSError:
        print(f"[ERROR] پورت {PORT} در حال استفاده است.")
        print("        ممکن است نسخه دیگری از برنامه در حال اجرا باشد.")
        print("        ابتدا stop.bat را اجرا کنید یا پنجره قبلی را ببندید.")
        input("\nبرای خروج Enter را بزنید...")
        sys.exit(1)

    # بررسی وجود دیتابیس
    db_path = os.path.join(BACKEND, "store.db")
    if os.path.exists(db_path):
        print(f"[OK] بانک اطلاعاتی یافت شد: store.db")
    else:
        print("[!] بانک اطلاعاتی یافت نشد - در حال ساخت...")

    # import اپلیکیشن
    print("[..] بارگذاری ماژول‌های پایتون...")
    try:
        import uvicorn
        from main import app
        print("[OK] ماژول‌ها با موفقیت بارگذاری شدند")
    except Exception as e:
        print(f"[ERROR] خطا در بارگذاری ماژول‌ها: {e}")
        import traceback
        traceback.print_exc()
        input("\nبرای خروج Enter را بزنید...")
        sys.exit(1)

    print()
    print("-" * 60)
    print(f"  نشانی فروشگاه:        http://localhost:{PORT}/")
    print(f"  پنل مدیریت فروشگاه:   http://localhost:{PORT}/admin")
    print(f"  پنل امور مالی/حسابداری:http://localhost:{PORT}/admin/finance")
    print(f"  پنل کارشناس فروش:     http://localhost:{PORT}/agent")
    print(f"  پنل پیک:              http://localhost:{PORT}/delivery")
    print(f"  مستندات API:          http://localhost:{PORT}/docs")
    print("-" * 60)
    print()
    print("  برای توقف سرور: Ctrl+C را بزنید یا stop.bat را اجرا کنید")
    print()

    # باز کردن مرورگر در یک thread جدا
    threading.Thread(target=open_browser, daemon=True).start()

    # اجرای سرور
    try:
        uvicorn.run(app, host=HOST, port=PORT, log_level="info")
    except KeyboardInterrupt:
        print("\n\n[OK] سرور توسط کاربر متوقف شد. خدانگهدار!")
    except Exception as e:
        print(f"\n[ERROR] خطا در اجرای سرور: {e}")
        import traceback
        traceback.print_exc()
        input("\nبرای خروج Enter را بزنید...")


if __name__ == "__main__":
    main()
