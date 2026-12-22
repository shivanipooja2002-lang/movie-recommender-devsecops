import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

export default function Footer() {
  return (
    <Box
      sx={{
        position: "relative",
        width: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        height: 120,
        bgcolor: "inherit",
        px: "60px",
        mt: 4,
      }}
    >
      <Box>
        <Divider>
          <Typography color="grey.500" variant="body2">
            AI &amp; DevSecOps Integration by{" "}
            <Box component="span" sx={{ color: "text.primary", fontWeight: 600 }}>
              Shivani Patel (BITS Pilani)
            </Box>
            {" | "}
            UI base:{" "}
            <Link
              href="https://github.com/crazy-man22"
              underline="hover"
              sx={{ color: "grey.400" }}
              target="_blank"
              rel="noopener noreferrer"
            >
              Crazy Man
            </Link>
          </Typography>
        </Divider>
      </Box>
    </Box>
  );
}
