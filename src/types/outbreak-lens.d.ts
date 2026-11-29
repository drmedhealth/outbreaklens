import type { DetailedHTMLProps, HTMLAttributes } from "react";

type OutbreakLensAttributes = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  place?: string;
  pathogens?: string;
  theme?: "light" | "dark" | "auto";
  "data-origin"?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "outbreak-lens": OutbreakLensAttributes;
    }
  }
}
