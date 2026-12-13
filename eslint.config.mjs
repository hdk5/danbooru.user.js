import antfu from '@antfu/eslint-config';

export default antfu(
  {
    lessOpinionated: true,
    stylistic: {
      semi: true,
    },
    typescript: {
      tsconfigPath: 'tsconfig.json',
    },
    solid: true,
    formatters: {
      css: true,
      html: true,
      markdown: true,
    },
  },
  {
    // antfu's solid preset sets `project`, which clashes with the
    // `projectService` set by its typescript preset
    files: ['**/*.?([cm])[jt]sx'],
    languageOptions: {
      parserOptions: {
        project: null,
      },
    },
  },
);
