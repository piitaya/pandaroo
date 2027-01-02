import mantine from "postcss-preset-mantine";
import simpleVars from "postcss-simple-vars";

// An iPad says it cannot hover, even with a Pencil that can.
const pencilHover = {
  postcssPlugin: "pencil-hover",
  AtRule: {
    media(rule) {
      if (rule.params === "(hover: hover)")
        rule.params = "(hover: hover), (any-pointer: fine)";
    },
  },
};

export default {
  plugins: [
    mantine(),
    simpleVars({
      variables: {
        "mantine-breakpoint-xs": "36em",
        "mantine-breakpoint-sm": "48em",
        "mantine-breakpoint-md": "62em",
        "mantine-breakpoint-lg": "75em",
        "mantine-breakpoint-xl": "88em",
      },
    }),
    pencilHover,
  ],
};
