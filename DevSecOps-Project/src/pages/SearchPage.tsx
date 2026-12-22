import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardMedia from "@mui/material/CardMedia";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Container from "@mui/material/Container";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import { API_ENDPOINT_URL, TMDB_V3_API_KEY } from "src/constant";

interface TmdbMovie {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  release_date?: string;
  vote_average?: number;
}

interface AiRecItem {
  title: string;
  movie_id: number | null;
  score: number;
  poster_path?: string | null;
}

interface AiRecResponse {
  query: string;
  matched_title: string | null;
  recommendations: AiRecItem[];
  message?: string;
}

const ML_API_URL = import.meta.env.VITE_ML_API_URL || "http://localhost:8000";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";

function MovieCard({
  title,
  posterPath,
  badge,
  subtitle,
}: {
  title: string;
  posterPath?: string | null;
  badge?: string;
  subtitle?: string;
}) {
  return (
    <Card
      sx={{
        bgcolor: "#1f1f1f",
        color: "#fff",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        transition: "transform 0.2s",
        "&:hover": { transform: "scale(1.04)" },
      }}
    >
      {posterPath ? (
        <CardMedia
          component="img"
          image={`${TMDB_IMAGE_BASE}${posterPath}`}
          alt={title}
          sx={{ height: 270, objectFit: "cover" }}
        />
      ) : (
        <Box
          sx={{
            height: 270,
            bgcolor: "#2b2b2b",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: 2,
            textAlign: "center",
          }}
        >
          <Typography variant="body2" color="grey.400">
            {title}
          </Typography>
        </Box>
      )}
      <CardContent sx={{ p: 1.5, flexGrow: 1 }}>
        <Typography variant="subtitle2" fontWeight={600} noWrap title={title}>
          {title}
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 0.75 }}>
          {badge && (
            <Chip
              label={badge}
              size="small"
              sx={{
                bgcolor: "#e50914",
                color: "#fff",
                fontSize: "0.7rem",
                height: 22,
              }}
            />
          )}
          {subtitle && (
            <Typography variant="caption" color="grey.400">
              {subtitle}
            </Typography>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

const gridSx = {
  display: "grid",
  gridTemplateColumns: {
    xs: "repeat(2, 1fr)",
    sm: "repeat(3, 1fr)",
    md: "repeat(5, 1fr)",
  },
  gap: 2,
};

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();

  const [tmdbResults, setTmdbResults] = useState<TmdbMovie[]>([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState("");

  const [aiMatched, setAiMatched] = useState<string | null>(null);
  const [aiResults, setAiResults] = useState<AiRecItem[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [aiError, setAiError] = useState("");

  useEffect(() => {
    if (!query) {
      setTmdbResults([]);
      setAiResults([]);
      setAiMatched(null);
      setTmdbError("");
      setAiError("");
      setAiMessage("");
      return;
    }

    let cancelled = false;

    const loadTmdb = async () => {
      setTmdbLoading(true);
      setTmdbError("");
      try {
        const res = await fetch(
          `${API_ENDPOINT_URL}/search/movie?api_key=${TMDB_V3_API_KEY}&query=${encodeURIComponent(
            query
          )}`
        );
        if (!res.ok) throw new Error(`TMDB error: ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setTmdbResults((data.results || []).slice(0, 10));
        }
      } catch {
        if (!cancelled) {
          setTmdbResults([]);
          setTmdbError(
            "TMDB live results load nahi hue. .env API key ya network connection check karo."
          );
        }
      } finally {
        if (!cancelled) setTmdbLoading(false);
      }
    };

    const loadAi = async () => {
      setAiLoading(true);
      setAiError("");
      setAiMessage("");
      setAiMatched(null);
      try {
        const res = await fetch(
          `${ML_API_URL}/recommend?movie=${encodeURIComponent(query)}&limit=5`
        );
        if (!res.ok) throw new Error(`ML API error: ${res.status}`);
        const data: AiRecResponse = await res.json();

        const enriched = await Promise.all(
          (data.recommendations || []).map(async (item) => {
            if (!item.movie_id) return item;
            try {
              const pRes = await fetch(
                `${API_ENDPOINT_URL}/movie/${item.movie_id}?api_key=${TMDB_V3_API_KEY}`
              );
              if (!pRes.ok) return item;
              const pData = await pRes.json();
              return { ...item, poster_path: pData.poster_path ?? null };
            } catch {
              return item;
            }
          })
        );

        if (!cancelled) {
          setAiMatched(data.matched_title);
          setAiResults(enriched);
          setAiMessage(data.message || "");
        }
      } catch {
        if (!cancelled) {
          setAiResults([]);
          setAiError(
            "AI Recommender API connect nahi ho rahi. Check karo ki FastAPI port 8000 par chal rahi hai."
          );
        }
      } finally {
        if (!cancelled) setAiLoading(false);
      }
    };

    loadTmdb();
    loadAi();

    return () => {
      cancelled = true;
    };
  }, [query]);

  return (
    <Box sx={{ bgcolor: "#141414", minHeight: "100vh", pt: 14, pb: 6 }}>
      <Container maxWidth="xl">
        <Typography variant="h4" fontWeight={700} color="#fff" mb={1}>
          {query ? `Search results for "${query}"` : "Search Movies"}
        </Typography>
        <Typography variant="body2" color="grey.400" mb={4}>
          TMDB Live Results + AI/ML Content-Based Recommendations
        </Typography>

        {!query && (
          <Alert severity="info">
            Upar search bar mein koi movie naam likhkar Enter dabao (jaise:
            Avatar, Inception, Batman).
          </Alert>
        )}

        {query && (
          <>
            <Typography variant="h5" fontWeight={600} color="#fff" mb={2}>
              TMDB Live Results
            </Typography>
            {tmdbLoading && <CircularProgress color="error" size={32} />}
            {tmdbError && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                {tmdbError}
              </Alert>
            )}
            {!tmdbLoading && !tmdbError && tmdbResults.length === 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                TMDB par "{query}" ke liye koi movie nahi mili.
              </Alert>
            )}
            {!tmdbLoading && tmdbResults.length > 0 && (
              <Box sx={gridSx}>
                {tmdbResults.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    title={movie.title || movie.name || "Untitled"}
                    posterPath={movie.poster_path}
                    subtitle={
                      movie.release_date ? movie.release_date.slice(0, 4) : undefined
                    }
                    badge={
                      movie.vote_average
                        ? `TMDB ${movie.vote_average.toFixed(1)}`
                        : undefined
                    }
                  />
                ))}
              </Box>
            )}

            <Divider sx={{ my: 5, borderColor: "#333" }} />

            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2 }}>
              <Typography variant="h5" fontWeight={600} color="#fff">
                AI Recommended Movies
              </Typography>
              {aiMatched && (
                <Chip
                  label={`Based on: ${aiMatched}`}
                  size="small"
                  sx={{ bgcolor: "#2e7d32", color: "#fff" }}
                />
              )}
            </Box>
            {aiLoading && <CircularProgress color="error" size={32} />}
            {aiError && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {aiError}
              </Alert>
            )}
            {!aiLoading && !aiError && aiMessage && aiResults.length === 0 && (
              <Alert severity="info" sx={{ mb: 2 }}>
                {aiMessage}
              </Alert>
            )}
            {!aiLoading && aiResults.length > 0 && (
              <Box sx={gridSx}>
                {aiResults.map((rec, idx) => (
                  <MovieCard
                    key={`${rec.movie_id ?? rec.title}-${idx}`}
                    title={rec.title}
                    posterPath={rec.poster_path}
                    badge={`Match ${Math.round(rec.score * 100)}%`}
                    subtitle="AI Pick"
                  />
                ))}
              </Box>
            )}
          </>
        )}
      </Container>
    </Box>
  );
}