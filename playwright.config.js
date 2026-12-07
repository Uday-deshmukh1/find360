import { defineConfig } from '@playwright/test';
export default defineConfig({
 testDir:'./tests/browser',fullyParallel:true,
 use:{baseURL:'http://127.0.0.1:3100',browserName:'chromium',channel:process.env.PLAYWRIGHT_CHANNEL||undefined},
 webServer:{command:'node scripts/serve.mjs',url:'http://127.0.0.1:3100',env:{PORT:'3100'},reuseExistingServer:false},
 reporter:'list'
});
