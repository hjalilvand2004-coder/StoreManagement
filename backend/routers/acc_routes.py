"""Legacy accounting API routes - based on Bank_Keshavarzi SQL Server backup structure.
Provides CRUD + reports for all accounting tables: sal, Kala, Anbar, Edarat, Sherkat,
MojodiAnbar, Change, Daryafti, PardakhtiF, Pardakht, PishFactor, FactorFrosh, FactorKharid
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from typing import Optional, List
from database import (
    get_db, User,
    Sal, GrouKala, GrouPersoin, Anbar, AccKala, Edarat, Sherkat,
    MojodiAnbar, Change, Daryafti, PardakhtiF, Pardakht,
    PishFactorS, PishFactorL,
    FactorFroshS, FactorFroshL,
    FactorFroshSS, FactorFroshSL,
    FactorKharidS, FactorKharidL,
)
from auth import require_admin

router = APIRouter(prefix="/api/acc", tags=["حسابداری"], dependencies=[Depends(require_admin)])


# ============ GENERIC CRUD FACTORY ============

def _list(model, db, search_fields=None, page=1, page_size=50, search=""):
    q = db.query(model)
    if search and search_fields:
        conds = [getattr(model, f).like(f"%{search}%") for f in search_fields if hasattr(model, f)]
        if conds:
            q = q.filter(or_(*conds))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_serialize(i) for i in items], "total": total, "page": page, "page_size": page_size}


def _all(model, db):
    return [_serialize(i) for i in db.query(model).all()]


def _get(model, db, pk_field, item_id):
    item = db.query(model).filter(getattr(model, pk_field) == item_id).first()
    if not item:
        raise HTTPException(404, "یافت نشد")
    return _serialize(item)


def _create(model, db, data):
    obj = model(**data)
    db.add(obj)
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(400, f"خطا: {e}")
    db.refresh(obj)
    return _serialize(obj)


def _update(model, db, pk_field, item_id, data):
    item = db.query(model).filter(getattr(model, pk_field) == item_id).first()
    if not item:
        raise HTTPException(404, "یافت نشد")
    for k, v in data.items():
        if hasattr(item, k):
            setattr(item, k, v)
    db.commit()
    db.refresh(item)
    return _serialize(item)


def _delete(model, db, pk_field, item_id):
    item = db.query(model).filter(getattr(model, pk_field) == item_id).first()
    if not item:
        raise HTTPException(404, "یافت نشد")
    db.delete(item)
    db.commit()
    return {"message": "حذف شد", "success": True}


def _serialize(obj):
    """Convert SQLAlchemy object to dict, converting Numeric to float"""
    out = {}
    for c in obj.__table__.columns:
        val = getattr(obj, c.name, None)
        if hasattr(val, '__float__'):
            val = float(val)
        out[c.name] = val
    return out


# ============ SAL (Financial Year) ============

@router.get("/sal")
def list_sal(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(Sal, db, ["CodeS", "NameSal"], page, page_size, search)

@router.get("/sal/all")
def all_sal(db: Session = Depends(get_db)):
    return _all(Sal, db)

@router.get("/sal/{code}")
def get_sal(code: str, db: Session = Depends(get_db)):
    return _get(Sal, db, "CodeS", code)

@router.post("/sal")
def create_sal(data: dict, db: Session = Depends(get_db)):
    return _create(Sal, db, data)

@router.put("/sal/{code}")
def update_sal(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(Sal, db, "CodeS", code, data)

@router.delete("/sal/{code}")
def delete_sal(code: str, db: Session = Depends(get_db)):
    return _delete(Sal, db, "CodeS", code)


# ============ GrouKala (Product Groups) ============

@router.get("/groukala")
def list_groukala(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(GrouKala, db, ["CodeGK", "NameGK"], page, page_size, search)

@router.get("/groukala/all")
def all_groukala(db: Session = Depends(get_db)):
    return _all(GrouKala, db)

@router.post("/groukala")
def create_groukala(data: dict, db: Session = Depends(get_db)):
    return _create(GrouKala, db, data)

@router.put("/groukala/{code}")
def update_groukala(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(GrouKala, db, "CodeGK", code, data)

@router.delete("/groukala/{code}")
def delete_groukala(code: str, db: Session = Depends(get_db)):
    return _delete(GrouKala, db, "CodeGK", code)


# ============ GrouPersoin (Person Groups) ============

@router.get("/groupersoin")
def list_groupersoin(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(GrouPersoin, db, ["CodeGP", "NameGP"], page, page_size, search)

@router.get("/groupersoin/all")
def all_groupersoin(db: Session = Depends(get_db)):
    return _all(GrouPersoin, db)

@router.post("/groupersoin")
def create_groupersoin(data: dict, db: Session = Depends(get_db)):
    return _create(GrouPersoin, db, data)

@router.put("/groupersoin/{code}")
def update_groupersoin(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(GrouPersoin, db, "CodeGP", code, data)

@router.delete("/groupersoin/{code}")
def delete_groupersoin(code: str, db: Session = Depends(get_db)):
    return _delete(GrouPersoin, db, "CodeGP", code)


# ============ Anbar (Warehouses) ============

@router.get("/anbar")
def list_anbar(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(Anbar, db, ["CodeA", "NameA"], page, page_size, search)

@router.get("/anbar/all")
def all_anbar(db: Session = Depends(get_db)):
    return _all(Anbar, db)

@router.post("/anbar")
def create_anbar(data: dict, db: Session = Depends(get_db)):
    return _create(Anbar, db, data)

@router.put("/anbar/{code}")
def update_anbar(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(Anbar, db, "CodeA", code, data)

@router.delete("/anbar/{code}")
def delete_anbar(code: str, db: Session = Depends(get_db)):
    return _delete(Anbar, db, "CodeA", code)


# ============ AccKala (Accounting Products) ============

@router.get("/kala")
def list_kala(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(AccKala, db, ["CodeK", "NameK", "Code12"], page, page_size, search)

@router.get("/kala/all")
def all_kala(db: Session = Depends(get_db)):
    return _all(AccKala, db)

@router.post("/kala")
def create_kala(data: dict, db: Session = Depends(get_db)):
    return _create(AccKala, db, data)

@router.put("/kala/{code}")
def update_kala(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(AccKala, db, "CodeK", code, data)

@router.delete("/kala/{code}")
def delete_kala(code: str, db: Session = Depends(get_db)):
    return _delete(AccKala, db, "CodeK", code)


# ============ Edarat (Persons) ============

@router.get("/edarat")
def list_edarat(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(Edarat, db, ["CodeP", "NameP", "NameM", "Tel"], page, page_size, search)

@router.get("/edarat/all")
def all_edarat(db: Session = Depends(get_db)):
    return _all(Edarat, db)

@router.post("/edarat")
def create_edarat(data: dict, db: Session = Depends(get_db)):
    return _create(Edarat, db, data)

@router.put("/edarat/{code}")
def update_edarat(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(Edarat, db, "CodeP", code, data)

@router.delete("/edarat/{code}")
def delete_edarat(code: str, db: Session = Depends(get_db)):
    return _delete(Edarat, db, "CodeP", code)


# ============ Sherkat (Companies) ============

@router.get("/sherkat")
def list_sherkat(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(Sherkat, db, ["codesh", "namesh"], page, page_size, search)

@router.get("/sherkat/all")
def all_sherkat(db: Session = Depends(get_db)):
    return _all(Sherkat, db)

@router.post("/sherkat")
def create_sherkat(data: dict, db: Session = Depends(get_db)):
    return _create(Sherkat, db, data)

@router.put("/sherkat/{code}")
def update_sherkat(code: str, data: dict, db: Session = Depends(get_db)):
    return _update(Sherkat, db, "codesh", code, data)

@router.delete("/sherkat/{code}")
def delete_sherkat(code: str, db: Session = Depends(get_db)):
    return _delete(Sherkat, db, "codesh", code)


# ============ MojodiAnbar (Inventory) ============

@router.get("/mojodianbar")
def list_mojodianbar(page: int = 1, page_size: int = 50, search: str = "",
                     CodeK: str = "", CodeA: str = "", db: Session = Depends(get_db)):
    q = db.query(MojodiAnbar)
    if CodeK: q = q.filter(MojodiAnbar.CodeK == CodeK)
    if CodeA: q = q.filter(MojodiAnbar.CodeA == CodeA)
    if search:
        q = q.filter(or_(MojodiAnbar.CodeK.like(f"%{search}%"), MojodiAnbar.CodeA.like(f"%{search}%")))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_serialize(i) for i in items], "total": total, "page": page, "page_size": page_size}

@router.post("/mojodianbar")
def create_mojodianbar(data: dict, db: Session = Depends(get_db)):
    return _create(MojodiAnbar, db, data)

@router.put("/mojodianbar/{item_id}")
def update_mojodianbar(item_id: int, data: dict, db: Session = Depends(get_db)):
    item = db.query(MojodiAnbar).filter(MojodiAnbar.id == item_id).first()
    if not item: raise HTTPException(404, "یافت نشد")
    for k, v in data.items(): setattr(item, k, v)
    db.commit(); db.refresh(item)
    return _serialize(item)

@router.delete("/mojodianbar/{item_id}")
def delete_mojodianbar(item_id: int, db: Session = Depends(get_db)):
    return _delete(MojodiAnbar, db, "id", item_id)


# ============ Change (Transfers) ============

@router.get("/change")
def list_change(page: int = 1, page_size: int = 50, search: str = "",
                CodeK: str = "", Mabda: str = "", Magsad: str = "", db: Session = Depends(get_db)):
    q = db.query(Change)
    if CodeK: q = q.filter(Change.CodeK == CodeK)
    if Mabda: q = q.filter(Change.Mabda == Mabda)
    if Magsad: q = q.filter(Change.Magsad == Magsad)
    if search: q = q.filter(Change.CodeK.like(f"%{search}%"))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    return {"items": [_serialize(i) for i in items], "total": total, "page": page, "page_size": page_size}

@router.post("/change")
def create_change(data: dict, db: Session = Depends(get_db)):
    return _create(Change, db, data)

@router.delete("/change/{item_id}")
def delete_change(item_id: int, db: Session = Depends(get_db)):
    return _delete(Change, db, "id", item_id)


# ============ Daryafti (Receipts) ============

@router.get("/daryafti")
def list_daryafti(page: int = 1, page_size: int = 50, search: str = "",
                  CodeP: str = "", CodeS: str = "", Date1: str = "", Date2: str = "",
                  db: Session = Depends(get_db)):
    q = db.query(Daryafti)
    if CodeP: q = q.filter(Daryafti.CodeP == CodeP)
    if CodeS: q = q.filter(Daryafti.CodeS == CodeS)
    if Date1: q = q.filter(Daryafti.DateP >= Date1)
    if Date2: q = q.filter(Daryafti.DateP <= Date2)
    if search: q = q.filter(or_(Daryafti.NumF.like(f"%{search}%"), Daryafti.Tozihat.like(f"%{search}%")))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(Daryafti.PriceP)).scalar() or 0
    return {"items": [_serialize(i) for i in items], "total": total, "grand_total": float(grand_total), "page": page, "page_size": page_size}

@router.post("/daryafti")
def create_daryafti(data: dict, db: Session = Depends(get_db)):
    return _create(Daryafti, db, data)

@router.put("/daryafti/{item_id}")
def update_daryafti(item_id: int, data: dict, db: Session = Depends(get_db)):
    item = db.query(Daryafti).filter(Daryafti.id == item_id).first()
    if not item: raise HTTPException(404, "یافت نشد")
    for k, v in data.items(): setattr(item, k, v)
    db.commit(); db.refresh(item)
    return _serialize(item)

@router.delete("/daryafti/{item_id}")
def delete_daryafti(item_id: int, db: Session = Depends(get_db)):
    return _delete(Daryafti, db, "id", item_id)


# ============ PardakhtiF (Payments) ============

@router.get("/pardakhtif")
def list_pardakhtif(page: int = 1, page_size: int = 50, search: str = "",
                    CodeP: str = "", CodeS: str = "", Date1: str = "", Date2: str = "",
                    db: Session = Depends(get_db)):
    q = db.query(PardakhtiF)
    if CodeP: q = q.filter(PardakhtiF.CodeP == CodeP)
    if CodeS: q = q.filter(PardakhtiF.CodeS == CodeS)
    if Date1: q = q.filter(PardakhtiF.DateP >= Date1)
    if Date2: q = q.filter(PardakhtiF.DateP <= Date2)
    if search: q = q.filter(or_(PardakhtiF.Sanad.like(f"%{search}%"), PardakhtiF.Tozihat.like(f"%{search}%")))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(PardakhtiF.PriceP)).scalar() or 0
    return {"items": [_serialize(i) for i in items], "total": total, "grand_total": float(grand_total), "page": page, "page_size": page_size}

@router.post("/pardakhtif")
def create_pardakhtif(data: dict, db: Session = Depends(get_db)):
    return _create(PardakhtiF, db, data)

@router.put("/pardakhtif/{item_id}")
def update_pardakhtif(item_id: int, data: dict, db: Session = Depends(get_db)):
    item = db.query(PardakhtiF).filter(PardakhtiF.id == item_id).first()
    if not item: raise HTTPException(404, "یافت نشد")
    for k, v in data.items(): setattr(item, k, v)
    db.commit(); db.refresh(item)
    return _serialize(item)

@router.delete("/pardakhtif/{item_id}")
def delete_pardakhtif(item_id: int, db: Session = Depends(get_db)):
    return _delete(PardakhtiF, db, "id", item_id)


# ============ Pardakht (General Payment) ============

@router.get("/pardakht")
def list_pardakht(page: int = 1, page_size: int = 50, search: str = "",
                  CodeP: str = "", CodeSh: str = "", CodeS: str = "",
                  db: Session = Depends(get_db)):
    q = db.query(Pardakht)
    if CodeP: q = q.filter(Pardakht.CodeP == CodeP)
    if CodeSh: q = q.filter(Pardakht.CodeSh == CodeSh)
    if CodeS: q = q.filter(Pardakht.CodeS == CodeS)
    if search: q = q.filter(or_(Pardakht.NumF.like(f"%{search}%"), Pardakht.Tozihat.like(f"%{search}%")))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(Pardakht.Price)).scalar() or 0
    return {"items": [_serialize(i) for i in items], "total": total, "grand_total": float(grand_total), "page": page, "page_size": page_size}

@router.post("/pardakht")
def create_pardakht(data: dict, db: Session = Depends(get_db)):
    return _create(Pardakht, db, data)

@router.put("/pardakht/{item_id}")
def update_pardakht(item_id: int, data: dict, db: Session = Depends(get_db)):
    item = db.query(Pardakht).filter(Pardakht.id == item_id).first()
    if not item: raise HTTPException(404, "یافت نشد")
    for k, v in data.items(): setattr(item, k, v)
    db.commit(); db.refresh(item)
    return _serialize(item)

@router.delete("/pardakht/{item_id}")
def delete_pardakht(item_id: int, db: Session = Depends(get_db)):
    return _delete(Pardakht, db, "id", item_id)


# ============ PishFactor (Pre-invoice) ============

@router.get("/pishfactor/s")
def list_pishfactor_s(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(PishFactorS, db, ["NumP", "Tozihat"], page, page_size, search)

@router.get("/pishfactor/l/{num_p}")
def list_pishfactor_l(num_p: str, db: Session = Depends(get_db)):
    items = db.query(PishFactorL).filter(PishFactorL.NumP == num_p).all()
    return [_serialize(i) for i in items]

@router.post("/pishfactor/s")
def create_pishfactor_s(data: dict, db: Session = Depends(get_db)):
    return _create(PishFactorS, db, data)

@router.post("/pishfactor/l")
def create_pishfactor_l(data: dict, db: Session = Depends(get_db)):
    if data.get("Price") and data.get("Tedad"):
        data["PriceKol"] = float(data["Price"]) * float(data["Tedad"])
    return _create(PishFactorL, db, data)

@router.delete("/pishfactor/s/{item_id}")
def delete_pishfactor_s(item_id: int, db: Session = Depends(get_db)):
    return _delete(PishFactorS, db, "id", item_id)

@router.delete("/pishfactor/l/{item_id}")
def delete_pishfactor_l(item_id: int, db: Session = Depends(get_db)):
    return _delete(PishFactorL, db, "id", item_id)


# ============ FactorFrosh (Sales Invoice) ============

@router.get("/factorfrosh/s")
def list_factorfrosh_s(page: int = 1, page_size: int = 50, search: str = "",
                       CodeP: str = "", CodeS: str = "", Date1: str = "", Date2: str = "",
                       db: Session = Depends(get_db)):
    q = db.query(FactorFroshS)
    if CodeP: q = q.filter(FactorFroshS.CodeP == CodeP)
    if CodeS: q = q.filter(FactorFroshS.CodeS == CodeS)
    if Date1: q = q.filter(FactorFroshS.DateF >= Date1)
    if Date2: q = q.filter(FactorFroshS.DateF <= Date2)
    if search: q = q.filter(FactorFroshS.NumF.like(f"%{search}%"))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(FactorFroshS.PriceLow)).scalar() or 0
    return {"items": [_serialize(i) for i in items], "total": total, "grand_total": float(grand_total), "page": page, "page_size": page_size}

@router.get("/factorfrosh/l/{num_f}")
def list_factorfrosh_l(num_f: str, db: Session = Depends(get_db)):
    items = db.query(FactorFroshL).filter(FactorFroshL.NumF == num_f).all()
    return [_serialize(i) for i in items]

@router.post("/factorfrosh/s")
def create_factorfrosh_s(data: dict, db: Session = Depends(get_db)):
    return _create(FactorFroshS, db, data)

@router.post("/factorfrosh/l")
def create_factorfrosh_l(data: dict, db: Session = Depends(get_db)):
    if data.get("Price") and data.get("Tedad"):
        data["PriceKol"] = float(data["Price"]) * float(data["Tedad"])
    return _create(FactorFroshL, db, data)

@router.delete("/factorfrosh/s/{item_id}")
def delete_factorfrosh_s(item_id: int, db: Session = Depends(get_db)):
    return _delete(FactorFroshS, db, "id", item_id)

@router.delete("/factorfrosh/l/{item_id}")
def delete_factorfrosh_l(item_id: int, db: Session = Depends(get_db)):
    return _delete(FactorFroshL, db, "id", item_id)


# ============ FactorFroshSS/SL (Simple Sales Invoice) ============

@router.get("/factorfroshsadeh/s")
def list_factorfroshss_s(page: int = 1, page_size: int = 50, search: str = "", db: Session = Depends(get_db)):
    return _list(FactorFroshSS, db, ["NumF", "NamePersoin"], page, page_size, search)

@router.get("/factorfroshsadeh/l/{num_f}")
def list_factorfroshsl_l(num_f: str, db: Session = Depends(get_db)):
    items = db.query(FactorFroshSL).filter(FactorFroshSL.NumF == num_f).all()
    return [_serialize(i) for i in items]

@router.post("/factorfroshsadeh/s")
def create_factorfroshss_s(data: dict, db: Session = Depends(get_db)):
    return _create(FactorFroshSS, db, data)

@router.post("/factorfroshsadeh/l")
def create_factorfroshsl_l(data: dict, db: Session = Depends(get_db)):
    if data.get("Price") and data.get("Tedad"):
        data["PriceKol"] = float(data["Price"]) * float(data["Tedad"])
    return _create(FactorFroshSL, db, data)


# ============ FactorKharid (Purchase Invoice) ============

@router.get("/factorkharid/s")
def list_factorkharid_s(page: int = 1, page_size: int = 50, search: str = "",
                        CodeP: str = "", CodeS: str = "", Date1: str = "", Date2: str = "",
                        db: Session = Depends(get_db)):
    q = db.query(FactorKharidS)
    if CodeP: q = q.filter(FactorKharidS.CodeP == CodeP)
    if CodeS: q = q.filter(FactorKharidS.CodeS == CodeS)
    if Date1: q = q.filter(FactorKharidS.DateF >= Date1)
    if Date2: q = q.filter(FactorKharidS.DateF <= Date2)
    if search: q = q.filter(FactorKharidS.NumF.like(f"%{search}%"))
    total = q.count()
    items = q.offset((page - 1) * page_size).limit(page_size).all()
    grand_total = db.query(func.sum(FactorKharidS.PriceLow)).scalar() or 0
    return {"items": [_serialize(i) for i in items], "total": total, "grand_total": float(grand_total), "page": page, "page_size": page_size}

@router.get("/factorkharid/l/{num_f}")
def list_factorkharid_l(num_f: str, db: Session = Depends(get_db)):
    items = db.query(FactorKharidL).filter(FactorKharidL.NumF == num_f).all()
    return [_serialize(i) for i in items]

@router.post("/factorkharid/s")
def create_factorkharid_s(data: dict, db: Session = Depends(get_db)):
    return _create(FactorKharidS, db, data)

@router.post("/factorkharid/l")
def create_factorkharid_l(data: dict, db: Session = Depends(get_db)):
    if data.get("Price") and data.get("Tedad"):
        data["PriceKol"] = float(data["Price"]) * float(data["Tedad"])
    return _create(FactorKharidL, db, data)


# ============ ACCOUNTING REPORTS ============

@router.get("/reports/inventory")
def report_inventory(CodeA: str = "", CodeK: str = "", db: Session = Depends(get_db)):
    """گزارش موجودی انبار با ارزش گذاری"""
    q = db.query(
        MojodiAnbar.CodeK, AccKala.NameK, AccKala.Unit, AccKala.Price,
        AccKala.CodeGK, GrouKala.NameGK,
        MojodiAnbar.CodeA, Anbar.NameA, MojodiAnbar.DateA,
        func.sum(MojodiAnbar.Mojodi).label("Mojodi"),
    ).outerjoin(AccKala, MojodiAnbar.CodeK == AccKala.CodeK
    ).outerjoin(Anbar, MojodiAnbar.CodeA == Anbar.CodeA
    ).outerjoin(GrouKala, AccKala.CodeGK == GrouKala.CodeGK)
    if CodeA: q = q.filter(MojodiAnbar.CodeA == CodeA)
    if CodeK: q = q.filter(MojodiAnbar.CodeK == CodeK)
    q = q.group_by(MojodiAnbar.CodeK, AccKala.NameK, AccKala.Unit, AccKala.Price,
                    AccKala.CodeGK, GrouKala.NameGK, MojodiAnbar.CodeA, Anbar.NameA, MojodiAnbar.DateA)
    rows = q.all()
    items = []
    total_value = 0
    for r in rows:
        mojodi = float(r.Mojodi or 0)
        price = float(r.Price or 0)
        value = mojodi * price
        total_value += value
        items.append({
            "CodeK": r.CodeK, "NameK": r.NameK, "Unit": r.Unit, "Price": price,
            "CodeGK": r.CodeGK, "NameGK": r.NameGK,
            "CodeA": r.CodeA, "NameA": r.NameA, "DateA": r.DateA,
            "Mojodi": mojodi, "Value": value,
        })
    return {"items": items, "total": len(items), "total_value": total_value}


@router.get("/reports/person-balance")
def report_person_balance(CodeS: str = "", db: Session = Depends(get_db)):
    """تراز اشخاص: دریافت - پرداخت"""
    rec_q = db.query(Daryafti.CodeP, func.sum(Daryafti.PriceP).label("recv")).filter(Daryafti.CodeP.isnot(None))
    if CodeS: rec_q = rec_q.filter(Daryafti.CodeS == CodeS)
    rec_q = rec_q.group_by(Daryafti.CodeP)
    pay_q = db.query(PardakhtiF.CodeP, func.sum(PardakhtiF.PriceP).label("pay")).filter(PardakhtiF.CodeP.isnot(None))
    if CodeS: pay_q = pay_q.filter(PardakhtiF.CodeS == CodeS)
    pay_q = pay_q.group_by(PardakhtiF.CodeP)
    rec = {r.CodeP: float(r.recv or 0) for r in rec_q.all()}
    pay = {r.CodeP: float(r.pay or 0) for r in pay_q.all()}
    all_codes = set(rec.keys()) | set(pay.keys())
    items = []
    for code in all_codes:
        ed = db.query(Edarat.NameP).filter(Edarat.CodeP == code).first()
        items.append({
            "CodeP": code, "NameP": ed.NameP if ed else None,
            "total_recv": rec.get(code, 0), "total_pay": pay.get(code, 0),
            "balance": rec.get(code, 0) - pay.get(code, 0),
        })
    items.sort(key=lambda x: x["NameP"] or "")
    grand_recv = sum(it["total_recv"] for it in items)
    grand_pay = sum(it["total_pay"] for it in items)
    return {"items": items, "total": len(items), "grand_recv": grand_recv, "grand_pay": grand_pay, "grand_balance": grand_recv - grand_pay}


@router.get("/reports/transfers")
def report_transfers(CodeK: str = "", Mabda: str = "", Magsad: str = "",
                     Date1: str = "", Date2: str = "", db: Session = Depends(get_db)):
    """گزارش انتقالات بین انبارها"""
    q = db.query(Change, AccKala.NameK, AccKala.Unit).outerjoin(AccKala, Change.CodeK == AccKala.CodeK)
    if CodeK: q = q.filter(Change.CodeK == CodeK)
    if Mabda: q = q.filter(Change.Mabda == Mabda)
    if Magsad: q = q.filter(Change.Magsad == Magsad)
    if Date1: q = q.filter(Change.DateCH >= Date1)
    if Date2: q = q.filter(Change.DateCH <= Date2)
    items = []
    for ch, namek, unit in q.order_by(Change.DateCH.desc()).all():
        src = db.query(Anbar.NameA).filter(Anbar.CodeA == ch.Mabda).first()
        dst = db.query(Anbar.NameA).filter(Anbar.CodeA == ch.Magsad).first()
        items.append({
            "id": ch.id, "CodeK": ch.CodeK, "NameK": namek, "Unit": unit,
            "DateCH": ch.DateCH, "Tedad": float(ch.Tedad or 0),
            "Mabda": ch.Mabda, "NameMabda": src.NameA if src else None,
            "Magsad": ch.Magsad, "NameMagsad": dst.NameA if dst else None,
        })
    return {"items": items, "total": len(items)}


@router.get("/reports/dashboard")
def acc_dashboard(db: Session = Depends(get_db)):
    """داشبورد حسابداری"""
    counts = {
        "sal": db.query(Sal).count(),
        "groukala": db.query(GrouKala).count(),
        "groupersoin": db.query(GrouPersoin).count(),
        "anbar": db.query(Anbar).count(),
        "kala": db.query(AccKala).count(),
        "edarat": db.query(Edarat).count(),
        "sherkat": db.query(Sherkat).count(),
        "mojodianbar": db.query(MojodiAnbar).count(),
        "change": db.query(Change).count(),
        "daryafti": db.query(Daryafti).count(),
        "pardakhtif": db.query(PardakhtiF).count(),
        "pardakht": db.query(Pardakht).count(),
        "pishfactor": db.query(PishFactorS).count(),
        "factorfrosh": db.query(FactorFroshS).count(),
        "factorkharid": db.query(FactorKharidS).count(),
    }
    total_recv = float(db.query(func.sum(Daryafti.PriceP)).scalar() or 0)
    total_pay = float(db.query(func.sum(PardakhtiF.PriceP)).scalar() or 0)
    total_sales = float(db.query(func.sum(FactorFroshS.PriceLow)).scalar() or 0)
    total_purchases = float(db.query(func.sum(FactorKharidS.PriceLow)).scalar() or 0)
    inventory_value = float(db.query(func.sum(MojodiAnbar.Mojodi * AccKala.Price)).join(AccKala, MojodiAnbar.CodeK == AccKala.CodeK).scalar() or 0)
    return {
        "counts": counts,
        "total_recv": total_recv, "total_pay": total_pay,
        "balance": total_recv - total_pay,
        "total_sales": total_sales, "total_purchases": total_purchases,
        "gross_profit": total_sales - total_purchases,
        "inventory_value": inventory_value,
    }
