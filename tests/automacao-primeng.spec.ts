import { test as base, Page, chromium } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Carrega variáveis do .env
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

// ============================================================
// CONFIGURAÇÕES (lidas do arquivo .env)
// ============================================================
const URL_ALVO = process.env.URL_ALVO || 'https://www.comprasnet.gov.br';
const VALOR_INTERVALO = process.env.VALOR_INTERVALO || '0,05';
const CDP_PORT = process.env.CDP_PORT || '9222';
const DELAY_MS = parseInt(process.env.DELAY_MS || '500');

// Pasta para screenshots de erro
const SCREENSHOTS_DIR = path.resolve(__dirname, '..', 'test-results', 'screenshots');

// Número máximo de tentativas por item antes de desistir
const MAX_RETRIES = 3;

// ============================================================
// FIXTURE — conecta ao Chrome real via CDP
// ============================================================
const test = base.extend<{ page: Page }>({
    page: async ({ }, use) => {
        const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`);
        const context = browser.contexts()[0];
        const pages = context.pages();

        // Pega a última aba aberta (geralmente é a que você está usando)
        const targetPage = pages[pages.length - 1] || await context.newPage();
        await targetPage.bringToFront();

        await use(targetPage);
    },
});

// ============================================================
// TESTE PRINCIPAL
// ============================================================
test('Automação Sequencial PrimeNG', async ({ page }) => {
    test.setTimeout(0);

    console.log('🚀 Iniciando Automação Playwright via CDP...');
    console.log(`   URL alvo: ${URL_ALVO}`);
    console.log(`   Valor intervalo: ${VALOR_INTERVALO}`);
    console.log(`   Velocidade (DELAY_MS): ${DELAY_MS}ms`);
    console.log(`   Página atual: ${page.url()}`);
    console.log('');

    await page.waitForLoadState('load');

    // ─── 2. Expandir todos os itens ─────────────────────────
    console.log('📂 Expandindo itens...');
    const botoesExpandir = page.locator('[id^="btnExpandirItem"]');
    const countExpandir = await botoesExpandir.count();

    for (let i = 0; i < countExpandir; i++) {
        const btn = botoesExpandir.nth(i);
        if (await btn.isVisible()) {
            const icon = btn.locator('.fa-angle-down');
            if (await icon.count() > 0) {
                await btn.click();
                console.log(`  ✓ Item ${i + 1} expandido`);
                await page.waitForTimeout(DELAY_MS);
            }
        }
    }

    await page.waitForTimeout(DELAY_MS * 4);

    // ─── 3. Locators dinâmicos ──────────────────────────────
    const getDropdownPreco = (i: number) => page.locator('[id^="criterio-julgamento-item"]').nth(i);
    const getDropdownVariacao = (i: number) => page.locator('[id^="tipo-variacao-item"]').nth(i);
    const getInputValor = (i: number) => page.locator('input.intervalo-minimo').nth(i);
    const getBotaoSalvar = (i: number) => page.locator('button[id^="salvar-item"]').nth(i);

    const totalItens = await page.locator('[id^="criterio-julgamento-item"]').count();
    console.log(`📋 Total de itens a processar: ${totalItens}`);

    // ─── 4. Relatório de resultados ─────────────────────────
    const resultados: { item: number; status: 'sucesso' | 'falha'; tentativas: number; erro?: string }[] = [];

    // ─── 5. Loop principal (com retry) ──────────────────────
    for (let i = 0; i < totalItens; i++) {
        console.log(`\n>>> Processando Item ${i + 1} de ${totalItens} <<<`);

        let sucesso = false;

        for (let tentativa = 1; tentativa <= MAX_RETRIES; tentativa++) {
            try {
                if (tentativa > 1) {
                    console.log(`  🔄 Tentativa ${tentativa} de ${MAX_RETRIES}...`);
                    await page.waitForTimeout(1000);
                }

                const dropdownPreco = getDropdownPreco(i);
                if (await dropdownPreco.isVisible()) {
                    await selecionarDropdownPrimeNG(page, dropdownPreco, 'Menor Preço');
                    console.log('  ✓ Critério definido');
                }

                const dropdownVariacao = getDropdownVariacao(i);
                if (await dropdownVariacao.isVisible()) {
                    await selecionarDropdownPrimeNG(page, dropdownVariacao, 'Monetário');
                    console.log('  ✓ Variação definida');
                }

                const inputValor = getInputValor(i);
                if (await inputValor.isVisible()) {
                    await preencherInputPrimeNG(page, inputValor, VALOR_INTERVALO);
                    console.log('  ✓ Valor preenchido');
                }

                const btnSalvar = getBotaoSalvar(i);
                if (await btnSalvar.isVisible()) {
                    await btnSalvar.scrollIntoViewIfNeeded();
                    await btnSalvar.click();
                    console.log('  ✓ Item salvo');
                    await page.waitForTimeout(DELAY_MS * 3);
                }

                sucesso = true;
                resultados.push({ item: i + 1, status: 'sucesso', tentativas: tentativa });
                break; // sai do loop de retry

            } catch (error) {
                const mensagemErro = error instanceof Error ? error.message : String(error);

                if (tentativa === MAX_RETRIES) {
                    console.error(`  ✗ Erro no item ${i + 1} após ${MAX_RETRIES} tentativas:`, mensagemErro);
                    resultados.push({ item: i + 1, status: 'falha', tentativas: tentativa, erro: mensagemErro });

                    // Screenshot de erro em pasta dedicada
                    fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
                    const screenshotPath = path.join(SCREENSHOTS_DIR, `erro-item-${i + 1}.png`);
                    await page.screenshot({ path: screenshotPath });
                    console.log(`  📸 Screenshot salva: ${screenshotPath}`);
                }
            }
        }
    }

    // ─── 6. Relatório final ─────────────────────────────────
    const sucessos = resultados.filter(r => r.status === 'sucesso').length;
    const falhas = resultados.filter(r => r.status === 'falha').length;

    console.log('\n══════════════════════════════════════════════════════');
    console.log('📊 RELATÓRIO FINAL');
    console.log('══════════════════════════════════════════════════════');
    console.log(`  Total de itens:  ${totalItens}`);
    console.log(`  ✅ Sucessos:     ${sucessos}`);
    console.log(`  ❌ Falhas:       ${falhas}`);
    console.log('══════════════════════════════════════════════════════');

    // Salva relatório em JSON
    const relatorioDir = path.resolve(__dirname, '..', 'test-results');
    fs.mkdirSync(relatorioDir, { recursive: true });
    const relatorioPath = path.join(relatorioDir, 'resultado.json');
    fs.writeFileSync(relatorioPath, JSON.stringify({
        dataExecucao: new Date().toISOString(),
        urlAlvo: URL_ALVO,
        valorIntervalo: VALOR_INTERVALO,
        totalItens,
        sucessos,
        falhas,
        itens: resultados,
    }, null, 2), 'utf-8');
    console.log(`\n📄 Relatório salvo em: ${relatorioPath}`);

    console.log('\n🏁 Processo Finalizado!');
});

// ============================================================
// FUNÇÕES AUXILIARES
// ============================================================

async function selecionarDropdownPrimeNG(page: Page, triggerLocator: any, textoOpcao: string) {
    try {
        await triggerLocator.click();

        const opcaoLocator = page
            .locator('li.p-dropdown-item, li.ui-dropdown-item')
            .filter({ hasText: new RegExp(textoOpcao, 'i') });

        await opcaoLocator.first().waitFor({ state: 'visible', timeout: 5000 });
        await opcaoLocator.first().click();
        await page.waitForTimeout(DELAY_MS);

    } catch (error) {
        console.warn(`  ⚠ Falha ao selecionar "${textoOpcao}". Tentando fallback por texto...`);
        await page.getByText(new RegExp(textoOpcao, 'i')).first().click();
        await page.waitForTimeout(DELAY_MS);
    }
}

async function preencherInputPrimeNG(page: Page, inputLocator: any, valor: string) {
    const DELAY_MS = parseInt(process.env.DELAY_MS || '500');
    await inputLocator.scrollIntoViewIfNeeded();
    await inputLocator.click();
    await page.keyboard.press('Control+A');
    await page.keyboard.press('Delete');
    await inputLocator.type(valor, { delay: Math.max(20, DELAY_MS / 10) });
    await page.keyboard.press('Tab');
    await page.waitForTimeout(Math.max(200, DELAY_MS / 2));
}
