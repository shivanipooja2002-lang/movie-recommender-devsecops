import { KeyboardEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { styled } from "@mui/material/styles";
import InputBase from "@mui/material/InputBase";
import SearchIcon from "@mui/icons-material/Search";

const Search = styled("div")(() => ({
  position: "relative",
  width: "100%",
  display: "flex",
  alignItems: "center",
}));

const SearchIconWrapper = styled("div")(({ theme }) => ({
  cursor: "pointer",
  padding: theme.spacing(0, 1),
  height: "100%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
  color: "inherit",
  "& .NetflixInputBase-input, & .MuiInputBase-input": {
    transition: theme.transitions.create("width", {
      duration: theme.transitions.duration.complex,
      easing: theme.transitions.easing.easeIn,
    }),
  },
}));

export default function SearchBox() {
  const [isFocused, setIsFocused] = useState(false);
  const [query, setQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>();
  const navigate = useNavigate();

  const runSearch = () => {
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleClickSearchIcon = () => {
    if (query.trim()) {
      runSearch();
    } else {
      searchInputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runSearch();
    }
  };

  const isExpanded = isFocused || query.length > 0;

  return (
    <Search
      sx={
        isExpanded
          ? { border: "1px solid white", backgroundColor: "black" }
          : {}
      }
    >
      <SearchIconWrapper
        onMouseDown={(e) => e.preventDefault()}
        onClick={handleClickSearchIcon}
      >
        <SearchIcon />
      </SearchIconWrapper>
      <StyledInputBase
        inputRef={searchInputRef}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Titles, people, genres"
        sx={{
          "& .NetflixInputBase-input, & .MuiInputBase-input": {
            width: isExpanded ? "20ch" : 0,
            paddingRight: isExpanded ? 1 : 0,
          },
        }}
        inputProps={{
          "aria-label": "search",
          onKeyDown: handleKeyDown,
          onFocus: () => setIsFocused(true),
          onBlur: () => setIsFocused(false),
        }}
      />
    </Search>
  );
}