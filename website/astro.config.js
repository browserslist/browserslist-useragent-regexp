import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import { unified } from '@astrojs/markdown-remark'
import { Features } from 'lightningcss'
import { rehypeDocs } from './rehype.js'

export default defineConfig({
  site: 'https://browserslist.github.io',
  base: '/browserslist-useragent-regexp',
  // Whitespace stays as written: the compressor drops the spaces between words and links
  compressHTML: false,
  integrations: [mdx()],
  markdown: {
    // The docs' code blocks are plain, as the design system draws them
    syntaxHighlight: false,
    processor: unified({
      rehypePlugins: [rehypeDocs]
    })
  },
  vite: {
    build: {
      // The verdicts' browser logos load when a verdict shows them, not inlined in the scripts
      assetsInlineLimit: filePath => (filePath.includes('/BrowserLogos/') ? false : undefined)
    },
    css: {
      transformer: 'lightningcss',
      lightningcss: {
        // light-dark() stays native, so a forced color-scheme reaches the tokens
        exclude: Features.LightDark,
        // A module's classes are its own, the names the page shares stay as written: a highlight's,
        // which Regex.ts registers in CSS.highlights, and a keyframes' (prefixed with the
        // component's name), as Lightning CSS stops renaming animation-name's references along
        // with custom identifiers
        cssModules: {
          customIdents: false,
          animation: false
        }
      }
    }
  }
})
