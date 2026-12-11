// ======================================================
// COMPONENTE DE AJUDA RÁPIDA (TOOLTIP / POPOVER)
// Portal de Correções
// ======================================================

const AJUDAS_CAMPOS = {
    codigoConcurLinha: {
        titulo: "Código CONCUR",
        descricao: "Informe o código completo da linha.",
        exemplo: "KNK7YI-1.1"
    },
    codigoConcurLancamento: {
        titulo: "Código CONCUR do lançamento",
        descricao: "Informe o código do lançamento, sem o identificador da linha.",
        exemplo: "KNK7YI-1"
    },
    nomeBeneficiario: {
        titulo: "Nome do Beneficiário",
        descricao:
            "Informe o nome completo do profissional (apenas letras, acentos e espaços) ou a razão social da empresa (letras, números, espaços e símbolos usuais como &, ponto, hífen, apóstrofo e barra).",
        exemplo: "João da Costa"
    },
    conselhoClasse: {
        titulo: "Conselho de Classe",
        descricao:
            "Informe a sigla do conselho profissional vinculado ao profissional da área de saúde.",
        exemplo: "CRM"
    },
    numeroConselho: {
        titulo: "Número do Conselho",
        descricao:
            "Informe o número do registro profissional, contendo de 5 a 7 dígitos numéricos (obrigatório para Profissional da área de saúde).",
        exemplo: "001234"
    },
    ufConselho: {
        titulo: "UF do Conselho",
        descricao:
            "Selecione a sigla da unidade federativa em que o Conselho de Classe foi emitido (obrigatória para Profissional da área de saúde).",
        exemplo: "SP"
    },
    cnpj: {
        titulo: "CNPJ",
        descricao:
            "Informe o CNPJ da empresa, numérico ou alfanumérico, conforme o cadastro utilizado no SAP Concur.",
        exemplo: "12.345.678/0001-95"
    },
    uf: {
        titulo: "UF",
        descricao: "Selecione a sigla da unidade federativa correspondente.",
        exemplo: "RJ"
    },
    valorCorrecao: {
        titulo: "Valor",
        descricao:
            "Informe o novo valor em reais (maior que zero). A formatação monetária é aplicada automaticamente.",
        exemplo: "R$ 250,00"
    },
    valorTotalLancamento: {
        titulo: "Valor Total do Lançamento",
        descricao:
            "Informe o valor total em reais do lançamento (maior que zero). O valor total do lançamento será distribuído automaticamente entre os participantes, considerando as quantidades informadas. Eventuais diferenças de centavos serão ajustadas automaticamente para preservar o valor total da prestação de contas.",
        exemplo: "R$ 100,00"
    },
    quantidadeParticipantes: {
        titulo: "Quantidade de participantes",
        descricao:
            "Informe um número inteiro maior que zero indicando quantos participantes comporão o lançamento final.",
        exemplo: "2"
    },
    quantidadeRateio: {
        titulo: "Quantidade individual",
        descricao:
            "Para despesas classificadas como Brindes ou Brindes / Presentes, informe a quantidade de itens destinados a cada participante. Nas demais despesas, a quantidade será considerada automaticamente como 1 para profissionais da área de saúde, colaboradores Libbs e convidados de negócio; para Empresa/Cliente, informe a quantidade de pessoas representadas na despesa. O valor total será distribuído proporcionalmente às quantidades informadas.",
        exemplo: "3"
    },
    valorCalculadoParticipante: {
        titulo: "Valor calculado",
        descricao:
            "Valor individual preenchido automaticamente pelo rateio proporcional do Valor Total conforme as quantidades informadas.",
        exemplo: "R$ 50,00"
    },
    tipoDespesa: {
        titulo: "Tipo de Despesa",
        descricao:
            "Selecione na lista uma das classificações disponíveis para a despesa.",
        exemplo: "Educação Continuada"
    },
    tipoDespesaParticipantes: {
        titulo: "Tipo de Despesa",
        descricao:
            "Selecione o tipo de despesa correspondente ao lançamento no SAP Concur. Essa classificação será aplicada a todos os participantes desta solicitação.",
        exemplo: "Educação Continuada"
    },
    tipoParticipante: {
        titulo: "Tipo de Participante",
        descricao:
            "Escolha Profissional da área de saúde (com Conselho de Classe, número e UF quando aplicável; não utiliza CNPJ) ou Empresa/Cliente (permite razão social com números/símbolos e CNPJ quando aplicável).",
        exemplo: "Profissional da área de saúde"
    },
    tipoParticipanteAlteracao: {
        titulo: "Tipo de Participante",
        descricao:
            "Selecione o tipo correspondente ao participante. Profissional da área de saúde: informe os dados profissionais exigidos. Empresa/Cliente: informe a razão social, o CNPJ e, para despesas diferentes de Brindes e Brindes / Presentes, a quantidade de pessoas representadas. Colaborador Libbs e Convidado de Negócio: informe somente o nome completo na identificação cadastral (participam exclusivamente do rateio, sem reporte ao Portal da Transparência). Todos os participantes são considerados no cálculo do rateio.",
        exemplo: "Colaborador Libbs"
    },
    justificativaCorrecao: {
        titulo: "Justificativa",
        descricao:
            "Descreva de forma objetiva o motivo da correção solicitada para esta linha.",
        exemplo: "Ajuste cadastral conforme comprovante"
    },
    justificativaParticipantes: {
        titulo: "Justificativa",
        descricao:
            "Descreva de forma objetiva o motivo da alteração de participantes do lançamento.",
        exemplo: "Inclusão de participante coparticipante"
    }
};

