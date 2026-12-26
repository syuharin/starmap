import logging
import os
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from typing import Optional
from sqlalchemy import or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from database import get_db
from models import Constellation, Star

# .envファイルから環境変数を読み込む
load_dotenv()

logger = logging.getLogger(__name__)

app = FastAPI(title="星図表示アプリケーション API")

# フロントエンドのURLを環境変数から取得（デフォルトはローカル開発用）
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3003")

# 開発環境かどうかを判断
IS_DEV = os.getenv("ENVIRONMENT", "development") == "development"

# CORS設定
if IS_DEV:
    # 開発環境では全てのオリジンを許可
    origins = ["*"]
else:
    # 本番環境では特定のオリジンのみ許可
    origins = [FRONTEND_URL]
    # カンマ区切りの複数URLにも対応
    if "," in FRONTEND_URL:
        origins = [url.strip() for url in FRONTEND_URL.split(",")]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["*"],
)


@app.exception_handler(SQLAlchemyError)
async def handle_database_error(request, exc):
    # 接続先などの内部情報を含むため、詳細はログにだけ残す
    logger.error("データベースエラー: %s", request.url.path, exc_info=exc)
    return JSONResponse(
        status_code=500, content={"detail": "データベースエラーが発生しました"}
    )


@app.get("/search")
async def search_celestial_objects(
    query: str = Query(..., description="検索キーワード"),
    type: Optional[str] = Query(None, description="検索対象（star/constellation/all）"),
    db: Session = Depends(get_db),
):
    """
    星や星座を検索するエンドポイント
    """
    results = {"stars": [], "constellations": []}

    # 検索タイプに基づいて検索を実行
    if type in [None, "all", "star"]:
        # 星の検索
        stars = (
            db.query(Star)
            .filter(
                or_(
                    Star.name.ilike(f"%{query}%"),
                    Star.common_name_jp.ilike(f"%{query}%"),
                    Star.bayer_designation.ilike(f"%{query}%"),
                )
            )
            .all()
        )

        for star in stars:
            results["stars"].append(
                {
                    "id": star.id,
                    "name": star.name,
                    "name_jp": star.common_name_jp,
                    "bayer_designation": star.bayer_designation,
                    "right_ascension": star.right_ascension,
                    "declination": star.declination,
                    "magnitude": star.magnitude,
                    "constellation_id": star.constellation_id,
                }
            )

    if type in [None, "all", "constellation"]:
        # 星座の検索
        constellations = (
            db.query(Constellation)
            .filter(
                or_(
                    Constellation.name.ilike(f"%{query}%"),
                    Constellation.name_jp.ilike(f"%{query}%"),
                    Constellation.abbreviation.ilike(f"%{query}%"),
                )
            )
            .all()
        )

        for constellation in constellations:
            results["constellations"].append(
                {
                    "id": constellation.id,
                    "name": constellation.name,
                    "name_jp": constellation.name_jp,
                    "abbreviation": constellation.abbreviation,
                    "season": constellation.season,
                    "description": constellation.description,
                    "right_ascension_center": constellation.right_ascension_center,
                    "declination_center": constellation.declination_center,
                }
            )

    return results


@app.get("/")
async def read_root():
    return {"message": "星図表示アプリケーション API"}


@app.get("/constellations")
async def get_constellations(db: Session = Depends(get_db)):
    """
    星座データを返すエンドポイント
    実際のアプリケーションでは、完全な星座データを返す
    """
    constellations = (
        db.query(Constellation)
        .options(
            selectinload(Constellation.stars),
            selectinload(Constellation.lines),
        )
        .all()
    )

    result = {"constellations": []}

    for constellation in constellations:
        stars_data = []
        for star in constellation.stars:
            stars_data.append(
                {
                    "name": star.name,
                    "name_jp": star.common_name_jp,
                    "bayer_designation": star.bayer_designation,
                    "right_ascension": star.right_ascension,
                    "declination": star.declination,
                    "magnitude": star.magnitude,
                }
            )

        # 星座線のデータを取得
        lines_data = []
        for line in constellation.lines:
            # 星は上で読み込み済みのため、ここで問い合わせは発生しない
            star1 = line.star1
            star2 = line.star2
            if star1 and star2:
                lines_data.append(
                    {
                        "star1": {
                            "name": star1.name,
                            "right_ascension": star1.right_ascension,
                            "declination": star1.declination,
                        },
                        "star2": {
                            "name": star2.name,
                            "right_ascension": star2.right_ascension,
                            "declination": star2.declination,
                        },
                    }
                )

        result["constellations"].append(
            {
                "name": constellation.name,
                "name_jp": constellation.name_jp,
                "description": constellation.description,
                "right_ascension_center": constellation.right_ascension_center,
                "declination_center": constellation.declination_center,
                "stars": stars_data,
                "lines": lines_data,
            }
        )

    return result


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
