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

        // Selecionar também CNPJ, Valor e Tipo de Participante
        await linha1.locator('label:has(.campo-correcao[value="cnpj"])').click();
        await linha1.locator('label:has(.campo-correcao[value="valor"])').click();
        await linha1.locator('label:has(.campo-correcao[value="tipoParticipante"])').click();

        // Conferir nomenclaturas padronizadas SAP Concur no select de Correção de informações
        await expect(linha1.locator('#novoTipoParticipante-1 option[value="beneficiario"]')).toHaveText(
            "Profissional da área de saúde"
        );
        await expect(linha1.locator('#novoTipoParticipante-1 option[value="empresa"]')).toHaveText(
            "Empresa/Cliente"
        );
        await linha1.locator("#novoTipoParticipante-1").selectOption({ label: "Profissional da área de saúde" });
        await expect(linha1.locator("#novoTipoParticipante-1")).toHaveValue("beneficiario");
        await linha1.locator("#novoTipoParticipante-1").selectOption({ label: "Empresa/Cliente" });
        await expect(linha1.locator("#novoTipoParticipante-1")).toHaveValue("empresa");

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
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("SP001234");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).not.toContainText("001234 - SP");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("R$ 250,00");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Empresa/Cliente");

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
                    estadoConselho: "SP",
                    conselhoFormatado: "SP001234"
                },
                cnpj: cnpjAlnum,
                valor: 25000,
                tipoParticipante: "empresa"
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

        // Validar campos vazios e checar ARIA com IDs únicos por participante (nome inicia desabilitado sem tipo selecionado)
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveAttribute("aria-describedby", "erro-participante-1-tipoParticipante");
        await expect(page.locator("#participante-2-tipoParticipante")).toHaveAttribute("aria-describedby", "erro-participante-2-tipoParticipante");
        await expect(page.locator("#participante-3-tipoParticipante")).toHaveAttribute("aria-describedby", "erro-participante-3-tipoParticipante");
        await expect(page.locator("#participante-1-beneficiario")).toBeDisabled();
        await expect(page.locator("#ajuda-participante-1-beneficiario")).toContainText(
            "Selecione primeiro o Tipo de Participante."
        );

        // Preencher Participante 3 (selecionando Tipo antes do Nome) e testar modal de confirmação + focus trap + retorno de foco
        await page.locator("#participante-3-tipoParticipante").selectOption("beneficiario");
        await expect(page.locator("#participante-3-beneficiario")).toBeEnabled();
        await page.locator("#participante-3-beneficiario").fill("Marina Souza");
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

        // Conferir nomenclaturas padronizadas SAP Concur no select e alternância entre os dois tipos
        const selectTipoP1 = page.locator("#participante-1-tipoParticipante");
        await expect(selectTipoP1.locator('option[value="beneficiario"]')).toHaveText(
            "Profissional da área de saúde"
        );
        await expect(selectTipoP1.locator('option[value="empresa"]')).toHaveText(
            "Empresa/Cliente"
        );

        // Alternar para Empresa/Cliente habilita Nome, exige CNPJ e oculta Conselho
        await selectTipoP1.selectOption({ label: "Empresa/Cliente" });
        await expect(selectTipoP1).toHaveValue("empresa");
        await expect(page.locator("#participante-1-beneficiario")).toBeEnabled();
        await expect(page.locator("#participante-1-cnpj")).toBeVisible();
        await expect(page.locator("#participante-1-numeroConselho")).toBeHidden();
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute("aria-describedby", "erro-participante-1-beneficiario");
        await expect(page.locator("#erro-participante-1-cnpj")).toHaveText("Informe o CNPJ.");

        // Alternar para Profissional da área de saúde exige Conselho + UF e oculta CNPJ
        await page.locator("#participante-1-beneficiario").fill("João da Costa");
        await selectTipoP1.selectOption({ label: "Profissional da área de saúde" });
        await expect(selectTipoP1).toHaveValue("beneficiario");
        await expect(page.locator("#participante-1-numeroConselho")).toBeVisible();
        await expect(page.locator("#participante-1-cnpj")).toBeHidden();
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#erro-participante-1-numeroConselho")).toHaveText(
            "Informe o número do Conselho de Classe."
        );
        await expect(page.locator("#erro-participante-1-estadoConselho")).toHaveText(
            "Selecione a UF do conselho."
        );

        // Preencher Participante 1 (Profissional da área de saúde)
        await page.locator("#participante-1-numeroConselho").fill("009876");
        await page.locator("#participante-1-estadoConselho").selectOption("RJ");
        await page.locator("#participante-1-uf").selectOption("RJ");
        await page.locator("#participante-1-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-data").fill("2026-11-10");

        // Preencher Participante 2 (selecionar Empresa/Cliente primeiro e depois Nome + CNPJ alfanumérico)
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("98XYZ1230001");
        await page.locator("#participante-2-tipoParticipante").selectOption({ label: "Empresa/Cliente" });
        await expect(page.locator("#participante-2-beneficiario")).toBeEnabled();
        await page.locator("#participante-2-beneficiario").fill("Clínica Alpha 24h Ltda");
        await page.locator("#participante-2-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-2-uf").selectOption("SP");
        await page.locator("#participante-2-tipoDespesa").selectOption("educacao_continuada");
        await page.locator("#participante-2-data").fill("2026-11-11");

        await page.locator("#justificativaParticipantes").fill("Inclusão de instituição coparticipante");

        // Avançar para Revisão e confirmar preservação do formato digitado na Revisão
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("KNK7YI-2");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("João da Costa");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Profissional da área de saúde");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Clínica Alpha 24h Ltda");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Empresa/Cliente");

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
            nomeBeneficiario: "joao da costa",
            tipoParticipante: "beneficiario",
            uf: "RJ",
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
            data: "2026-11-10",
            numeroConselho: "009876",
            estadoConselho: "RJ",
            conselhoFormatado: "RJ009876"
        });
        expect(payload.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "clinica alpha 24h ltda",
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
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Carlos Lima");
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

    test("Validação de nomes por Tipo de Participante, composição iPadOS, alternância sem apagar e normalização no JSON", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCorrecao = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Correção de informações):")) {
                jsonsCorrecao.push(await args[1].jsonValue());
            } else if (texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // ============================================================
        // 1. CORREÇÃO DE INFORMAÇÕES (sem corrigir Tipo de Participante + múltiplas linhas)
        // ============================================================
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();

        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await linha1.locator("#justificativaCorrecao-1").fill("Padronização cadastral do nome");

        // Seletor explícito de validação deve aparecer quando Tipo de Participante NÃO está marcado
        const seletorValidacao1 = linha1.locator("#tipoParticipanteValidacaoNome-1");
        const campoNome1 = linha1.locator("#novoBeneficiario-1");
        await expect(seletorValidacao1).toBeVisible();

        // Nunca inferir empresa pelos números no nome: exigir seleção explícita do tipo
        await campoNome1.fill("João 123");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(seletorValidacao1).toHaveAttribute("aria-invalid", "true");
        await expect(linha1.locator("#erro-tipoParticipanteValidacaoNome-1")).toHaveText(
            "Selecione o tipo de participante para validar o nome."
        );

        // Selecionar Profissional da área de saúde deve reavaliar nome já digitado SEM apagar
        await seletorValidacao1.selectOption("beneficiario");
        await expect(campoNome1).toHaveValue("João 123");
        await expect(campoNome1).toHaveAttribute("aria-invalid", "true");
        await expect(linha1.locator("#erro-novoBeneficiario-1")).toContainText("Profissional da área de saúde");

        // Durante digitação/colagem para Profissional da área de saúde: bloquear números, símbolos e emojis
        await campoNome1.fill("MARIA123!@# 🚀JOSÉ");
        await expect(campoNome1).toHaveValue("MARIA JOSÉ");
        await expect(campoNome1).toHaveAttribute("aria-invalid", "false");

        // Simular composição de teclado virtual iPadOS (não interromper compositionstart -> compositionend)
        await campoNome1.evaluate((el) => {
            el.value = "";
            el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true, data: "" }));
            el.value = "Joã";
            el.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true, data: "ã" }));
            el.value = "João da Costa";
            el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "João da Costa" }));
        });
        await expect(campoNome1).toHaveValue("João da Costa");
        await expect(campoNome1).toHaveAttribute("aria-invalid", "false");

        // Linha 2: Empresa/Cliente COM correção simultânea de Tipo de Participante (oculta seletor exclusivo)
        await page.locator("#btnAdicionar").tap();
        const linha2 = page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1);
        await linha2.locator("#codigoLinha-2").fill("KNK7YI-1.2");
        await linha2.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await expect(linha2.locator("#tipoParticipanteValidacaoNome-2")).toBeVisible();

        await linha2.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await expect(linha2.locator("#tipoParticipanteValidacaoNome-2")).toBeHidden();
        await linha2.locator("#novoTipoParticipante-2").selectOption("empresa");

        // Empresa/Cliente rejeita entrada maliciosa/emoji sem apagar silenciosamente
        const campoNome2 = linha2.locator("#novoBeneficiario-2");
        await campoNome2.fill("FARMÁCIA <script>alert(1)</script>");
        await expect(campoNome2).toHaveValue("FARMÁCIA <script>alert(1)</script>");
        await expect(campoNome2).toHaveAttribute("aria-invalid", "true");
        await expect(linha2.locator("#erro-novoBeneficiario-2")).toContainText("Empresa/Cliente");

        // Corrigir com pontuação empresarial usual (&) e acentos
        await campoNome2.fill("  FARMÁCIA SÃO JOÃO & CIA  ");
        await expect(campoNome2).toHaveAttribute("aria-invalid", "false");
        await linha2.locator("#justificativaCorrecao-2").fill("Razão social completa");

        // Revisão preserva nomes digitados (acentos, maiúsculas e &)
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("João da Costa");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("FARMÁCIA SÃO JOÃO & CIA");

        // JSON normaliza ambos os nomes e NÃO inclui tipoParticipante quando não marcado na Linha 1
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);
        const payloadCorrecao = JSON.parse(jsonsCorrecao[0]);
        expect(payloadCorrecao.registros[0].correcoes).toEqual({
            beneficiario: "joao da costa"
        });
        expect("tipoParticipante" in payloadCorrecao.registros[0].correcoes).toBe(false);
        expect(payloadCorrecao.registros[1].correcoes).toEqual({
            beneficiario: "farmacia sao joao & cia",
            tipoParticipante: "empresa"
        });

        // ============================================================
        // 2. ALTERAÇÃO DE PARTICIPANTES (alternância de tipo sem apagar e normalização)
        // ============================================================
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-7");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#quantidadeParticipantes").fill("2");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");

        const nomeP1 = page.locator("#participante-1-beneficiario");
        const tipoP1 = page.locator("#participante-1-tipoParticipante");

        // Digitar nome empresarial e alternar para Profissional -> NÃO apaga o texto e exibe erro claro imediatamente
        await tipoP1.selectOption("empresa");
        await nomeP1.fill("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");

        await tipoP1.selectOption("beneficiario");
        await expect(nomeP1).toHaveValue("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-beneficiario")).toContainText("Profissional da área de saúde");

        // Alternar de volta para Empresa/Cliente limpa o erro imediatamente mantendo o texto
        await tipoP1.selectOption("empresa");
        await expect(nomeP1).toHaveValue("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");

        const cnpjValido = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-cnpj").fill(cnpjValido);
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-tipoDespesa").selectOption("educacao_continuada");
        await page.locator("#participante-1-data").fill("2026-11-20");

        // Participante 2: Profissional da área de saúde com MAIÚSCULAS e acento
        const nomeP2 = page.locator("#participante-2-beneficiario");
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await nomeP2.fill("MARIA JOSÉ");
        await page.locator("#participante-2-numeroConselho").fill("654321");
        await page.locator("#participante-2-estadoConselho").selectOption("RJ");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await page.locator("#participante-2-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-2-data").fill("2026-11-21");
        await page.locator("#justificativaParticipantes").fill("Validação de nomes e normalização");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Clínica Alpha 24h Ltda");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("MARIA JOSÉ");

        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);
        const payloadParticipantes = JSON.parse(jsonsParticipantes[0]);
        expect(payloadParticipantes.participantes[0].nomeBeneficiario).toBe("clinica alpha 24h ltda");
        expect(payloadParticipantes.participantes[1].nomeBeneficiario).toBe("maria jose");

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Alteração de participantes: Tipo antes de Nome, campo desabilitado inicial, troca preservando dados, múltiplos participantes e responsividade iPad", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            if (msg.type() === "log" && msg.text().includes("JSON gerado (Alteração de participantes):")) {
                const args = msg.args();
                if (args.length >= 2) {
                    jsonsParticipantes.push(await args[1].jsonValue());
                }
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-9");
        await page.locator("#valorTotalParticipantes").fill("15000");
        await page.locator("#quantidadeParticipantes").fill("3");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(3);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        const tipoP1 = page.locator("#participante-1-tipoParticipante");
        const nomeP1 = page.locator("#participante-1-beneficiario");
        const ajudaP1 = page.locator("#ajuda-participante-1-beneficiario");

        // Estado inicial: Nome desabilitado em todos os participantes com orientação clara
        for (const indice of [1, 2, 3]) {
            await expect(page.locator(`#participante-${indice}-beneficiario`)).toBeDisabled();
            await expect(page.locator(`#ajuda-participante-${indice}-beneficiario`)).toBeVisible();
            await expect(page.locator(`#ajuda-participante-${indice}-beneficiario`)).toHaveText(
                "Selecione primeiro o Tipo de Participante."
            );
        }

        // Ordem visual no DOM e layout em iPad retrato (768px), iPad paisagem (1024px), Desktop (1280px) e Mobile (390px)
        const ordemDom = await page.evaluate(() => {
            const bloco = document.querySelector("[data-participante-bloco]");
            const tipo = bloco?.querySelector('[data-campo-participante="tipoParticipante"]');
            const nome = bloco?.querySelector('[data-campo-participante="beneficiario"]');
            return Boolean(
                tipo &&
                nome &&
                (tipo.compareDocumentPosition(nome) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
            );
        });
        expect(ordemDom).toBe(true);

        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 1280, height: 800 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const { boxTipo, boxNome } = await page.evaluate(() => {
                const tipo = document.getElementById("participante-1-tipoParticipante");
                const nome = document.getElementById("participante-1-beneficiario");
                const rectTipo = tipo.getBoundingClientRect();
                const rectNome = nome.getBoundingClientRect();
                return {
                    boxTipo: { x: rectTipo.x, y: rectTipo.y },
                    boxNome: { x: rectNome.x, y: rectNome.y }
                };
            });
            expect(boxTipo.x).toBeLessThan(boxNome.x);
            expect(Math.abs(boxTipo.y - boxNome.y)).toBeLessThanOrEqual(8);
        }

        await page.setViewportSize({ width: 390, height: 844 });
        await verificarSemRolagemHorizontal(page);
        const boxTipoMobile = await tipoP1.boundingBox();
        const boxNomeMobile = await nomeP1.boundingBox();
        expect(boxTipoMobile.y).toBeLessThan(boxNomeMobile.y);

        await page.setViewportSize({ width: 768, height: 1024 });

        // Selecionar Profissional da área de saúde no Participante 1: habilita Nome, oculta ajuda e aplica regra de nome próprio
        await tipoP1.selectOption("beneficiario");
        await expect(nomeP1).toBeEnabled();
        await expect(ajudaP1).toBeHidden();
        await expect(page.locator("#participante-1-numeroConselho")).toBeVisible();
        await expect(page.locator("#participante-1-cnpj")).toBeHidden();

        await nomeP1.fill("João123!@# da Costa");
        await expect(nomeP1).toHaveValue("João da Costa");

        // Preencher dados comuns e Conselho do Participante 1 antes de testar troca de tipo
        await page.locator("#participante-1-numeroConselho").fill("123456");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-data").fill("2026-11-15");

        // Trocar Participante 1 para Empresa/Cliente: mantém nome, limpa Conselho, exibe CNPJ e preserva UF/Despesa/Data
        await tipoP1.selectOption("empresa");
        await expect(nomeP1).toBeEnabled();
        await expect(nomeP1).toHaveValue("João da Costa");
        await expect(page.locator("#participante-1-cnpj")).toBeVisible();
        await expect(page.locator("#participante-1-numeroConselho")).toHaveValue("");
        await expect(page.locator("#participante-1-estadoConselho")).toHaveValue("");
        await expect(page.locator("#participante-1-uf")).toHaveValue("SP");
        await expect(page.locator("#participante-1-tipoDespesa")).toHaveValue("aulas_palestras_consultorias");
        await expect(page.locator("#participante-1-data")).toHaveValue("2026-11-15");

        // Digitar razão social com números e símbolos empresariais permitidos
        await nomeP1.fill("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");
        const cnpjP1 = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-cnpj").fill(cnpjP1);

        // Trocar de volta para Profissional: NÃO apaga o nome e exibe erro claro imediatamente
        await tipoP1.selectOption("beneficiario");
        await expect(nomeP1).toHaveValue("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-beneficiario")).toContainText("Profissional da área de saúde");
        // Retornar para Empresa/Cliente limpa o erro e pede CNPJ (Conselho foi limpo)
        await tipoP1.selectOption("empresa");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");
        await page.locator("#participante-1-cnpj").fill(cnpjP1);

        // Participante 2: Profissional da área de saúde
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await expect(page.locator("#participante-2-beneficiario")).toBeEnabled();
        await page.locator("#participante-2-beneficiario").fill("João da Costa");
        await page.locator("#participante-2-numeroConselho").fill("654321");
        await page.locator("#participante-2-estadoConselho").selectOption("RJ");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await page.locator("#participante-2-tipoDespesa").selectOption("educacao_continuada");
        await page.locator("#participante-2-data").fill("2026-11-16");

        // Participante 3: Empresa/Cliente com & e maiúsculas
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await expect(page.locator("#participante-3-beneficiario")).toBeEnabled();
        await page.locator("#participante-3-beneficiario").fill("FARMÁCIA SÃO JOÃO & CIA");
        const cnpjP3 = calcularCnpjAlfanumericoValido("99DEF6780001");
        await page.locator("#participante-3-cnpj").fill(cnpjP3);
        await page.locator("#participante-3-uf").selectOption("MG");
        await page.locator("#participante-3-tipoDespesa").selectOption("refeicoes");
        await page.locator("#participante-3-data").fill("2026-11-17");

        await page.locator("#justificativaParticipantes").fill("Validação da nova ordem Tipo antes de Nome em múltiplos participantes");

        // Revisão preserva os nomes originais digitados
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Clínica Alpha 24h Ltda");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("João da Costa");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("FARMÁCIA SÃO JOÃO & CIA");

        // JSON normaliza todos os nomes mantendo propriedades contratuais
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);
        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.participantes).toHaveLength(3);
        expect(payload.participantes[0]).toMatchObject({
            numero: 1,
            nomeBeneficiario: "clinica alpha 24h ltda",
            tipoParticipante: "empresa",
            cnpj: cnpjP1,
            valor: 5000
        });
        expect(payload.participantes[1]).toMatchObject({
            numero: 2,
            nomeBeneficiario: "joao da costa",
            tipoParticipante: "beneficiario",
            numeroConselho: "654321",
            estadoConselho: "RJ",
            conselhoFormatado: "RJ654321",
            valor: 5000
        });
        expect(payload.participantes[2]).toMatchObject({
            numero: 3,
            nomeBeneficiario: "farmacia sao joao & cia",
            tipoParticipante: "empresa",
            cnpj: cnpjP3,
            valor: 5000
        });

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Ajuda rápida (?): abertura por clique/toque, fechamento (X, fora, Escape), teclado, campos dinâmicos, posicionamento iPad e preservação de dados", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCorrecao = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            if (msg.type() === "log" && msg.text().includes("JSON gerado (Correção de informações):")) {
                const args = msg.args();
                if (args.length >= 2) {
                    jsonsCorrecao.push(await args[1].jsonValue());
                }
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const popover = page.locator("#popoverAjudaCampo");
        const btnFechar = page.locator("#btnFecharPopoverAjuda");

        // ============================================================
        // 1. CORREÇÃO DE INFORMAÇÕES: todos os 11 campos, toque, X, Escape, fora, teclado e linha clonada
        // ============================================================
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();

        // Habilitar todos os blocos condicionais na Linha 1 para validar presença dos 11 botões (?)
        for (const valorCheckbox of [
            "beneficiario",
            "conselho",
            "cnpj",
            "uf",
            "valor",
            "tipoDespesa",
            "tipoParticipante",
            "data"
        ]) {
            await linha1.locator(`label:has(.campo-correcao[value="${valorCheckbox}"])`).tap();
        }

        const idsAjudaCorrecao = [
            "btnAjuda-codigoLinha-1",
            "btnAjuda-novoBeneficiario-1",
            "btnAjuda-novoNumeroConselho-1",
            "btnAjuda-novoEstadoConselho-1",
            "btnAjuda-novoCnpj-1",
            "btnAjuda-novaUf-1",
            "btnAjuda-novoValorCorrecao-1",
            "btnAjuda-novoTipoDespesa-1",
            "btnAjuda-novoTipoParticipante-1",
            "btnAjuda-novaData-1",
            "btnAjuda-justificativaCorrecao-1"
        ];

        for (const idBotao of idsAjudaCorrecao) {
            const botao = page.locator(`#${idBotao}`);
            await expect(botao).toBeVisible();
            await expect(botao).toHaveAttribute("aria-expanded", "false");
            await expect(botao).toHaveAttribute("aria-controls", "popoverAjudaCampo");
            const box = await botao.boundingBox();
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
        }

        // Abrir por toque no botão do Código da linha
        const btnCodigo1 = page.locator("#btnAjuda-codigoLinha-1");
        await btnCodigo1.tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Ajuda rápida");
        await expect(popover).toContainText("Código CONCUR");
        await expect(popover).toContainText("KNK7YI-1.1");
        await expect(btnCodigo1).toHaveAttribute("aria-expanded", "true");
        await expect(btnCodigo1).toHaveAttribute("aria-describedby", "popoverAjudaCampo");

        // Abrir um segundo campo deve manter apenas 1 popover aberto
        const btnJustificativa1 = page.locator("#btnAjuda-justificativaCorrecao-1");
        await btnJustificativa1.click();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Justificativa");
        await expect(btnCodigo1).toHaveAttribute("aria-expanded", "false");
        await expect(btnCodigo1).not.toHaveAttribute("aria-describedby", /popoverAjudaCampo/);
        await expect(btnJustificativa1).toHaveAttribute("aria-expanded", "true");
        await expect(btnJustificativa1).toHaveAttribute("aria-describedby", "popoverAjudaCampo");

        // Fechar pelo botão X restaura foco no botão acionado
        await btnFechar.tap();
        await expect(popover).toBeHidden();
        await expect(btnJustificativa1).toHaveAttribute("aria-expanded", "false");
        await expect(btnJustificativa1).toBeFocused();

        // Abertura via teclado (Enter e Space) e fechamento por Escape restaurando foco
        await btnCodigo1.focus();
        await page.keyboard.press("Enter");
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Código CONCUR");
        await page.keyboard.press("Escape");
        await expect(popover).toBeHidden();
        await expect(btnCodigo1).toBeFocused();

        await page.keyboard.press("Space");
        await expect(popover).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(popover).toBeHidden();
        await expect(btnCodigo1).toBeFocused();

        // Fechar tocando/clicando fora (no input) NÃO impede digitação imediata nem apaga valor
        await btnCodigo1.tap();
        await expect(popover).toBeVisible();
        const inputCodigo1 = page.locator("#codigoLinha-1");
        await inputCodigo1.click();
        await expect(popover).toBeHidden();
        await page.keyboard.type("KNK7YI-1.1");
        await expect(inputCodigo1).toHaveValue("KNK7YI-1.1");

        // Linha 2 clonada: IDs únicos, ajuda funcional e remoção fecha popover órfão
        await page.locator("#btnAdicionar").tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(2);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        const btnCodigo2 = page.locator("#btnAjuda-codigoLinha-2");
        await btnCodigo2.tap();
        await expect(popover).toBeVisible();
        await expect(btnCodigo2).toHaveAttribute("aria-expanded", "true");

        await page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1).locator(".btn-remover-linha-dinamica").tap();
        await expect(page.locator("#listaCorrecoesInformacoes .card-ajuste")).toHaveCount(1);
        await expect(popover).toBeHidden();

        // Finalizar fluxo de Correção de informações para confirmar zero interferência no JSON
        for (const valorCheckbox of [
            "beneficiario",
            "conselho",
            "cnpj",
            "valor",
            "tipoDespesa",
            "tipoParticipante",
            "data"
        ]) {
            await linha1.locator(`label:has(.campo-correcao[value="${valorCheckbox}"])`).tap();
        }
        await page.locator("#novaUf-1").selectOption("SP");
        await page.locator("#justificativaCorrecao-1").fill("Justificativa preservada com ajuda aberta antes");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);
        expect(JSON.parse(jsonsCorrecao[0]).registros[0]).toMatchObject({
            codigoConcur: "KNK7YI-1.1",
            correcoes: { uf: "SP" },
            justificativa: "Justificativa preservada com ajuda aberta antes"
        });

        // ============================================================
        // 2. ALTERAÇÃO DE PARTICIPANTES: 13 campos, blocos dinâmicos, condicionais e clamping em iPad/mobile
        // ============================================================
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-4");
        await page.locator("#valorTotalParticipantes").fill("20000");
        await page.locator("#quantidadeParticipantes").fill("2");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(2);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Campos de cabeçalho/rodapé + bloco 1 e bloco 2 (condicional conselho no 1 e CNPJ no 2)
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");

        const idsAjudaParticipantes = [
            "btnAjuda-codigoConcurParticipantes",
            "btnAjuda-valorTotalParticipantes",
            "btnAjuda-quantidadeParticipantes",
            "btnAjuda-justificativaParticipantes",
            "btnAjuda-participante-1-tipoParticipante",
            "btnAjuda-participante-1-beneficiario",
            "btnAjuda-participante-1-numeroConselho",
            "btnAjuda-participante-1-estadoConselho",
            "btnAjuda-participante-1-uf",
            "btnAjuda-participante-1-valor",
            "btnAjuda-participante-1-tipoDespesa",
            "btnAjuda-participante-1-data",
            "btnAjuda-participante-2-cnpj"
        ];

        for (const idBotao of idsAjudaParticipantes) {
            const botao = page.locator(`#${idBotao}`);
            await expect(botao).toBeVisible();
            const box = await botao.boundingBox();
            expect(box.width).toBeGreaterThanOrEqual(44);
            expect(box.height).toBeGreaterThanOrEqual(44);
        }

        // Abrir ajuda do CNPJ no Participante 2 e do Valor Total (Rateio automático)
        await page.locator("#btnAjuda-participante-2-cnpj").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("CNPJ");
        await expect(popover).toContainText("12.345.678/0001-95");

        await page.locator("#btnAjuda-valorTotalParticipantes").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Valor Total do Lançamento");
        await expect(popover).toContainText("R$ 100,00");

        // Tocar novamente no mesmo gatilho fecha o balão (toggle)
        await page.locator("#btnAjuda-valorTotalParticipantes").tap();
        await expect(popover).toBeHidden();

        // Verificar clamping dentro do viewport sem overflow em iPad retrato (768x1024), paisagem (1024x768) e mobile (390x844)
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await page.locator("#btnAjuda-participante-1-estadoConselho").tap();
            await expect(popover).toBeVisible();
            await verificarSemRolagemHorizontal(page);

            const boxPop = await popover.boundingBox();
            expect(boxPop.x).toBeGreaterThanOrEqual(0);
            expect(boxPop.y).toBeGreaterThanOrEqual(0);
            expect(boxPop.x + boxPop.width).toBeLessThanOrEqual(vp.width);
            expect(boxPop.y + boxPop.height).toBeLessThanOrEqual(vp.height);

            await page.keyboard.press("Escape");
            await expect(popover).toBeHidden();
        }

        // Abertura próxima à borda inferior abre acima do gatilho sem sair da tela
        await page.setViewportSize({ width: 768, height: 1024 });
        const btnJustPart = page.locator("#btnAjuda-justificativaParticipantes");
        await btnJustPart.evaluate((el) => {
            const rect = el.getBoundingClientRect();
            window.scrollBy(0, rect.bottom - window.innerHeight + 24);
        });
        await btnJustPart.tap();
        await expect(popover).toBeVisible();
        const boxBotaoInferior = await btnJustPart.boundingBox();
        const boxPopInferior = await popover.boundingBox();
        expect(boxPopInferior.y).toBeGreaterThanOrEqual(0);
        expect(boxPopInferior.y + boxPopInferior.height).toBeLessThanOrEqual(boxBotaoInferior.y + 2);
        expect(boxPopInferior.y + boxPopInferior.height).toBeLessThanOrEqual(1024);

        // Trocar tipo de participante quando ajuda condicional está aberta fecha o popover
        await page.locator("#btnAjuda-participante-1-numeroConselho").tap();
        await expect(popover).toBeVisible();
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        await expect(popover).toBeHidden();

        // Valores preenchidos anteriormente continuam intactos
        await expect(page.locator("#codigoConcurParticipantes")).toHaveValue("KNK7YI-4");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("R$ 200,00");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 100,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 100,00");

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);

        await context.close();
    });

    test("conselhoFormatado: BA + 0025846 = BA0025846, zeros à esquerda, Revisão padronizada, múltiplas linhas/participantes e integridade dos JSONs", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCorrecao = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Correção de informações):")) {
                jsonsCorrecao.push(await args[1].jsonValue());
            } else if (texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // Validar diretamente a função compartilhada formatarConselho(numero, uf)
        const resultadosFuncao = await page.evaluate(() => ({
            baComZeros: formatarConselho("0025846", "BA"),
            ufMinuscula: formatarConselho("0025846", "ba"),
            cincoDigitosSemPad: formatarConselho("12345", "sp"),
            vazioNumero: formatarConselho("", "BA"),
            vazioUf: formatarConselho("0025846", "")
        }));
        expect(resultadosFuncao).toEqual({
            baComZeros: "BA0025846",
            ufMinuscula: "BA0025846",
            cincoDigitosSemPad: "SP12345",
            vazioNumero: "",
            vazioUf: ""
        });

        // ============================================================
        // 1. CORREÇÃO DE INFORMAÇÕES (Linha 1 com Conselho BA0025846, Linha 2 sem Conselho)
        // ============================================================
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();

        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="conselho"])').tap();
        await linha1.locator("#novoNumeroConselho-1").fill("0025846");
        await linha1.locator("#novoEstadoConselho-1").selectOption("BA");
        await linha1.locator("#justificativaCorrecao-1").fill("Atualização do conselho com zeros à esquerda");

        await page.locator("#btnAdicionar").tap();
        const linha2 = page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1);
        await linha2.locator("#codigoLinha-2").fill("KNK7YI-1.2");
        await linha2.locator('label:has(.campo-correcao[value="uf"])').tap();
        await linha2.locator("#novaUf-2").selectOption("MG");
        await linha2.locator("#justificativaCorrecao-2").fill("Ajuste de UF sem conselho");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        const resumoCorrecao = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumoCorrecao).toContainText("BA0025846");
        await expect(resumoCorrecao).not.toContainText("0025846 - BA");

        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);

        const payloadCorrecao = JSON.parse(jsonsCorrecao[0]);
        expect(payloadCorrecao).toMatchObject({
            solicitante: "demo@example.invalid",
            tipoAlteracao: "correcao_informacoes"
        });
        expect(payloadCorrecao.registros).toHaveLength(2);
        expect(payloadCorrecao.registros[0].correcoes.conselho).toEqual({
            numeroConselho: "0025846",
            estadoConselho: "BA",
            conselhoFormatado: "BA0025846"
        });
        expect("conselho" in payloadCorrecao.registros[1].correcoes).toBe(false);
        expect("conselhoFormatado" in payloadCorrecao.registros[1].correcoes).toBe(false);
        expect(payloadCorrecao.registros[1].correcoes).toEqual({ uf: "MG" });

        // ============================================================
        // 2. ALTERAÇÃO DE PARTICIPANTES (3 participantes: BA0025846, SP12345 e Empresa sem Conselho)
        // ============================================================
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-6");
        await page.locator("#valorTotalParticipantes").fill("30000");
        await page.locator("#quantidadeParticipantes").fill("3");
        await page.locator("#quantidadeParticipantes").dispatchEvent("change");

        // Participante 1: Profissional da área de saúde (BA + 0025846 -> BA0025846)
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Helena Santos");
        await page.locator("#participante-1-numeroConselho").fill("0025846");
        await page.locator("#participante-1-estadoConselho").selectOption("BA");
        await page.locator("#participante-1-uf").selectOption("BA");
        await page.locator("#participante-1-tipoDespesa").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-data").fill("2026-12-01");

        // Participante 2: Profissional da área de saúde (SP + 12345 -> SP12345 sem zeros extras)
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-2-beneficiario").fill("Marcos Oliveira");
        await page.locator("#participante-2-numeroConselho").fill("12345");
        await page.locator("#participante-2-estadoConselho").selectOption("SP");
        await page.locator("#participante-2-uf").selectOption("SP");
        await page.locator("#participante-2-tipoDespesa").selectOption("educacao_continuada");
        await page.locator("#participante-2-data").fill("2026-12-02");

        // Participante 3: Empresa/Cliente (sem campos de Conselho)
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("45XYZ8900001");
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-3-beneficiario").fill("Instituto Saúde & Vida Ltda");
        await page.locator("#participante-3-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-3-uf").selectOption("MG");
        await page.locator("#participante-3-tipoDespesa").selectOption("refeicoes");
        await page.locator("#participante-3-data").fill("2026-12-03");

        await page.locator("#justificativaParticipantes").fill("Padronização do formato corporativo de conselho");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        const resumoParticipantes = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumoParticipantes).toContainText("BA0025846");
        await expect(resumoParticipantes).toContainText("SP12345");
        await expect(resumoParticipantes).not.toContainText("UF do Conselho");
        await expect(resumoParticipantes).not.toContainText("0025846 - BA");

        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payloadParticipantes = JSON.parse(jsonsParticipantes[0]);
        expect(payloadParticipantes).toMatchObject({
            solicitante: "demo@example.invalid",
            tipoAlteracao: "alteracao_participantes",
            codigoConcur: "KNK7YI-6",
            valorTotal: 30000,
            quantidadeParticipantes: 3,
            justificativa: "Padronização do formato corporativo de conselho"
        });
        expect(payloadParticipantes.participantes).toHaveLength(3);

        expect(payloadParticipantes.participantes[0]).toEqual({
            numero: 1,
            nomeBeneficiario: "helena santos",
            tipoParticipante: "beneficiario",
            uf: "BA",
            valor: 10000,
            tipoDespesa: "aulas_palestras_consultorias",
            data: "2026-12-01",
            numeroConselho: "0025846",
            estadoConselho: "BA",
            conselhoFormatado: "BA0025846"
        });

        expect(payloadParticipantes.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "marcos oliveira",
            tipoParticipante: "beneficiario",
            uf: "SP",
            valor: 10000,
            tipoDespesa: "educacao_continuada",
            data: "2026-12-02",
            numeroConselho: "12345",
            estadoConselho: "SP",
            conselhoFormatado: "SP12345"
        });

        expect(payloadParticipantes.participantes[2]).toEqual({
            numero: 3,
            nomeBeneficiario: "instituto saude & vida ltda",
            tipoParticipante: "empresa",
            uf: "MG",
            valor: 10000,
            tipoDespesa: "refeicoes",
            data: "2026-12-03",
            cnpj: cnpjEmpresa
        });
        expect("numeroConselho" in payloadParticipantes.participantes[2]).toBe(false);
        expect("estadoConselho" in payloadParticipantes.participantes[2]).toBe(false);
        expect("conselhoFormatado" in payloadParticipantes.participantes[2]).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });
});
