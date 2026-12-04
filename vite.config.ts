import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

declare const process: { env: Record<string, string | undefined> }

// No GitHub Pages o site fica em https://usuario.github.io/nome-do-repositorio/,
// então a publicação automática define BASE_PATH com essa subpasta.
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
  server: { port: 5173 },
})
