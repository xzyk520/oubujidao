import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // 素材以 /assets/... 绝对路径引用，base 保持一致
  base: '/',
  server: {
    port: 5273,
    strictPort: false,
    watch: {
      // Windows 下原生文件监听偶尔会被临时目录/杀软锁住而抛 EBUSY，
      // 轮询模式更稳，代价是一点点 CPU。
      usePolling: true,
      interval: 300,
      ignored: ['**/node_modules/**', '**/dist/**', '**/.*.tmpdir/**', '**/*.tmp'],
    },
  },
})
