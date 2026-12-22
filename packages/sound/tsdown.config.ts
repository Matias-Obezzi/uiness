import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/index.ts', 'src/react.tsx'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['react', 'react/jsx-runtime'],
  // Only the React entry is client code; the core has no React and imports safely anywhere.
  outputOptions: { banner: (chunk) => (chunk.name === 'react' ? "'use client';" : '') },
})
