const { test, expect } = require("@playwright/test");

function calcularCnpjAlfanumericoValido(base12) {
    const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    const calcularDigito = (texto, pesos) => {
        let soma = 0;
        for (let i = 0; i < pesos.length; i += 1) {
            soma += (texto.charCodeAt(i) - 48) * pesos[i];
        }
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const limpo = base12.toUpperCase();
    const dv1 = calcularDigito(limpo, pesos1);
    const dv2 = calcularDigito(`${limpo}${dv1}`, pesos2);
    return `${limpo}${dv1}${dv2}`;
}

async function obterIdsDuplicados(page) {
    return page.evaluate(() => {
        const ids = Array.from(document.querySelectorAll("[id]")).map((el) => el.id);
        const vistos = new Set();
        const duplicados = [];
        for (const id of ids) {
            if (vistos.has(id)) {
                duplicados.push(id);
            }
            vistos.add(id);
        }
        return duplicados;
    });
}

async function verificarSemRolagemHorizontal(page) {
    const medidas = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth
    }));
    expect(medidas.scrollWidth).toBeLessThanOrEqual(medidas.clientWidth);
}

async function entrarEmModoDemonstracao(page, usarToque = false) {
    const btnEntrar = page.locator("#btnEntrarCorporativo");
    await expect(page.locator("#telaLoginCorporativo")).toBeVisible();
    await expect(page.locator("#conteudoPortalCorrecoes")).toBeHidden();

    if (usarToque) {
        await btnEntrar.tap();
    } else {
        await btnEntrar.click();
    }

    await expect(page.locator("#conteudoPortalCorrecoes")).toBeVisible();
    await expect(page.locator("#telaLoginCorporativo")).toBeHidden();
}

