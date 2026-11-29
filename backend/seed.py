"""Seed sample data - Health & Medical products"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from datetime import datetime, timedelta
from database import (
    engine, SessionLocal, Base, User, Address, Category, Product, Review,
    Cart, Order, OrderItem, Payment, DiscountCode, WalletTransaction,
    ORDER_STATUS, hash_password,
)


def seed():
    print("Creating tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Users
        admin = User(phone="09120000001", password=hash_password("123456"),
                     name="مدیر", family="سیستم", role="admin", email="admin@healthstore.ir",
                     wallet_balance=10000000)
        c1 = User(phone="09120000002", password=hash_password("123456"),
                  name="علی", family="محمدی", role="customer", email="ali@example.com",
                  wallet_balance=500000)
        c2 = User(phone="09120000003", password=hash_password("123456"),
                  name="فاطمه", family="احمدی", role="customer", email="fateme@example.com")
        delivery = User(phone="09120000004", password=hash_password("123456"),
                       name="رضا", family="کریمی", role="delivery", email="reza@healthstore.ir")
        # Sales agent
        sales_agent_user = User(phone="09120000005", password=hash_password("123456"),
                                name="سارا", family="احمدی", role="sales_agent", email="sara@healthstore.ir")
        db.add_all([admin, c1, c2, delivery, sales_agent_user]); db.flush()

        # Sales agent profile
        from database import SalesAgent
        agent_profile = SalesAgent(
            user_id=sales_agent_user.id, agent_code="SA-001",
            commission_rate=5, target_monthly=50000000,
            region="تهران", is_active=True,
        )
        db.add(agent_profile)

        # Addresses
        db.add_all([
            Address(user_id=c1.id, title="خانه", province="تهران", city="تهران",
                    address="خیابان ولیعصر، پلاک ۱۲۳، واحد ۴", postal_code="1234567890",
                    phone="09120000002", is_default=True),
            Address(user_id=c1.id, title="محل کار", province="تهران", city="تهران",
                    address="میدان آزادی، برج پایتخت، طبقه ۵", postal_code="1357924680",
                    phone="02188012345"),
            Address(user_id=c2.id, title="خانه", province="اصفهان", city="اصفهان",
                    address="خیابان چهارباغ، کوچه گلستان، پلاک ۲۲", postal_code="8461357920",
                    phone="09120000003", is_default=True),
        ])

        # Categories
        cats_data = [
            ("مکمل‌های غذایی", "💊", "#10b981", "ویتامین‌ها، مکمل‌های ورزشی و تغذیه‌ای"),
            ("داروهای بدون نسخه", "🩹", "#3b82f6", "داروهای OTC بدون نیاز به نسخه پزشک"),
            ("تجهیزات پزشکی", "🩺", "#8b5cf6", "تجهیزات پزشکی و سنجش سلامت"),
            ("مراقبت پوست", "🧴", "#f59e0b", "محصولات مراقبت و درمان پوست"),
            ("مراقبت دهان و دندان", "🦷", "#06b6d4", "محصولات بهداشت دهان و دندان"),
            ("مادر و کودک", "👶", "#ec4899", "محصولات مادر و کودک"),
            ("آرایشی و بهداشتی", "💄", "#a855f7", "محصولات آرایشی و بهداشتی"),
            ("تغذیه و رژیم", "🥗", "#84cc16", "محصولات تغذیه سالم و رژیمی"),
        ]
        categories = []
        for name, icon, color, desc in cats_data:
            c = Category(name=name, slug=name.replace(" ", "-"), icon=icon, color=color, description=desc)
            db.add(c); categories.append(c)
        db.flush()

        # Products - Health & Medical
        products_data = [
            # مکمل‌های غذایی
            ("ویتامین C 1000mg - 60 قرص", "VIT-C1000", 0, 145000, 95000, 105000, 200, "بسته 60 عددی", "💊",
             "GNC", "GNC", "آمریکا", False, True, True, "تقویت سیستم ایمنی، 60 قرص جویدنی لیمویی"),
            ("ویتامین D3 50000 IU", "VIT-D50K", 0, 89000, 65000, 60000, 150, "قط 15 عددی", "💊",
             "Zahravi", "زهراوی", "ایران", True, True, False, "تقویت استخوان و دندان، نسخه‌ای"),
            ("امگا 3 فیش اویل 1000mg", "OMG-3-1000", 0, 195000, 145000, 130000, 100, "بسته 60 عددی", "💊",
             "Now Foods", "Now Foods", "آمریکا", False, True, False, "اسید چرب ضروری برای قلب و مغز"),
            ("قرص آهن ۳۰mg", "FE-30", 0, 45000, 32000, 30000, 300, "بسته 30 عددی", "💊",
             "Abidi", "عبدی", "ایران", True, False, False, "درمان کم‌خونی فقر آهن"),
            ("کلسیم + ویتامین D", "CAL-D", 0, 78000, 59000, 55000, 180, "بسته 30 عددی", "💊",
             "Darou Pakhsh", "دارو پخش", "ایران", False, True, True, "کلسیم برای استخوان‌های سالم"),
            ("ملتی ویتامین مردانه", "MULTI-M", 0, 235000, 189000, 165000, 80, "بسته 90 عددی", "💊",
             "Vitabiotics", "Vitabiotics", "انگلستان", False, True, False, "ویتامین کامل روزانه مردانه"),
            ("پروتئین وی ایزوله", "WPI-1KG", 0, 1850000, 1650000, 1450000, 25, "کیلوگرم", "🥤",
             "MyProtein", "MyProtein", "انگلستان", False, True, True, "پروتئین وی ایزوله خالص ۱ کیلوگرم"),

            # داروهای OTC
            ("استامینوفن 500mg - 20 قرص", "PARA-500", 1, 18000, 12000, 11000, 500, "بسته 20 عددی", "🩹",
             "Abidi", "عبدی", "ایران", False, False, False, "تسکین درد و تب"),
            ("ایبوپروفن 400mg - 10 قرص", "IBU-400", 1, 25000, 18000, 17000, 300, "بسته 10 عددی", "🩹",
             "Darou Pakhsh", "دارو پخش", "ایران", False, False, False, "ضد التهاب و مسکن"),
            ("شربت سرفه ضد حساسیت", "COUGH-SYR", 1, 58000, 42000, 38000, 120, "بottle 120ml", "🩹",
             "Shahdaru", "شهدارو", "ایران", False, True, False, "تسکین سرفه خشک"),
            ("قطره چشمی اشک مصنوعی", "EYE-DROP", 1, 35000, 25000, 22000, 200, "بطری 15ml", "👁️",
             "Sina Darou", "سینا دارو", "ایران", False, True, False, "رطوبت‌رسان چشم"),
            ("اسپری بینی نمکی", "NASAL-SPRAY", 1, 42000, 30000, 27000, 250, "اسپری 30ml", "👃",
             "Abidi", "عبدی", "ایران", False, False, False, "پاکسازی بینی، بدون نسخه"),

            # تجهیزات پزشکی
            ("دستگاه فشارسنج دیجیتال بازویی", "BP-MONITOR", 2, 2850000, 2350000, 2100000, 15, "دستگاه + مانشیت", "🩺",
             "Omron", "اومرون", "ژاپن", False, True, True, "اندازه گیری دقیق فشار خون، نمایشگر LCD بزرگ"),
            ("تب‌سنج دیجیتال پیشانی", "THERMO-IR", 2, 890000, 690000, 590000, 30, "دستگاه + کیف", "🌡️",
             "Braun", "براون", "آلمان", False, True, True, "اندازه گیری بدون تماس، دقیق و سریع"),
            ("دستگاه قندسنج خانگی", "GLUCO-METER", 2, 1250000, 950000, 850000, 20, "دستگاه + 50 نوار", "🩸",
             "Accu-Chek", "آکوچک", "آلمان", False, True, True, "اندازه گیری قند خون با نوار تست"),
            ("پالس اکسیمتر انگشتی", "PULSE-OX", 2, 380000, 290000, 250000, 50, "دستگاه انگشتی", "💓",
             "Beurer", "بورر", "آلمان", False, True, False, "اندازه گیری اکسیژن خون و ضربان قلب"),
            ("تزنجیر شنیدنی استثنائی", "STETHO-PRO", 2, 485000, 380000, 320000, 25, "دستگاه + گوشی", "🩺",
             "Littmann", "لیتمان", "آمریکا", False, True, False, "شنیداری حرفه‌ای با کیفیت بالا"),

            # مراقبت پوست
            ("کرم مرطوب‌کننده هیالورونیک", "HYDRA-CREAM", 3, 195000, 145000, 110000, 100, "بسته 50ml", "🧴",
             "CeraVe", "سيراوی", "آمریکا", False, True, True, "مرطوب‌کننده قوی با هیالورونیک اسید"),
            ("سرم ویتامین C ضدچروک", "VIT-C-SERUM", 3, 320000, 250000, 195000, 60, "بسته 30ml", "✨",
             "The Ordinary", "د اردینری", "کانادا", False, True, True, "روشن کننده و ضدچروک"),
            ("کرم ضدآفتاب SPF50", "SUN-50", 3, 165000, 120000, 95000, 150, "بسته 50ml", "☀️",
             "La Roche-Posay", "لا روشه پوزه", "فرانسه", False, True, False, "محافظت کامل در برابر UV"),
            ("کرم درمان جوش", "ACNE-CREAM", 3, 89000, 65000, 55000, 80, "بسته 30g", "🎯",
             "Avene", "آون", "فرانسه", False, False, False, "درمان آکنه و جوش"),

            # دهان و دندان
            ("خمیردندان ضدحساسیت", "TOOTH-SENS", 4, 65000, 48000, 42000, 200, "تubo 75ml", "🦷",
             "Sensodyne", "سنسوداین", "انگلستان", False, True, True, "برای دندان‌های حساس"),
            ("دهان‌شویه ضدباکتریال", "MOUTH-WASH", 4, 78000, 58000, 50000, 150, "بطری 500ml", "🦷",
             "Listerine", "لیسترین", "آمریکا", False, True, False, "ضدباکتریال قوی ۲۴ ساعته"),
            ("مسواک برقی سونیکی", "E-TOOTHBRUSH", 4, 890000, 690000, 590000, 30, "دستگاه + ۲ سر", "🪥",
             "Philips", "فیلیپس", "هلند", False, True, True, "مسواک برقی سونیکی حرفه‌ای"),

            # مادر و کودک
            ("شیرخشک نوزاد 1", "BABY-MILK-1", 5, 380000, 295000, 250000, 80, "قوطی 400g", "🍼",
             "Nan", "نان", "سوئیس", False, True, True, "برای نوزادان ۰ تا ۶ ماه"),
            ("پوشک نوزاد سایز 3", "DIAPER-3", 5, 320000, 250000, 215000, 100, "بسته 60 عددی", "👶",
             "Huggies", "هاگیز", "آمریکا", False, True, False, "جذب بالا ضد نشتی"),
            ("شامپو کودک بدون اشک", "BABY-SHAMPOO", 5, 75000, 55000, 48000, 200, "بطری 250ml", "🧴",
             "Johnson", "جانسون", "آمریکا", False, True, True, "ملایم بدون اشک"),
            ("کرم ضدپوشک کودک", "BABY-CREAM", 5, 58000, 42000, 38000, 180, "بسته 100g", "👶",
             "Sebamed", "سبومد", "آلمان", False, False, False, "محافظت از پوست نوزاد"),

            # آرایشی و بهداشتی
            ("شامپو ضدشوره", "ANTI-DANDRUFF", 6, 95000, 72000, 62000, 200, "بطری 300ml", "🧴",
             "Head & Shoulders", "هد اند شولدرز", "آمریکا", False, True, False, "ضد شوره موثر"),
            ("صابون طبی زیتون", "OLIVE-SOAP", 6, 35000, 25000, 22000, 300, "بسته 150g", "🧼",
             "Nabat", "نبات", "ایران", False, False, True, "صابون طبیعی زیتون"),
            ("دئودورانت بدون الکل", "DEO-NAT", 6, 89000, 65000, 55000, 150, "بسته 50ml", "💨",
             "Nivea", "نیوا", "آلمان", False, True, False, "ضد تعریق بدون الکل"),

            # تغذیه و رژیم
            ("پروتئین بار 20g", "PROTEIN-BAR", 7, 45000, 35000, 28000, 250, "بسته 12 عددی", "🍫",
             "Quest", "کوئست", "آمریکا", False, True, True, "میله پروتئینی کم قند"),
            ("پودر پروتئین گیاهی", "VEG-PROTEIN", 7, 1250000, 950000, 850000, 30, "کیلوگرم", "🌱",
             "MyProtein", "MyProtein", "انگلستان", False, True, False, "پروتئین گیاهی وگان"),
            ("چای سبز لاغری", "GREEN-TEA", 7, 75000, 55000, 48000, 200, "بسته 30 کیسه‌ای", "🍵",
             "Golestan", "گلستان", "ایران", False, False, True, "کمک به چربی‌سوزی"),
        ]

        products = []
        for name, code, cat_idx, price, dprice, cost, stock, unit, image, brand, manuf, country, presc, feat, new, sdesc in products_data:
            p = Product(
                code=code, name=name,
                slug=name.replace(" ", "-") + "-" + code,
                short_desc=sdesc,
                description=f"{name} - برند: {brand} - تولید: {manuf} - کشور: {country}. {sdesc}. این محصول از بهترین کیفیت برخوردار بوده و مطابق با استانداردهای روز تولید شده است.",
                category_id=categories[cat_idx].id,
                price=price, discount_price=dprice, cost=cost,
                stock=stock, min_stock=10,
                unit=unit, image=image,
                brand=brand, manufacturer=manuf, country=country,
                needs_prescription=presc,
                is_active=True, is_featured=feat, is_new=new,
                rating_avg=4.5, rating_count=2,
            )
            db.add(p); products.append(p)
        db.flush()

        # Reviews
        reviews_data = [
            (products[0], c1, 5, "کیفیت عالی، طعم خوبی داره"),
            (products[0], c2, 4, "موثر بود ولی کمی گرونه"),
            (products[2], c1, 5, "امگا 3 خیلی باکیفیتیه"),
            (products[12], c1, 5, "دستگاه فشارسنج دقیق و باکیفیتیه"),
            (products[16], c2, 5, "کرم مرطوب‌کننده فوق‌العاده"),
            (products[23], c1, 5, "شیرخشک خوبی بود"),
        ]
        for p, user, rating, comment in reviews_data:
            db.add(Review(product_id=p.id, user_id=user.id, rating=rating, comment=comment, is_approved=True))

        # Discount codes
        db.add_all([
            DiscountCode(code="HEALTH10", type="percent", value=10, max_uses=100, min_order=100000, is_active=True),
            DiscountCode(code="WELCOME15", type="percent", value=15, max_uses=50, min_order=200000, is_active=True),
            DiscountCode(code="FREESHIP", type="fixed", value=50000, max_uses=50, min_order=300000, is_active=True),
        ])

        # Sample orders
        o1 = Order(
            order_number="ORD-20261003-0001", user_id=c1.id, status="delivered", items_count=2,
            subtotal=425000, discount=0, shipping_cost=0, tax=0, total=425000,
            payment_method="online", payment_status="paid",
            address_snapshot='{"title":"خانه","province":"تهران","city":"تهران","address":"خیابان ولیعصر","phone":"09120000002"}',
            shipping_method="standard",
            created_at=datetime.utcnow() - timedelta(days=10),
            delivered_at=datetime.utcnow() - timedelta(days=7),
        )
        db.add(o1); db.flush()
        db.add_all([
            OrderItem(order_id=o1.id, product_id=products[0].id, product_name=products[0].name,
                     product_code=products[0].code, quantity=2, unit_price=145000, total_price=290000,
                     product_image=products[0].image),
            OrderItem(order_id=o1.id, product_id=products[16].id, product_name=products[16].name,
                     product_code=products[16].code, quantity=1, unit_price=145000, total_price=145000,
                     product_image=products[16].image),
        ])

        o2 = Order(
            order_number="ORD-20261003-0002", user_id=c2.id, status="shipping", items_count=1,
            subtotal=2850000, discount=285000, shipping_cost=0, tax=0, total=2565000,
            payment_method="wallet", payment_status="paid",
            address_snapshot='{"title":"خانه","province":"اصفهان","city":"اصفهان","address":"خیابان چهارباغ","phone":"09120000003"}',
            shipping_method="express", delivery_id=delivery.id,
            assigned_at=datetime.utcnow() - timedelta(hours=2),
            created_at=datetime.utcnow() - timedelta(days=1),
        )
        db.add(o2); db.flush()
        db.add(OrderItem(order_id=o2.id, product_id=products[12].id, product_name=products[12].name,
                       product_code=products[12].code, quantity=1, unit_price=2850000, total_price=2850000,
                       product_image=products[12].image))

        o3 = Order(
            order_number="ORD-20261003-0003", user_id=c1.id, status="pending", items_count=2,
            subtotal=415000, discount=0, shipping_cost=50000, tax=0, total=465000,
            payment_method="online", payment_status="unpaid",
            address_snapshot='{"title":"محل کار","province":"تهران","city":"تهران","address":"میدان آزادی","phone":"02188012345"}',
            shipping_method="standard",
            created_at=datetime.utcnow() - timedelta(hours=3),
        )
        db.add(o3); db.flush()
        db.add_all([
            OrderItem(order_id=o3.id, product_id=products[2].id, product_name=products[2].name,
                     product_code=products[2].code, quantity=2, unit_price=145000, total_price=290000,
                     product_image=products[2].image),
            OrderItem(order_id=o3.id, product_id=products[24].id, product_name=products[24].name,
                     product_code=products[24].code, quantity=1, unit_price=125000, total_price=125000,
                     product_image=products[24].image),
        ])

        db.commit()

        # === Legacy accounting sample data ===
        from database import (
            Sal as SalAcc, GrouKala as GrouKalaAcc, GrouPersoin as GrouPersoinAcc,
            Anbar as AnbarAcc, AccKala, Edarat as EdaratAcc, Sherkat as SherkatAcc,
            MojodiAnbar as MojodiAnbarAcc, Change as ChangeAcc,
            Daryafti as DaryaftiAcc, PardakhtiF as PardakhtiFAcc, Pardakht as PardakhtAcc,
            PishFactorS as PishFactorSAcc, PishFactorL as PishFactorLAcc,
            FactorFroshS as FactorFroshSAcc, FactorFroshL as FactorFroshLAcc,
            FactorKharidS as FactorKharidSAcc, FactorKharidL as FactorKharidLAcc,
        )

        # Sal
        db.add_all([
            SalAcc(CodeS="1403", NameSal="سال مالی ۱۴۰۳"),
            SalAcc(CodeS="1404", NameSal="سال مالی ۱۴۰۴"),
        ])
        # GrouKala
        db.add_all([
            GrouKalaAcc(CodeGK="01", NameGK="مکمل‌های غذایی"),
            GrouKalaAcc(CodeGK="02", NameGK="داروهای OTC"),
            GrouKalaAcc(CodeGK="03", NameGK="تجهیزات پزشکی"),
            GrouKalaAcc(CodeGK="04", NameGK="مراقبت پوست"),
        ])
        # GrouPersoin
        db.add_all([
            GrouPersoinAcc(CodeGP="1", NameGP="مشتریان"),
            GrouPersoinAcc(CodeGP="2", NameGP="تأمین‌کنندگان"),
            GrouPersoinAcc(CodeGP="3", NameGP="کارکنان"),
        ])
        # Anbar
        db.add_all([
            AnbarAcc(CodeA="A1", NameA="انبار مرکزی"),
            AnbarAcc(CodeA="A2", NameA="انبار دارو"),
            AnbarAcc(CodeA="A3", NameA="انبار تجهیزات"),
        ])
        # AccKala
        db.add_all([
            AccKala(CodeK="K001", NameK="ویتامین C 1000mg", Unit="بسته", Price=145000, Code12="VITC001", CodeGK="01", Active=True),
            AccKala(CodeK="K002", NameK="ویتامین D3", Unit="قطع", Price=89000, Code12="VITD003", CodeGK="01", Active=True),
            AccKala(CodeK="K003", NameK="استامینوفن 500mg", Unit="بسته", Price=18000, Code12="PARA500", CodeGK="02", Active=True),
            AccKala(CodeK="K004", NameK="فشارسنج دیجیتال", Unit="عدد", Price=2850000, Code12="BP001", CodeGK="03", Active=True),
            AccKala(CodeK="K005", NameK="کرم مرطوب‌کننده", Unit="عدد", Price=195000, Code12="HYDRA01", CodeGK="04", Active=True),
        ])
        # Edarat
        db.add_all([
            EdaratAcc(CodeP="P001", NameP="داروخانه مرکزی", NameM="دکتر رضایی", Tel="02188123456",
                      Address="تهران - ولیعصر", Email="info@pharmacy.ir", CodeGP="1", Active=True),
            EdaratAcc(CodeP="P002", NameP="شرکت تأمین آرین", NameM="آقای احمدی", Tel="02188443322",
                      Address="تهران - غرب", Email="info@arian.ir", CodeGP="2", Active=True),
            EdaratAcc(CodeP="P003", NameP="کلینیک سلامت", NameM="دکتر محمدی", Tel="02188776655",
                      Address="تهران - شمال", Email="info@clinic.ir", CodeGP="1", Active=True),
        ])
        # Sherkat
        db.add_all([
            SherkatAcc(codesh="SH01", namesh="شرکت پخش البرز"),
            SherkatAcc(codesh="SH02", namesh="وارداتگان سلامت"),
        ])
        # MojodiAnbar
        db.add_all([
            MojodiAnbarAcc(CodeK="K001", CodeA="A2", DateA="1403/01/15", Mojodi=200),
            MojodiAnbarAcc(CodeK="K002", CodeA="A2", DateA="1403/01/15", Mojodi=150),
            MojodiAnbarAcc(CodeK="K003", CodeA="A2", DateA="1403/01/20", Mojodi=500),
            MojodiAnbarAcc(CodeK="K004", CodeA="A3", DateA="1403/02/01", Mojodi=15),
            MojodiAnbarAcc(CodeK="K005", CodeA="A1", DateA="1403/02/05", Mojodi=100),
        ])
        # Change
        db.add_all([
            ChangeAcc(CodeK="K003", DateCH="1403/03/01", Tedad=50, Mabda="A2", Magsad="A1"),
            ChangeAcc(CodeK="K005", DateCH="1403/03/10", Tedad=20, Mabda="A1", Magsad="A3"),
        ])
        # Daryafti
        db.add_all([
            DaryaftiAcc(NumF="D1403-001", DateP="1403/03/15", Tozihat="دریافت از داروخانه مرکزی", PriceP=4500000, CodeP="P001", CodeS="1403"),
            DaryaftiAcc(NumF="D1403-002", DateP="1403/04/01", Tozihat="دریافت از کلینیک سلامت", PriceP=8500000, CodeP="P003", CodeS="1403"),
            DaryaftiAcc(NumF="D1404-001", DateP="1404/01/20", Tozihat="دریافت سال جدید", PriceP=3200000, CodeP="P001", CodeS="1404"),
        ])
        # PardakhtiF
        db.add_all([
            PardakhtiFAcc(Sanad="P1403-001", DateP="1403/03/01", Tozihat="پرداخت به شرکت آرین", PriceP=6400000, CodeP="P002", CodeS="1403"),
            PardakhtiFAcc(Sanad="P1403-002", DateP="1403/04/15", Tozihat="پرداخت حقوق", PriceP=3500000, CodeP="P001", CodeS="1403"),
        ])
        # Pardakht
        db.add_all([
            PardakhtAcc(NumF="G1403-001", DateF="1403/03/05", Price=2100000, Tozihat="پرداخت به پخش البرز", CodeSh="SH01", CodeP="P002", CodeS="1403"),
        ])
        # PishFactorS
        db.add_all([
            PishFactorSAcc(NumP="PF1403-001", CodeP="P001", DateP="1403/03/01", Tozihat="پیش‌فاکتور داروخانه", CodeS="1403"),
            PishFactorSAcc(NumP="PF1403-002", CodeP="P003", DateP="1403/04/10", Tozihat="پیش‌فاکتور کلینیک", CodeS="1403"),
        ])
        db.add_all([
            PishFactorLAcc(NumP="PF1403-001", CodeK="K001", Tedad=10, Price=145000, PriceKol=1450000, CodeS="1403"),
            PishFactorLAcc(NumP="PF1403-001", CodeK="K003", Tedad=5, Price=18000, PriceKol=90000, CodeS="1403"),
        ])
        # FactorFroshS
        db.add_all([
            FactorFroshSAcc(NumF="FS1403-001", DateF="1403/03/15", PriceLow=6100000, Hazineh=200000, CodeP="P001", CodeSh="SH01", CodeS="1403"),
            FactorFroshSAcc(NumF="FS1403-002", DateF="1403/04/01", PriceLow=8500000, Hazineh=150000, CodeP="P003", CodeSh="SH02", CodeS="1403"),
        ])
        db.add_all([
            FactorFroshLAcc(NumF="FS1403-001", CodeK="K001", Tedad=30, Price=145000, PriceKol=4350000, CodeA="A2", CodeS="1403"),
            FactorFroshLAcc(NumF="FS1403-001", CodeK="K005", Tedad=9, Price=195000, PriceKol=1755000, CodeA="A1", CodeS="1403"),
            FactorFroshLAcc(NumF="FS1403-002", CodeK="K004", Tedad=2, Price=2850000, PriceKol=5700000, CodeA="A3", CodeS="1403"),
        ])
        # FactorKharidS
        db.add_all([
            FactorKharidSAcc(NumF="FK1403-001", DateF="1403/03/01", PriceLow=6400000, Hazineh=100000, CodeP="P002", CodeS="1403"),
        ])
        db.add_all([
            FactorKharidLAcc(NumF="FK1403-001", CodeK="K001", Tedad=40, Price=145000, PriceKol=5800000, CodeA="A2", CodeS="1403"),
            FactorKharidLAcc(NumF="FK1403-001", CodeK="K003", Tedad=33, Price=18000, PriceKol=594000, CodeA="A2", CodeS="1403"),
        ])

        db.commit()

        # === Warehouses and Inventory ===
        from database import Warehouse, InventoryTransaction, ManualInvoice, ManualInvoiceItem, CashReceipt, PreInvoice, PreInvoiceItem, Shipment
        wh1 = Warehouse(code="W01", name="انبار مرکزی تهران", address="تهران - شهرک غرب", manager="آقای رضایی", phone="02188123456", is_active=True)
        wh2 = Warehouse(code="W02", name="انبار دارو", address="تهران - جردن", manager="خانم محمدی", phone="02188443322", is_active=True)
        db.add_all([wh1, wh2]); db.flush()

        # Initial inventory transactions (receipts)
        for i, p in enumerate(products[:10]):
            db.add(InventoryTransaction(
                transaction_number=f"INV-INIT-{i+1:04d}",
                transaction_type="receipt",
                warehouse_id=wh1.id if i % 2 == 0 else wh2.id,
                product_id=p.id,
                quantity=float(p.stock or 100),
                unit_price=float(p.cost or p.price or 0),
                reference_type="initial",
                note="موجودی اولیه",
                transaction_date="1403/01/01",
            ))

        # Sample manual invoice by sales agent
        mi = ManualInvoice(
            invoice_number="MINV-001",
            agent_id=agent_profile.id,
            customer_name="داروخانه شفا",
            customer_phone="02188776655",
            customer_address="تهران - میدان هفت تیر",
            subtotal=580000,
            discount_amount=58000,
            discount_percent=10,
            tax_amount=0,
            shipping_cost=50000,
            total=572000,
            payment_method="cash",
            payment_status="paid",
            paid_amount=572000,
            shipping_method="courier",
            tracking_code="TRK001",
            status="issued",
            sal_code="1403",
        )
        db.add(mi); db.flush()
        db.add_all([
            ManualInvoiceItem(invoice_id=mi.id, product_id=products[0].id, product_name=products[0].name,
                            product_code=products[0].code, quantity=2, unit_price=145000, total_price=290000,
                            product_image=products[0].image),
            ManualInvoiceItem(invoice_id=mi.id, product_id=products[2].id, product_name=products[2].name,
                            product_code=products[2].code, quantity=2, unit_price=145000, total_price=290000,
                            product_image=products[2].image),
        ])

        # Sample pre-invoice
        pi = PreInvoice(
            pre_invoice_number="PRE-001",
            agent_id=agent_profile.id,
            customer_name="کلینیک سلامت",
            customer_phone="02188001100",
            customer_address="تهران - سعادت آباد",
            valid_until="1403/12/29",
            subtotal=320000, discount_amount=0, total=320000,
            status="sent", note="منتظر تأیید مشتری",
        )
        db.add(pi); db.flush()
        db.add(PreInvoiceItem(
            pre_invoice_id=pi.id, product_id=products[2].id, product_name=products[2].name,
            product_code=products[2].code, quantity=2, unit_price=160000, total_price=320000,
        ))

        # Sample cash receipt
        db.add(CashReceipt(
            receipt_number="RC-001", agent_id=agent_profile.id, invoice_id=mi.id,
            customer_name="داروخانه شفا", customer_phone="02188776655",
            amount=572000, payment_method="cash", payment_date="1403/03/15",
            description="پرداخت نقدی فاکتور MINV-001", sal_code="1403",
        ))

        # Sample shipment
        db.add(Shipment(
            shipment_number="SHP-001", manual_invoice_id=mi.id, agent_id=agent_profile.id,
            shipping_method="courier", tracking_code="TRK001", carrier_name="پیک موتوری تهران",
            sender_address="انبار مرکزی - شهرک غرب",
            receiver_name="داروخانه شفا", receiver_phone="02188776655",
            receiver_address="تهران - میدان هفت تیر",
            weight=2.5, shipping_cost=50000, status="delivered",
            delivered_at=datetime.utcnow(),
        ))

        # === Advanced: Customers, Suppliers, Purchase, Checks ===
        from database import Customer, Supplier, PurchaseInvoice, PurchaseInvoiceItem, Check as CheckModel, BankAccount, CashTransaction

        # Customers (4 with different tiers)
        cust1 = Customer(code="CUS-00001", name="داروخانه شفا", phone="02188776655", tier="normal",
                         address="تهران - میدان هفت تیر", agent_id=agent_profile.id, credit_limit=5000000)
        cust2 = Customer(code="CUS-00002", name="کلینیک سلامت", phone="02188001100", tier="special",
                          discount_percent=5, credit_limit=20000000,
                          address="تهران - سعادت آباد", agent_id=agent_profile.id)
        cust3 = Customer(code="CUS-00003", name="بیمارستان میلاد", phone="02122071100", tier="vip",
                         discount_percent=10, credit_limit=100000000,
                         address="تهران - ولاعصر", agent_id=agent_profile.id)
        cust4 = Customer(code="CUS-00004", name="پخش دارو آرین", phone="02188443322", tier="wholesale",
                         discount_percent=15, credit_limit=50000000,
                         address="تهران - غرب", agent_id=agent_profile.id)
        db.add_all([cust1, cust2, cust3, cust4])
        db.flush()
        
        # Set some balances
        cust1.current_balance = -572000  # بدهکار
        cust3.current_balance = 5000000  # بستانکار
        cust1.total_purchases = 572000

        # Suppliers
        sup1 = Supplier(code="SUP-0001", name="شرکت داروسازی آبیدی", phone="02188123456", contact_person="آقای رضایی", address="تهران - شهرک صنعتی")
        sup2 = Supplier(code="SUP-0002", name="وارداتگان سلامت", phone="02188443322", contact_person="خانم محمدی", address="تهران - غرب")
        sup3 = Supplier(code="SUP-0003", name="پخش البرز", phone="02188002200", contact_person="آقای احمدی", address="کرج")
        db.add_all([sup1, sup2, sup3])
        db.flush()
        sup1.current_balance = 6400000  # بدهکار به تأمین‌کننده

        # Purchase invoice
        pur = PurchaseInvoice(
            invoice_number="PINV-0001", agent_id=agent_profile.id, supplier_id=sup1.id,
            items_count=2, subtotal=6400000, discount_amount=0, tax_amount=0, shipping_cost=0,
            total=6400000, payment_method="credit", payment_status="unpaid", paid_amount=0,
            warehouse_id=wh1.id, status="received", sal_code="1403",
            invoice_date="1403/03/01", due_date="1403/04/01",
        )
        db.add(pur); db.flush()
        db.add_all([
            PurchaseInvoiceItem(invoice_id=pur.id, product_id=products[0].id, product_name=products[0].name,
                              product_code=products[0].code, quantity=20, unit_price=130000, total_price=2600000),
            PurchaseInvoiceItem(invoice_id=pur.id, product_id=products[2].id, product_name=products[2].name,
                              product_code=products[2].code, quantity=20, unit_price=190000, total_price=3800000),
        ])

        # Checks
        db.add(CheckModel(
            check_number="CHK-00001", check_type="received", party_name="داروخانه شفا",
            customer_id=cust1.id, amount=572000, bank_name="ملت", branch="والعصر",
            account_number="1234567890", issue_date="1403/03/15", due_date="1403/04/15",
            status="pending", reference_type="invoice", note="چک فاکتور MINV-001",
            agent_id=agent_profile.id,
        ))
        db.add(CheckModel(
            check_number="CHK-00002", check_type="issued", party_name="شرکت داروسازی آبیدی",
            supplier_id=sup1.id, amount=3200000, bank_name="تجارت", branch="میرداماد",
            account_number="9876543210", issue_date="1403/03/05", due_date="1403/04/05",
            status="pending", reference_type="purchase", note="چک فاکتور خرید PINV-0001",
            agent_id=agent_profile.id,
        ))

        # Bank accounts
        acc1 = BankAccount(name="صندوق فروشگاه", account_type="cash", balance=5000000)
        acc2 = BankAccount(name="حساب جاری ملت", bank_name="ملت", account_number="1234567890",
                          card_number="6104331234567890", iban="IR123456789012345678901234",
                          account_type="bank", balance=25000000)
        db.add_all([acc1, acc2])

        db.commit()
        print("✓ Seed complete!")
        print(f"  - {len(categories)} categories")
        print(f"  - {len(products)} products")
        print(f"  - 3 sample orders")
        print(f"  - 3 discount codes")
        print(f"  - 4 customers (normal/special/vip/wholesale)")
        print(f"  - 3 suppliers")
        print(f"  - 1 purchase invoice")
        print(f"  - 2 checks")
        print(f"  - 2 bank accounts")
        print(f"  - Legacy accounting data: sal, kala, anbar, edarat, factorfrosh, factorkharid, ...")
    except Exception as e:
        db.rollback()
        print(f"Error: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