(function inicializarComponenteAjuda() {
    let popoverEl = null;
    let tituloSubEl = null;
    let tituloCampoEl = null;
    let descricaoEl = null;
    let caixaExemploEl = null;
    let exemploEl = null;
    let btnFecharEl = null;
    let botaoAtivo = null;
    let ultimoTimestampToque = 0;

    function obterAjudaPorChave(chave) {
        if (!chave || !Object.prototype.hasOwnProperty.call(AJUDAS_CAMPOS, chave)) {
            return null;
        }
        return AJUDAS_CAMPOS[chave];
    }

    function criarEstruturaPopover() {
        if (popoverEl) {
            return popoverEl;
        }

        const popover = document.createElement("div");
        popover.id = "popoverAjudaCampo";
        popover.setAttribute("role", "dialog");
        popover.setAttribute("aria-modal", "false");
        popover.setAttribute("aria-labelledby", "popoverAjudaTituloCampo");
        popover.setAttribute("aria-describedby", "popoverAjudaDescricao");
        popover.setAttribute("tabindex", "-1");
        popover.className =
            "hidden [&.hidden]:hidden fixed top-0 left-0 z-50 w-[min(340px,calc(100vw-24px))] max-w-[calc(100vw-24px)] rounded-[14px] border-[1px] border-solid border-[#dbe3ef] bg-[#ffffff] p-[16px] text-[#0f172a] shadow-[0_14px_32px_-8px_rgba(15,23,42,0.18),0_4px_12px_-4px_rgba(22,59,215,0.10)] focus:outline-none";

        const cabecalho = document.createElement("div");
        cabecalho.className =
            "mb-[10px] flex items-start justify-between gap-[10px] border-0 border-b-[1px] border-solid border-[#e2e8f0] pb-[10px]";

        const grupoTitulo = document.createElement("div");
        grupoTitulo.className = "min-w-0 flex-1";

        const selo = document.createElement("span");
        selo.id = "popoverAjudaSelo";
        selo.className =
            "inline-flex items-center gap-[5px] text-[11.5px] leading-[1.3] font-bold tracking-[0.03em] text-[#163bd7] uppercase";
        selo.textContent = "Ajuda rápida";

        const titulo = document.createElement("h4");
        titulo.id = "popoverAjudaTituloCampo";
        titulo.className =
            "m-0 mt-[3px] text-[15px] leading-[1.35] font-bold text-[#0f172a] break-words";

        grupoTitulo.appendChild(selo);
        grupoTitulo.appendChild(titulo);

        const btnFechar = document.createElement("button");
        btnFechar.type = "button";
        btnFechar.id = "btnFecharPopoverAjuda";
        btnFechar.setAttribute("aria-label", "Fechar ajuda rápida");
        btnFechar.className =
            "inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] -mt-[8px] -mr-[8px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-[1px] border-solid border-transparent bg-transparent text-[#475569] touch-manipulation transition-[color,background-color,border-color] duration-150 ease-in-out hover:bg-[#f1f5f9] hover:text-[#0f172a] focus-visible:border-[#163bd7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#163bd7]";

        const iconeX = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        iconeX.setAttribute("viewBox", "0 0 24 24");
        iconeX.setAttribute("fill", "none");
        iconeX.setAttribute("stroke", "currentColor");
        iconeX.setAttribute("stroke-width", "2.2");
        iconeX.setAttribute("stroke-linecap", "round");
        iconeX.setAttribute("stroke-linejoin", "round");
        iconeX.setAttribute("aria-hidden", "true");
        iconeX.setAttribute("class", "h-[18px] w-[18px]");

        const linha1 = document.createElementNS("http://www.w3.org/2000/svg", "path");
        linha1.setAttribute("d", "M18 6 6 18");
        const linha2 = document.createElementNS("http://www.w3.org/2000/svg", "path");
        linha2.setAttribute("d", "m6 6 12 12");
        iconeX.appendChild(linha1);
        iconeX.appendChild(linha2);
        btnFechar.appendChild(iconeX);

        cabecalho.appendChild(grupoTitulo);
        cabecalho.appendChild(btnFechar);

        const descricao = document.createElement("p");
        descricao.id = "popoverAjudaDescricao";
        descricao.className =
            "m-0 text-[13.5px] leading-[1.55] text-[#334155] break-words";

        const caixaExemplo = document.createElement("div");
        caixaExemplo.id = "popoverAjudaCaixaExemplo";
        caixaExemplo.className =
            "mt-[10px] rounded-[10px] border-[1px] border-solid border-[#dbe3ef] bg-[#f8faff] px-[12px] py-[8px]";

        const rotuloExemplo = document.createElement("span");
        rotuloExemplo.className =
            "block text-[11.5px] leading-[1.35] font-semibold text-[#475569]";
        rotuloExemplo.textContent = "Exemplo:";

        const textoExemplo = document.createElement("span");
        textoExemplo.id = "popoverAjudaExemplo";
        textoExemplo.className =
            "mt-[2px] block text-[13.5px] leading-[1.45] font-semibold text-[#163bd7] break-words";

        caixaExemplo.appendChild(rotuloExemplo);
        caixaExemplo.appendChild(textoExemplo);

        popover.appendChild(cabecalho);
        popover.appendChild(descricao);
        popover.appendChild(caixaExemplo);

        document.body.appendChild(popover);

        popoverEl = popover;
        tituloSubEl = selo;
        tituloCampoEl = titulo;
        descricaoEl = descricao;
        caixaExemploEl = caixaExemplo;
        exemploEl = textoExemplo;
        btnFecharEl = btnFechar;

        btnFecharEl.addEventListener("click", (event) => {
            event.preventDefault();
            event.stopPropagation();
            fecharAjuda({ restaurarFoco: true });
        });

        return popoverEl;
    }

    function atualizarAssociacaoBotao(botao, ativo) {
        if (!botao) {
            return;
        }

        botao.setAttribute("aria-expanded", ativo ? "true" : "false");

        if (typeof sincronizarAriaDescribedBy === "function") {
            sincronizarAriaDescribedBy(botao, "popoverAjudaCampo", ativo);
        } else if (ativo) {
            botao.setAttribute("aria-describedby", "popoverAjudaCampo");
        } else {
            botao.removeAttribute("aria-describedby");
        }
    }

    function posicionarPopover() {
        if (
            !popoverEl ||
            popoverEl.classList.contains("hidden") ||
            !botaoAtivo ||
            !document.contains(botaoAtivo)
        ) {
            return;
        }

        const vv = window.visualViewport;
        const vpLeft = vv ? vv.offsetLeft : 0;
        const vpTop = vv ? vv.offsetTop : 0;
        const vpWidth = vv ? vv.width : window.innerWidth;
        const vpHeight = vv ? vv.height : window.innerHeight;
        const margem = 12;
        const deslocamento = 8;

        popoverEl.style.maxHeight = `${Math.max(180, Math.floor(vpHeight - margem * 2))}px`;
        popoverEl.style.overflowY = "auto";

        const rectBotao = botaoAtivo.getBoundingClientRect();
        const rectPopover = popoverEl.getBoundingClientRect();
        const larguraPopover = Math.min(rectPopover.width, vpWidth - margem * 2);
        const alturaPopover = rectPopover.height;

        const espacoAbaixo = vpTop + vpHeight - rectBotao.bottom - margem;
        const espacoAcima = rectBotao.top - vpTop - margem;

        let topCalculado;

        if (espacoAbaixo >= alturaPopover + deslocamento) {
            topCalculado = rectBotao.bottom + deslocamento;
        } else if (espacoAcima >= alturaPopover + deslocamento) {
            topCalculado = rectBotao.top - alturaPopover - deslocamento;
        } else if (espacoAcima > espacoAbaixo) {
            topCalculado = rectBotao.top - alturaPopover - deslocamento;
        } else {
            topCalculado = rectBotao.bottom + deslocamento;
        }

        const topMinimo = vpTop + margem;
        const topMaximo = Math.max(
            topMinimo,
            vpTop + vpHeight - alturaPopover - margem
        );
        const topFinal = Math.min(Math.max(topCalculado, topMinimo), topMaximo);

        const leftIdeal = rectBotao.left - 8;
        const leftMinimo = vpLeft + margem;
        const leftMaximo = Math.max(
            leftMinimo,
            vpLeft + vpWidth - larguraPopover - margem
        );
        const leftFinal = Math.min(Math.max(leftIdeal, leftMinimo), leftMaximo);

        popoverEl.style.top = `${Math.round(topFinal)}px`;
        popoverEl.style.left = `${Math.round(leftFinal)}px`;
    }

    function fecharAjuda(opcoes = {}) {
        const { restaurarFoco = false } = opcoes;

        const botaoAnterior = botaoAtivo;

        if (botaoAnterior) {
            atualizarAssociacaoBotao(botaoAnterior, false);
        }

        botaoAtivo = null;

        if (popoverEl) {
            popoverEl.classList.add("hidden");
        }

        if (
            restaurarFoco &&
            botaoAnterior &&
            document.contains(botaoAnterior) &&
            !botaoAnterior.disabled &&
            !botaoAnterior.closest(".hidden")
        ) {
            botaoAnterior.focus();
        }

        return true;
    }

    function abrirAjuda(botao) {
        if (!botao) {
            return false;
        }

        const chave = botao.dataset.ajudaChave;
        const dados = obterAjudaPorChave(chave);

        if (!dados) {
            return false;
        }

        const popover = criarEstruturaPopover();

        if (botaoAtivo === botao && !popover.classList.contains("hidden")) {
            return fecharAjuda({ restaurarFoco: false });
        }

        if (botaoAtivo && botaoAtivo !== botao) {
            atualizarAssociacaoBotao(botaoAtivo, false);
        }

        botaoAtivo = botao;
        atualizarAssociacaoBotao(botaoAtivo, true);

        tituloSubEl.textContent = "Ajuda rápida";
        tituloCampoEl.textContent = dados.titulo;
        descricaoEl.textContent = dados.descricao;

        if (dados.exemplo) {
            exemploEl.textContent = dados.exemplo;
            caixaExemploEl.classList.remove("hidden");
        } else {
            exemploEl.textContent = "";
            caixaExemploEl.classList.add("hidden");
        }

        popover.classList.remove("hidden");
        posicionarPopover();
        popover.focus({ preventScroll: true });

        return true;
    }

    document.addEventListener("pointerup", (event) => {
        if (event.pointerType === "touch") {
            ultimoTimestampToque = Date.now();
        }
    });

    document.addEventListener("click", (event) => {
        const botaoAjuda = event.target.closest("[data-ajuda-botao]");

        if (botaoAjuda) {
            event.preventDefault();
            event.stopPropagation();
            abrirAjuda(botaoAjuda);
            return;
        }

        if (
            popoverEl &&
            !popoverEl.classList.contains("hidden") &&
            !popoverEl.contains(event.target)
        ) {
            fecharAjuda({ restaurarFoco: false });
        }
    });

    document.addEventListener("pointerdown", (event) => {
        if (!popoverEl || popoverEl.classList.contains("hidden")) {
            return;
        }

        if (
            popoverEl.contains(event.target) ||
            event.target.closest("[data-ajuda-botao]")
        ) {
            return;
        }

        if (event.pointerType === "touch" || Date.now() - ultimoTimestampToque < 400) {
            fecharAjuda({ restaurarFoco: false });
        }
    });

    document.addEventListener("keydown", (event) => {
        if (!popoverEl || popoverEl.classList.contains("hidden")) {
            return;
        }

        if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            fecharAjuda({ restaurarFoco: true });
        }
    });

    window.addEventListener("resize", posicionarPopover);
    window.addEventListener("scroll", posicionarPopover, true);

    if (window.visualViewport) {
        window.visualViewport.addEventListener("resize", posicionarPopover);
        window.visualViewport.addEventListener("scroll", posicionarPopover);
    }

    window.PortalCorrecoesAjuda = {
        AJUDAS_CAMPOS,
        abrir: abrirAjuda,
        fechar: fecharAjuda,
        reposicionar: posicionarPopover
    };
})();
