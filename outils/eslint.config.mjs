// Vérification automatique du code du site, depuis la racine du site : eslint -c outils/eslint.config.mjs assets/js
export default [
  {
    files: ['assets/js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        window: 'readonly', document: 'readonly', navigator: 'readonly', location: 'readonly', history: 'readonly',
        localStorage: 'readonly', sessionStorage: 'readonly', console: 'readonly', setTimeout: 'readonly',
          clearTimeout: 'readonly', setInterval: 'readonly',
        requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly', performance:
          'readonly', matchMedia: 'readonly',
        getComputedStyle: 'readonly', addEventListener: 'readonly', scrollTo: 'readonly', scrollY: 'readonly',
          innerWidth: 'readonly', devicePixelRatio: 'readonly',
        Intl: 'readonly', NodeFilter: 'readonly', IntersectionObserver: 'readonly', MutationObserver: 'readonly',
          fetch: 'readonly', Promise: 'readonly',
      },
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
      'no-redeclare': 'error',
      'no-shadow': 'warn',
      'prefer-const': 'error',
      'no-var': 'error',
      'eqeqeq': ['error', 'smart'],
      'no-implicit-globals': 'error',
      'no-empty': ['error', { allowEmptyCatch: true }],
    },
  },
];