test.describe("Portal de Correções — Suíte E2E", () => {
    test("Acesso demonstrativo SSO: tela inicial, entrada, identificação no cabeçalho, saída, limpeza, novo acesso e responsividade", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const requisicoesNaoGet = [];
        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });

        await page.goto("/");

        const telaLogin = page.locator("#telaLoginCorporativo");
        const conteudoPortal = page.locator("#conteudoPortalCorrecoes");
        const btnEntrar = page.locator("#btnEntrarCorporativo");
        const btnSair = page.locator("#btnSairPortal");

        // Tela de login exibida inicialmente e Portal oculto
        await expect(telaLogin).toBeVisible();
        await expect(conteudoPortal).toBeHidden();
        await expect(telaLogin).toContainText("Portal de Correções");
        await expect(telaLogin).toContainText("Ambiente de demonstração");
        await expect(telaLogin).toContainText("Acesso destinado a colaboradores autorizados.");
        await expect(telaLogin).toContainText("Autenticação corporativa (Microsoft Entra ID) ainda não implementada.");
        await expect(btnEntrar).toContainText("Entrar com conta corporativa");
        await expect(telaLogin.locator('input[type="password"]')).toHaveCount(0);

        // Altura mínima de 48px e ausência de rolagem horizontal na tela de login em todos os viewports solicitados
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 820, height: 1180 },
            { width: 1024, height: 768 },
            { width: 1180, height: 820 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const boxBtn = await btnEntrar.boundingBox();
            expect(boxBtn.height).toBeGreaterThanOrEqual(48);
        }

        await page.setViewportSize({ width: 768, height: 1024 });

        // Entrada demonstrativa com indicador de carregamento
        await btnEntrar.tap();
        await expect(btnEntrar).toBeDisabled();
        await expect(btnEntrar).toHaveAttribute("aria-busy", "true");
        await expect(page.locator("#statusLoginDemo")).toBeVisible();

        // Transição abre o Portal e preenche cabeçalho + Solicitante readonly
        await expect(conteudoPortal).toBeVisible();
        await expect(telaLogin).toBeHidden();
        await expect(page.locator("#nomeUsuarioCabecalho")).toHaveText("Usuário Demonstração");
        await expect(page.locator("#emailUsuarioCabecalho")).toHaveText("demo@example.invalid");

        const campoSolicitante = page.locator("#solicitante");
        await expect(campoSolicitante).toHaveValue("demo@example.invalid");
        await expect(campoSolicitante).toHaveAttribute("readonly", "");

        // Responsividade e área de toque do botão Sair no cabeçalho do Portal
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 820, height: 1180 },
            { width: 1024, height: 768 },
            { width: 1180, height: 820 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const boxSair = await btnSair.boundingBox();
            expect(boxSair.height).toBeGreaterThanOrEqual(48);
        }

        await page.setViewportSize({ width: 768, height: 1024 });

        // Ausência de autenticação real (sem localStorage, sessionStorage ou cookies)
        const armazenamentoPosEntrada = await page.evaluate(() => ({
            localStorageKeys: Object.keys(window.localStorage),
            sessionStorageKeys: Object.keys(window.sessionStorage),
            cookies: document.cookie
        }));
        expect(armazenamentoPosEntrada.localStorageKeys).toEqual([]);
        expect(armazenamentoPosEntrada.sessionStorageKeys).toEqual([]);
        expect(armazenamentoPosEntrada.cookies).toBe("");
        expect(page.url()).not.toContain("login.microsoftonline.com");

        // Preencher dados nos dois formulários e gerar múltiplas linhas/participantes antes de sair
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await page.locator("#novoBeneficiario-1").fill("Dra. Ana Paula");
        await page.locator("#justificativaCorrecao-1").fill("Dados da sessão anterior");
        await page.locator("#btnAdicionar").tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(2);

        await page.locator("#btnVoltarIdentificacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-8");
        await page.locator("#valorTotalParticipantes").fill("15000");
        await page.locator("#quantidadeParticipantes").fill("2");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(2);

        // Clicar em Sair encerra o estado demonstrativo, retorna ao login e limpa dados anteriores
        await btnSair.tap();
        await expect(telaLogin).toBeVisible();
        await expect(conteudoPortal).toBeHidden();
        await expect(btnEntrar).toBeEnabled();

        // Novo acesso demonstrativo deve encontrar todos os formulários e seleções limpos
        await entrarEmModoDemonstracao(page, true);
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator("#etapaPreenchimento")).toBeHidden();
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        await expect(page.locator('input[name="tipoAlteracao"]:checked')).toHaveCount(0);
        await expect(campoSolicitante).toHaveValue("demo@example.invalid");

        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(1);
        await expect(page.locator("#codigoLinha-1")).toHaveValue("");
        await expect(page.locator("#justificativaCorrecao-1")).toHaveValue("");
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator(".campo-correcao:checked")).toHaveCount(0);

        await page.locator("#btnVoltarIdentificacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(page.locator("#codigoConcurParticipantes")).toHaveValue("");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("");
        await expect(page.locator("#quantidadeParticipantes")).toHaveValue("");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(0);

        // Garantir que os formulários continuam funcionando perfeitamente no novo acesso
        await page.locator("#btnVoltarIdentificacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await page.locator("#codigoLinha-1").fill("KNK7YI-3.1");
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator('label:has(.campo-correcao[value="uf"])').tap();
        await page.locator("#novaUf-1").selectOption("MG");
        await page.locator("#justificativaCorrecao-1").fill("Novo acesso válido");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("KNK7YI-3.1");

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);

        await context.close();
    });

    test("Etapa 1: avanço automático por cartão, botão Avançar, re-seleção, troca de tipo, teclado e preservação de dados", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        page.on("pageerror", (err) => errosPagina.push(err.message));

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // Monitorar quantas vezes a Etapa 2 se torna visível / recebe aria-current="step"
        await page.evaluate(() => {
            window.__transicoesEtapa2 = 0;
            const step2El = document.querySelector('[data-step="2"]');
            const observer = new MutationObserver((mutations) => {
                for (const m of mutations) {
                    if (
                        m.type === "attributes" &&
                        m.attributeName === "data-step-state" &&
                        step2El?.dataset.stepState === "active"
                    ) {
                        window.__transicoesEtapa2 += 1;
                    }
                }
            });
            if (step2El) {
                observer.observe(step2El, { attributes: true });
            }
        });

        const step1 = page.locator('[data-step="1"]');
        const step2 = page.locator('[data-step="2"]');
        const step3 = page.locator('[data-step="3"]');
        const labelCorrecao = page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])');
        const labelParticipantes = page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])');
        const radioCorrecao = page.locator('input[name="tipoAlteracao"][value="correcao_informacoes"]');
        const radioParticipantes = page.locator('input[name="tipoAlteracao"][value="alteracao_participantes"]');

        await expect(step1).toHaveAttribute("data-step-state", "active");
        await expect(step1).toHaveAttribute("aria-current", "step");
        await expect(step2).toHaveAttribute("data-step-state", "pending");
        await expect(step3).toHaveAttribute("data-step-state", "pending");

        // Botão Avançar sem seleção deve exigir tipo de alteração
        await page.locator("#btnAvancarEtapa1").click();
        const erroTipo = page.locator("#erroTipoAlteracao");
        await expect(erroTipo).toBeVisible();
        await expect(erroTipo).toContainText("Selecione um tipo de alteração para continuar.");
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator("#etapaPreenchimento")).toBeHidden();

        // Valores / Rateio deve permanecer temporariamente oculta e desabilitada
        const opcaoRateio = page.locator('input[name="tipoAlteracao"][value="alteracao_rateio"]');
        await expect(page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_rateio"])')).toBeHidden();
        await expect(opcaoRateio).toBeDisabled();

        // Navegação por teclado (setas) NÃO deve disparar avanço automático
        await radioCorrecao.focus();
        await page.keyboard.press("ArrowRight");
        await expect(radioParticipantes).toBeChecked();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator("#etapaPreenchimento")).toBeHidden();
        await page.keyboard.press("ArrowLeft");
        await expect(radioCorrecao).toBeChecked();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();

        // Cenário 1: Tocar no cartão Correção de informações avança automaticamente para Etapa 2
        await labelCorrecao.tap();
        await expect(erroTipo).toBeHidden();
        await expect(page.locator("#etapaIdentificacao")).toBeHidden();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#formCorrecaoInformacoes")).toBeVisible();
        await expect(page.locator("#formAlteracaoParticipantes")).toBeHidden();
        await expect(step1).toHaveAttribute("data-step-state", "completed");
        await expect(step2).toHaveAttribute("data-step-state", "active");
        await expect(step2).toHaveAttribute("aria-current", "step");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(1);

        // Preencher dado em Correção de informações e voltar para Etapa 1
        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#btnVoltarIdentificacao").click();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(radioCorrecao).toBeChecked();

        // Cenário 3: Voltar e avançar usando o botão Avançar preservando os dados
        await page.locator("#btnAvancarEtapa1").click();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#formCorrecaoInformacoes")).toBeVisible();
        await expect(page.locator("#codigoLinha-1")).toHaveValue("KNK7YI-1.1");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(2);

        // Cenário 4: Voltar e tocar/clicar novamente no cartão JÁ selecionado para avançar automaticamente
        await page.locator("#btnVoltarIdentificacao").click();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(radioCorrecao).toBeChecked();
        await labelCorrecao.tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#formCorrecaoInformacoes")).toBeVisible();
        await expect(page.locator("#codigoLinha-1")).toHaveValue("KNK7YI-1.1");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(3);

        // Cenário 5 e 2: Voltar e selecionar o outro cartão (Alteração de participantes)
        await page.locator("#btnVoltarIdentificacao").click();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await labelParticipantes.tap();
        await expect(radioParticipantes).toBeChecked();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#formAlteracaoParticipantes")).toBeVisible();
        await expect(page.locator("#formCorrecaoInformacoes")).toBeHidden();
        await expect(step1).toHaveAttribute("data-step-state", "completed");
        await expect(step2).toHaveAttribute("data-step-state", "active");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(4);

        // Preencher dado em Alteração de participantes e alternar de volta para confirmar preservação independente
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-9");
        await page.locator("#btnVoltarIdentificacao").click();
        await labelCorrecao.click();
        await expect(page.locator("#formCorrecaoInformacoes")).toBeVisible();
        await expect(page.locator("#formAlteracaoParticipantes")).toBeHidden();
        await expect(page.locator("#codigoLinha-1")).toHaveValue("KNK7YI-1.1");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(5);

        // Voltar novamente e dar duplo clique rápido no cartão Alteração de participantes: deve gerar apenas 1 transição
        await page.locator("#btnVoltarIdentificacao").click();
        await labelParticipantes.dblclick();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#formAlteracaoParticipantes")).toBeVisible();
        await expect(page.locator("#codigoConcurParticipantes")).toHaveValue("KNK7YI-9");
        expect(await page.evaluate(() => window.__transicoesEtapa2)).toBe(6);

        // Sem rolagem horizontal em iPad retrato (768px), paisagem (1024px) e mobile (390px)
        await verificarSemRolagemHorizontal(page);
        await page.setViewportSize({ width: 1024, height: 768 });
        await verificarSemRolagemHorizontal(page);
        await page.setViewportSize({ width: 390, height: 844 });
        await verificarSemRolagemHorizontal(page);

        // Ausência de elementos legados removidos
        await expect(page.locator("#btnEnviar")).toHaveCount(0);
        await expect(page.locator('link[href*="style.css"]')).toHaveCount(0);
        expect(errosPagina).toEqual([]);

        await context.close();
    });

    test("Correção de informações: validações, limpeza imediata, acessibilidade, múltiplas linhas e payload JSON", async ({ page }) => {
        const errosPagina = [];
        const jsonsCapturados = [];
        const requisicoesPost = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesPost.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            if (msg.type() === "log" && msg.text().includes("JSON gerado (Correção de informações):")) {
                const args = msg.args();
                if (args.length >= 2) {
                    jsonsCapturados.push(await args[1].jsonValue());
                }
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page);
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').click();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();

        // Submeter revisão vazia para acionar validação e foco
        await page.locator("#btnRevisarSolicitacao").click();

        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        const campoCodigo = linha1.locator("#codigoLinha-1");
        const erroCodigo = linha1.locator("#erro-codigoLinha-1");
        const grupoCheckboxes = linha1.locator(".grupo-campos-correcao");
        const erroCheckboxes = linha1.locator("#erro-camposCorrecao-1");

        await expect(campoCodigo).toBeFocused();
        await expect(campoCodigo).toHaveAttribute("aria-invalid", "true");
        await expect(campoCodigo).toHaveAttribute("aria-describedby", "erro-codigoLinha-1");
        await expect(erroCodigo).toHaveText("O Código CONCUR é obrigatório.");
        await expect(grupoCheckboxes).toHaveAttribute("aria-invalid", "true");
        await expect(erroCheckboxes).toHaveText("Selecione pelo menos uma informação para corrigir.");

        // Digitar valor ainda inválido não deve limpar o erro
        await campoCodigo.fill("ABC");
        await expect(campoCodigo).toHaveClass(/is-invalid/);
        await expect(campoCodigo).toHaveAttribute("aria-invalid", "true");
        await expect(erroCodigo).toHaveText("Código CONCUR inválido. Utilize o formato KNK7YI-1.1.");

        // Digitar código CONCUR válido deve limpar imediatamente
        await campoCodigo.fill("KNK7YI-1.1");
        await expect(campoCodigo).not.toHaveClass(/is-invalid/);
        await expect(campoCodigo).toHaveAttribute("aria-invalid", "false");
        await expect(campoCodigo).not.toHaveAttribute("aria-describedby", /erro-/);
        await expect(erroCodigo).toHaveText("");

        // Selecionar checkbox deve limpar imediatamente o erro do grupo
        await linha1.locator('label:has(.campo-correcao[value="conselho"])').click();
        await expect(grupoCheckboxes).not.toHaveClass(/is-invalid/);
        await expect(grupoCheckboxes).toHaveAttribute("aria-invalid", "false");
        await expect(erroCheckboxes).toHaveText("");

        // Selecionar também CNPJ e Valor
        await linha1.locator('label:has(.campo-correcao[value="cnpj"])').click();
        await linha1.locator('label:has(.campo-correcao[value="valor"])').click();

        // Conferir inputmode para iPad
        await expect(linha1.locator("#novoCnpj-1")).toHaveAttribute("inputmode", "text");
        await expect(linha1.locator("#novoCnpj-1")).toHaveAttribute("autocapitalize", "characters");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveAttribute("inputmode", "numeric");
        await expect(linha1.locator("#novoValorCorrecao-1")).toHaveAttribute("inputmode", "numeric");

        // Validar com campos dinâmicos vazios e checar mensagem da UF do conselho
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(linha1.locator("#erro-novoNumeroConselho-1")).toHaveText("Informe o número do Conselho de Classe.");
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("Selecione a nova UF do conselho.");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveAttribute("aria-invalid", "true");

        // Preencher justificativa primeiro e corrigir UF do conselho (não deve apagar justificativa)
        await linha1.locator("#justificativaCorrecao-1").fill("Ajuste cadastral auditado");
        await linha1.locator("#novoEstadoConselho-1").selectOption("SP");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveAttribute("aria-invalid", "false");
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("");
        await expect(linha1.locator("#justificativaCorrecao-1")).toHaveValue("Ajuste cadastral auditado");

        // Preencher Conselho preservando zeros à esquerda, CNPJ alfanumérico e Valor
        await linha1.locator("#novoNumeroConselho-1").fill("001234");
        const cnpjAlnum = calcularCnpjAlfanumericoValido("12ABC3450001");
        await linha1.locator("#novoCnpj-1").fill(cnpjAlnum.toLowerCase());
        await expect(linha1.locator("#novoCnpj-1")).toHaveValue(
            `12.ABC.345/0001-${cnpjAlnum.slice(12)}`
        );
        await linha1.locator("#novoValorCorrecao-1").fill("25000");
        await expect(linha1.locator("#novoValorCorrecao-1")).toHaveValue("R$ 250,00");

        // Adicionar Linha 2 e validar independência + IDs únicos
        await page.locator("#btnAdicionar").click();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(2);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        await page.locator("#btnRevisarSolicitacao").click();
        await expect(linha1.locator("#codigoLinha-1")).not.toHaveClass(/is-invalid/);
        await expect(page.locator("#codigoLinha-2")).toHaveClass(/is-invalid/);

        // Remover Linha 2 e seguir para Etapa 3 (Revisão)
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1).locator(".btn-remover-linha-dinamica").click();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(1);

        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator('[data-step="3"]')).toHaveAttribute("data-step-state", "active");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("KNK7YI-1.1");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("001234 - SP");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("R$ 250,00");

        // Confirmar solicitação e verificar transição para Tela de Conclusão
        await page.locator("#btnConfirmarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        await expect(page.locator("#etapaConclusao")).toBeFocused();
        await expect(page.locator("#etapaConclusao")).toContainText("Solicitação preparada com sucesso!");
        await expect(page.locator('[data-step="1"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step="2"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step="3"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step][aria-current="step"]')).toHaveCount(0);

        expect(jsonsCapturados).toHaveLength(1);
        const payload = JSON.parse(jsonsCapturados[0]);
        expect(payload.solicitante).toBe("demo@example.invalid");
        expect(payload.tipoAlteracao).toBe("correcao_informacoes");
        expect(payload.registros).toHaveLength(1);
        expect(payload.registros[0]).toMatchObject({
            registro: 1,
            codigoConcur: "KNK7YI-1.1",
            justificativa: "Ajuste cadastral auditado",
            correcoes: {
                conselho: {
                    numeroConselho: "001234",
                    estadoConselho: "SP"
                },
                cnpj: cnpjAlnum,
                valor: 25000
            }
        });
        expect(requisicoesPost).toEqual([]);
        expect(errosPagina).toEqual([]);
    });

    test("Alteração de participantes: rateio automático, modal acessível com focus trap, revisão e payload JSON", async ({ page }) => {
        const errosPagina = [];
        const jsonsCapturados = [];
        const requisicoesPost = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesPost.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            if (msg.type() === "log" && msg.text().includes("JSON gerado (Alteração de participantes):")) {
                const args = msg.args();
                if (args.length >= 2) {
                    jsonsCapturados.push(await args[1].jsonValue());
                }
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page);
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').click();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();

        await expect(page.locator("#valorTotalParticipantes")).toHaveAttribute("inputmode", "numeric");
        await expect(page.locator("#quantidadeParticipantes")).toHaveAttribute("inputmode", "numeric");

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-2");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("R$ 100,00");

        await page.locator("#quantidadeParticipantes").fill("3");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(3);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Rateio automático com soma exata (33,34 + 33,33 + 33,33 = 100,00)
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 33,34");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 33,33");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 33,33");
        await expect(page.locator("#participante-1-cnpj")).toHaveAttribute("inputmode", "text");
        await expect(page.locator("#participante-1-cnpj")).toHaveAttribute("autocapitalize", "characters");

        // Validar campos vazios e checar ARIA com IDs únicos por participante
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute("aria-describedby", "erro-participante-1-beneficiario");
        await expect(page.locator("#participante-2-beneficiario")).toHaveAttribute("aria-describedby", "erro-participante-2-beneficiario");
        await expect(page.locator("#participante-3-beneficiario")).toHaveAttribute("aria-describedby", "erro-participante-3-beneficiario");

        // Preencher Participante 3 e testar modal de confirmação + focus trap + retorno de foco
        await page.locator("#participante-3-beneficiario").fill("Dra. Marina Souza");
        await page.locator("#quantidadeParticipantes").focus();
        await page.locator("#quantidadeParticipantes").fill("2");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");

        const modal = page.locator("#modalConfirmarDescarteParticipantes");
        const btnCancelar = page.locator("#btnCancelarDescarteParticipantes");
        const btnConfirmarDescarte = page.locator("#btnConfirmarDescarteParticipantes");

        await expect(modal).toBeVisible();
        await expect(modal).toHaveAttribute("aria-modal", "true");
        await expect(btnCancelar).toBeFocused();

        await page.keyboard.press("Tab");
        await expect(btnConfirmarDescarte).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(btnCancelar).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        await expect(btnConfirmarDescarte).toBeFocused();

        // Escape fecha modal, restaura 3 e devolve foco ao campo de quantidade
        await page.keyboard.press("Escape");
        await expect(modal).toBeHidden();
        await expect(page.locator("#quantidadeParticipantes")).toBeFocused();
        await expect(page.locator("#quantidadeParticipantes")).toHaveValue("3");

        // Confirmar descarte reduz para 2 e recalcula para R$ 50,00 cada
        await page.locator("#quantidadeParticipantes").fill("2");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");
        await expect(modal).toBeVisible();
        await btnConfirmarDescarte.click();
        await expect(blocos).toHaveCount(2);
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 50,00");

        // Preencher Participante 1 (Beneficiário)
        await page.locator("#participante-1-beneficiario").fill("Dr. João Silva");
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-numeroConselho").fill("009876");
        await page.locator("#participante-1-estadoConselho").selectOption("RJ");
        await page.locator("#participante-1-uf").selectOption("RJ");
        await page.locator("#participante-1-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-data").fill("2026-11-10");

        // Preencher Participante 2 (Empresa com CNPJ alfanumérico)
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("98XYZ1230001");
        await page.locator("#participante-2-beneficiario").fill("Instituto Medico Beta");
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-2-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-2-uf").selectOption("SP");
        await page.locator("#participante-2-tipoDespesa").selectOption("educacao_continuada");
        await page.locator("#participante-2-data").fill("2026-11-11");

        await page.locator("#justificativaParticipantes").fill("Inclusão de instituição coparticipante");

        // Avançar para Revisão e confirmar
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("KNK7YI-2");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Dr. João Silva");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Instituto Medico Beta");

        await page.locator("#btnConfirmarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        await expect(page.locator("#etapaConclusao")).toBeFocused();
        await expect(page.locator("#etapaConclusao")).toContainText("Solicitação preparada com sucesso!");

        expect(jsonsCapturados).toHaveLength(1);
        const payload = JSON.parse(jsonsCapturados[0]);
        expect(payload).toMatchObject({
            solicitante: "demo@example.invalid",
            tipoAlteracao: "alteracao_participantes",
            codigoConcur: "KNK7YI-2",
            valorTotal: 10000,
            quantidadeParticipantes: 2,
            justificativa: "Inclusão de instituição coparticipante"
        });
        expect(payload.participantes).toHaveLength(2);
        expect(payload.participantes[0]).toEqual({
            numero: 1,
            nomeBeneficiario: "Dr. João Silva",
            tipoParticipante: "beneficiario",
            uf: "RJ",
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
            data: "2026-11-10",
            numeroConselho: "009876",
            estadoConselho: "RJ"
        });
        expect(payload.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "Instituto Medico Beta",
            tipoParticipante: "empresa",
            uf: "SP",
            valor: 5000,
            tipoDespesa: "educacao_continuada",
            data: "2026-11-11",
            cnpj: cnpjEmpresa
        });
        expect(requisicoesPost).toEqual([]);
        expect(errosPagina).toEqual([]);
    });

    test("Tela de conclusão: geração única de JSON, bloqueio de duplicidade, confirmação inválida, Nova solicitação, Fechar e responsividade iPad", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCapturados = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            if (msg.type() === "log" && msg.text().includes("JSON gerado (")) {
                const args = msg.args();
                if (args.length >= 2) {
                    jsonsCapturados.push(await args[1].jsonValue());
                }
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // Preencher Correção de informações (com 2 linhas) e avançar para Revisão
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator('label:has(.campo-correcao[value="valor"])').tap();
        await page.locator("#novoValorCorrecao-1").fill("15000");
        await page.locator("#justificativaCorrecao-1").fill("Linha 1 válida");

        await page.locator("#btnAdicionar").tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(2);
        await page.locator("#codigoLinha-2").fill("KNK7YI-1.2");
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1).locator('label:has(.campo-correcao[value="uf"])').tap();
        await page.locator("#novaUf-2").selectOption("SP");
        await page.locator("#justificativaCorrecao-2").fill("Linha 2 válida");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        // Confirmação inválida: simular pendência antes de confirmar -> deve voltar ao Preenchimento sem abrir Conclusão nem gerar JSON
        await page.evaluate(() => {
            const campo = document.getElementById("codigoLinha-1");
            if (campo) {
                campo.value = "";
            }
            if (typeof confirmarSolicitacao === "function") {
                confirmarSolicitacao();
            }
        });
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#etapaConclusao")).toBeHidden();
        await expect(page.locator("#codigoLinha-1")).toHaveClass(/is-invalid/);
        await expect(page.locator("#btnConfirmarSolicitacao")).toBeEnabled();
        expect(jsonsCapturados).toHaveLength(0);

        // Corrigir campo e voltar à Revisão
        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        // Duplo clique rápido em Confirmar solicitação deve gerar JSON apenas uma vez e exibir Conclusão
        await page.locator("#btnConfirmarSolicitacao").dblclick();

        const etapaConclusao = page.locator("#etapaConclusao");
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        await expect(etapaConclusao).toBeVisible();
        await expect(etapaConclusao).toBeFocused();
        await expect(etapaConclusao).toContainText("Solicitação preparada com sucesso!");
        await expect(etapaConclusao).toContainText("As informações foram validadas e preparadas para processamento.");
        await expect(etapaConclusao).toContainText("Ambiente de demonstração: esta solicitação ainda não foi enviada ou registrada no sistema.");
        await expect(etapaConclusao).not.toContainText("Solicitação registrada");
        await expect(etapaConclusao).not.toContainText("Solicitação enviada");
        await expect(etapaConclusao).not.toContainText("Solicitação recebida pelo sistema");
        await expect(etapaConclusao).not.toContainText("Protocolo");

        // Stepper com todas as etapas concluídas e sem aria-current="step"
        await expect(page.locator('[data-step="1"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step="2"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step="3"]')).toHaveAttribute("data-step-state", "completed");
        await expect(page.locator('[data-step][aria-current="step"]')).toHaveCount(0);

        // Bloqueio contra duplicidade e retorno à revisão após conclusão
        await expect(page.locator("#btnConfirmarSolicitacao")).toBeDisabled();
        const resultadoTentativasExtras = await page.evaluate(() => ({
            confirmarNovamente: confirmarSolicitacao(),
            voltarPreenchimento: voltarParaPreenchimento(),
            voltarIdentificacao: voltarParaIdentificacao(),
            avancarRevisao: avancarParaRevisao()
        }));
        expect(resultadoTentativasExtras).toEqual({
            confirmarNovamente: false,
            voltarPreenchimento: false,
            voltarIdentificacao: false,
            avancarRevisao: false
        });
        expect(jsonsCapturados).toHaveLength(1);
        await expect(etapaConclusao).toBeVisible();
        await expect(page.locator("#etapaRevisao")).toBeHidden();

        // Responsividade e área mínima de toque (>= 48px) na Tela de Conclusão
        const btnNovaSolicitacao = page.locator("#btnNovaSolicitacao");
        const btnFecharConclusao = page.locator("#btnFecharConclusao");
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 820, height: 1180 },
            { width: 1024, height: 768 },
            { width: 1180, height: 820 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const boxNova = await btnNovaSolicitacao.boundingBox();
            const boxFechar = await btnFecharConclusao.boundingBox();
            expect(boxNova.height).toBeGreaterThanOrEqual(48);
            expect(boxFechar.height).toBeGreaterThanOrEqual(48);
        }

        // Em tela pequena (390px), botões empilhados verticalmente
        const boxNovaMobile = await btnNovaSolicitacao.boundingBox();
        const boxFecharMobile = await btnFecharConclusao.boundingBox();
        expect(boxFecharMobile.y).toBeGreaterThan(boxNovaMobile.y);

        await page.setViewportSize({ width: 768, height: 1024 });

        // Botão Nova solicitação limpa tudo, restaura Identificação e preserva usuário demonstrativo
        await btnNovaSolicitacao.tap();
        await expect(etapaConclusao).toBeHidden();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator('[data-step="1"]')).toHaveAttribute("data-step-state", "active");
        await expect(page.locator('[data-step="1"]')).toHaveAttribute("aria-current", "step");
        await expect(page.locator('[data-step="2"]')).toHaveAttribute("data-step-state", "pending");
        await expect(page.locator('[data-step="3"]')).toHaveAttribute("data-step-state", "pending");
        await expect(page.locator('input[name="tipoAlteracao"]:checked')).toHaveCount(0);
        await expect(page.locator("#nomeUsuarioCabecalho")).toHaveText("Usuário Demonstração");
        await expect(page.locator("#emailUsuarioCabecalho")).toHaveText("demo@example.invalid");
        await expect(page.locator("#solicitante")).toHaveValue("demo@example.invalid");
        await expect(page.locator("#solicitante")).toHaveAttribute("readonly", "");
        await expect(page.locator("#dataSolicitacao")).not.toHaveValue("");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toBeEmpty();
        await expect(page.locator("#btnConfirmarSolicitacao")).toBeEnabled();

        // Conferir que linhas extras e valores antigos foram removidos e iniciar nova solicitação com Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(1);
        await expect(page.locator("#codigoLinha-1")).toHaveValue("");
        await expect(page.locator("#justificativaCorrecao-1")).toHaveValue("");
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator(".campo-correcao:checked")).toHaveCount(0);

        await page.locator("#btnVoltarIdentificacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-5");
        await page.locator("#valorTotalParticipantes").fill("5000");
        await page.locator("#quantidadeParticipantes").fill("1");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");
        await page.locator("#participante-1-beneficiario").fill("Dr. Carlos Lima");
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-numeroConselho").fill("12345");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-data").fill("2026-12-01");
        await page.locator("#justificativaParticipantes").fill("Nova solicitação após conclusão");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(etapaConclusao).toBeVisible();
        expect(jsonsCapturados).toHaveLength(2);

        // Botão Fechar encerra o estado demonstrativo, limpa dados e retorna à tela de login
        await btnFecharConclusao.tap();
        await expect(page.locator("#telaLoginCorporativo")).toBeVisible();
        await expect(page.locator("#conteudoPortalCorrecoes")).toBeHidden();

        // Novo acesso demonstrativo após Fechar inicia limpo e funcional
        await entrarEmModoDemonstracao(page, true);
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator("#etapaConclusao")).toBeHidden();
        await expect(page.locator("#solicitante")).toHaveValue("demo@example.invalid");
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(page.locator("#codigoConcurParticipantes")).toHaveValue("");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(0);

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);

        await context.close();
    });
});
