import { createTheme, type CSSVariablesResolver } from "@mantine/core";

export const theme = createTheme({
  primaryShade: 8,
  defaultRadius: "md",
  activeClassName: "",
  black: "#212529",
  headings: { fontWeight: "600" },
  lineHeights: { xs: "16px", sm: "20px", xl: "28px" },
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { "--mantine-color-dimmed": "var(--mantine-color-gray-7)" },
  dark: { "--mantine-color-dimmed": "var(--mantine-color-dark-1)" },
});
