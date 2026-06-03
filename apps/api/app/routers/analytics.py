import csv
import io
import json
from datetime import datetime
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session

from ..database import get_db
from .. import models, schemas

router = APIRouter(
    prefix="/analytics",
    tags=["analytics"]
)

@router.post("/import-csv", status_code=status.HTTP_201_CREATED)
async def import_csv_analytics(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # 1. Read file contents
    contents = await file.read()
    try:
        decoded = contents.decode("utf-8")
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid file encoding. Expected UTF-8.")

    csv_file = io.StringIO(decoded)
    reader = csv.DictReader(csv_file)

    # 2. Check required columns
    required = ["content_id", "platform", "views", "likes", "comments", "shares", "clicks", "add_to_cart", "orders", "revenue", "spend", "metric_date"]
    if not reader.fieldnames:
        raise HTTPException(status_code=400, detail="Empty CSV file")
        
    # Strip whitespace from headers
    headers = [h.strip() for h in reader.fieldnames]
    missing = [col for col in required if col not in headers]
    if missing:
        raise HTTPException(status_code=400, detail=f"Missing columns in CSV: {', '.join(missing)}")

    imported_count = 0
    try:
        for idx, row in enumerate(reader):
            # Clean keys/values
            cleaned_row = {k.strip(): v.strip() for k, v in row.items() if k}
            
            content_id = int(cleaned_row["content_id"])
            platform = cleaned_row["platform"]
            views = int(cleaned_row["views"])
            likes = int(cleaned_row["likes"])
            comments = int(cleaned_row["comments"])
            shares = int(cleaned_row["shares"])
            clicks = int(cleaned_row["clicks"])
            add_to_cart = int(cleaned_row["add_to_cart"])
            orders = int(cleaned_row["orders"])
            revenue = float(cleaned_row["revenue"])
            spend = float(cleaned_row["spend"])
            
            # 3. Verify content item exists
            content_item = db.query(models.ContentItem).filter(models.ContentItem.id == content_id).first()
            if not content_item:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Content item #{content_id} on row {idx + 2} does not exist in the database"
                )

            # 4. Parse date
            try:
                metric_date = datetime.strptime(cleaned_row["metric_date"], "%Y-%m-%d").date()
            except ValueError:
                raise HTTPException(
                    status_code=400, 
                    detail=f"Invalid date format '{cleaned_row['metric_date']}' on row {idx + 2}. Expected YYYY-MM-DD."
                )

            # 5. Calculate ROAS = revenue / spend
            roas = revenue / spend if spend > 0 else 0.0

            # 6. Store metric with raw data JSONB
            db_metric = models.AnalyticsMetric(
                content_id=content_id,
                platform=platform,
                views=views,
                likes=likes,
                comments=comments,
                shares=shares,
                clicks=clicks,
                add_to_cart=add_to_cart,
                orders=orders,
                revenue=revenue,
                spend=spend,
                roas=roas,
                metric_date=metric_date,
                raw_data=cleaned_row
            )
            db.add(db_metric)
            imported_count += 1
            
        db.commit()
    except ValueError as val_err:
        db.rollback()
        raise HTTPException(status_code=400, detail=f"Numeric parsing error inside CSV row: {str(val_err)}")
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Database transaction failed: {str(e)}")

    return {
        "status": "success",
        "imported_rows": imported_count,
        "message": f"Successfully parsed and stored {imported_count} metrics rows."
    }

@router.get("/campaigns/{campaign_id}")
def get_campaign_analytics(campaign_id: int, db: Session = Depends(get_db)):
    # 1. Confirm campaign exists
    db_campaign = db.query(models.Campaign).filter(models.Campaign.id == campaign_id).first()
    if not db_campaign:
        raise HTTPException(status_code=404, detail="Campaign not found")

    # 2. Query metrics joining content items
    results = (
        db.query(models.AnalyticsMetric, models.ContentItem.title)
        .join(models.ContentItem, models.AnalyticsMetric.content_id == models.ContentItem.id)
        .filter(models.ContentItem.campaign_id == campaign_id)
        .all()
    )

    metrics_list = []
    total_views = 0
    total_clicks = 0
    total_spend = 0.0
    total_revenue = 0.0
    total_orders = 0

    for metric, title in results:
        total_views += metric.views
        total_clicks += metric.clicks
        total_spend += metric.spend
        total_revenue += metric.revenue
        total_orders += metric.orders

        metrics_list.append({
            "id": metric.id,
            "content_id": metric.content_id,
            "content_title": title,
            "platform": metric.platform,
            "views": metric.views,
            "likes": metric.likes,
            "comments": metric.comments,
            "shares": metric.shares,
            "clicks": metric.clicks,
            "add_to_cart": metric.add_to_cart,
            "orders": metric.orders,
            "revenue": metric.revenue,
            "spend": metric.spend,
            "roas": metric.roas,
            "metric_date": str(metric.metric_date)
        })

    # 3. Calculate aggregated summaries
    overall_roas = total_revenue / total_spend if total_spend > 0 else 0.0

    return {
        "campaign_id": campaign_id,
        "campaign_name": db_campaign.name,
        "aggregates": {
            "views": total_views,
            "clicks": total_clicks,
            "spend": total_spend,
            "revenue": total_revenue,
            "orders": total_orders,
            "roas": overall_roas
        },
        "metrics": metrics_list
    }
