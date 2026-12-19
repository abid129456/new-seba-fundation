import parser from "@typescript-eslint/parser";

export default [{
  files: ["**/*.ts", "**/*.tsx"],
  ignores: [".next/**", "node_modules/**"],
  languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
  rules: { "no-unused-vars": "off", "no-undef": "off" },
}];
