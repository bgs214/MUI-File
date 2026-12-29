import React from "react";
import { createRoot } from "react-dom/client";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import App from "./App.jsx";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#5369d8", dark: "#4054bd", light: "#eef0ff" },
    secondary: { main: "#7483a8" },
    background: { default: "#f7f8fc", paper: "#ffffff" },
    text: { primary: "#20253a", secondary: "#798097" },
    divider: "#edf0f6",
    success: { main: "#279b78" }
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h4: { fontWeight: 750, letterSpacing: "-0.045em" },
    h5: { fontWeight: 720, letterSpacing: "-0.035em" },
    h6: { fontWeight: 700, letterSpacing: "-0.025em" },
    button: { fontWeight: 650, textTransform: "none" },
    body2: { lineHeight: 1.55 }
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: { borderRadius: 10, boxShadow: "none" },
        contained: { boxShadow: "none", "&:hover": { boxShadow: "none" } }
      }
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 16 } } },
    MuiCard: { styleOverrides: { root: { borderRadius: 16 } } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { borderRadius: 11, backgroundColor: "#fff" }
      }
    }
  }
});

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>
  </React.StrictMode>
);