import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',

  // Sem timeout global — o script controla isso internamente
  timeout: 0,

  // Timeout para asserções (expect)
  expect: {
    timeout: 10000,
  },

  use: {
    // Timeout para ações individuais (cliques, preenchimentos, etc.)
    actionTimeout: 10000,

    // Tira screenshot automaticamente em caso de falha
    screenshot: 'only-on-failure',

    // Grava trace apenas na primeira nova tentativa após falha
    trace: 'on-first-retry',
  },

  // Sem "projects" — a conexão é feita via CDP no spec, não pelo config
});
