import antfu from "@antfu/eslint-config";
import jsxA11y from "eslint-plugin-jsx-a11y";
import promise from "eslint-plugin-promise";
import react from "eslint-plugin-react";

export default antfu(
  {
    type: "web",
    typescript: true,
    stylistic: {
      indent: 2,
      semi: true,
      quotes: "double",
    },
  },
  {
    ignores: ["**/node_modules", "**/.next", "**/dist", "**/coverage"],
    languageOptions: {
      parserOptions: {
        ecmaFeatures: { jsx: true },
        sourceType: "module",
        project: "./tsconfig.json",
      },
    },
    plugins: {
      react,
      jsxA11y,
      promise,
    },
    rules: {
      // ✅ React & JSX
      "react/react-in-jsx-scope": "off",
      "react/jsx-uses-react": "off",
      "react/jsx-key": "warn",
      "style/indent": "off",

      // ✅ Promise rules
      ...promise.configs.recommended.rules,

      // ✅ Best Practices
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "no-unused-vars": ["warn", { varsIgnorePattern: "^_" }],
      "no-empty-function": ["warn", { allow: ["arrowFunctions"] }],
      "eqeqeq": ["error", "always"],
      "default-case-last": "error",
      "no-useless-catch": "error",

      // ✅ TypeScript
      "ts/consistent-type-definitions": ["error", "type"],
      "ts/no-redeclare": "off",
      "ts/no-explicit-any": "warn",

      // ✅ Import Rules
      "import/no-unresolved": "off",

      // ✅ Unicorn & Clean Code
      "unicorn/filename-case": ["error", { case: "kebabCase" }],
      "unicorn/prefer-logical-operator-over-ternary": "warn",
      "unicorn/prefer-top-level-await": "warn",
      "unicorn/no-null": "off",
      "node/prefer-global/process": "off",
      "n/no-process-env": [
        "error",
        {
          allowedVariables: [
            "NEXT_PUBLIC_MAP_BOX_ACCESS_TOKEN",
            "NEXT_PUBLIC_URL",
          ],
        },
      ],
    },
  },
);
