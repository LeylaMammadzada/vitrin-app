import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:demo` bütün paneli tək HTML faylına yığır (brauzer demosu üçün).
export default defineConfig(({ mode }) => ({
  // Nisbi yollar: panel istənilən alt-ünvanda işləyir (məs. github.io/vitrin-app/admin/).
  base: './',
  plugins: [react(), ...(mode === 'demo' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'demo' ? 'dist-demo' : 'dist' },
}));
