import antfu from "@antfu/eslint-config";
import promise from "eslint-plugin-promise";

export default antfu(
  {
    type: "node",
    typescript: true,
    stylistic: {
      indent: 2,
      semi: true,
      quotes: "double",
    },
  },
  {
    ignores: ["**/dist", "**/node_modules", "**/cache", "**/__tests__"],
    plugins: {
      promise,
    },
    rules: {
      "camelcase": ["error", { properties: "always" }],
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "perfectionist/sort-imports": ["error", { tsconfigRootDir: "." }],

      "ts/consistent-type-definitions": ["error", "type"],
      "ts/no-redeclare": "off",
      "ts/no-explicit-any": "warn",

      "require-await": "error",
      "no-return-await": "error",
      "no-async-promise-executor": "error",
      "promise/always-return": "warn",
      "promise/catch-or-return": "error",
      "promise/no-return-wrap": "error",
      "promise/no-nesting": "warn",

      "node/prefer-global/process": "off",
      "n/prefer-global/buffer": ["error", "always"],
      "n/no-process-env": [
        "error",
        {
          allowedVariables: [
            "MONGODB_URI",
            "PORT",
            "NODE_ENV",
            "SCRAPE_INTERVAL",
            "GEMINI_API_KEY",
          ],
        },
      ],

      // --- Clean Console Use ---
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-unused-vars": ["warn", { varsIgnorePattern: "^_" }],
      "no-empty-function": ["warn", { allow: ["arrowFunctions"] }],

      // --- Logical Cleanliness ---
      "eqeqeq": ["error", "always"],
      "no-useless-catch": "error",
      "default-case-last": "error",
      "no-implicit-coercion": "warn",

      // --- Optional but Helpful ---
      "import/no-unresolved": "off",
      "unicorn/prefer-top-level-await": "warn",
      "unicorn/no-null": "off",
      "unicorn/prefer-logical-operator-over-ternary": "warn",
    },
  },
);
