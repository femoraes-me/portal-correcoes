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
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await page.locator("#btnAdicionarParticipante").tap();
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
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(1);
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveValue("");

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
        await linha1.locator('label:has(.campo-correcao[value="beneficiario"])').click();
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
        await linha1.locator("#novoTipoParticipante-1").selectOption({ label: "Empresa/Cliente" });
        await expect(linha1.locator("#novoTipoParticipante-1")).toHaveValue("empresa");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();
        await expect(linha1.locator("#corrigirCnpj-1")).toBeEnabled();
        await expect(linha1.locator("#campoNovoCnpj-1")).toBeVisible();

        // Conferir inputmode para iPad no CNPJ (enquanto Empresa/Cliente) e preencher CNPJ alfanumérico
        await expect(linha1.locator("#novoCnpj-1")).toHaveAttribute("inputmode", "text");
        await expect(linha1.locator("#novoCnpj-1")).toHaveAttribute("autocapitalize", "characters");
        const cnpjAlnum = calcularCnpjAlfanumericoValido("12ABC3450001");
        await linha1.locator("#novoCnpj-1").fill(cnpjAlnum.toLowerCase());
        await expect(linha1.locator("#novoCnpj-1")).toHaveValue(
            `12.ABC.345/0001-${cnpjAlnum.slice(12)}`
        );

        // Alternar para Profissional da área de saúde exibe conselho vinculado e oculta/desabilita CNPJ preservando valor digitado
        await linha1.locator("#novoTipoParticipante-1").selectOption({ label: "Profissional da área de saúde" });
        await expect(linha1.locator("#novoTipoParticipante-1")).toHaveValue("beneficiario");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeVisible();
        await expect(linha1.locator("#campoNovoCnpj-1")).toBeHidden();
        await expect(linha1.locator("#corrigirCnpj-1")).toBeDisabled();
        await expect(linha1.locator("#novoCnpj-1")).toHaveValue(
            `12.ABC.345/0001-${cnpjAlnum.slice(12)}`
        );

        // Conferir inputmode para iPad dos campos de conselho e valor
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveAttribute("autocapitalize", "characters");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveAttribute("inputmode", "numeric");
        await expect(linha1.locator("#novoValorCorrecao-1")).toHaveAttribute("inputmode", "numeric");

        // Validar com campos dinâmicos vazios e checar mensagens dos campos de conselho vinculados
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(linha1.locator("#erro-novoBeneficiario-1")).toHaveText("Informe o novo nome do beneficiário.");
        await expect(linha1.locator("#erro-novoConselhoClasse-1")).toHaveText("Informe o Conselho de Classe.");
        await expect(linha1.locator("#erro-novoNumeroConselho-1")).toHaveText("Informe o número do Conselho de Classe.");
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("Selecione a nova UF do conselho.");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveAttribute("aria-invalid", "true");

        // Preencher justificativa primeiro e corrigir UF do conselho (não deve apagar justificativa)
        await linha1.locator("#justificativaCorrecao-1").fill("Ajuste cadastral auditado");
        await linha1.locator("#novoEstadoConselho-1").selectOption("SP");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveAttribute("aria-invalid", "false");
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("");
        await expect(linha1.locator("#justificativaCorrecao-1")).toHaveValue("Ajuste cadastral auditado");

        // Preencher Nome, Conselho de Classe, Número preservando zeros à esquerda e Valor
        await linha1.locator("#novoBeneficiario-1").fill("Joana Martins");
        await linha1.locator("#novoConselhoClasse-1").fill("crm");
        await linha1.locator("#novoNumeroConselho-1").fill("001234");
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
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Joana Martins");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("CRM");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("001234");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("SP");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("SP001234");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).not.toContainText("001234 - SP");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).not.toContainText("Novo CNPJ");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("R$ 250,00");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Profissional da área de saúde");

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
                beneficiario: "joana martins",
                conselho: {
                    conselhoClasse: "CRM",
                    numeroConselho: "001234",
                    estadoConselho: "SP",
                    conselhoFormatado: "SP001234"
                },
                valor: 25000,
                tipoParticipante: "beneficiario"
            }
        });
        expect("cnpj" in payload.registros[0].correcoes).toBe(false);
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
        await expect(page.locator("#quantidadeParticipantes")).toHaveCount(0);
        await expect(page.locator("#secaoParticipantesAlteracao")).toBeHidden();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-2");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("R$ 100,00");
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await expect(page.locator("#secaoParticipantesAlteracao")).toBeVisible();
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("1 participante");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(1);
        await page.locator("#btnAdicionarParticipante").click();
        await page.locator("#btnAdicionarParticipante").click();

        await expect(blocos).toHaveCount(3);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("3 participantes");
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

        // Preencher Participante 3 (selecionando Tipo antes do Nome) e testar remoção com modal de confirmação + focus trap + retorno de foco
        await page.locator("#participante-3-tipoParticipante").selectOption("beneficiario");
        await expect(page.locator("#participante-3-beneficiario")).toBeEnabled();
        await page.locator("#participante-3-beneficiario").fill("Marina Souza");
        const btnRemoverP3 = blocos.nth(2).locator("[data-remover-participante]");
        await btnRemoverP3.focus();
        await btnRemoverP3.click();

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

        // Escape fecha modal, mantém 3 participantes e devolve foco ao botão Remover
        await page.keyboard.press("Escape");
        await expect(modal).toBeHidden();
        await expect(btnRemoverP3).toBeFocused();
        await expect(blocos).toHaveCount(3);

        // Confirmar descarte remove apenas o Participante 3 e recalcula para R$ 50,00 cada
        await btnRemoverP3.click();
        await expect(modal).toBeVisible();
        await btnConfirmarDescarte.click();
        await expect(blocos).toHaveCount(2);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("2 participantes");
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

        // Preencher Participante 2 (selecionar Empresa/Cliente primeiro e depois Nome + CNPJ alfanumérico)
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("98XYZ1230001");
        await page.locator("#participante-2-tipoParticipante").selectOption({ label: "Empresa/Cliente" });
        await expect(page.locator("#participante-2-beneficiario")).toBeEnabled();
        await page.locator("#participante-2-beneficiario").fill("Clínica Alpha 24h Ltda");
        await page.locator("#participante-2-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-2-uf").selectOption("SP");

        await page.locator("#justificativaParticipantes").fill("Inclusão de instituição coparticipante");

        // Avançar para Revisão e confirmar preservação do formato digitado na Revisão
        await page.locator("#btnRevisarSolicitacao").click();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("KNK7YI-2");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Tipo de Despesa");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Aulas, Palestras e Consultorias");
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
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
            numeroConselho: "009876",
            estadoConselho: "RJ",
            conselhoFormatado: "RJ009876"
        });
        expect(payload.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "clinica alpha 24h ltda",
            tipoParticipante: "empresa",
            uf: "SP",
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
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
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Carlos Lima");
        await page.locator("#participante-1-numeroConselho").fill("12345");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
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
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(1);
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveValue("");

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

        // Preencher campos obrigatórios de conselho vinculados ao Profissional da área de saúde
        await expect(linha1.locator("#campoNovoConselho-1")).toBeVisible();
        await linha1.locator("#novoConselhoClasse-1").fill("CRM");
        await linha1.locator("#novoNumeroConselho-1").fill("001234");
        await linha1.locator("#novoEstadoConselho-1").selectOption("SP");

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
            beneficiario: "joao da costa",
            conselho: {
                conselhoClasse: "CRM",
                numeroConselho: "001234",
                estadoConselho: "SP",
                conselhoFormatado: "SP001234"
            }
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
        await page.locator("#tipoDespesaParticipantes").selectOption("educacao_continuada");
        await page.locator("#btnAdicionarParticipante").tap();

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

        // Participante 2: Profissional da área de saúde com MAIÚSCULAS e acento
        const nomeP2 = page.locator("#participante-2-beneficiario");
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await nomeP2.fill("MARIA JOSÉ");
        await page.locator("#participante-2-numeroConselho").fill("654321");
        await page.locator("#participante-2-estadoConselho").selectOption("RJ");
        await page.locator("#participante-2-uf").selectOption("RJ");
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
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#btnAdicionarParticipante").tap();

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

        // Trocar Participante 1 para Empresa/Cliente: mantém nome, oculta Conselho preservando valores, exibe CNPJ e preserva UF/Despesa geral
        await tipoP1.selectOption("empresa");
        await expect(nomeP1).toBeEnabled();
        await expect(nomeP1).toHaveValue("João da Costa");
        await expect(page.locator("#participante-1-cnpj")).toBeVisible();
        await expect(page.locator("#participante-1-numeroConselho")).toBeHidden();
        await expect(page.locator("#participante-1-numeroConselho")).toHaveValue("123456");
        await expect(page.locator("#participante-1-estadoConselho")).toHaveValue("SP");
        await expect(page.locator("#participante-1-uf")).toHaveValue("SP");
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("aulas_palestras_consultorias");

        // Digitar razão social com números e símbolos empresariais permitidos
        await nomeP1.fill("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");
        const cnpjP1 = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-cnpj").fill(cnpjP1);

        // Trocar de volta para Profissional: NÃO apaga o nome nem o Conselho/CNPJ e exibe erro claro imediatamente
        await tipoP1.selectOption("beneficiario");
        await expect(nomeP1).toHaveValue("Clínica Alpha 24h Ltda");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-beneficiario")).toContainText("Profissional da área de saúde");
        await expect(page.locator("#participante-1-numeroConselho")).toHaveValue("123456");
        await expect(page.locator("#participante-1-estadoConselho")).toHaveValue("SP");

        // Retornar para Empresa/Cliente limpa o erro e preserva CNPJ preenchido
        await tipoP1.selectOption("empresa");
        await expect(nomeP1).toHaveAttribute("aria-invalid", "false");
        await expect(page.locator("#participante-1-cnpj")).toHaveValue(
            `12.ABC.345/0001-${cnpjP1.slice(12)}`
        );

        // Participante 2: Profissional da área de saúde
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await expect(page.locator("#participante-2-beneficiario")).toBeEnabled();
        await page.locator("#participante-2-beneficiario").fill("João da Costa");
        await page.locator("#participante-2-numeroConselho").fill("654321");
        await page.locator("#participante-2-estadoConselho").selectOption("RJ");
        await page.locator("#participante-2-uf").selectOption("RJ");

        // Participante 3: Empresa/Cliente com & e maiúsculas
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await expect(page.locator("#participante-3-beneficiario")).toBeEnabled();
        await page.locator("#participante-3-beneficiario").fill("FARMÁCIA SÃO JOÃO & CIA");
        const cnpjP3 = calcularCnpjAlfanumericoValido("99DEF6780001");
        await page.locator("#participante-3-cnpj").fill(cnpjP3);
        await page.locator("#participante-3-uf").selectOption("MG");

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

        // Habilitar todos os blocos condicionais na Linha 1 (incluindo conselho vinculado ao profissional de saúde)
        for (const valorCheckbox of [
            "beneficiario",
            "cnpj",
            "uf",
            "valor",
            "tipoDespesa",
            "tipoParticipante"
        ]) {
            await linha1.locator(`label:has(.campo-correcao[value="${valorCheckbox}"])`).tap();
        }

        // Conferir ajuda do CNPJ enquanto Empresa/Cliente está selecionado
        await linha1.locator("#novoTipoParticipante-1").selectOption("empresa");
        const btnAjudaCnpj = page.locator("#btnAjuda-novoCnpj-1");
        await expect(btnAjudaCnpj).toBeVisible();
        const boxCnpj = await btnAjudaCnpj.boundingBox();
        expect(boxCnpj.width).toBeGreaterThanOrEqual(44);
        expect(boxCnpj.height).toBeGreaterThanOrEqual(44);

        // Alternar para Profissional da área de saúde exibe conselho vinculado
        await linha1.locator("#novoTipoParticipante-1").selectOption("beneficiario");

        const idsAjudaCorrecao = [
            "btnAjuda-codigoLinha-1",
            "btnAjuda-novoBeneficiario-1",
            "btnAjuda-novoConselhoClasse-1",
            "btnAjuda-novoNumeroConselho-1",
            "btnAjuda-novoEstadoConselho-1",
            "btnAjuda-novaUf-1",
            "btnAjuda-novoValorCorrecao-1",
            "btnAjuda-novoTipoDespesa-1",
            "btnAjuda-novoTipoParticipante-1",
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
            "tipoParticipante",
            "beneficiario",
            "cnpj",
            "valor",
            "tipoDespesa"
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
        // 2. ALTERAÇÃO DE PARTICIPANTES: 12 campos, blocos dinâmicos, condicionais e clamping em iPad/mobile
        // ============================================================
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-4");
        await page.locator("#valorTotalParticipantes").fill("20000");
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await page.locator("#btnAdicionarParticipante").tap();
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(2);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Campos de cabeçalho/rodapé + bloco 1 e bloco 2 (condicional conselho no 1 e CNPJ no 2)
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");

        const idsAjudaParticipantes = [
            "btnAjuda-codigoConcurParticipantes",
            "btnAjuda-valorTotalParticipantes",
            "btnAjuda-tipoDespesaParticipantes",
            "btnAjuda-justificativaParticipantes",
            "btnAjuda-participante-1-tipoParticipante",
            "btnAjuda-participante-1-beneficiario",
            "btnAjuda-participante-1-numeroConselho",
            "btnAjuda-participante-1-estadoConselho",
            "btnAjuda-participante-1-uf",
            "btnAjuda-participante-1-valor",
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
        // 1. CORREÇÃO DE INFORMAÇÕES (Linha 1 com Profissional da área de saúde + BA0025846, Linha 2 sem Conselho)
        // ============================================================
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();

        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await linha1.locator("#tipoParticipanteValidacaoNome-1").selectOption("beneficiario");
        await linha1.locator("#novoBeneficiario-1").fill("Helena Santos");
        await linha1.locator("#novoConselhoClasse-1").fill("CRM");
        await linha1.locator("#novoNumeroConselho-1").fill("0025846");
        await linha1.locator("#novoEstadoConselho-1").selectOption("BA");
        await linha1.locator("#justificativaCorrecao-1").fill("Atualização do nome e conselho com zeros à esquerda");

        await page.locator("#btnAdicionar").tap();
        const linha2 = page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1);
        await linha2.locator("#codigoLinha-2").fill("KNK7YI-1.2");
        await linha2.locator('label:has(.campo-correcao[value="uf"])').tap();
        await linha2.locator("#novaUf-2").selectOption("MG");
        await linha2.locator("#justificativaCorrecao-2").fill("Ajuste de UF sem conselho");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        const resumoCorrecao = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumoCorrecao).toContainText("Helena Santos");
        await expect(resumoCorrecao).toContainText("CRM");
        await expect(resumoCorrecao).toContainText("0025846");
        await expect(resumoCorrecao).toContainText("BA");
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
        expect(payloadCorrecao.registros[0].correcoes).toEqual({
            beneficiario: "helena santos",
            conselho: {
                conselhoClasse: "CRM",
                numeroConselho: "0025846",
                estadoConselho: "BA",
                conselhoFormatado: "BA0025846"
            }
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
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#btnAdicionarParticipante").tap();

        // Participante 1: Profissional da área de saúde (BA + 0025846 -> BA0025846)
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Helena Santos");
        await page.locator("#participante-1-numeroConselho").fill("0025846");
        await page.locator("#participante-1-estadoConselho").selectOption("BA");
        await page.locator("#participante-1-uf").selectOption("BA");

        // Participante 2: Profissional da área de saúde (SP + 12345 -> SP12345 sem zeros extras)
        await page.locator("#participante-2-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-2-beneficiario").fill("Marcos Oliveira");
        await page.locator("#participante-2-numeroConselho").fill("12345");
        await page.locator("#participante-2-estadoConselho").selectOption("SP");
        await page.locator("#participante-2-uf").selectOption("SP");

        // Participante 3: Empresa/Cliente (sem campos de Conselho)
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("45XYZ8900001");
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-3-beneficiario").fill("Instituto Saúde & Vida Ltda");
        await page.locator("#participante-3-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-3-uf").selectOption("MG");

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
            quantidadeRateio: 1,
            valor: 10000,
            tipoDespesa: "aulas_palestras_consultorias",
            numeroConselho: "0025846",
            estadoConselho: "BA",
            conselhoFormatado: "BA0025846"
        });

        expect(payloadParticipantes.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "marcos oliveira",
            tipoParticipante: "beneficiario",
            uf: "SP",
            quantidadeRateio: 1,
            valor: 10000,
            tipoDespesa: "aulas_palestras_consultorias",
            numeroConselho: "12345",
            estadoConselho: "SP",
            conselhoFormatado: "SP12345"
        });

        expect(payloadParticipantes.participantes[2]).toEqual({
            numero: 3,
            nomeBeneficiario: "instituto saude & vida ltda",
            tipoParticipante: "empresa",
            uf: "MG",
            quantidadeRateio: 1,
            valor: 10000,
            tipoDespesa: "aulas_palestras_consultorias",
            cnpj: cnpjEmpresa
        });
        expect("numeroConselho" in payloadParticipantes.participantes[2]).toBe(false);
        expect("estadoConselho" in payloadParticipantes.participantes[2]).toBe(false);
        expect("conselhoFormatado" in payloadParticipantes.participantes[2]).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Remoção da alteração da data do lançamento em todos os fluxos, JSONs e preservação da Data da solicitação", async ({ browser }) => {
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

        // Data da solicitação permanece preenchida automaticamente e readonly em Dados Gerais
        const campoDataSolicitacao = page.locator("#dataSolicitacao");
        await expect(campoDataSolicitacao).toBeVisible();
        await expect(campoDataSolicitacao).toHaveAttribute("readonly", "");
        const valorDataSolicitacao = await campoDataSolicitacao.inputValue();
        expect(valorDataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // Funções obsoletas e ajuda de edição de data não existem mais
        const estadoInterno = await page.evaluate(() => ({
            avaliarNovaDataDefinida: typeof avaliarNovaData !== "undefined",
            validarDataRealDefinida: typeof validarDataReal !== "undefined",
            ajudaDataPresente: Boolean(
                window.PortalCorrecoesAjuda &&
                window.PortalCorrecoesAjuda.AJUDAS_CAMPOS &&
                Object.prototype.hasOwnProperty.call(
                    window.PortalCorrecoesAjuda.AJUDAS_CAMPOS,
                    "data"
                )
            )
        }));
        expect(estadoInterno).toEqual({
            avaliarNovaDataDefinida: false,
            validarDataRealDefinida: false,
            ajudaDataPresente: false
        });

        // 1. Correção de informações: sem checkbox Data nem Conselho isolado, sem #campoNovaData e sem "data" no JSON
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await expect(linha1.locator('.campo-correcao')).toHaveCount(6);
        await expect(page.locator('#corrigirConselho, [id^="corrigirConselho"], .campo-correcao[value="conselho"]')).toHaveCount(0);
        await expect(page.locator('#corrigirData, [id^="corrigirData"], .campo-correcao[value="data"]')).toHaveCount(0);
        await expect(page.locator('[id^="campoNovaData"], [id^="novaData"], [data-campo="data"]')).toHaveCount(0);

        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="uf"])').tap();
        await linha1.locator("#novaUf-1").selectOption("BA");
        await linha1.locator("#justificativaCorrecao-1").fill("Preservar data original do lançamento");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Data da solicitação");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).not.toContainText("Nova Data");

        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);
        const payloadCorrecao = JSON.parse(jsonsCorrecao[0]);
        expect(payloadCorrecao.dataSolicitacao).toBe(valorDataSolicitacao);
        expect("data" in payloadCorrecao.registros[0].correcoes).toBe(false);
        expect("novaData" in payloadCorrecao.registros[0].correcoes).toBe(false);

        // 2. Alteração de participantes: sem campo de Data nos blocos e sem "data" no JSON
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-10");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#tipoDespesaParticipantes").selectOption("hospedagens");

        await expect(page.locator('[data-campo-participante="data"], [data-label-para="data"]')).toHaveCount(0);

        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Ana Beatriz");
        await page.locator("#participante-1-numeroConselho").fill("004321");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#justificativaParticipantes").fill("Participante sem campo de data editável");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Data da solicitação");

        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);
        const payloadParticipantes = JSON.parse(jsonsParticipantes[0]);
        expect(payloadParticipantes.dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
        expect("data" in payloadParticipantes.participantes[0]).toBe(false);
        expect("novaData" in payloadParticipantes.participantes[0]).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 1.2: vinculação obrigatória entre nome, conselho de classe, número e UF para profissional de saúde", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCorrecao = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Correção de informações):")) {
                jsonsCorrecao.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();

        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();

        // 8. Verificar que não existe opção isolada para alteração de conselho
        await expect(linha1.locator('.campo-correcao[value="conselho"], #corrigirConselho-1')).toHaveCount(0);
        await expect(linha1.locator(".campo-correcao")).toHaveCount(6);
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();

        // 1. Selecionar correção de nome de profissional de saúde exibe os quatro campos vinculados
        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();

        await linha1.locator("#tipoParticipanteValidacaoNome-1").selectOption("beneficiario");
        await expect(linha1.locator("#novoBeneficiario-1")).toBeVisible();
        await expect(linha1.locator("#novoConselhoClasse-1")).toBeVisible();
        await expect(linha1.locator("#novoNumeroConselho-1")).toBeVisible();
        await expect(linha1.locator("#novoEstadoConselho-1")).toBeVisible();

        // Responsividade no iPad sem rolagem horizontal
        await verificarSemRolagemHorizontal(page);

        // 2. Deixar qualquer um dos campos obrigatórios vazio impede avanço e informa o campo pendente
        await linha1.locator("#justificativaCorrecao-1").fill("Correção cadastral de profissional");

        // Faltando todos os 4 campos vinculados
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        await expect(linha1.locator("#erro-novoBeneficiario-1")).toHaveText("Informe o novo nome do beneficiário.");
        await expect(linha1.locator("#erro-novoConselhoClasse-1")).toHaveText("Informe o Conselho de Classe.");
        await expect(linha1.locator("#erro-novoNumeroConselho-1")).toHaveText("Informe o número do Conselho de Classe.");
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("Selecione a nova UF do conselho.");

        // Preencher nome, número e UF, deixando Conselho de Classe vazio -> continua impedindo avanço
        await linha1.locator("#novoBeneficiario-1").fill("Dr. Carlos Eduardo");
        await linha1.locator("#novoNumeroConselho-1").fill("0056789");
        await linha1.locator("#novoEstadoConselho-1").selectOption("MG");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(linha1.locator("#erro-novoConselhoClasse-1")).toHaveText("Informe o Conselho de Classe.");
        await expect(linha1.locator("#novoConselhoClasse-1")).toBeFocused();

        // Preencher Conselho de Classe e deixar UF vazia -> continua impedindo avanço
        await linha1.locator("#novoConselhoClasse-1").fill("crm");
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveAttribute("aria-invalid", "false");
        await linha1.locator("#novoEstadoConselho-1").selectOption("");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(linha1.locator("#erro-novoEstadoConselho-1")).toHaveText("Selecione a nova UF do conselho.");

        // 7. Alternar entre tipos de participante atualiza campos, limpa erros ocultos e preserva dados digitados
        await linha1.locator("#tipoParticipanteValidacaoNome-1").selectOption("empresa");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveValue("crm");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveValue("0056789");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveValue("");
        await expect(linha1.locator("#novoEstadoConselho-1")).not.toHaveAttribute("aria-invalid", "true");

        // 6. Empresa/Cliente permite razão social com números e símbolos sem exigir conselho
        await linha1.locator("#novoBeneficiario-1").fill("Clínica Horizonte 24h Ltda");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Clínica Horizonte 24h Ltda");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).not.toContainText("Conselho de Classe");

        // Voltar ao preenchimento, alternar para Profissional da área de saúde via checkbox tipoParticipante e preencher os 4 campos
        await page.locator("#btnVoltarPreenchimento").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await linha1.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await linha1.locator("#novoTipoParticipante-1").selectOption("beneficiario");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeVisible();
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveValue("crm");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveValue("0056789");

        // Nome anterior de empresa ("24h") agora dispara erro de pessoa física imediatamente sem bloqueio oculto
        await expect(linha1.locator("#novoBeneficiario-1")).toHaveAttribute("aria-invalid", "true");

        // 3. Preencher corretamente os 4 campos vinculados
        await linha1.locator("#novoBeneficiario-1").fill("Ana Cláudia Pereira");
        await linha1.locator("#novoConselhoClasse-1").fill("coren");
        await linha1.locator("#novoNumeroConselho-1").fill("0088123");
        await linha1.locator("#novoEstadoConselho-1").selectOption("RJ");

        // 4. Verificar Revisão apresentando conjuntamente os 4 campos vinculados + conselhoFormatado
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        const resumo = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumo).toContainText("DADOS CADASTRAIS DO PROFISSIONAL DE SAÚDE");
        await expect(resumo).toContainText("Ana Cláudia Pereira");
        await expect(resumo).toContainText("COREN");
        await expect(resumo).toContainText("0088123");
        await expect(resumo).toContainText("RJ");
        await expect(resumo).toContainText("RJ0088123");

        // 5. Gerar JSON incluindo corretamente os quatro campos vinculados + 10. sem data editável
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);
        const payload = JSON.parse(jsonsCorrecao[0]);
        expect(payload.dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
        expect(payload.registros[0].correcoes).toEqual({
            beneficiario: "ana claudia pereira",
            conselho: {
                conselhoClasse: "COREN",
                numeroConselho: "0088123",
                estadoConselho: "RJ",
                conselhoFormatado: "RJ0088123"
            },
            tipoParticipante: "beneficiario"
        });
        expect("data" in payload.registros[0].correcoes).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 1.3: padronização por tipo de participante, preservação de dados na alternância, limpeza de erros ocultos, Revisão e JSON", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsCorrecao = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Correção de informações):")) {
                jsonsCorrecao.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();

        // T09: garantir que edição de data do lançamento permanece removida
        await expect(page.locator('.campo-correcao[value="data"], #campoNovaData, #corrigirConselho-1')).toHaveCount(0);

        // ============================================================
        // LINHA 1: Alternância Empresa <-> Profissional preservando dados e limpando erros ocultos (T01, T03, T04, T05)
        // ============================================================
        const linha1 = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linha1.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await linha1.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await linha1.locator('label:has(.campo-correcao[value="beneficiario"])').tap();

        // Seleciona Empresa/Cliente, marca CNPJ e preenche CNPJ inválido para provocar erro
        await linha1.locator("#novoTipoParticipante-1").selectOption("empresa");
        await expect(linha1.locator("#corrigirCnpj-1")).toBeEnabled();
        await linha1.locator('label:has(.campo-correcao[value="cnpj"])').tap();
        await expect(linha1.locator("#campoNovoCnpj-1")).toBeVisible();
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();

        await linha1.locator("#novoBeneficiario-1").fill("Instituto Alpha 24h & Vida");
        await linha1.locator("#novoCnpj-1").fill("11111111111111");
        await linha1.locator("#justificativaCorrecao-1").fill("Ajuste completo de participante");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(linha1.locator("#novoCnpj-1")).toHaveAttribute("aria-invalid", "true");
        await expect(linha1.locator("#erro-novoCnpj-1")).not.toHaveText("");

        // Alterna para Profissional da área de saúde: CNPJ oculta/desabilita, erro limpa, valor do CNPJ é preservado (T03, T04, T05)
        await linha1.locator("#novoTipoParticipante-1").selectOption("beneficiario");
        await expect(linha1.locator("#campoNovoCnpj-1")).toBeHidden();
        await expect(linha1.locator("#corrigirCnpj-1")).toBeDisabled();
        await expect(linha1.locator("#novoCnpj-1")).toHaveValue("11.111.111/1111-11");
        await expect(linha1.locator("#novoCnpj-1")).not.toHaveAttribute("aria-invalid", "true");
        await expect(linha1.locator("#erro-novoCnpj-1")).toHaveText("");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeVisible();

        // Preenche conselho e provoca erro de nome antes de alternar de volta para Empresa/Cliente
        await linha1.locator("#novoConselhoClasse-1").fill("CRM");
        await linha1.locator("#novoNumeroConselho-1").fill("0045678");
        await linha1.locator("#novoEstadoConselho-1").selectOption("BA");

        // Alterna de volta para Empresa/Cliente: conselho oculta, valores de conselho permanecem preservados, CNPJ volta marcado com valor preservado
        await linha1.locator("#novoTipoParticipante-1").selectOption("empresa");
        await expect(linha1.locator("#campoNovoConselho-1")).toBeHidden();
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveValue("CRM");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveValue("0045678");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveValue("BA");
        await expect(linha1.locator("#corrigirCnpj-1")).toBeEnabled();
        await expect(linha1.locator("#corrigirCnpj-1")).toBeChecked();
        await expect(linha1.locator("#campoNovoCnpj-1")).toBeVisible();
        await expect(linha1.locator("#novoCnpj-1")).toHaveValue("11.111.111/1111-11");

        // Alterna novamente para Profissional da área de saúde: dados do conselho continuam intactos e CNPJ oculto não bloqueia avanço (T04, T05)
        await linha1.locator("#novoTipoParticipante-1").selectOption("beneficiario");
        await expect(linha1.locator("#novoConselhoClasse-1")).toHaveValue("CRM");
        await expect(linha1.locator("#novoNumeroConselho-1")).toHaveValue("0045678");
        await expect(linha1.locator("#novoEstadoConselho-1")).toHaveValue("BA");
        await linha1.locator("#novoBeneficiario-1").fill("Helena Nogueira");

        // ============================================================
        // LINHA 2: Empresa/Cliente com razão social numérica/& e CNPJ opcional DESMARCADO (T02)
        // ============================================================
        await page.locator("#btnAdicionar").tap();
        const linha2 = page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(1);
        await linha2.locator("#codigoLinha-2").fill("KNK7YI-1.2");
        await linha2.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await linha2.locator("#tipoParticipanteValidacaoNome-2").selectOption("empresa");
        await linha2.locator("#novoBeneficiario-2").fill("Clínica Horizonte 24h & Saúde");
        await expect(linha2.locator("#campoNovoConselho-2")).toBeHidden();
        await expect(linha2.locator("#corrigirCnpj-2")).not.toBeChecked();
        await expect(linha2.locator("#campoNovoCnpj-2")).toBeHidden();
        await linha2.locator("#justificativaCorrecao-2").fill("Ajuste de razão social sem alterar CNPJ");

        // ============================================================
        // LINHA 3: Empresa/Cliente COM CNPJ válido marcado (T02)
        // ============================================================
        await page.locator("#btnAdicionar").tap();
        const linha3 = page.locator("#listaCorrecoesInformacoes .card-ajuste").nth(2);
        const cnpjValidoEmpresa = calcularCnpjAlfanumericoValido("12ABC3450001");
        await linha3.locator("#codigoLinha-3").fill("KNK7YI-1.3");
        await linha3.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await linha3.locator('label:has(.campo-correcao[value="beneficiario"])').tap();
        await linha3.locator('label:has(.campo-correcao[value="cnpj"])').tap();
        await linha3.locator("#novoTipoParticipante-3").selectOption("empresa");
        await linha3.locator("#novoBeneficiario-3").fill("Laboratório São Lucas & Filhos");
        await linha3.locator("#novoCnpj-3").fill(cnpjValidoEmpresa);
        await linha3.locator("#justificativaCorrecao-3").fill("Atualização cadastral empresarial com CNPJ");

        await verificarSemRolagemHorizontal(page);

        // Avançar para Revisão (T06): conferir separação por tipo e zero mistura
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        const cardsRevisao = page.locator("#conteudoRevisaoSolicitacao article");
        await expect(cardsRevisao).toHaveCount(3);

        // Card 1: Profissional da área de saúde (com conselhoFormatado BA0045678, sem CNPJ)
        await expect(cardsRevisao.nth(0)).toContainText("DADOS CADASTRAIS DO PROFISSIONAL DE SAÚDE");
        await expect(cardsRevisao.nth(0)).toContainText("Helena Nogueira");
        await expect(cardsRevisao.nth(0)).toContainText("BA0045678");
        await expect(cardsRevisao.nth(0)).not.toContainText("Novo CNPJ");
        await expect(cardsRevisao.nth(0)).not.toContainText("11.111.111/1111-11");

        // Card 2: Empresa/Cliente sem CNPJ marcado (sem Conselho e sem Novo CNPJ)
        await expect(cardsRevisao.nth(1)).toContainText("Clínica Horizonte 24h & Saúde");
        await expect(cardsRevisao.nth(1)).not.toContainText("Conselho de Classe");
        await expect(cardsRevisao.nth(1)).not.toContainText("Novo CNPJ");

        // Card 3: Empresa/Cliente com CNPJ marcado (com CNPJ formatado e sem Conselho)
        await expect(cardsRevisao.nth(2)).toContainText("Laboratório São Lucas & Filhos");
        await expect(cardsRevisao.nth(2)).toContainText("Novo CNPJ");
        await expect(cardsRevisao.nth(2)).toContainText(`12.ABC.345/0001-${cnpjValidoEmpresa.slice(12)}`);
        await expect(cardsRevisao.nth(2)).not.toContainText("Conselho de Classe");

        // Confirmar e verificar JSON (T07)
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsCorrecao).toHaveLength(1);

        const payload = JSON.parse(jsonsCorrecao[0]);
        expect(payload.dataSolicitacao).toBe(dataSolicitacao);
        expect(payload.registros).toHaveLength(3);

        expect(payload.registros[0].correcoes).toEqual({
            beneficiario: "helena nogueira",
            conselho: {
                conselhoClasse: "CRM",
                numeroConselho: "0045678",
                estadoConselho: "BA",
                conselhoFormatado: "BA0045678"
            },
            tipoParticipante: "beneficiario"
        });
        expect("cnpj" in payload.registros[0].correcoes).toBe(false);

        expect(payload.registros[1].correcoes).toEqual({
            beneficiario: "clinica horizonte 24h & saude"
        });
        expect("conselho" in payload.registros[1].correcoes).toBe(false);
        expect("cnpj" in payload.registros[1].correcoes).toBe(false);

        expect(payload.registros[2].correcoes).toEqual({
            beneficiario: "laboratorio sao lucas & filhos",
            cnpj: cnpjValidoEmpresa,
            tipoParticipante: "empresa"
        });
        expect("conselho" in payload.registros[2].correcoes).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 2.1: ampliação de tipos em Alteração de participantes (Colaborador Libbs e Convidado de Negócio), alternância, remoção, Revisão e JSON", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // T11: Regressão em Correção de informações -> deve manter apenas os 2 tipos originais
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        const linhaCorrecao = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linhaCorrecao.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await expect(linhaCorrecao.locator("#novoTipoParticipante-1 option")).toHaveCount(3);
        await expect(linhaCorrecao.locator('#novoTipoParticipante-1 option[value="colaborador_libbs"]')).toHaveCount(0);
        await expect(linhaCorrecao.locator('#novoTipoParticipante-1 option[value="convidado_negocio"]')).toHaveCount(0);

        // Voltar para Etapa 1 e entrar em Alteração de participantes
        await page.locator("#btnVoltarIdentificacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        // T12: sem edição de data do lançamento
        await expect(page.locator('[data-campo-participante="data"], [data-label-para="data"]')).toHaveCount(0);

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-21");
        await page.locator("#valorTotalParticipantes").fill("20000");
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        for (let i = 0; i < 4; i += 1) {
            await page.locator("#btnAdicionarParticipante").tap();
        }

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(5);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Conferir as 4 opções oficiais no select preservando identificadores existentes
        const selectP1 = page.locator("#participante-1-tipoParticipante");
        await expect(selectP1.locator("option")).toHaveCount(5);
        await expect(selectP1.locator('option[value="beneficiario"]')).toHaveText("Profissional da área de saúde");
        await expect(selectP1.locator('option[value="empresa"]')).toHaveText("Empresa/Cliente");
        await expect(selectP1.locator('option[value="colaborador_libbs"]')).toHaveText("Colaborador Libbs");
        await expect(selectP1.locator('option[value="convidado_negocio"]')).toHaveText("Convidado de Negócio");

        // T05 & T06: Alternância de tipos em Participante 1 com preservação de valores e limpeza de erros ocultos
        await selectP1.selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dra123!@# Marina Silva");
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Dra Marina Silva");
        await page.locator("#participante-1-numeroConselho").fill("123"); // inválido (menor que 5 dígitos)
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");

        // Provocar erro em Conselho de P1 e alternar para Colaborador Libbs
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#participante-1-numeroConselho")).toHaveAttribute("aria-invalid", "true");

        await selectP1.selectOption("colaborador_libbs");
        await expect(page.locator("#participante-1-numeroConselho")).toBeHidden();
        await expect(page.locator("#participante-1-cnpj")).toBeHidden();
        await expect(page.locator("#participante-1-numeroConselho")).not.toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-numeroConselho")).toHaveText("");
        await expect(page.locator("#participante-1-numeroConselho")).toHaveValue("123");
        await expect(page.locator("#participante-1-estadoConselho")).toHaveValue("SP");

        // Alternar para Empresa/Cliente, digitar CNPJ inválido, provocar erro e alternar para Convidado de Negócio
        await selectP1.selectOption("empresa");
        await expect(page.locator("#participante-1-cnpj")).toBeVisible();
        await page.locator("#participante-1-cnpj").fill("11111111111111");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#participante-1-cnpj")).toHaveAttribute("aria-invalid", "true");

        await selectP1.selectOption("convidado_negocio");
        await expect(page.locator("#participante-1-cnpj")).toBeHidden();
        await expect(page.locator("#participante-1-cnpj")).not.toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-cnpj")).toHaveText("");
        await expect(page.locator("#participante-1-cnpj")).toHaveValue("11.111.111/1111-11");

        // Voltar para Profissional da área de saúde: Conselho preservado
        await selectP1.selectOption("beneficiario");
        await expect(page.locator("#participante-1-numeroConselho")).toHaveValue("123");
        await expect(page.locator("#participante-1-estadoConselho")).toHaveValue("SP");
        await page.locator("#participante-1-beneficiario").fill("Marina Silva");
        await page.locator("#participante-1-numeroConselho").fill("0045678");

        // T02: Participante 2 -> Empresa/Cliente
        const cnpjEmpresa = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-2-beneficiario").fill("Clínica Horizonte 24h & Vida");
        await page.locator("#participante-2-cnpj").fill(cnpjEmpresa);
        await page.locator("#participante-2-uf").selectOption("RJ");

        // T03: Participante 3 -> Colaborador Libbs (somente letras, acentos e espaços; sem conselho e sem CNPJ)
        await page.locator("#participante-3-tipoParticipante").selectOption("colaborador_libbs");
        await expect(page.locator("#participante-3-numeroConselho")).toBeHidden();
        await expect(page.locator("#participante-3-cnpj")).toBeHidden();
        await page.locator("#participante-3-beneficiario").fill("Rafael123!@# Andrade");
        await expect(page.locator("#participante-3-beneficiario")).toHaveValue("Rafael Andrade");
        await page.locator("#participante-3-uf").selectOption("SP");

        // T04: Participante 4 -> Convidado de Negócio (somente letras, acentos e espaços; sem conselho e sem CNPJ)
        await page.locator("#participante-4-tipoParticipante").selectOption("convidado_negocio");
        await expect(page.locator("#participante-4-numeroConselho")).toBeHidden();
        await expect(page.locator("#participante-4-cnpj")).toBeHidden();
        await page.locator("#participante-4-beneficiario").fill("Beatriz99!@# Nogueira");
        await expect(page.locator("#participante-4-beneficiario")).toHaveValue("Beatriz Nogueira");
        await page.locator("#participante-4-uf").selectOption("MG");

        // T08: Preencher Participante 5 (Colaborador Libbs) e testar remoção com confirmação preservando os 4 restantes
        await page.locator("#participante-5-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-5-beneficiario").fill("Teste Descartar");
        await blocos.nth(4).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeVisible();
        await page.locator("#btnConfirmarDescarteParticipantes").click();
        await expect(blocos).toHaveCount(4);
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Rateio preservado sem alteração de cálculo financeiro (200,00 / 4 = 50,00 cada)
        for (const indice of [1, 2, 3, 4]) {
            await expect(page.locator(`#participante-${indice}-valor`)).toHaveValue("R$ 50,00");
        }

        // Verificar validação de obrigatoriedade do nome para Colaborador Libbs e Convidado de Negócio
        await page.locator("#participante-3-beneficiario").fill("");
        await page.locator("#participante-4-beneficiario").fill("");
        await page.locator("#justificativaParticipantes").fill("Composição completa com todos os tipos");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#erro-participante-3-beneficiario")).toHaveText("Informe o nome do beneficiário.");
        await expect(page.locator("#erro-participante-4-beneficiario")).toHaveText("Informe o nome do beneficiário.");

        // Preencher novamente nomes válidos com acentuação e seguir para Revisão
        await page.locator("#participante-3-beneficiario").fill("Rafael José Andrade");
        await page.locator("#participante-4-beneficiario").fill("Beatriz Conceição Nogueira");

        await verificarSemRolagemHorizontal(page);

        // T09: Tela de Revisão exibindo corretamente os quatro tipos sem dados incompatíveis
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        const cardsRevisao = page.locator("#conteudoRevisaoSolicitacao article");
        await expect(cardsRevisao).toHaveCount(4);

        await expect(cardsRevisao.nth(0)).toContainText("Marina Silva");
        await expect(cardsRevisao.nth(0)).toContainText("Profissional da área de saúde");
        await expect(cardsRevisao.nth(0)).toContainText("SP0045678");
        await expect(cardsRevisao.nth(0)).not.toContainText("CNPJ");

        await expect(cardsRevisao.nth(1)).toContainText("Clínica Horizonte 24h & Vida");
        await expect(cardsRevisao.nth(1)).toContainText("Empresa/Cliente");
        await expect(cardsRevisao.nth(1)).toContainText(`12.ABC.345/0001-${cnpjEmpresa.slice(12)}`);
        await expect(cardsRevisao.nth(1)).not.toContainText("Conselho de Classe");

        await expect(cardsRevisao.nth(2)).toContainText("Rafael José Andrade");
        await expect(cardsRevisao.nth(2)).toContainText("Colaborador Libbs");
        await expect(cardsRevisao.nth(2)).not.toContainText("Conselho de Classe");
        await expect(cardsRevisao.nth(2)).not.toContainText("CNPJ");

        await expect(cardsRevisao.nth(3)).toContainText("Beatriz Conceição Nogueira");
        await expect(cardsRevisao.nth(3)).toContainText("Convidado de Negócio");
        await expect(cardsRevisao.nth(3)).not.toContainText("Conselho de Classe");
        await expect(cardsRevisao.nth(3)).not.toContainText("CNPJ");

        // T10 & T12: Confirmar e validar JSON preservando estrutura, dataSolicitacao e sem mistura
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.dataSolicitacao).toBe(dataSolicitacao);
        expect(payload.valorTotal).toBe(20000);
        expect(payload.quantidadeParticipantes).toBe(4);
        expect(payload.participantes).toHaveLength(4);

        expect(payload.participantes[0]).toEqual({
            numero: 1,
            nomeBeneficiario: "marina silva",
            tipoParticipante: "beneficiario",
            uf: "SP",
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
            numeroConselho: "0045678",
            estadoConselho: "SP",
            conselhoFormatado: "SP0045678"
        });

        expect(payload.participantes[1]).toEqual({
            numero: 2,
            nomeBeneficiario: "clinica horizonte 24h & vida",
            tipoParticipante: "empresa",
            uf: "RJ",
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias",
            cnpj: cnpjEmpresa
        });

        expect(payload.participantes[2]).toEqual({
            numero: 3,
            nomeBeneficiario: "rafael jose andrade",
            tipoParticipante: "colaborador_libbs",
            uf: "SP",
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias"
        });
        expect("numeroConselho" in payload.participantes[2]).toBe(false);
        expect("estadoConselho" in payload.participantes[2]).toBe(false);
        expect("conselhoFormatado" in payload.participantes[2]).toBe(false);
        expect("cnpj" in payload.participantes[2]).toBe(false);

        expect(payload.participantes[3]).toEqual({
            numero: 4,
            nomeBeneficiario: "beatriz conceicao nogueira",
            tipoParticipante: "convidado_negocio",
            uf: "MG",
            quantidadeRateio: 1,
            valor: 5000,
            tipoDespesa: "aulas_palestras_consultorias"
        });
        expect("numeroConselho" in payload.participantes[3]).toBe(false);
        expect("estadoConselho" in payload.participantes[3]).toBe(false);
        expect("conselhoFormatado" in payload.participantes[3]).toBe(false);
        expect("cnpj" in payload.participantes[3]).toBe(false);

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 2.3: classificação interna de participantes para rateio e reporte sem alterar rateio, Revisão, JSON ou outros fluxos", async ({ browser }) => {
        const { obterClassificacaoParticipante } = require("../../public/js/validacoes.js");

        // T01-T04 no módulo Node.js reutilizável
        expect(obterClassificacaoParticipante("beneficiario")).toEqual({
            participaRateio: true,
            elegibilidadeReporte: "pendente_definicao"
        });
        expect(obterClassificacaoParticipante("empresa")).toEqual({
            participaRateio: true,
            elegibilidadeReporte: "pendente_definicao"
        });
        expect(obterClassificacaoParticipante("colaborador_libbs")).toEqual({
            participaRateio: true,
            elegibilidadeReporte: "nao_elegivel"
        });
        expect(obterClassificacaoParticipante("convidado_negocio")).toEqual({
            participaRateio: true,
            elegibilidadeReporte: "nao_elegivel"
        });
        expect(obterClassificacaoParticipante("")).toEqual({
            participaRateio: false,
            elegibilidadeReporte: "pendente_definicao"
        });
        expect(obterClassificacaoParticipante("desconhecido")).toEqual({
            participaRateio: false,
            elegibilidadeReporte: "pendente_definicao"
        });

        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // T01-T04 no contexto do navegador
        const classificacoesNavegador = await page.evaluate(() => ({
            beneficiario: obterClassificacaoParticipante("beneficiario"),
            empresa: obterClassificacaoParticipante("empresa"),
            colaborador_libbs: obterClassificacaoParticipante("colaborador_libbs"),
            convidado_negocio: obterClassificacaoParticipante("convidado_negocio")
        }));

        expect(classificacoesNavegador).toEqual({
            beneficiario: {
                participaRateio: true,
                elegibilidadeReporte: "pendente_definicao"
            },
            empresa: {
                participaRateio: true,
                elegibilidadeReporte: "pendente_definicao"
            },
            colaborador_libbs: {
                participaRateio: true,
                elegibilidadeReporte: "nao_elegivel"
            },
            convidado_negocio: {
                participaRateio: true,
                elegibilidadeReporte: "nao_elegivel"
            }
        });

        // T08: Correção de informações permanece sem alterações
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        const linhaCorrecao = page.locator("#listaCorrecoesInformacoes .card-ajuste").first();
        await linhaCorrecao.locator('label:has(.campo-correcao[value="tipoParticipante"])').tap();
        await expect(linhaCorrecao.locator("#novoTipoParticipante-1 option")).toHaveCount(3);
        await page.locator("#btnVoltarIdentificacao").tap();

        // T05: Rateio igualitário considera todos os 4 tipos igualmente
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-23");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#tipoDespesaParticipantes").selectOption("aulas_palestras_consultorias");
        for (let i = 0; i < 3; i += 1) {
            await page.locator("#btnAdicionarParticipante").tap();
        }

        for (const indice of [1, 2, 3, 4]) {
            await expect(page.locator(`#participante-${indice}-valor`)).toHaveValue("R$ 25,00");
        }

        // Preencher os 4 tipos
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Helena Campos");
        await page.locator("#participante-1-numeroConselho").fill("0011223");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");

        const cnpjValido = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-2-beneficiario").fill("Empresa Parceira 24h");
        await page.locator("#participante-2-cnpj").fill(cnpjValido);
        await page.locator("#participante-2-uf").selectOption("RJ");

        await page.locator("#participante-3-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-3-beneficiario").fill("Lucas Ferreira");
        await page.locator("#participante-3-uf").selectOption("SP");

        await page.locator("#participante-4-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-4-beneficiario").fill("Patricia Duarte");
        await page.locator("#participante-4-uf").selectOption("MG");

        await page.locator("#justificativaParticipantes").fill("Validação de classificação interna sem impacto externo");

        // T07: Revisão preservada sem indicadores de reporte
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        const resumo = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumo.locator("article")).toHaveCount(4);
        await expect(resumo).not.toContainText("pendente_definicao");
        await expect(resumo).not.toContainText("nao_elegivel");
        await expect(resumo).not.toContainText("elegibilidadeReporte");
        await expect(resumo).not.toContainText("participaRateio");

        // T06 & T09: JSON preserva contrato completo sem novas propriedades e mantendo dataSolicitacao
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.dataSolicitacao).toBe(dataSolicitacao);
        expect(payload.valorTotal).toBe(10000);
        expect(payload.quantidadeParticipantes).toBe(4);
        expect(payload.participantes).toHaveLength(4);

        for (const propProibida of [
            "participaRateio",
            "elegibilidadeReporte",
            "reportavel",
            "incluirReporte"
        ]) {
            expect(propProibida in payload).toBe(false);
            for (const participante of payload.participantes) {
                expect(propProibida in participante).toBe(false);
            }
        }

        expect(payload.participantes.map((p) => p.valor)).toEqual([2500, 2500, 2500, 2500]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 3.1A: Informações gerais com Tipo de Despesa único, adição/remoção direta de cartões, proteção do último cartão, renumeração, Revisão, JSON e responsividade", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // T16: Correção de informações permanece inalterada (inclusive tipoDespesa próprio por linha)
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes .campo-correcao[value='tipoDespesa']")).toHaveCount(1);
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        // T01 & T03: Estado inicial sem #quantidadeParticipantes, apenas 1 seletor de Tipo de Despesa em Informações gerais e Participantes oculto até seleção de Tipo de Despesa
        await expect(page.locator("#quantidadeParticipantes")).toHaveCount(0);
        await expect(page.locator('#formAlteracaoParticipantes [data-campo-participante="tipoDespesa"]')).toHaveCount(0);
        await expect(page.locator("#tipoDespesaParticipantes")).toBeVisible();
        await expect(page.locator("#tipoDespesaParticipantes option")).toHaveCount(9);
        await expect(page.locator("#secaoParticipantesAlteracao")).toBeHidden();

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(1);

        // T12: Tipo de Despesa geral obrigatório bloqueia Revisão se não selecionado
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-31");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#justificativaParticipantes").fill("Ajuste de participantes etapa 3.1A");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-tipoDespesaParticipantes")).toHaveText("Selecione o tipo de despesa.");
        await expect(page.locator("#tipoDespesaParticipantes")).toBeFocused();
        await expect(page.locator("#secaoParticipantesAlteracao")).toBeHidden();

        // Selecionar Tipo de Despesa geral limpa o erro imediatamente e revela Participante 1
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveAttribute("aria-invalid", "false");
        await expect(page.locator("#erro-tipoDespesaParticipantes")).toHaveText("");
        await expect(page.locator("#secaoParticipantesAlteracao")).toBeVisible();

        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("1 participante");
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveValue("");
        await expect(page.locator("#participante-1-beneficiario")).toBeDisabled();

        // T06: Não permite remover o último cartão restante
        const btnRemoverUnico = blocos.first().locator("[data-remover-participante]");
        await expect(btnRemoverUnico).toBeDisabled();
        await expect(btnRemoverUnico).toHaveAttribute("aria-disabled", "true");
        const boxBtnAdicionar = await page.locator("#btnAdicionarParticipante").boundingBox();
        const boxBtnRemover = await btnRemoverUnico.boundingBox();
        expect(boxBtnAdicionar.height).toBeGreaterThanOrEqual(48);
        expect(boxBtnRemover.height).toBeGreaterThanOrEqual(44);

        await page.locator("#participante-1-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-1-beneficiario").fill("Carla Mendes");
        await page.locator("#participante-1-uf").selectOption("SP");

        // T02 & T04: Adicionar cartões cria novos cartões vazios sem copiar dados e mantém Tipo de Despesa geral
        await page.locator("#btnAdicionarParticipante").tap();
        await expect(blocos).toHaveCount(2);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("2 participantes");
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("refeicoes");
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Carla Mendes");
        await expect(page.locator("#participante-2-tipoParticipante")).toHaveValue("");
        await expect(page.locator("#participante-2-beneficiario")).toBeDisabled();
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 50,00");

        // Adicionar 3º cartão, preencher Participante 2 e Participante 3, depois testar remoção de cartão vazio e cartão preenchido do meio
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#btnAdicionarParticipante").tap();
        await expect(blocos).toHaveCount(4);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("4 participantes");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 25,00");

        // Cartão 4 está vazio: remover deve excluir imediatamente sem modal
        await blocos.nth(3).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeHidden();
        await expect(blocos).toHaveCount(3);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("3 participantes");
        expect(await obterIdsDuplicados(page)).toEqual([]);

        // Preencher Participante 2 (que será removido) e Participante 3 (que passará a ser o 2)
        await page.locator("#participante-2-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-2-beneficiario").fill("Remover Este");
        await page.locator("#participante-2-uf").selectOption("MG");

        await page.locator("#participante-3-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-3-beneficiario").fill("Dr. Roberto Alves");
        await page.locator("#participante-3-numeroConselho").fill("0077889");
        await page.locator("#participante-3-estadoConselho").selectOption("RJ");
        await page.locator("#participante-3-uf").selectOption("RJ");

        // T05 & T07: Remover Participante 2 preenchido -> cancelar preserva todos os 3
        await blocos.nth(1).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeVisible();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toContainText("Participante 2");
        await page.locator("#btnCancelarDescarteParticipantes").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeHidden();
        await expect(blocos).toHaveCount(3);
        await expect(page.locator("#participante-2-beneficiario")).toHaveValue("Remover Este");

        // Confirmar remoção do Participante 2 -> exclui apenas ele, preserva 1 e antigo 3 renumerado para 2, recalcula rateio e IDs únicos
        await blocos.nth(1).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeVisible();
        await page.locator("#btnConfirmarDescarteParticipantes").tap();
        await expect(blocos).toHaveCount(2);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("2 participantes");
        expect(await obterIdsDuplicados(page)).toEqual([]);

        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Carla Mendes");
        await expect(page.locator("#participante-2-tipoParticipante")).toHaveValue("beneficiario");
        await expect(page.locator("#participante-2-beneficiario")).toHaveValue("Dr Roberto Alves");
        await expect(page.locator("#participante-2-numeroConselho")).toHaveValue("0077889");
        await expect(page.locator("#participante-2-estadoConselho")).toHaveValue("RJ");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("refeicoes");

        // Responsividade iPad retrato, iPad paisagem e mobile sem rolagem horizontal
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        // T13 & T14: Revisão exibe Tipo de Despesa uma única vez no resumo geral, não dentro de cada participante
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        const resumo = page.locator("#conteudoRevisaoSolicitacao");
        const artigosParticipantes = resumo.locator("article");
        await expect(artigosParticipantes).toHaveCount(2);
        await expect(resumo).toContainText("Tipo de Despesa");
        await expect(resumo).toContainText("Refeições");
        await expect(artigosParticipantes.nth(0)).not.toContainText("Tipo de Despesa");
        await expect(artigosParticipantes.nth(1)).not.toContainText("Tipo de Despesa");
        await expect(artigosParticipantes.nth(1)).toContainText("RJ0077889");

        // T15: JSON mantém contrato exato sem novas propriedades na raiz e com tipoDespesa replicado nos participantes
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(Object.keys(payload).sort()).toEqual([
            "codigoConcur",
            "dataSolicitacao",
            "justificativa",
            "participantes",
            "quantidadeParticipantes",
            "solicitante",
            "tipoAlteracao",
            "valorTotal"
        ]);
        expect("tipoDespesa" in payload).toBe(false);
        expect(payload).toMatchObject({
            solicitante: "demo@example.invalid",
            dataSolicitacao,
            tipoAlteracao: "alteracao_participantes",
            codigoConcur: "KNK7YI-31",
            valorTotal: 10000,
            quantidadeParticipantes: 2,
            justificativa: "Ajuste de participantes etapa 3.1A"
        });
        expect(payload.participantes).toEqual([
            {
                numero: 1,
                nomeBeneficiario: "carla mendes",
                tipoParticipante: "colaborador_libbs",
                uf: "SP",
                quantidadeRateio: 1,
                valor: 5000,
                tipoDespesa: "refeicoes"
            },
            {
                numero: 2,
                nomeBeneficiario: "dr roberto alves",
                tipoParticipante: "beneficiario",
                uf: "RJ",
                quantidadeRateio: 1,
                valor: 5000,
                tipoDespesa: "refeicoes",
                numeroConselho: "0077889",
                estadoConselho: "RJ",
                conselhoFormatado: "RJ0077889"
            }
        ]);

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 3.1B: quantidade individual por participante (Brindes vs outras despesas), validações, alternâncias, preservação por cartão, rateio e JSON", async ({ browser }) => {
        const {
            obterConfiguracaoQuantidadeParticipante,
            avaliarQuantidadeRateioParticipante
        } = require("../../public/js/validacoes.js");

        // Regras puras (T01-T08, T10)
        for (const tipo of ["beneficiario", "empresa", "colaborador_libbs", "convidado_negocio"]) {
            expect(obterConfiguracaoQuantidadeParticipante("brindes", tipo)).toEqual({
                editavel: true,
                contexto: "brindes",
                rotulo: "Quantidade de brindes",
                quantidadeFixa: null
            });
        }
        expect(obterConfiguracaoQuantidadeParticipante("refeicoes", "empresa")).toEqual({
            editavel: true,
            contexto: "empresa_pessoas",
            rotulo: "Quantidade de pessoas",
            quantidadeFixa: null
        });
        for (const tipo of ["beneficiario", "colaborador_libbs", "convidado_negocio"]) {
            expect(obterConfiguracaoQuantidadeParticipante("refeicoes", tipo)).toEqual({
                editavel: false,
                contexto: "fixo",
                rotulo: "",
                quantidadeFixa: 1
            });
        }
        expect(avaliarQuantidadeRateioParticipante("", 2)).toMatchObject({
            valido: false,
            mensagem: "Informe a quantidade do Participante 2."
        });
        for (const invalido of ["0", "-2", "1.5", "1,5", "abc"]) {
            expect(avaliarQuantidadeRateioParticipante(invalido, 1)).toMatchObject({
                valido: false,
                mensagem: "A quantidade deve ser um número inteiro maior que zero."
            });
        }
        expect(avaliarQuantidadeRateioParticipante("250", 1)).toMatchObject({
            valido: true,
            valor: 250
        });

        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // T18: Correção de informações permanece intacta (sem campo quantidadeRateio)
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes [data-campo-participante='quantidadeRateio']")).toHaveCount(0);
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-32");
        await page.locator("#valorTotalParticipantes").fill("10000");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await expect(blocos).toHaveCount(1);

        // T01-T04 + T09: Tipo de Despesa = Brindes -> todos os 4 tipos exibem "Quantidade de brindes" com valor inicial 1
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        const qtyP1 = page.locator("#participante-1-quantidadeRateio");
        const labelQtyP1 = blocos.first().locator('[data-label-para="quantidadeRateio"]');

        for (const tipo of ["beneficiario", "empresa", "colaborador_libbs", "convidado_negocio"]) {
            await page.locator("#participante-1-tipoParticipante").selectOption(tipo);
            await expect(qtyP1).toBeVisible();
            await expect(qtyP1).toHaveValue("1");
            await expect(labelQtyP1).toContainText("Quantidade de brindes");
        }

        // Ajuda rápida do campo quantidadeRateio acessível (>= 44px)
        const btnAjudaQty1 = page.locator("#btnAjuda-participante-1-quantidadeRateio");
        const boxAjudaQty1 = await btnAjudaQty1.boundingBox();
        expect(boxAjudaQty1.width).toBeGreaterThanOrEqual(44);
        expect(boxAjudaQty1.height).toBeGreaterThanOrEqual(44);
        await btnAjudaQty1.tap();
        await expect(page.locator("#popoverAjudaCampo")).toBeVisible();
        await expect(page.locator("#popoverAjudaCampo")).toContainText("Quantidade individual");
        await page.keyboard.press("Escape");

        // T10: Validar bloqueio por zero, negativo, decimal, não numérico e vazio quando editável
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Marina Costa");
        await page.locator("#participante-1-numeroConselho").fill("001234");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#justificativaParticipantes").fill("Validação de quantidade individual");

        for (const valorInvalido of ["0", "-2", "1.5", "abc"]) {
            await qtyP1.fill(valorInvalido);
            await page.locator("#btnRevisarSolicitacao").tap();
            await expect(page.locator("#etapaPreenchimento")).toBeVisible();
            await expect(qtyP1).toHaveAttribute("aria-invalid", "true");
            await expect(page.locator("#erro-participante-1-quantidadeRateio")).toHaveText(
                "A quantidade deve ser um número inteiro maior que zero."
            );
        }

        await qtyP1.fill("");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(qtyP1).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-quantidadeRateio")).toHaveText(
            "Informe a quantidade do Participante 1."
        );

        // T15: Campo oculto com erro anterior NÃO deve bloquear avanço ao trocar para cenário fixo
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await expect(qtyP1).toBeHidden();
        await expect(qtyP1).not.toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-quantidadeRateio")).toHaveText("");
        expect(await blocos.first().getAttribute("data-quantidade-rateio")).toBe("1");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnVoltarPreenchimento").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();

        // T11: Ao retornar para Brindes após erro, garante quantidade válida ("1")
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await expect(qtyP1).toBeVisible();
        await expect(qtyP1).toHaveValue("1");
        await qtyP1.fill("4");
        await expect(qtyP1).toHaveAttribute("aria-invalid", "false");

        // T11 (incompatibilidade entre contextos): Brindes (4) -> Refeições + Empresa (Quantidade de pessoas) deve reiniciar em 1
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        const cnpjP1 = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-beneficiario").fill("Clínica Central Ltda");
        await page.locator("#participante-1-cnpj").fill(cnpjP1);
        await expect(qtyP1).toBeVisible();
        await expect(labelQtyP1).toContainText("Quantidade de pessoas");
        await expect(qtyP1).toHaveValue("1");

        // T05 & T12: Alterar para 3 pessoas em Empresa -> trocar para Colaborador Libbs (fixo 1) -> voltar para Empresa preserva 3
        await qtyP1.fill("3");
        await page.locator("#participante-1-tipoParticipante").selectOption("colaborador_libbs");
        await expect(qtyP1).toBeHidden();
        expect(await blocos.first().getAttribute("data-quantidade-rateio")).toBe("1");
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        await expect(qtyP1).toBeVisible();
        await expect(qtyP1).toHaveValue("3");

        // T06-T08 + T13: Adicionar cartões preserva quantidade de P1 e Tipo de Despesa geral; novos cartões iniciam com 1
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#btnAdicionarParticipante").tap();
        await expect(blocos).toHaveCount(3);
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("refeicoes");
        await expect(qtyP1).toHaveValue("3");

        // P2 = colaborador_libbs (fixo em 1, será removido), P3 = convidado_negocio (fixo em 1)
        await page.locator("#participante-2-tipoParticipante").selectOption("colaborador_libbs");
        await expect(page.locator("#participante-2-quantidadeRateio")).toBeHidden();
        await page.locator("#participante-2-beneficiario").fill("Temporario Remover");
        await page.locator("#participante-2-uf").selectOption("RJ");

        await page.locator("#participante-3-tipoParticipante").selectOption("convidado_negocio");
        await expect(page.locator("#participante-3-quantidadeRateio")).toBeHidden();
        await page.locator("#participante-3-beneficiario").fill("Lucas Nogueira");
        await page.locator("#participante-3-uf").selectOption("MG");

        // Mudar provisoriamente P3 para Empresa com quantidade 7, depois voltar para convidado_negocio (fixo 1)
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await expect(page.locator("#participante-3-quantidadeRateio")).toBeVisible();
        await expect(page.locator("#participante-3-quantidadeRateio")).toHaveValue("1");
        await page.locator("#participante-3-quantidadeRateio").fill("7");
        await page.locator("#participante-3-tipoParticipante").selectOption("convidado_negocio");
        await expect(page.locator("#participante-3-quantidadeRateio")).toBeHidden();

        // T14: Remover P2 preserva P1 (quantidade 3) e P3 (renumerado para P2, fixo 1)
        await blocos.nth(1).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeVisible();
        await page.locator("#btnConfirmarDescarteParticipantes").tap();
        await expect(blocos).toHaveCount(2);
        expect(await obterIdsDuplicados(page)).toEqual([]);
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("3");
        await expect(page.locator("#participante-2-beneficiario")).toHaveValue("Lucas Nogueira");
        await expect(page.locator("#participante-2-quantidadeRateio")).toBeHidden();
        expect(await blocos.nth(1).getAttribute("data-quantidade-rateio")).toBe("1");

        // T16 (atualizado Etapa 3.2): Rateio proporcional às quantidades [3, 1] -> R$ 75,00 e R$ 25,00
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 75,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 25,00");

        // Responsividade sem rolagem horizontal
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        // Avançar para Revisão, voltar para confirmar preservação entre etapas e depois concluir
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("R$ 75,00");
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("R$ 25,00");

        await page.locator("#btnVoltarPreenchimento").tap();
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("3");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        // T17 & T19 (atualizado Etapa 3.2): JSON inclui quantidadeRateio sem propriedades extras e preserva dataSolicitacao
        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.dataSolicitacao).toBe(dataSolicitacao);
        expect(payload.valorTotal).toBe(10000);
        expect(payload.quantidadeParticipantes).toBe(2);
        expect(payload.participantes.map((p) => p.valor)).toEqual([7500, 2500]);
        expect(payload.participantes.map((p) => p.quantidadeRateio)).toEqual([3, 1]);

        expect("quantidadeRateio" in payload).toBe(false);
        expect("quantidadeTotalRateio" in payload).toBe(false);
        for (const propProibida of [
            "quantidadeItens",
            "quantidadePessoas"
        ]) {
            expect(propProibida in payload).toBe(false);
            for (const participante of payload.participantes) {
                expect(propProibida in participante).toBe(false);
            }
        }

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Ajuste pontual Etapa 3.1B: brindes e brindes_presentes compartilham regras de quantidade e preservam valores na alternância", async ({ browser }) => {
        const {
            obterConfiguracaoQuantidadeParticipante
        } = require("../../public/js/validacoes.js");

        // T01-T05 & T08: Regras puras compartilhadas entre brindes e brindes_presentes vs demais despesas
        for (const tipo of ["beneficiario", "empresa", "colaborador_libbs", "convidado_negocio"]) {
            expect(obterConfiguracaoQuantidadeParticipante("brindes_presentes", tipo)).toEqual(
                obterConfiguracaoQuantidadeParticipante("brindes", tipo)
            );
        }
        expect(obterConfiguracaoQuantidadeParticipante("hospedagens", "empresa")).toMatchObject({
            editavel: true,
            contexto: "empresa_pessoas",
            rotulo: "Quantidade de pessoas"
        });
        for (const tipo of ["beneficiario", "colaborador_libbs", "convidado_negocio"]) {
            expect(obterConfiguracaoQuantidadeParticipante("hospedagens", tipo)).toMatchObject({
                editavel: false,
                contexto: "fixo",
                quantidadeFixa: 1
            });
        }

        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // T12: Correção de informações permanece intacta
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes .campo-correcao[value='tipoDespesa']")).toHaveCount(1);
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-33");
        await page.locator("#valorTotalParticipantes").fill("10000");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        const qtyP1 = page.locator("#participante-1-quantidadeRateio");
        const labelQtyP1 = blocos.first().locator('[data-label-para="quantidadeRateio"]');

        // T01-T04: brindes_presentes libera quantidade editável para todos os 4 tipos com rótulo "Quantidade de brindes"
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");
        for (const tipo of ["beneficiario", "empresa", "colaborador_libbs", "convidado_negocio"]) {
            await page.locator("#participante-1-tipoParticipante").selectOption(tipo);
            await expect(qtyP1).toBeVisible();
            await expect(qtyP1).toHaveValue("1");
            await expect(labelQtyP1).toContainText("Quantidade de brindes");
        }

        // T09: Quantidade inválida continua bloqueando avanço com brindes_presentes
        await page.locator("#participante-1-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-1-beneficiario").fill("Marina Costa");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#justificativaParticipantes").fill("Ajuste brindes e presentes");

        await qtyP1.fill("0");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(qtyP1).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-1-quantidadeRateio")).toHaveText(
            "A quantidade deve ser um número inteiro maior que zero."
        );

        // T07: Alternar brindes_presentes -> brindes preserva quantidade válida preenchida (sem reiniciar para 1)
        await qtyP1.fill("5");
        await expect(qtyP1).toHaveAttribute("aria-invalid", "false");
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await expect(qtyP1).toBeVisible();
        await expect(qtyP1).toHaveValue("5");
        await expect(labelQtyP1).toContainText("Quantidade de brindes");

        // T05 & T06: Adicionar 2º participante, preencher quantidade 3 em brindes e alternar brindes -> brindes_presentes preservando 5 e 3
        await page.locator("#btnAdicionarParticipante").tap();
        const qtyP2 = page.locator("#participante-2-quantidadeRateio");
        await page.locator("#participante-2-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-2-beneficiario").fill("Rafael Souza");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await qtyP2.fill("3");

        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");
        await expect(qtyP1).toHaveValue("5");
        await expect(qtyP2).toHaveValue("3");

        // Alternar para outro contexto incompatível (hospedagens + empresa) ainda reinicia para 1; e fixo oculta para não-empresa
        await page.locator("#tipoDespesaParticipantes").selectOption("hospedagens");
        await expect(qtyP1).toBeHidden();
        await expect(qtyP2).toBeHidden();
        expect(await blocos.nth(0).getAttribute("data-quantidade-rateio")).toBe("1");
        expect(await blocos.nth(1).getAttribute("data-quantidade-rateio")).toBe("1");

        // Retornar para brindes_presentes mantendo valores de brindes e validar rateio proporcional + JSON
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");
        await expect(qtyP1).toHaveValue("5");
        await expect(qtyP2).toHaveValue("3");

        // T10 (atualizado Etapa 3.2): Rateio proporcional às quantidades [5, 3] -> R$ 62,50 e R$ 37,50
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 62,50");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 37,50");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#conteudoRevisaoSolicitacao")).toContainText("Brindes / Presentes");
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        // T11 (atualizado Etapa 3.2): JSON mantém contrato com quantidadeRateio e sem propriedades extras
        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.valorTotal).toBe(10000);
        expect(payload.quantidadeParticipantes).toBe(2);
        expect(payload.participantes).toEqual([
            {
                numero: 1,
                nomeBeneficiario: "marina costa",
                tipoParticipante: "colaborador_libbs",
                uf: "SP",
                quantidadeRateio: 5,
                valor: 6250,
                tipoDespesa: "brindes_presentes"
            },
            {
                numero: 2,
                nomeBeneficiario: "rafael souza",
                tipoParticipante: "convidado_negocio",
                uf: "RJ",
                quantidadeRateio: 3,
                valor: 3750,
                tipoDespesa: "brindes_presentes"
            }
        ]);
        expect("quantidadeRateio" in payload).toBe(false);
        expect("quantidadeTotalRateio" in payload).toBe(false);
        for (const propProibida of ["quantidadeItens", "quantidadePessoas"]) {
            expect(propProibida in payload).toBe(false);
            for (const participante of payload.participantes) {
                expect(propProibida in participante).toBe(false);
            }
        }

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 3.2: rateio proporcional por quantidade, algoritmo de centavos residuais (cenários A-F), recálculo automático, Revisão e JSON", async ({ browser }) => {
        const {
            calcularRateioParticipantesCentavos,
            avaliarNovoValor
        } = require("../../public/js/validacoes.js");

        // Cenários obrigatórios A-F no algoritmo puro
        expect(calcularRateioParticipantesCentavos(10000, [1, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [3334, 3333, 3333],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(5, [1, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [2, 2, 1],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(10000, [3, 1])).toEqual({
            valido: true,
            valoresCentavos: [7500, 2500],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(10000, [5, 3, 2])).toEqual({
            valido: true,
            valoresCentavos: [5000, 3000, 2000],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(1, [1, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [1, 0, 0],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(11, [2, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [6, 3, 2],
            mensagem: ""
        });

        // T13: Limites numéricos seguros com BigInt interno e bloqueio de entradas inválidas
        const rateioMaxSafe = calcularRateioParticipantesCentavos(Number.MAX_SAFE_INTEGER, [3, 1]);
        expect(rateioMaxSafe.valido).toBe(true);
        expect(rateioMaxSafe.valoresCentavos).toEqual([6755399441055744, 2251799813685247]);
        expect(rateioMaxSafe.valoresCentavos[0] + rateioMaxSafe.valoresCentavos[1]).toBe(Number.MAX_SAFE_INTEGER);

        for (const entradaInvalida of [
            [NaN, [1]],
            [Infinity, [1]],
            [-1, [1]],
            [100.5, [1]],
            [100, []],
            [100, [1, 0]],
            [100, [1, -2]],
            [100, [1, 1.5]],
            [100, [1, NaN]]
        ]) {
            expect(calcularRateioParticipantesCentavos(entradaInvalida[0], entradaInvalida[1]).valido).toBe(false);
        }
        expect(avaliarNovoValor("99999999999999999").valido).toBe(false);

        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        // T18: Preservação de dataSolicitacao
        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // T17 & T19: Correção de informações intacta e sem edição da data do lançamento
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator('#listaCorrecoesInformacoes .campo-correcao[value="data"]')).toHaveCount(0);
        await expect(page.locator("#listaCorrecoesInformacoes [data-campo-participante='quantidadeRateio']")).toHaveCount(0);
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-32");
        await expect(page.locator("#dataLancamentoParticipantes")).toHaveCount(0);

        // Campos de valor individual permanecem readonly
        await expect(page.locator("#participante-1-valor")).toHaveAttribute("readonly", "");

        // T02, T03, T05 & Cenário E: 3 participantes (1, 1, 1) com R$ 0,01 -> [R$ 0,01, R$ 0,00, R$ 0,00]
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dra Helena Costa");
        await page.locator("#participante-1-numeroConselho").fill("0012345");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");

        await page.locator("#participante-2-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-2-beneficiario").fill("Marcos Paulo Lima");
        await page.locator("#participante-2-uf").selectOption("RJ");

        await page.locator("#participante-3-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-3-beneficiario").fill("Patricia Almeida");
        await page.locator("#participante-3-uf").selectOption("MG");

        await page.locator("#justificativaParticipantes").fill("Rateio proporcional etapa 3.2");

        await page.locator("#valorTotalParticipantes").fill("1");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,00");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 0,00");

        // Cenário B (T04 & T05): R$ 0,05 com [1, 1, 1] -> [R$ 0,02, R$ 0,02, R$ 0,01]
        await page.locator("#valorTotalParticipantes").fill("5");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,02");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,02");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 0,01");

        // T09 & T10 & Cenário F: Trocar para brindes, usar [2, 1, 1] com R$ 0,11 -> [R$ 0,06, R$ 0,03, R$ 0,02]
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await page.locator("#participante-1-quantidadeRateio").fill("2");
        await page.locator("#valorTotalParticipantes").fill("11");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,06");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,03");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 0,02");

        // T01 & T06 & Cenário D: R$ 100,00 com [5, 3, 2] -> [R$ 50,00, R$ 30,00, R$ 20,00]
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#participante-1-quantidadeRateio").fill("5");
        await page.locator("#participante-2-quantidadeRateio").fill("3");
        await page.locator("#participante-3-quantidadeRateio").fill("2");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 30,00");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 20,00");

        // T12: Quantidade inválida limpa rateio (não gera rateio aparentemente válido) e bloqueia Revisão
        await page.locator("#participante-2-quantidadeRateio").fill("0");
        await expect(page.locator("#participante-1-valor")).toHaveValue("");
        await expect(page.locator("#participante-2-valor")).toHaveValue("");
        await expect(page.locator("#participante-3-valor")).toHaveValue("");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#participante-2-quantidadeRateio")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-2-quantidadeRateio")).toHaveText(
            "A quantidade deve ser um número inteiro maior que zero."
        );
        await expect(page.locator("#erro-participante-2-valor")).toHaveText("");
        await expect(page.locator("#erro-valorTotalParticipantes")).toHaveText("");

        await page.locator("#participante-2-quantidadeRateio").fill("3");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 30,00");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 20,00");

        // T10 & Cenário A: Trocar despesa geral para refeicoes ([1, 1, 1]) recalcula para [33,34, 33,33, 33,33]
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 33,34");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 33,33");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 33,33");

        // T11 & T08 & Cenário C: Trocar P1 para empresa (qty=3) e remover P2 -> [3, 1] -> [R$ 75,00, R$ 25,00]
        const cnpjP1 = calcularCnpjAlfanumericoValido("44GHI5670001");
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-1-beneficiario").fill("Clinica Medica Sul Ltda");
        await page.locator("#participante-1-cnpj").fill(cnpjP1);
        await page.locator("#participante-1-quantidadeRateio").fill("3");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 60,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 20,00");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 20,00");

        const blocos = page.locator("#listaParticipantesAlteracao [data-participante-bloco]");
        await blocos.nth(1).locator("[data-remover-participante]").tap();
        await expect(page.locator("#modalConfirmarDescarteParticipantes")).toBeVisible();
        await page.locator("#btnConfirmarDescarteParticipantes").tap();
        await expect(blocos).toHaveCount(2);
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 75,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 25,00");

        // T07: Adicionar P3 e usar brindes_presentes com [5, 3, 2] -> [50,00, 30,00, 20,00]
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#participante-3-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-3-beneficiario").fill("Dr Carlos Eduardo");
        await page.locator("#participante-3-numeroConselho").fill("0099887");
        await page.locator("#participante-3-estadoConselho").selectOption("BA");
        await page.locator("#participante-3-uf").selectOption("BA");

        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");
        await page.locator("#participante-1-quantidadeRateio").fill("5");
        await page.locator("#participante-2-quantidadeRateio").fill("3");
        await page.locator("#participante-3-quantidadeRateio").fill("2");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 30,00");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 20,00");

        // T14: Revisão apresenta informações gerais e por participante consistentes com o cálculo
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        const revisao = page.locator("#conteudoRevisaoSolicitacao");
        await expect(revisao).toContainText("Soma dos valores distribuídos");
        await expect(revisao).toContainText("Brindes / Presentes");
        await expect(revisao).toContainText("3 participantes");
        await expect(revisao).toContainText("Quantidade utilizada no rateio");
        await expect(revisao).toContainText("R$ 100,00");
        await expect(revisao).toContainText("R$ 50,00");
        await expect(revisao).toContainText("R$ 30,00");
        await expect(revisao).toContainText("R$ 20,00");

        // T15, T16 & T18: Conclusão e JSON com quantidadeRateio e soma exata
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.dataSolicitacao).toBe(dataSolicitacao);
        expect(payload.valorTotal).toBe(10000);
        expect(payload.quantidadeParticipantes).toBe(3);
        expect(payload.participantes).toHaveLength(3);
        expect("quantidadeTotalRateio" in payload).toBe(false);
        expect("quantidadeRateio" in payload).toBe(false);

        const somaJson = payload.participantes.reduce((acc, p) => acc + p.valor, 0);
        expect(somaJson).toBe(payload.valorTotal);

        expect(payload.participantes).toEqual([
            {
                numero: 1,
                nomeBeneficiario: "clinica medica sul ltda",
                tipoParticipante: "empresa",
                uf: "SP",
                quantidadeRateio: 5,
                valor: 5000,
                tipoDespesa: "brindes_presentes",
                cnpj: cnpjP1
            },
            {
                numero: 2,
                nomeBeneficiario: "patricia almeida",
                tipoParticipante: "convidado_negocio",
                uf: "MG",
                quantidadeRateio: 3,
                valor: 3000,
                tipoDespesa: "brindes_presentes"
            },
            {
                numero: 3,
                nomeBeneficiario: "dr carlos eduardo",
                tipoParticipante: "beneficiario",
                uf: "BA",
                quantidadeRateio: 2,
                valor: 2000,
                tipoDespesa: "brindes_presentes",
                numeroConselho: "0099887",
                estadoConselho: "BA",
                conselhoFormatado: "BA0099887"
            }
        ]);

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 3.3: auditoria financeira — cenários G-J, zero centavos na Revisão/JSON e consistência entre cartões, Revisão e JSON", async ({ browser }) => {
        const {
            calcularRateioParticipantesCentavos
        } = require("../../public/js/validacoes.js");

        // Cenários adicionais G, H, I e J (J corrigido matematicamente: residual 2 distribuído 1+1 -> [3334, 3334, 3333])
        expect(calcularRateioParticipantesCentavos(100, [1, 99])).toEqual({
            valido: true,
            valoresCentavos: [1, 99],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(7, [10, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [6, 1, 0],
            mensagem: ""
        });
        expect(calcularRateioParticipantesCentavos(2, [1, 1, 1, 1])).toEqual({
            valido: true,
            valoresCentavos: [1, 1, 0, 0],
            mensagem: ""
        });
        const cenarioJ = calcularRateioParticipantesCentavos(10001, [1, 1, 1]);
        expect(cenarioJ).toEqual({
            valido: true,
            valoresCentavos: [3334, 3334, 3333],
            mensagem: ""
        });
        expect(cenarioJ.valoresCentavos.reduce((acc, v) => acc + v, 0)).toBe(10001);

        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-33");
        await page.locator("#justificativaParticipantes").fill("Auditoria financeira etapa 3.3");

        // Cenário G: R$ 1,00 (100 centavos) com [1, 99] -> [R$ 0,01, R$ 0,99]
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#valorTotalParticipantes").fill("100");
        await page.locator("#participante-1-quantidadeRateio").fill("1");
        await page.locator("#participante-2-quantidadeRateio").fill("99");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,99");

        // Cenário J: R$ 100,01 (10001 centavos) com 3 participantes [1, 1, 1] -> [R$ 33,34, R$ 33,34, R$ 33,33]
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#tipoDespesaParticipantes").selectOption("refeicoes");
        await page.locator("#valorTotalParticipantes").fill("10001");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 33,34");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 33,34");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 33,33");

        // Cenário I: R$ 0,02 (2 centavos) com 4 participantes [1, 1, 1, 1] -> [R$ 0,01, R$ 0,01, R$ 0,00, R$ 0,00]
        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#valorTotalParticipantes").fill("2");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 0,00");
        await expect(page.locator("#participante-4-valor")).toHaveValue("R$ 0,00");

        // Remover 4º cartão para testar Cenário H completo até Revisão e JSON (com R$ 0,00 no cartão 3)
        await page.locator("[data-participante-bloco]").nth(3).locator("[data-remover-participante]").tap();
        await expect(page.locator("[data-participante-bloco]")).toHaveCount(3);

        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await page.locator("#valorTotalParticipantes").fill("7");

        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dra Ana Paula");
        await page.locator("#participante-1-numeroConselho").fill("0011223");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-quantidadeRateio").fill("10");

        await page.locator("#participante-2-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-2-beneficiario").fill("Bruno Henrique");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await page.locator("#participante-2-quantidadeRateio").fill("1");

        await page.locator("#participante-3-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-3-beneficiario").fill("Camila Ferreira");
        await page.locator("#participante-3-uf").selectOption("MG");
        await page.locator("#participante-3-quantidadeRateio").fill("1");

        // Cartões (Camada A): [R$ 0,06, R$ 0,01, R$ 0,00]
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 0,06");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 0,01");
        await expect(page.locator("#participante-3-valor")).toHaveValue("R$ 0,00");

        const estadoCartoes = await page.evaluate(() =>
            Array.from(document.querySelectorAll("#listaParticipantesAlteracao [data-participante-bloco]")).map((bloco, i) => ({
                numero: Number(bloco.dataset.participanteIndice) || (i + 1),
                tipoParticipante: bloco.querySelector('[data-campo-participante="tipoParticipante"]').value,
                quantidadeRateio: Number(bloco.querySelector('[data-campo-participante="quantidadeRateio"]').value),
                valorCentavos: Number(bloco.querySelector('[data-campo-participante="valor"]').dataset.centavos),
                tipoDespesa: document.getElementById("tipoDespesaParticipantes").value
            }))
        );

        // Revisão (Camada B): inclui participante com R$ 0,00 e soma exata R$ 0,07
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        const revisao = page.locator("#conteudoRevisaoSolicitacao");
        await expect(revisao).toContainText("Soma dos valores distribuídos");
        await expect(revisao).toContainText("R$ 0,07");
        await expect(revisao).toContainText("R$ 0,06");
        await expect(revisao).toContainText("R$ 0,01");
        await expect(revisao).toContainText("R$ 0,00");
        await expect(revisao).toContainText("Camila Ferreira");

        // Conclusão e JSON (Camada C)
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.valorTotal).toBe(7);
        expect(payload.quantidadeParticipantes).toBe(3);
        expect(payload.participantes).toHaveLength(3);
        expect(payload.participantes.reduce((acc, p) => acc + p.valor, 0)).toBe(7);

        // Consistência estrita entre Cartões (A) e JSON (C)
        estadoCartoes.forEach((cartao, idx) => {
            expect(payload.participantes[idx].numero).toBe(cartao.numero);
            expect(payload.participantes[idx].tipoParticipante).toBe(cartao.tipoParticipante);
            expect(payload.participantes[idx].quantidadeRateio).toBe(cartao.quantidadeRateio);
            expect(payload.participantes[idx].valor).toBe(cartao.valorCentavos);
            expect(payload.participantes[idx].tipoDespesa).toBe(cartao.tipoDespesa);
        });

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 3.4: revisão funcional completa, CNPJ numérico e alfanumérico (rejeição/normalização), foco de validação, retorno da Revisão, iPad/mobile e reset acessível", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        // Foco automático no primeiro campo inválido quando tudo está pendente
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#codigoConcurParticipantes")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#codigoConcurParticipantes")).toBeFocused();

        // Preencher dados gerais
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-34");
        await page.locator("#valorTotalParticipantes").fill("25000");
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");

        // Montar 4 participantes (1 por tipo) + 2 Empresas (CNPJ alfanumérico válido e CNPJ numérico válido)
        for (let i = 0; i < 4; i += 1) {
            await page.locator("#btnAdicionarParticipante").tap();
        }
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(5);

        // P1: Profissional da área de saúde
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dra Helena Duarte");
        await page.locator("#participante-1-numeroConselho").fill("0025846");
        await page.locator("#participante-1-estadoConselho").selectOption("BA");
        await page.locator("#participante-1-uf").selectOption("BA");
        await page.locator("#participante-1-quantidadeRateio").fill("1");

        // P2: Empresa/Cliente -> validar rejeições de CNPJ (inclui 44GHI567000181 com DV errado, caracteres especiais, tamanho, letras nos DVs, repetidos)
        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-2-beneficiario").fill("Farmácia Central 24h");
        await page.locator("#participante-2-uf").selectOption("SP");
        await page.locator("#participante-2-quantidadeRateio").fill("2");

        // P3: Empresa/Cliente numérico válido
        await page.locator("#participante-3-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-3-beneficiario").fill("Hospital Santa Clara & Filhos");
        await page.locator("#participante-3-cnpj").fill("11222333000181");
        await expect(page.locator("#participante-3-cnpj")).toHaveValue("11.222.333/0001-81");
        await page.locator("#participante-3-uf").selectOption("RJ");
        await page.locator("#participante-3-quantidadeRateio").fill("1");

        // P4: Colaborador Libbs
        await page.locator("#participante-4-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-4-beneficiario").fill("Lucas Martins");
        await page.locator("#participante-4-uf").selectOption("MG");
        await page.locator("#participante-4-quantidadeRateio").fill("1");

        // P5: Convidado de Negócio
        await page.locator("#participante-5-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-5-beneficiario").fill("Beatriz Ferreira");
        await page.locator("#participante-5-uf").selectOption("PR");
        await page.locator("#participante-5-quantidadeRateio").fill("1");

        await page.locator("#justificativaParticipantes").fill("Revisão funcional etapa 3.4");

        // Testar CNPJs inválidos no P2 antes do válido
        const campoCnpjP2 = page.locator("#participante-2-cnpj");
        for (const [cnpjInvalido, mensagemEsperada] of [
            ["44GHI567000181", "Informe um CNPJ válido."],
            ["123456780001", "O CNPJ deve conter 14 caracteres."],
            ["44GHI5670001AB", "O CNPJ deve conter 14 caracteres."],
            ["00000000000000", "Informe um CNPJ válido."]
        ]) {
            await campoCnpjP2.fill(cnpjInvalido);
            await page.locator("#btnRevisarSolicitacao").tap();
            await expect(page.locator("#etapaPreenchimento")).toBeVisible();
            await expect(campoCnpjP2).toHaveAttribute("aria-invalid", "true");
            await expect(page.locator("#erro-participante-2-cnpj")).toHaveText(mensagemEsperada);
        }

        // Letras nos dígitos verificadores ou caractere especial via eval (bypass da máscara) também são rejeitados
        await campoCnpjP2.evaluate((el) => {
            el.value = "44GHI5670001AB";
        });
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(campoCnpjP2).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-2-cnpj")).toHaveText("Informe um CNPJ válido.");

        await campoCnpjP2.evaluate((el) => {
            el.value = "44@GHI567000120";
        });
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(campoCnpjP2).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#erro-participante-2-cnpj")).toHaveText("O CNPJ contém caracteres inválidos.");

        // Agora informar o CNPJ alfanumérico válido correspondente à base 44GHI5670001 -> DV 20
        const cnpjAlfanumericoValido = calcularCnpjAlfanumericoValido("44GHI5670001");
        expect(cnpjAlfanumericoValido).toBe("44GHI567000120");
        await campoCnpjP2.fill("44ghi567000120");
        await expect(campoCnpjP2).toHaveValue("44.GHI.567/0001-20");
        await expect(campoCnpjP2).toHaveAttribute("aria-invalid", "false");

        // Conferir áreas de toque >= 44px/48px em iPad (Etapa 2)
        const boxRevisar = await page.locator("#btnRevisarSolicitacao").boundingBox();
        const boxVoltarId = await page.locator("#btnVoltarIdentificacao").boundingBox();
        const boxAddPart = await page.locator("#btnAdicionarParticipante").boundingBox();
        expect(boxRevisar.height).toBeGreaterThanOrEqual(48);
        expect(boxVoltarId.height).toBeGreaterThanOrEqual(48);
        expect(boxAddPart.height).toBeGreaterThanOrEqual(48);

        // Avançar para Revisão e verificar responsividade em iPad retrato, paisagem e mobile
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 390, height: 844 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const boxVoltar = await page.locator("#btnVoltarPreenchimento").boundingBox();
            const boxConfirmar = await page.locator("#btnConfirmarSolicitacao").boundingBox();
            expect(boxVoltar.height).toBeGreaterThanOrEqual(48);
            expect(boxConfirmar.height).toBeGreaterThanOrEqual(48);
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        const revisao = page.locator("#conteudoRevisaoSolicitacao");
        await expect(revisao.locator("article")).toHaveCount(5);
        await expect(revisao).toContainText("44.GHI.567/0001-20");
        await expect(revisao).toContainText("11.222.333/0001-81");
        await expect(revisao).toContainText("BA0025846");
        await expect(revisao).toContainText("Farmácia Central 24h");
        await expect(revisao).toContainText("Hospital Santa Clara & Filhos");

        // Voltar para preenchimento preserva todos os dados, tipos, quantidades e valores calculados
        await page.locator("#btnVoltarPreenchimento").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#participante-2-cnpj")).toHaveValue("44.GHI.567/0001-20");
        await expect(page.locator("#participante-3-cnpj")).toHaveValue("11.222.333/0001-81");
        await expect(page.locator("#participante-2-quantidadeRateio")).toHaveValue("2");
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Dra Helena Duarte");
        await expect(page.locator("#justificativaParticipantes")).toHaveValue("Revisão funcional etapa 3.4");

        // Avançar novamente e confirmar JSON
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.valorTotal).toBe(25000);
        expect(payload.quantidadeParticipantes).toBe(5);
        expect(payload.participantes[1].cnpj).toBe("44GHI567000120");
        expect(payload.participantes[2].cnpj).toBe("11222333000181");
        expect(payload.participantes.reduce((acc, p) => acc + p.valor, 0)).toBe(25000);

        // Nova solicitação deve reiniciar com aria-describedby da ajuda preservado em Beneficiário
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(page.locator("#participante-1-beneficiario")).toBeDisabled();
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute(
            "aria-describedby",
            "ajuda-participante-1-beneficiario"
        );

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 4.1: revisão das orientações e mensagens de ajuda rápida (Brindes/Presentes, Empresa/Cliente, tipos, CNPJ alfanumérico, rateio proporcional, iPad e preservação)", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        page.on("pageerror", (err) => errosPagina.push(err.message));

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const popover = page.locator("#popoverAjudaCampo");

        // T14: Correção de informações preserva ajuda própria de Tipo de Despesa e demais textos intactos
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").first()
            .locator('label:has(.campo-correcao[value="tipoDespesa"])').tap();
        await page.locator("#btnAjuda-novoTipoDespesa-1").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Selecione na lista uma das classificações disponíveis para a despesa.");
        await page.keyboard.press("Escape");
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        // T05: Orientação clara de composição completa
        const secaoParticipantes = page.locator("#formAlteracaoParticipantes");
        await expect(secaoParticipantes).toContainText(
            "Informe todos os participantes envolvidos nesta prestação de contas, inclusive aqueles cujas informações não precisam ser corrigidas."
        );
        await expect(secaoParticipantes).toContainText(
            "Utilize Adicionar participante para incluir cada pessoa ou empresa envolvida."
        );

        // T11: Ausência de orientações obsoletas sobre alteração de data do lançamento ou rateio igualitário
        await expect(secaoParticipantes).not.toContainText("igualitária");
        await expect(secaoParticipantes).not.toContainText("igualitário");
        await expect(secaoParticipantes).not.toContainText("BigInt");
        const temAjudaDataObsoleta = await page.evaluate(() =>
            Object.prototype.hasOwnProperty.call(window.PortalCorrecoesAjuda.AJUDAS_CAMPOS, "data")
        );
        expect(temAjudaDataObsoleta).toBe(false);

        // T09: Tipo de Despesa único em Alteração de participantes (SAP Concur + todos os participantes)
        await page.locator("#btnAjuda-tipoDespesaParticipantes").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Selecione o tipo de despesa correspondente ao lançamento no SAP Concur.");
        await expect(popover).toContainText("Essa classificação será aplicada a todos os participantes desta solicitação.");
        await page.keyboard.press("Escape");

        // T10: Explicação do rateio proporcional e ajuste automático de centavos sem jargão técnico
        await page.locator("#btnAjuda-valorTotalParticipantes").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("distribuído automaticamente entre os participantes, considerando as quantidades informadas.");
        await expect(popover).toContainText("Eventuais diferenças de centavos serão ajustadas automaticamente para preservar o valor total da prestação de contas.");
        await expect(popover).not.toContainText("BigInt");
        await page.keyboard.press("Escape");

        // T06 & T07: Descrição dos 4 tipos e regra de Colaborador Libbs / Convidado de Negócio + Empresa/Cliente
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");
        await page.locator("#btnAjuda-participante-1-tipoParticipante").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Profissional da área de saúde");
        await expect(popover).toContainText("Empresa/Cliente");
        await expect(popover).toContainText("Colaborador Libbs e Convidado de Negócio");
        await expect(popover).toContainText("somente o nome completo");
        await expect(popover).toContainText("sem reporte ao Portal da Transparência");
        await expect(popover).toContainText("Todos os participantes são considerados no cálculo do rateio.");
        await page.keyboard.press("Escape");

        // T08: CNPJ numérico ou alfanumérico conforme SAP Concur
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        await page.locator("#btnAjuda-participante-1-cnpj").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("numérico ou alfanumérico, conforme o cadastro utilizado no SAP Concur.");
        await page.keyboard.press("Escape");

        // T01, T02, T03 & T04: Ajuda rápida de quantidadeRateio (Brindes, Brindes / Presentes, Empresa/Cliente pessoas e fixo 1)
        await page.locator("#btnAjuda-participante-1-quantidadeRateio").tap();
        await expect(popover).toBeVisible();
        await expect(popover).toContainText("Brindes ou Brindes / Presentes");
        await expect(popover).toContainText("quantidade será considerada automaticamente como 1 para profissionais da área de saúde, colaboradores Libbs e convidados de negócio");
        await expect(popover).toContainText("Empresa/Cliente, informe a quantidade de pessoas representadas na despesa");
        await expect(popover).toContainText("distribuído proporcionalmente às quantidades informadas");

        // T12 & T13: Clamping dentro do viewport no iPad retrato (768x1024) e paisagem (1024x768) sem rolagem horizontal
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
            const boxPop = await popover.boundingBox();
            expect(boxPop.x).toBeGreaterThanOrEqual(0);
            expect(boxPop.y).toBeGreaterThanOrEqual(0);
            expect(boxPop.x + boxPop.width).toBeLessThanOrEqual(vp.width);
            expect(boxPop.y + boxPop.height).toBeLessThanOrEqual(vp.height);
        }

        await page.locator("#btnFecharPopoverAjuda").tap();
        await expect(popover).toBeHidden();

        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 4.2: auditoria de revisão, validação antes da conclusão, proteção contra duplicidade, retorno sem perda e nova solicitação em Alteração de participantes", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // Preencher Alteração de participantes com Brindes / Presentes, 2 participantes e quantidades customizadas
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-42");
        await page.locator("#valorTotalParticipantes").fill("30000");
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");

        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dr Marcos Vinícius");
        await page.locator("#participante-1-numeroConselho").fill("0043210");
        await page.locator("#participante-1-estadoConselho").selectOption("SP");
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-quantidadeRateio").fill("2");

        await page.locator("#btnAdicionarParticipante").tap();
        await page.locator("#participante-2-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-2-beneficiario").fill("Fernanda Costa");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await page.locator("#participante-2-quantidadeRateio").fill("1");

        await page.locator("#justificativaParticipantes").fill("Auditoria Etapa 4.2");

        // Rateio proporcional 2:1 de R$ 300,00 -> R$ 200,00 e R$ 100,00
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 200,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 100,00");

        // Avançar para Revisão e validar apresentação completa antes de confirmar
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await expect(page.locator("#btnConfirmarSolicitacao")).toHaveText("Confirmar solicitação");
        const resumo = page.locator("#conteudoRevisaoSolicitacao");
        await expect(resumo).toContainText("KNK7YI-42");
        await expect(resumo).toContainText("R$ 300,00");
        await expect(resumo).toContainText("Brindes / Presentes");
        await expect(resumo).toContainText("2 participantes");
        await expect(resumo).toContainText("SP0043210");
        await expect(resumo).toContainText("Auditoria Etapa 4.2");

        // T04 & T10: Simular inconsistência antes da confirmação e clicar em Confirmar solicitação
        await page.evaluate(() => {
            const campoJustificativa = document.getElementById("justificativaParticipantes");
            if (campoJustificativa) {
                campoJustificativa.value = "";
            }
        });
        await page.locator("#btnConfirmarSolicitacao").tap();

        // Deve impedir conclusão, retornar para Etapa 2, focar campo inválido, preservar dados válidos e manter botão Confirmar habilitado
        await expect(page.locator("#etapaConclusao")).toBeHidden();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(page.locator("#justificativaParticipantes")).toHaveAttribute("aria-invalid", "true");
        await expect(page.locator("#justificativaParticipantes")).toBeFocused();
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Dr Marcos Vinícius");
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("2");
        await expect(page.locator("#participante-2-beneficiario")).toHaveValue("Fernanda Costa");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 200,00");
        await expect(page.locator("#btnConfirmarSolicitacao")).toBeEnabled();
        expect(jsonsParticipantes).toHaveLength(0);

        // Corrigir justificativa, voltar à Revisão e testar retorno + preservação + duplo clique / teclado
        await page.locator("#justificativaParticipantes").fill("Auditoria Etapa 4.2 validada");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();

        // T08 & T09: Duplo clique / toque rápido em Confirmar solicitação gera apenas 1 conclusão e 1 JSON
        await page.locator("#btnConfirmarSolicitacao").dblclick();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        await expect(page.locator("#etapaConclusao")).toBeFocused();
        await expect(page.locator("#etapaRevisao")).toBeHidden();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload1 = JSON.parse(jsonsParticipantes[0]);
        expect(payload1).toMatchObject({
            solicitante: "demo@example.invalid",
            dataSolicitacao: dataSolicitacao,
            tipoAlteracao: "alteracao_participantes",
            codigoConcur: "KNK7YI-42",
            valorTotal: 30000,
            quantidadeParticipantes: 2,
            justificativa: "Auditoria Etapa 4.2 validada"
        });
        expect(payload1.participantes[0].quantidadeRateio).toBe(2);
        expect(payload1.participantes[0].valor).toBe(20000);
        expect(payload1.participantes[1].quantidadeRateio).toBe(1);
        expect(payload1.participantes[1].valor).toBe(10000);

        // T12, T13, T14 & T15: Nova solicitação limpa dados anteriores de Alteração de participantes e reinicia 1 cartão com quantidade padrão 1 e ARIA preservado
        await page.locator("#btnNovaSolicitacao").tap();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();

        await expect(page.locator("#codigoConcurParticipantes")).toHaveValue("");
        await expect(page.locator("#valorTotalParticipantes")).toHaveValue("");
        await expect(page.locator("#tipoDespesaParticipantes")).toHaveValue("");
        await expect(page.locator("#justificativaParticipantes")).toHaveValue("");
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(1);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("1 participante");
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveValue("");
        await expect(page.locator("#participante-1-beneficiario")).toBeDisabled();
        await expect(page.locator("#participante-1-beneficiario")).toHaveAttribute(
            "aria-describedby",
            "ajuda-participante-1-beneficiario"
        );
        await expect(page.locator("#participante-1-valor")).toHaveValue("");
        await expect(page.locator("#formAlteracaoParticipantes .is-invalid")).toHaveCount(0);

        // Selecionar Brindes no novo ciclo deve iniciar com quantidade padrão 1 (não 2 do ciclo anterior)
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes");
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("1");

        // Completar novo ciclo confirmando via teclado (Enter no botão Confirmar solicitação)
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-43");
        await page.locator("#valorTotalParticipantes").fill("8000");
        await page.locator("#participante-1-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-1-beneficiario").fill("Rafael Mendes");
        await page.locator("#participante-1-uf").selectOption("MG");
        await page.locator("#justificativaParticipantes").fill("Confirmação por teclado após nova solicitação");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").focus();
        await page.keyboard.press("Enter");
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(2);

        // Responsividade sem rolagem horizontal na Conclusão (retrato e paisagem)
        for (const vp of [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 }
        ]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
        }

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Etapa 4.3: auditoria final iPad (retrato, paisagem, 834x1194) e mobile (390px, 320px) — responsividade, áreas de toque, fonte >= 16px, ajuda, modais, muitos cartões e fluxos", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const jsonsCorrecao = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length < 2) {
                return;
            }
            if (texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            } else if (texto.includes("JSON gerado (Correção de informações):")) {
                jsonsCorrecao.push(await args[1].jsonValue());
            }
        });

        const viewportsAuditoria = [
            { width: 768, height: 1024 },
            { width: 1024, height: 768 },
            { width: 834, height: 1194 },
            { width: 390, height: 844 },
            { width: 320, height: 568 }
        ];

        async function verificarViewportsSemOverflow() {
            for (const vp of viewportsAuditoria) {
                await page.setViewportSize(vp);
                await verificarSemRolagemHorizontal(page);
            }
            await page.setViewportSize({ width: 768, height: 1024 });
        }

        await page.goto("/");

        // T01-T07: Tela de login demonstrativo em todos os 5 viewports e área de toque >= 48px
        await verificarViewportsSemOverflow();
        const boxEntrar = await page.locator("#btnEntrarCorporativo").boundingBox();
        expect(boxEntrar.height).toBeGreaterThanOrEqual(48);

        await entrarEmModoDemonstracao(page, true);

        // Etapa 1: Identificação em todos os 5 viewports + área de toque + dataSolicitacao automática
        await verificarViewportsSemOverflow();
        const boxSair = await page.locator("#btnSairPortal").boundingBox();
        const boxAvancar1 = await page.locator("#btnAvancarEtapa1").boundingBox();
        expect(boxSair.height).toBeGreaterThanOrEqual(48);
        expect(boxAvancar1.height).toBeGreaterThanOrEqual(48);
        const dataSolicitacaoInicial = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacaoInicial).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // Fluxo Correção de informações: verificar campos, fontes >= 16px, ajuda rápida e responsividade em 320px e 834x1194
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await verificarViewportsSemOverflow();

        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#listaCorrecoesInformacoes .card-ajuste").first().locator('label:has(.campo-correcao[value="valor"])').tap();
        await page.locator("#novoValorCorrecao-1").fill("12500");
        await page.locator("#justificativaCorrecao-1").fill("Auditoria responsiva iPad");

        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await verificarViewportsSemOverflow();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        await verificarViewportsSemOverflow();
        expect(jsonsCorrecao).toHaveLength(1);

        // Nova solicitação -> iniciar Alteração de participantes
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();

        // T08: Verificar font-size >= 16px (previne auto-zoom Safari iPadOS/iOS) e inputmodes adequados
        const fontesCampos = await page.evaluate(() => {
            const seletores = [
                "#codigoConcurParticipantes",
                "#valorTotalParticipantes",
                "#tipoDespesaParticipantes",
                "#justificativaParticipantes",
                "#participante-1-tipoParticipante",
                "#participante-1-beneficiario",
                "#participante-1-uf",
                "#participante-1-valor"
            ];
            return seletores.map((sel) => {
                const el = document.querySelector(sel);
                return Number.parseFloat(window.getComputedStyle(el).fontSize);
            });
        });
        for (const tamanhoFonte of fontesCampos) {
            expect(tamanhoFonte).toBeGreaterThanOrEqual(16);
        }

        // T07: Áreas de toque dos botões de ajuda (>= 44px) e ações principais (>= 48px)
        const boxAjudaDespesa = await page.locator("#btnAjuda-tipoDespesaParticipantes").boundingBox();
        const boxVoltarId = await page.locator("#btnVoltarIdentificacao").boundingBox();
        const boxRevisar = await page.locator("#btnRevisarSolicitacao").boundingBox();
        expect(boxAjudaDespesa.width).toBeGreaterThanOrEqual(44);
        expect(boxAjudaDespesa.height).toBeGreaterThanOrEqual(44);
        expect(boxVoltarId.height).toBeGreaterThanOrEqual(48);
        expect(boxRevisar.height).toBeGreaterThanOrEqual(48);

        // T12: Ajuda rápida em 320px (mobile compacto) e 834x1194 (iPad maior) dentro da viewport + fechamento
        for (const vp of [{ width: 320, height: 568 }, { width: 834, height: 1194 }]) {
            await page.setViewportSize(vp);
            await page.locator("#btnAjuda-valorTotalParticipantes").tap();
            const popover = page.locator("#popoverAjudaCampo");
            await expect(popover).toBeVisible();
            const boxPop = await popover.boundingBox();
            const boxFecharPop = await page.locator("#btnFecharPopoverAjuda").boundingBox();
            expect(boxFecharPop.width).toBeGreaterThanOrEqual(44);
            expect(boxFecharPop.height).toBeGreaterThanOrEqual(44);
            expect(boxPop.x).toBeGreaterThanOrEqual(0);
            expect(boxPop.y).toBeGreaterThanOrEqual(0);
            expect(boxPop.x + boxPop.width).toBeLessThanOrEqual(vp.width);
            expect(boxPop.y + boxPop.height).toBeLessThanOrEqual(vp.height);
            await page.locator("#btnFecharPopoverAjuda").tap();
            await expect(popover).toBeHidden();
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        // T09, T10, T11, T13: Selecionar Tipo de Despesa para revelar Participantes, validar áreas de toque, adicionar 6 cartões, rolar e testar modal
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-43");
        await page.locator("#valorTotalParticipantes").fill("42000");
        await page.locator("#tipoDespesaParticipantes").selectOption("brindes_presentes");

        const boxRemoverP1 = await page.locator("[data-participante-bloco]").first().locator("[data-remover-participante]").boundingBox();
        const boxAddPart = await page.locator("#btnAdicionarParticipante").boundingBox();
        expect(boxRemoverP1.height).toBeGreaterThanOrEqual(44);
        expect(boxAddPart.height).toBeGreaterThanOrEqual(48);

        for (let i = 0; i < 5; i += 1) {
            await page.locator("#btnAdicionarParticipante").tap();
        }
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(6);
        await expect(page.locator("#contadorParticipantesAlteracao")).toHaveText("6 participantes");

        // Preencher 6º cartão, rolar até ele e testar modal em 320px e 834x1194 (sem overflow, foco no cancelar e retorno ao botão Remover)
        const card6 = page.locator("#listaParticipantesAlteracao [data-participante-bloco]").nth(5);
        await card6.scrollIntoViewIfNeeded();
        await page.locator("#participante-6-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-6-beneficiario").fill("Empresa Temporária SA");

        const btnRemover6 = card6.locator("[data-remover-participante]");
        await page.setViewportSize({ width: 320, height: 568 });
        await btnRemover6.tap();
        const modalDescarte = page.locator("#modalConfirmarDescarteParticipantes");
        await expect(modalDescarte).toBeVisible();
        await verificarSemRolagemHorizontal(page);
        const boxModal = await modalDescarte.locator("> div").boundingBox();
        expect(boxModal.x).toBeGreaterThanOrEqual(0);
        expect(boxModal.x + boxModal.width).toBeLessThanOrEqual(320);
        await expect(page.locator("#btnCancelarDescarteParticipantes")).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(modalDescarte).toBeHidden();
        await expect(btnRemover6).toBeFocused();

        // Remover 6º cartão confirmando no modal -> restam 5 cartões
        await btnRemover6.tap();
        await page.locator("#btnConfirmarDescarteParticipantes").tap();
        await expect(page.locator("#listaParticipantesAlteracao [data-participante-bloco]")).toHaveCount(5);

        await page.setViewportSize({ width: 768, height: 1024 });

        // Preencher 5 participantes (4 tipos) com quantidades 2, 1, 1, 2, 1 (total 7 partes sobre R$ 420,00 -> R$ 120 / R$ 60 / R$ 60 / R$ 120 / R$ 60)
        const cnpjAlnum = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-1-beneficiario").fill("Dra Camila Nogueira");
        await page.locator("#participante-1-numeroConselho").fill("0011223");
        await page.locator("#participante-1-estadoConselho").selectOption("BA");
        await page.locator("#participante-1-uf").selectOption("BA");
        await page.locator("#participante-1-quantidadeRateio").fill("2");

        await page.locator("#participante-2-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-2-beneficiario").fill("Instituto Saúde & Vida");
        await page.locator("#participante-2-cnpj").fill(cnpjAlnum);
        await page.locator("#participante-2-uf").selectOption("SP");
        await page.locator("#participante-2-quantidadeRateio").fill("1");

        await page.locator("#participante-3-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-3-beneficiario").fill("Bruno Almeida");
        await page.locator("#participante-3-uf").selectOption("SP");
        await page.locator("#participante-3-quantidadeRateio").fill("1");

        await page.locator("#participante-4-tipoParticipante").selectOption("convidado_negocio");
        await page.locator("#participante-4-beneficiario").fill("Patrícia Gomes");
        await page.locator("#participante-4-uf").selectOption("RJ");
        await page.locator("#participante-4-quantidadeRateio").fill("2");

        await page.locator("#participante-5-tipoParticipante").selectOption("beneficiario");
        await page.locator("#participante-5-beneficiario").fill("Dr Eduardo Tavares");
        await page.locator("#participante-5-numeroConselho").fill("0099887");
        await page.locator("#participante-5-estadoConselho").selectOption("MG");
        await page.locator("#participante-5-uf").selectOption("MG");
        await page.locator("#participante-5-quantidadeRateio").fill("1");

        await page.locator("#justificativaParticipantes").fill("Auditoria completa multi-viewport Etapa 4.3");

        // Conferir ajuda rápida em cartão clonado (Participante 5)
        await page.locator("#btnAjuda-participante-5-quantidadeRateio").tap();
        await expect(page.locator("#popoverAjudaCampo")).toBeVisible();
        await expect(page.locator("#popoverAjudaCampo")).toContainText("Brindes ou Brindes / Presentes");
        await page.keyboard.press("Escape");

        // Verificar responsividade da Etapa 2 com 5 cartões preenchidos em todos os 5 viewports
        await verificarViewportsSemOverflow();

        // Revisão, retorno sem perda, confirmação e conclusão nos 5 viewports
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await verificarViewportsSemOverflow();

        await page.locator("#btnVoltarPreenchimento").tap();
        await expect(page.locator("#participante-4-quantidadeRateio")).toHaveValue("2");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 120,00");

        await page.locator("#btnRevisarSolicitacao").tap();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        await verificarViewportsSemOverflow();

        expect(jsonsParticipantes).toHaveLength(1);
        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload.valorTotal).toBe(42000);
        expect(payload.quantidadeParticipantes).toBe(5);
        expect(payload.participantes.map((p) => p.valor)).toEqual([12000, 6000, 6000, 12000, 6000]);
        expect(payload.participantes.reduce((acc, p) => acc + p.valor, 0)).toBe(42000);

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });

    test("Exibição condicional da seção Participantes: ocultação inicial, liberação por Tipo de Despesa, preservação ao alternar/limpar, foco por Tab, Nova solicitação e iPad", async ({ browser }) => {
        const context = await browser.newContext({
            viewport: { width: 768, height: 1024 },
            hasTouch: true
        });
        const page = await context.newPage();

        const errosPagina = [];
        const jsonsParticipantes = [];
        const requisicoesNaoGet = [];

        page.on("pageerror", (err) => errosPagina.push(err.message));
        page.on("request", (req) => {
            if (req.method() !== "GET") {
                requisicoesNaoGet.push(`${req.method()} ${req.url()}`);
            }
        });
        page.on("console", async (msg) => {
            const texto = msg.text();
            const args = msg.args();
            if (args.length >= 2 && texto.includes("JSON gerado (Alteração de participantes):")) {
                jsonsParticipantes.push(await args[1].jsonValue());
            }
        });

        await page.goto("/");
        await entrarEmModoDemonstracao(page, true);

        const dataSolicitacao = await page.locator("#dataSolicitacao").inputValue();
        expect(dataSolicitacao).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

        // Correção de informações permanece intacta e sem dependência da seção Participantes
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').tap();
        await expect(page.locator("#listaCorrecoesInformacoes")).toBeVisible();
        await page.locator("#btnVoltarIdentificacao").tap();

        // Entrar em Alteração de participantes com Tipo de Despesa vazio
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();

        const secaoParticipantes = page.locator("#secaoParticipantesAlteracao");
        const selectTipoDespesa = page.locator("#tipoDespesaParticipantes");
        const contador = page.locator("#contadorParticipantesAlteracao");
        const lista = page.locator("#listaParticipantesAlteracao");
        const btnAdicionar = page.locator("#btnAdicionarParticipante");

        // T01 & T02: Seção Participantes completamente oculta inicialmente (título, contador, cartões e botão), mantendo 1 cartão interno
        await expect(selectTipoDespesa).toHaveValue("");
        await expect(secaoParticipantes).toBeHidden();
        await expect(secaoParticipantes).toHaveAttribute("aria-hidden", "true");
        await expect(contador).toBeHidden();
        await expect(lista).toBeHidden();
        await expect(btnAdicionar).toBeHidden();
        await expect(lista.locator("[data-participante-bloco]")).toHaveCount(1);

        // Responsividade no iPad retrato e paisagem com Participantes oculto
        for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        // Ordem de Tab pula diretamente da ajuda/Tipo de Despesa para Justificativa sem entrar na seção oculta
        await selectTipoDespesa.focus();
        await page.keyboard.press("Tab"); // btnAjuda-tipoDespesaParticipantes
        await page.keyboard.press("Tab"); // justificativaParticipantes
        await expect(page.locator("#justificativaParticipantes")).toBeFocused();
        const focoDentroSecaoOculta = await page.evaluate(() =>
            Boolean(document.activeElement && document.activeElement.closest("#secaoParticipantesAlteracao"))
        );
        expect(focoDentroSecaoOculta).toBe(false);

        // T03: Tentar avançar sem Tipo de Despesa bloqueia Revisão e mantém Participantes oculto
        await page.locator("#codigoConcurParticipantes").fill("KNK7YI-50");
        await page.locator("#valorTotalParticipantes").fill("10000");
        await page.locator("#justificativaParticipantes").fill("Exibição condicional de participantes");
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(selectTipoDespesa).toHaveAttribute("aria-invalid", "true");
        await expect(selectTipoDespesa).toBeFocused();
        await expect(secaoParticipantes).toBeHidden();

        // T04: Selecionar Tipo de Despesa válido revela imediatamente Participantes limpo (sem erros prematuros nos cartões)
        await selectTipoDespesa.selectOption("brindes");
        await expect(secaoParticipantes).toBeVisible();
        await expect(secaoParticipantes).toHaveAttribute("aria-hidden", "false");
        await expect(contador).toBeVisible();
        await expect(contador).toHaveText("1 participante");
        await expect(lista).toBeVisible();
        await expect(btnAdicionar).toBeVisible();
        await expect(secaoParticipantes.locator(".is-invalid")).toHaveCount(0);
        await expect(page.locator("#participante-1-quantidadeRateio")).toBeVisible();
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("1");

        // Preencher 2 participantes com quantidades customizadas (2 e 3 -> R$ 40,00 e R$ 60,00)
        const cnpjValido = calcularCnpjAlfanumericoValido("12ABC3450001");
        await page.locator("#participante-1-tipoParticipante").selectOption("empresa");
        await page.locator("#participante-1-beneficiario").fill("Clínica Vida 24h");
        await page.locator("#participante-1-cnpj").fill(cnpjValido);
        await page.locator("#participante-1-uf").selectOption("SP");
        await page.locator("#participante-1-quantidadeRateio").fill("2");

        await btnAdicionar.tap();
        await expect(contador).toHaveText("2 participantes");
        await page.locator("#participante-2-tipoParticipante").selectOption("colaborador_libbs");
        await page.locator("#participante-2-beneficiario").fill("Bruno Souza");
        await page.locator("#participante-2-uf").selectOption("RJ");
        await page.locator("#participante-2-quantidadeRateio").fill("3");

        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 40,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 60,00");

        // Alternar entre tipos de despesa válidos mantém seção visível, preserva dados e aplica regras de quantidade
        await selectTipoDespesa.selectOption("refeicoes");
        await expect(secaoParticipantes).toBeVisible();
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Clínica Vida 24h");
        await expect(page.locator("#participante-1-quantidadeRateio")).toBeVisible();
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("1"); // mudança de contexto brindes -> empresa_pessoas
        await expect(page.locator("#participante-2-quantidadeRateio")).toBeHidden(); // fixo 1
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 50,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 50,00");

        // Voltar para brindes preserva quantidade 3 de P2 (contexto anterior brindes!) e ajusta rateio
        await selectTipoDespesa.selectOption("brindes");
        await page.locator("#participante-1-quantidadeRateio").fill("2");
        await expect(page.locator("#participante-2-quantidadeRateio")).toHaveValue("3");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 40,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 60,00");

        // Abrir ajuda dentro de Participantes e limpar Tipo de Despesa para "" -> fecha popover, oculta seção e preserva dados internos
        await page.locator("#btnAjuda-participante-1-quantidadeRateio").tap();
        await expect(page.locator("#popoverAjudaCampo")).toBeVisible();

        await selectTipoDespesa.selectOption("");
        await expect(page.locator("#popoverAjudaCampo")).toBeHidden();
        await expect(secaoParticipantes).toBeHidden();
        await expect(secaoParticipantes).toHaveAttribute("aria-hidden", "true");
        await expect(lista.locator("[data-participante-bloco]")).toHaveCount(2);

        // Tentar avançar após voltar para "" bloqueia Revisão
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(selectTipoDespesa).toHaveAttribute("aria-invalid", "true");
        await expect(secaoParticipantes).toBeHidden();

        // Selecionar brindes_presentes reexibe seção com todos os dados e quantidades preservados
        await selectTipoDespesa.selectOption("brindes_presentes");
        await expect(secaoParticipantes).toBeVisible();
        await expect(contador).toHaveText("2 participantes");
        await expect(page.locator("#participante-1-beneficiario")).toHaveValue("Clínica Vida 24h");
        await expect(page.locator("#participante-1-cnpj")).toHaveValue(`12.ABC.345/0001-${cnpjValido.slice(12)}`);
        await expect(page.locator("#participante-1-quantidadeRateio")).toHaveValue("2");
        await expect(page.locator("#participante-2-beneficiario")).toHaveValue("Bruno Souza");
        await expect(page.locator("#participante-2-quantidadeRateio")).toHaveValue("3");
        await expect(page.locator("#participante-1-valor")).toHaveValue("R$ 40,00");
        await expect(page.locator("#participante-2-valor")).toHaveValue("R$ 60,00");

        // Responsividade no iPad retrato e paisagem com Participantes visível
        for (const vp of [{ width: 768, height: 1024 }, { width: 1024, height: 768 }]) {
            await page.setViewportSize(vp);
            await verificarSemRolagemHorizontal(page);
        }
        await page.setViewportSize({ width: 768, height: 1024 });

        // Avançar, confirmar e validar JSON inalterado
        await page.locator("#btnRevisarSolicitacao").tap();
        await expect(page.locator("#etapaRevisao")).toBeVisible();
        await page.locator("#btnConfirmarSolicitacao").tap();
        await expect(page.locator("#etapaConclusao")).toBeVisible();
        expect(jsonsParticipantes).toHaveLength(1);

        const payload = JSON.parse(jsonsParticipantes[0]);
        expect(payload).toMatchObject({
            solicitante: "demo@example.invalid",
            dataSolicitacao,
            tipoAlteracao: "alteracao_participantes",
            codigoConcur: "KNK7YI-50",
            valorTotal: 10000,
            quantidadeParticipantes: 2,
            justificativa: "Exibição condicional de participantes"
        });
        expect(payload.participantes).toEqual([
            {
                numero: 1,
                nomeBeneficiario: "clinica vida 24h",
                tipoParticipante: "empresa",
                uf: "SP",
                quantidadeRateio: 2,
                valor: 4000,
                tipoDespesa: "brindes_presentes",
                cnpj: cnpjValido
            },
            {
                numero: 2,
                nomeBeneficiario: "bruno souza",
                tipoParticipante: "colaborador_libbs",
                uf: "RJ",
                quantidadeRateio: 3,
                valor: 6000,
                tipoDespesa: "brindes_presentes"
            }
        ]);

        // Nova solicitação limpa Tipo de Despesa, oculta Participantes novamente e reinicia 1 cartão interno vazio
        await page.locator("#btnNovaSolicitacao").tap();
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').tap();
        await expect(selectTipoDespesa).toHaveValue("");
        await expect(secaoParticipantes).toBeHidden();
        await expect(lista.locator("[data-participante-bloco]")).toHaveCount(1);
        await expect(page.locator("#participante-1-tipoParticipante")).toHaveValue("");
        await expect(page.locator("#participante-1-beneficiario")).toBeDisabled();

        expect(requisicoesNaoGet).toEqual([]);
        expect(errosPagina).toEqual([]);
        await context.close();
    });
});


