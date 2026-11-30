"""StoreManagement Portable - Runner
این فایل توسط start.bat اجرا می‌شود و سرور FastAPI را روی پورت 8000 بالا می‌آورد.
اگر پورت 8000 درگیر باشد، پردازس قبلی StoreManagement را به‌صورت خودکار می‌بندد
و در غیر این صورت به پورت جایگزین (8001) سوییچ می‌کند.
"""
import sys
import os
import time
import socket
import subprocess
import webbrowser
import threading

# مسیر backend را به sys.path اضافه کن تا importها کار کنند
HERE = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(HERE, "app", "backend")
sys.path.insert(0, BACKEND)
os.chdir(BACKEND)

DEFAULT_PORT = 8000
HOST = "0.0.0.0"  # دسترسی از شبکه محلی؛ روی خود سرور از localhost استفاده کنید
VERSION = "v3.7"


def is_port_in_use(port):
    """بررسی می‌کند آیا پورت در حال استفاده است یا خیر."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    try:
        sock.bind((HOST, port))
        sock.close()
        return False
    except OSError:
        return True


def find_pid_on_port(port):
    """PID پردازشی که روی پورت در حال گوش دادن است را برمی‌گرداند.
    در ویندوز از netstat و در لینوکس از ss/lsof استفاده می‌کند.
    """
    if sys.platform == "win32":
        try:
            out = subprocess.check_output(
                ["netstat", "-aon"], stderr=subprocess.DEVNULL, text=True
            )
            for line in out.splitlines():
                parts = line.split()
                # فرمت: Proto LocalAddr ForeignAddr State PID
                if len(parts) >= 5 and f":{port}" in parts[1] and parts[3] == "LISTENING":
                    try:
                        return int(parts[4])
                    except ValueError:
                        continue
        except Exception:
            return None
    else:
        for cmd in (["ss", "-ltnp"], ["lsof", "-i", f":{port}"]):
            try:
                out = subprocess.check_output(cmd, stderr=subprocess.DEVNULL, text=True)
                for line in out.splitlines():
                    if f":{port}" in line:
                        # استخراج PID از خروجی
                        for tok in line.split():
                            if tok.isdigit():
                                return int(tok)
            except Exception:
                continue
    return None


def get_process_info(pid):
    """نام و خط فرمان پردازش را برمی‌گرداند تا تشخیص دهیم StoreManagement است یا چیز دیگر."""
    if sys.platform == "win32":
        try:
            out = subprocess.check_output(
                ["wmic", "process", "where", f"ProcessId={pid}", "get", "Name,CommandLine"],
                stderr=subprocess.DEVNULL, text=True
            )
            return out.lower()
        except Exception:
            return ""
    else:
        try:
            out = subprocess.check_output(
                ["ps", "-p", str(pid), "-o", "comm,args"], stderr=subprocess.DEVNULL, text=True
            )
            return out.lower()
        except Exception:
            return ""


def kill_pid(pid):
    """یک پردازش را با force می‌بندد."""
    try:
        if sys.platform == "win32":
            subprocess.run(["taskkill", "/F", "/PID", str(pid)],
                           capture_output=True, timeout=5)
        else:
            subprocess.run(["kill", "-9", str(pid)], capture_output=True, timeout=5)
        return True
    except Exception:
        return False


def acquire_port(preferred):
    """پورت ترجیحی را بررسی می‌کند؛ اگر درگیر بود و پردازش StoreManagement بود،
    آن را می‌بندد و دوباره تلاش می‌کند. در غیر این صورت به پورت بعدی می‌رود.
    پورت نهایی را برمی‌گرداند یا None اگر هیچ‌کدام در دسترس نبود.
    """
    port = preferred
    for attempt in range(5):
        if not is_port_in_use(port):
            return port
        # پورت درگیر است — ببینیم چه پردازشی دارد
        pid = find_pid_on_port(port)
        if pid:
            info = get_process_info(pid)
            is_ours = any(k in info for k in ("python", "storemanagement", "run.py", "uvicorn"))
            if is_ours:
                print(f"[..] پردازش قبلی StoreManagement (PID: {pid}) روی پورت {port} یافت شد.")
                print(f"     در حال بستن خودکار پردازش قبلی...")
                if kill_pid(pid):
                    print(f"[OK] پردازش قبلی بسته شد.")
                    time.sleep(1.5)
                    continue  # دوباره همان پورت را امتحان کن
                else:
                    print(f"[!] بستن پردازش قبلی ناموفق بود.")
            else:
                print(f"[!] پورت {port} توسط برنامه دیگری (PID: {pid}) اشغال شده است.")
        # به پورت بعدی برو
        port = port + 1
        print(f"[..] تلاش با پورت جایگزین: {port}")
    return None


def open_browser(port):
    """مرورگر را بعد از چند ثانیه باز کن تا سرور آماده شده باشد."""
    time.sleep(2.5)
    url = f"http://localhost:{port}/"
    try:
        webbrowser.open(url)
        print(f"\n[OK] مرورگر باز شد: {url}\n")
    except Exception:
        print(f"\n[!] مرورگر باز نشد. دستی باز کنید: {url}\n")


def main():
    print("=" * 60)
    print(f"  StoreManagement {VERSION} - نسخه قابل حمل (Portable)")
    print("  FastAPI Backend + React Frontend + SQLite Database")
    print("=" * 60)
    print()

    # تخصیص پورت (با بستن خودکار پردازش قبلی یا سوییچ به پورت جایگزین)
    print(f"[..] بررسی پورت {DEFAULT_PORT}...")
    port = acquire_port(DEFAULT_PORT)
    if port is None:
        print(f"[ERROR] هیچ پورتی در دسترس نبود (8000 تا 8004 را امتحان کردیم).")
        print("        لطفاً stop.bat را اجرا کنید یا پنجره‌های قبلی را ببندید.")
        input("\nبرای خروج Enter را بزنید...")
        sys.exit(1)
    if port != DEFAULT_PORT:
        print(f"[OK] سرور روی پورت {port} اجرا خواهد شد (پورت {DEFAULT_PORT} اشغال بود).")
        print(f"     آدرس جدید را در مرورگر وارد کنید: http://localhost:{port}/")
    else:
        print(f"[OK] پورت {port} آزاد است.")
    print()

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
    print(f"  ورود یکپارچه (همه نقش‌ها): http://localhost:{port}/login")
    print(f"  صفحه فروشگاه:             http://localhost:{port}/")
    print(f"  پنل مدیریت فروشگاه:       http://localhost:{port}/admin")
    print(f"  پنل امور مالی/حسابداری:   http://localhost:{port}/finance")
    print(f"  پنل کارشناس فروش:         http://localhost:{port}/agent")
    print(f"  پنل پیک:                  http://localhost:{port}/delivery")
    print(f"  مستندات API:              http://localhost:{port}/docs")
    print("-" * 60)
    print()
    print("  راهنما: روی دکمه «ورود به سامانه» در بالای صفحه کلیک کنید")
    print("          و نقش خود را (مشتری/فروشنده/حسابدار/مالی/مدیر) انتخاب کنید.")
    print()
    print("  برای توقف سرور: Ctrl+C را بزنید یا stop.bat را اجرا کنید")
    print()

    # باز کردن مرورگر در یک thread جدا
    threading.Thread(target=open_browser, args=(port,), daemon=True).start()

    # اجرای سرور
    try:
        uvicorn.run(app, host=HOST, port=port, log_level="info")
    except KeyboardInterrupt:
        print("\n\n[OK] سرور توسط کاربر متوقف شد. خدانگهدار!")
    except Exception as e:
        print(f"\n[ERROR] خطا در اجرای سرور: {e}")
        import traceback
        traceback.print_exc()
        input("\nبرای خروج Enter را بزنید...")


if __name__ == "__main__":
    main()
