import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import { unified } from '@astrojs/markdown-remark'
import { Features } from 'lightningcss'
import { rehypeDocs } from './rehype.js'

export default defineConfig({
  site: 'https://browserslist-useragent-regexp.js.org',
  // Lossless: the default, 'jsx', drops the space at a line break between a word and a link
  compressHTML: true,
  integrations: [mdx(), sitemap()],
  markdown: {
    // CodeBlock highlights the docs' code, the fenced blocks' too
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
