import { defineConfig } from '@trigen/oxlint'
import rootConfig from '../oxlint.config.ts'

export default defineConfig({
  // Plain browser scripts of the demo, intentionally written for old browsers
  ignorePatterns: ['demojs/'],
  extends: [rootConfig],
  rules: {
    'eslint/no-console': 'off'
  }
})
