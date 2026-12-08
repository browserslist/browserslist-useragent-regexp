import { defineConfig } from '@trigen/oxlint'
import rootConfig from '../oxlint.config.ts'

export default defineConfig({
  ignorePatterns: ['.astro/', 'dist/'],
  extends: [rootConfig],
  env: {
    // The playground's scripts run in the browser, the docs' data and the configs at build time
    browser: true,
    node: true
  },
  overrides: [
    {
      // A component's frontmatter and scripts sit in its markup: the script's first line is
      // indented as the markup is, and a part needs no import to be a module
      files: ['**/*.astro'],
      globals: {
        Astro: 'readonly'
      },
      rules: {
        'import/unambiguous': 'off',
        'stylistic-js/indent': 'off',
        'stylistic-js/eol-last': 'off',
        'stylistic-js/no-trailing-spaces': 'off'
      }
    },
    {
      // A CSS module's declaration has the module's shape: its classes are the default export
      files: ['**/*.module.d.css.ts'],
      rules: {
        'import/no-default-export': 'off'
      }
    }
  ]
})
