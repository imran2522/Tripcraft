import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["app/**/*.{js,jsx,ts,tsx}", "components/**/*.{js,jsx,ts,tsx}"],
    rules: {
      // A justified eslint-disable is acceptable for non-user data (for example a theme preference).
      "no-restricted-globals": [
        "error",
        {
          name: "localStorage",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
        {
          name: "sessionStorage",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
        {
          name: "indexedDB",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
      ],
      "no-restricted-properties": [
        "error",
        {
          object: "window",
          property: "localStorage",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
        {
          object: "window",
          property: "sessionStorage",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
        {
          object: "window",
          property: "indexedDB",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
        {
          object: "document",
          property: "cookie",
          message:
            "Signed-in user data must be read from MongoDB on the server, not browser storage.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
