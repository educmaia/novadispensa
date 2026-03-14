# Automação PrimeNG com Playwright (via CDP)

Automação de formulários PrimeNG/Angular que conecta ao **seu Chrome real** já aberto, usando [Playwright](https://playwright.dev/) + Chrome DevTools Protocol.

## ⚡ Início Rápido

### 1. Instalar dependências

```bash
npm install
npx playwright install chromium
```

### 2. Configurar

Copie o arquivo `.env.example` para `.env` e edite com seus valores:

```bash
copy .env.example .env
```

```env
URL_ALVO=https://www.comprasnet.gov.br
VALOR_INTERVALO=0,05
CDP_PORT=9222
DELAY_MS=500
```

### 3. Abrir o Chrome com depuração

```bash
npm run chrome
```

> Isso abre uma instância limpa do Chrome na porta 9222. **Feche todas as janelas do Chrome antes de rodar!**
> Se preferir rodar manualmente:
> ```powershell
> & "C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir=C:\chrome-dev
> ```

### 4. Executar a automação

1. No Chrome aberto, **faça login e navegue até a página de execução** que deseja automatizar
2. No terminal, rode:

```bash
npm test
```

O script vai conectar ao Chrome, pegar a aba ativa e começar a preencher os itens automaticamente.

---

## 📁 Estrutura do Projeto

```
novadispensa/
├── .env                           ← Suas configurações (não commitado)
├── .env.example                   ← Modelo de configuração
├── tests/
│   └── automacao-primeng.spec.ts  ← Script principal
├── test-results/
│   ├── resultado.json             ← Relatório gerado após execução
│   └── screenshots/               ← Prints de erro por item
├── playwright.config.ts           ← Configurações do Playwright
├── package.json
└── tsconfig.json
```

---

## 🔧 Seletores Configuráveis

Se o HTML tiver IDs/classes diferentes, ajuste os locators em `automacao-primeng.spec.ts`:

| Elemento | Seletor Atual | Onde alterar |
|---|---|---|
| Botão expandir | `[id^="btnExpandirItem"]` | Loop de expansão |
| Dropdown critério | `[id^="criterio-julgamento-item"]` | `getDropdownPreco` |
| Dropdown variação | `[id^="tipo-variacao-item"]` | `getDropdownVariacao` |
| Input monetário | `input.intervalo-minimo` | `getInputValor` |
| Botão salvar | `button[id^="salvar-item"]` | `getBotaoSalvar` |
| Item dropdown | `li.p-dropdown-item` | `selecionarDropdownPrimeNG` |

---

## 🛠️ Solução de Problemas

| Problema | Solução |
|---|---|
| `ECONNREFUSED :9222` | Feche **todo** Chrome e rode `npm run chrome` novamente |
| Dropdown não abre | Inspecione o overlay no DevTools e ajuste o seletor |
| Input não aceita valor | Troque `.type()` por `.fill()` ou aumente o `delay` |
| Timeout | Aumente `actionTimeout` no `playwright.config.ts` |
| Aba errada selecionada | Verifique se o `URL_ALVO` no `.env` bate com o domínio da página aberta |

---

## 📊 Relatórios

Após cada execução, o script gera:
- **`test-results/resultado.json`** — Resumo com total de itens, sucessos, falhas e detalhes por item
- **`test-results/screenshots/erro-item-N.png`** — Screenshot de cada item que falhou
