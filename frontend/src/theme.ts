import { Button, createTheme, type CSSVariablesResolver } from "@mantine/core";

const NEUTRAL_BUTTONS: Record<string, Record<string, string>> = {
  filled: {
    "--button-bg": "var(--button-main)",
    "--button-hover": "var(--button-main-hover)",
    "--button-color": "var(--mantine-color-body)",
  },
  light: {
    "--button-bg": "var(--button-quiet)",
    "--button-hover": "var(--button-quiet-hover)",
    "--button-color": "var(--mantine-color-text)",
  },
};

export const theme = createTheme({
  primaryColor: "gray",
  primaryShade: 8,
  defaultRadius: "md",
  radius: { md: "12px" },
  activeClassName: "",
  black: "#212529",
  components: {
    Button: Button.extend({
      vars: (_, { color, variant = "filled" }) => ({
        root: color ? {} : (NEUTRAL_BUTTONS[variant] ?? {}),
      }),
    }),
    Loader: { defaultProps: { color: "var(--muted)" } },
    Slider: { defaultProps: { color: "var(--control)" } },
    Switch: { defaultProps: { color: "var(--control)" } },
    Input: { styles: { wrapper: { "--input-bd-focus": "var(--focus)" } } },
  },
  headings: { fontWeight: "600" },
  lineHeights: { xs: "16px", sm: "20px", xl: "28px" },
});

export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: { "--mantine-color-dimmed": "var(--mantine-color-gray-7)" },
  dark: { "--mantine-color-dimmed": "var(--mantine-color-dark-1)" },
});
