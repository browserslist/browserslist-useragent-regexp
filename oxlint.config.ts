import { defineConfig } from '@trigen/oxlint'
import baseConfig from '@trigen/oxlint-config'
import moduleConfig from '@trigen/oxlint-config/module'
import tsConfig from '@trigen/oxlint-config/typescript'
import testConfig from '@trigen/oxlint-config/test'

export default defineConfig({
  ignorePatterns: ['**/dist/', '**/package/', '**/coverage/'],
  options: {
    typeAware: true,
    typeCheck: true
  },
  env: {
    node: true
  },
  extends: [
    baseConfig,
    moduleConfig,
    tsConfig,
    testConfig
  ],
  rules: {
    'eslint/no-magic-numbers': 'off',
    'stylistic-js/array-element-newline': 'off',
    // Works only with strictNullChecks, which is not enabled yet
    'typescript/no-useless-default-assignment': 'off'
  }
})
