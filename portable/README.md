# نسخه قابل حمل (Portable) StoreManagement

این پوشه شامل ابزارهای ساخت نسخه **قابل حمل ویندوزی** سامانه است — نسخه‌ای که بدون نصب پایتون، Node.js یا هر پیش‌نیازی اجرا می‌شود.

## 📦 محتویات

```
portable/
├── build_portable.py     ← اسکریپت سازنده (Python)
├── files/                ← فایل‌های اجرایی نسخه پرتیبل
│   ├── start.bat         ← اجرای سامانه (دو بار کلیک)
│   ├── stop.bat          ← توقف سرور
│   ├── reset-database.bat← بازنشانی دیتابیس
│   ├── run.py            ← اسکریپت راه‌انداز پایتون
│   └── README.txt        ← راهنمای کاربر نهایی
└── README.md             ← این فایل
```

## 🔨 ساخت نسخه پرتیبل

اسکریپت `build_portable.py` یک نسخه پرتیبل کامل می‌سازد:

1. پایتون embeddable ویندوز 3.12 را از python.org دانلود می‌کند
2. wheelهای ویندوزی همه وابستگی‌ها را با `pip download` دانلود می‌کند
3. پایتون و wheelها را مستقیم در `site-packages` استخراج می‌کند (بدون نیاز به setup اولین‌بار)
4. کد backend + frontend/dist + store.db را کپی می‌کند
5. فایل‌های `files/` را در ریشه کپی می‌کند

### پیش‌نیازها (روی ماشین سازنده)
- Python 3.10+ با pip
- اینترنت (برای دانلود wheels)
- کد پروژه در `../StoreManagement/` با `frontend/dist` از پیش build شده

### اجرا
```bash
cd portable
python build_portable.py
```

خروجی در `portable/build_output/StoreManagement_Portable/` ساخته می‌شود.

سپس برای ساخت ZIP:
```bash
cd portable/build_output
zip -r StoreManagement_Portable_v3.2.zip StoreManagement_Portable
```

## 🚀 استفاده از نسخه پرتیبل (برای کاربر نهایی)

1. فایل ZIP را در مسیری بدون فاصله/حروف فارسی استخراج کنید
2. روی `start.bat` دو بار کلیک کنید
3. مرورگر به‌صورت خودکار به `http://localhost:8000` می‌رود
4. برای توقف: `stop.bat` یا بستن پنجره ترمینال

## 📐 ساختار نسخه ساخته‌شده

```
StoreManagement_Portable/
├── start.bat
├── stop.bat
├── reset-database.bat
├── run.py
├── README.txt
├── python/                    ← پایتون 3.12 embeddable + کتابخانه‌ها
│   ├── python.exe
│   ├── python312._pth
│   ├── sqlite3.dll
│   └── Lib/site-packages/     ← FastAPI, SQLAlchemy, Uvicorn, ...
└── app/
    ├── backend/               ← کد بک‌اند + store.db
    │   ├── main.py
    │   ├── database.py
    │   ├── store.db
    │   └── routers/
    └── frontend/
        └── dist/              ← فرانت‌اند React (پیش‌ساخته)
```

## ⚙️ مشخصات فنی
- پایتون: 3.12.7 Embeddable (Windows amd64)
- بک‌اند: FastAPI 0.115.0 + Uvicorn 0.32.0
- بانک اطلاعاتی: SQLAlchemy 2.0.54 + SQLite 3 (داخل پایتون)
- حجم نهایی: ~18 MB (فشرده)
- سیستم‌عامل هدف: Windows 10/11 (64-bit)
