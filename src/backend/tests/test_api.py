import csv
from pathlib import Path

import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

from database import engine, get_db
from main import app

DATA_DIR = Path(__file__).parent.parent / "data"


def read_csv(name):
    with open(DATA_DIR / name, encoding="utf-8") as file:
        return list(csv.DictReader(file))


def search_names(client, **params):
    response = client.get("/search", params=params)
    assert response.status_code == 200
    body = response.json()
    return (
        [star["name"] for star in body["stars"]],
        [constellation["name"] for constellation in body["constellations"]],
    )


def test_root(client):
    response = client.get("/")
    assert response.status_code == 200
    assert response.json() == {"message": "星図表示アプリケーション API"}


def test_constellations_match_csv(client):
    """星座・星・星座線が、元データのCSVと過不足なく一致する"""
    stars = read_csv("stars.csv")
    stars_by_hip = {star["hip_number"]: star for star in stars}
    lines = read_csv("constellation_lines.csv")

    def endpoint(hip):
        star = stars_by_hip[hip]
        return {
            "name": star["name"],
            "right_ascension": float(star["right_ascension"]),
            "declination": float(star["declination"]),
        }

    expected = [
        {
            "name": row["name"],
            "name_jp": row["name_jp"],
            "description": row["description"],
            "right_ascension_center": float(row["right_ascension_center"]),
            "declination_center": float(row["declination_center"]),
            "stars": [
                {
                    "name": star["name"],
                    "name_jp": star["common_name_jp"],
                    "bayer_designation": star["bayer_designation"],
                    "right_ascension": float(star["right_ascension"]),
                    "declination": float(star["declination"]),
                    "magnitude": float(star["magnitude"]),
                }
                for star in stars
                if star["constellation_abbreviation"] == row["abbreviation"]
            ],
            "lines": [
                {
                    "star1": endpoint(line["star1_hip"]),
                    "star2": endpoint(line["star2_hip"]),
                }
                for line in lines
                if line["constellation_abbreviation"] == row["abbreviation"]
            ],
        }
        for row in read_csv("constellations.csv")
    ]

    response = client.get("/constellations")
    assert response.status_code == 200
    assert response.json() == {"constellations": expected}


@pytest.mark.parametrize(
    "query, stars, constellations",
    [
        ("vega", ["Vega"], []),
        ("ベガ", ["Vega"], []),
        ("α Ori", ["Betelgeuse"], []),
        ("オリオン", [], ["Orion"]),
        ("SUMTRI", [], ["Summer Triangle"]),
        ("該当なし", [], []),
    ],
)
def test_search(client, query, stars, constellations):
    assert search_names(client, query=query) == (stars, constellations)


@pytest.mark.parametrize(
    "params, stars, constellations",
    [
        ({}, ["Bellatrix", "Alnilam"], ["Aquila"]),
        ({"type": "all"}, ["Bellatrix", "Alnilam"], ["Aquila"]),
        ({"type": "star"}, ["Bellatrix", "Alnilam"], []),
        ({"type": "constellation"}, [], ["Aquila"]),
    ],
)
def test_search_type(client, params, stars, constellations):
    assert search_names(client, query="la", **params) == (stars, constellations)


def test_search_result_fields(client):
    star = client.get("/search", params={"query": "Vega"}).json()["stars"][0]
    assert isinstance(star.pop("id"), int)
    assert isinstance(star.pop("constellation_id"), int)
    assert star == {
        "name": "Vega",
        "name_jp": "ベガ",
        "bayer_designation": "α Lyr",
        "right_ascension": 279.2346,
        "declination": 38.7836,
        "magnitude": 0.03,
    }

    body = client.get("/search", params={"query": "Lyra"}).json()
    constellation = body["constellations"][0]
    assert isinstance(constellation.pop("id"), int)
    assert constellation == {
        "name": "Lyra",
        "name_jp": "こと座",
        "abbreviation": "Lyr",
        "season": "夏",
        "description": "竪琴をかたどった星座。",
        "right_ascension_center": 279.2,
        "declination_center": 38.8,
    }


def test_search_requires_query(client):
    assert client.get("/search").status_code == 422


@pytest.mark.parametrize(
    "datetime_str, altitude, azimuth",
    [
        # 期待値は Skyfield を使わず、太陽位置の略算式で求めたもの
        ("2024-06-21T12:00:00+09:00", 77.20, 198.11),
        ("2024-12-21T09:00:00+09:00", 19.94, 141.39),
    ],
)
def test_stars_sun_position(client, datetime_str, altitude, azimuth):
    response = client.get(
        "/stars",
        params={
            "latitude": 35.6812,
            "longitude": 139.7671,
            "datetime_str": datetime_str,
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["observer"] == {
        "latitude": 35.6812,
        "longitude": 139.7671,
        "altitude": 0,
        "datetime": datetime_str,
    }
    assert body["sun_position"]["altitude"] == pytest.approx(altitude, abs=0.05)
    assert body["sun_position"]["azimuth"] == pytest.approx(azimuth, abs=0.05)


def test_stars_invalid_datetime(client):
    response = client.get(
        "/stars", params={"latitude": 35, "longitude": 139, "datetime_str": "abc"}
    )
    assert response.status_code == 400


def test_stars_requires_location(client):
    assert client.get("/stars").status_code == 422


def test_constellations_query_count(client):
    """星座や星座線の数に応じて問い合わせが増えない"""
    statements = []

    def record(conn, cursor, statement, *args):
        statements.append(statement)

    event.listen(engine, "before_cursor_execute", record)
    try:
        assert client.get("/constellations").status_code == 200
    finally:
        event.remove(engine, "before_cursor_execute", record)
    assert len(statements) == 3


@pytest.mark.parametrize("path", ["/constellations", "/search?query=vega"])
def test_database_error(client, monkeypatch, caplog, tmp_path, path):
    """DBエラーの詳細は応答に含めず、ログに残す"""
    broken_engine = create_engine(f"sqlite:///{tmp_path}/missing/test.db")

    def broken_db():
        with Session(broken_engine) as db:
            yield db

    monkeypatch.setitem(app.dependency_overrides, get_db, broken_db)
    response = client.get(path, headers={"Origin": "http://localhost:3002"})

    assert response.status_code == 500
    assert response.json() == {"detail": "データベースエラーが発生しました"}
    # CORSヘッダーがないと、ブラウザ側で500と判別できない
    assert "access-control-allow-origin" in response.headers
    assert "unable to open database file" in caplog.text
