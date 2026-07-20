import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    exclude: ['tests/firestore/**', 'node_modules/**', 'dist/**'],
    coverage: { reporter: ['text', 'html'], include: ['collector/**/*.ts', 'src/**/*.{ts,tsx}'] },
  },
});
