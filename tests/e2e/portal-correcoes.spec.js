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

test.describe("Portal de Correções — Suíte E2E", () => {
    test("navegação entre as 3 etapas, bloqueio de Valores / Rateio e responsividade tablet/mobile", async ({ page }) => {
        const errosPagina = [];
        page.on("pageerror", (err) => errosPagina.push(err.message));

        await page.goto("/");

        // Stepper inicial na Etapa 1
        const step1 = page.locator('[data-step="1"]');
        const step2 = page.locator('[data-step="2"]');
        const step3 = page.locator('[data-step="3"]');

        await expect(step1).toHaveAttribute("data-step-state", "active");
        await expect(step1).toHaveAttribute("aria-current", "step");
        await expect(step2).toHaveAttribute("data-step-state", "pending");
        await expect(step3).toHaveAttribute("data-step-state", "pending");

        // Avançar sem seleção deve exibir erro
        await page.locator("#btnAvancarEtapa1").click();
        const erroTipo = page.locator("#erroTipoAlteracao");
        await expect(erroTipo).toBeVisible();
        await expect(erroTipo).toContainText("Selecione um tipo de alteração para continuar.");

        // Valores / Rateio deve permanecer temporariamente oculta e desabilitada
        const opcaoRateio = page.locator('input[name="tipoAlteracao"][value="alteracao_rateio"]');
        await expect(page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_rateio"])')).toBeHidden();
        await expect(opcaoRateio).toBeDisabled();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await expect(page.locator("#etapaPreenchimento")).toBeHidden();

        // Selecionar Correção de informações e avançar para Etapa 2
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').click();
        await expect(erroTipo).toBeHidden();
        await page.locator("#btnAvancarEtapa1").click();

        await expect(page.locator("#etapaIdentificacao")).toBeHidden();
        await expect(page.locator("#etapaPreenchimento")).toBeVisible();
        await expect(step1).toHaveAttribute("data-step-state", "completed");
        await expect(step2).toHaveAttribute("data-step-state", "active");
        await expect(step2).toHaveAttribute("aria-current", "step");

        // Preservação de dados ao voltar para Etapa 1 e retornar para Etapa 2
        await page.locator("#codigoLinha-1").fill("KNK7YI-1.1");
        await page.locator("#btnVoltarIdentificacao").click();
        await expect(page.locator("#etapaIdentificacao")).toBeVisible();
        await page.locator("#btnAvancarEtapa1").click();
        await expect(page.locator("#codigoLinha-1")).toHaveValue("KNK7YI-1.1");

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
        await page.locator('label:has(input[name="tipoAlteracao"][value="correcao_informacoes"])').click();
        await page.locator("#btnAvancarEtapa1").click();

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

        // Confirmar solicitação e verificar payload preparado + aviso
        await page.locator("#btnConfirmarSolicitacao").click();
        await expect(page.locator("#avisoConfirmacaoRevisao")).toBeVisible();
        await expect(page.locator("#avisoConfirmacaoRevisao")).toContainText("Dados preparados para processamento");

        expect(jsonsCapturados).toHaveLength(1);
        const payload = JSON.parse(jsonsCapturados[0]);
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
        await page.locator('label:has(input[name="tipoAlteracao"][value="alteracao_participantes"])').click();
        await page.locator("#btnAvancarEtapa1").click();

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
        await expect(page.locator("#avisoConfirmacaoRevisao")).toBeVisible();

        expect(jsonsCapturados).toHaveLength(1);
        const payload = JSON.parse(jsonsCapturados[0]);
        expect(payload).toMatchObject({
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
});
