from difflib import get_close_matches
from pathlib import Path
import pickle
from typing import Optional

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="Netflix AI Movie Recommender API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

with open(BASE_DIR / "movies.pkl", "rb") as f:
    raw_movies = pickle.load(f)

movies = raw_movies if isinstance(raw_movies, pd.DataFrame) else pd.DataFrame(raw_movies)
movies = movies.reset_index(drop=True)

with open(BASE_DIR / "similarity.pkl", "rb") as f:
    similarity = pickle.load(f)

TITLE_COL = (
    "title"
    if "title" in movies.columns
    else ("original_title" if "original_title" in movies.columns else movies.columns[0])
)
ID_COL = (
    "movie_id"
    if "movie_id" in movies.columns
    else ("id" if "id" in movies.columns else None)
)

titles_lower = movies[TITLE_COL].fillna("").astype(str).str.lower()
all_titles_list = movies[TITLE_COL].fillna("").astype(str).tolist()


def find_movie_index(query: str) -> Optional[int]:
    q = query.strip().lower()
    if not q:
        return None

    exact = movies.index[titles_lower == q].tolist()
    if exact:
        return int(exact[0])

    partial = movies.index[titles_lower.str.contains(q, regex=False)].tolist()
    if partial:
        return int(partial[0])

    close = get_close_matches(query.strip(), all_titles_list, n=1, cutoff=0.6)
    if close:
        matched = movies.index[movies[TITLE_COL].astype(str) == close[0]].tolist()
        if matched:
            return int(matched[0])

    return None


@app.get("/")
def root():
    return {
        "status": "ok",
        "movies_loaded": int(len(movies)),
        "title_column": TITLE_COL,
        "id_column": ID_COL,
        "docs": "/docs",
    }


@app.get("/health")
def health():
    return {"status": "healthy", "movies_loaded": int(len(movies))}


@app.get("/recommend")
def recommend(
    movie: str = Query(..., min_length=1, description="Movie title to search"),
    limit: int = Query(5, ge=1, le=10),
):
    idx = find_movie_index(movie)
    if idx is None:
        return {
            "query": movie,
            "matched_title": None,
            "recommendations": [],
            "message": "AI dataset mein is movie ka match nahi mila (model TMDB 5000 dataset par trained hai).",
        }

    distances = list(enumerate(similarity[idx]))
    ranked = sorted(distances, key=lambda x: float(x[1]), reverse=True)

    recommendations = []
    for rec_idx, score in ranked:
        if rec_idx == idx:
            continue
        row = movies.iloc[rec_idx]
        raw_id = row[ID_COL] if ID_COL is not None else None
        movie_id = int(raw_id) if raw_id is not None and pd.notna(raw_id) else None
        recommendations.append(
            {
                "title": str(row[TITLE_COL]),
                "movie_id": movie_id,
                "score": round(float(score), 3),
            }
        )
        if len(recommendations) >= limit:
            break

    return {
        "query": movie,
        "matched_title": str(movies.iloc[idx][TITLE_COL]),
        "recommendations": recommendations,
    }