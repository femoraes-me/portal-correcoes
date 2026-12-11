// ======================================================
// FORMULÁRIO
// Portal de Correções
// ======================================================

// ======================================================
// NAVEGAÇÃO ENTRE ETAPAS E TIPO DE ALTERAÇÃO
// ======================================================

let etapaAtual = 1;
let transicaoEtapaEmAndamento = false;
let confirmacaoSolicitacaoEmAndamento = false;
let solicitacaoConfirmada = false;
let navegacaoTecladoTipoAtiva = false;
const TIPOS_ALTERACAO_DISPONIVEIS = [
    "correcao_informacoes",
    "alteracao_participantes"
];

function fecharPopoverAjudaAtivo() {
    if (
        window.PortalCorrecoesAjuda &&
        typeof window.PortalCorrecoesAjuda.fechar === "function"
    ) {
        window.PortalCorrecoesAjuda.fechar({ restaurarFoco: false });
    }
}

function resetarBotoesAjudaContainer(container) {
    if (!container) {
        return;
    }

    container.querySelectorAll("[data-ajuda-botao]").forEach((botao) => {
        botao.setAttribute("aria-expanded", "false");
        if (typeof sincronizarAriaDescribedBy === "function") {
            sincronizarAriaDescribedBy(botao, "popoverAjudaCampo", false);
        } else {
            botao.removeAttribute("aria-describedby");
        }
    });
}

function exibirFormularioPorTipo(eventoOuTipo) {
    fecharPopoverAjudaAtivo();

    const tipoSelecionado =
        typeof eventoOuTipo === "string"
            ? eventoOuTipo
            : eventoOuTipo?.target?.value;

    // Exibe a área principal da Etapa 2
    containerAjustes.classList.remove("hidden");

    // Oculta inicialmente os formulários
    listaCorrecoesInformacoes.classList.add("hidden");
    formCorrecaoInformacoes.classList.add("hidden");
    if (formAlteracaoParticipantes) {
        formAlteracaoParticipantes.classList.add("hidden");
    }

    // Correção de informações
    if (tipoSelecionado === "correcao_informacoes") {

        listaCorrecoesInformacoes.classList.remove("hidden");
        formCorrecaoInformacoes.classList.remove("hidden");

        btnAdicionar.classList.remove("hidden");
        acoesFormulario.classList.remove("hidden");

        return;
    }

    // Alteração de participantes
    if (tipoSelecionado === "alteracao_participantes") {

        if (formAlteracaoParticipantes) {
            formAlteracaoParticipantes.classList.remove("hidden");
        }

        sincronizarVisibilidadeSecaoParticipantes();
        btnAdicionar.classList.add("hidden");
        acoesFormulario.classList.remove("hidden");

        return;
    }

    // Outros tipos ainda não implementados
    btnAdicionar.classList.add("hidden");
    acoesFormulario.classList.add("hidden");
}

function definirErroTipoAlteracao(mensagem) {
    if (!erroTipoAlteracao) {
        return;
    }

    if (textoErroTipoAlteracao) {
        textoErroTipoAlteracao.textContent = mensagem;
    }

    erroTipoAlteracao.classList.remove("hidden");
}

function limparErroTipoAlteracao() {
    if (!erroTipoAlteracao) {
        return;
    }

    if (textoErroTipoAlteracao) {
        textoErroTipoAlteracao.textContent = "";
    }

    erroTipoAlteracao.classList.add("hidden");
}

function tratarMudancaTipoAlteracao(event) {
    const tipoSelecionado = event?.target?.value || "";

    if (tipoSelecionado === "alteracao_rateio") {
        definirErroTipoAlteracao(
            "A opção Valores / Rateio ainda não está implementada. Selecione Correção de informações ou Alteração de participantes para continuar."
        );
        return;
    }

    limparErroTipoAlteracao();
}

function atualizarStepper(etapa) {
    if (!itensStepper || itensStepper.length === 0) {
        return;
    }

    itensStepper.forEach((item) => {
        const numeroEtapa = Number(item.dataset.step);
        const textoStatus = item.querySelector("[data-step-status]");
        const textoSr = item.querySelector("[data-step-sr]");

        let estado = "pending";

        if (numeroEtapa < etapa) {
            estado = "completed";
            item.removeAttribute("aria-current");
            if (textoStatus) {
                textoStatus.textContent = "Concluída";
            }
            if (textoSr) {
                textoSr.textContent = "(etapa concluída)";
            }
        } else if (numeroEtapa === etapa) {
            estado = "active";
            item.setAttribute("aria-current", "step");
            if (textoStatus) {
                textoStatus.textContent = "Atual";
            }
            if (textoSr) {
                textoSr.textContent = "(etapa atual)";
            }
        } else {
            item.removeAttribute("aria-current");
            if (textoStatus) {
                textoStatus.textContent = "";
            }
            if (textoSr) {
                textoSr.textContent =
                    numeroEtapa === 3
                        ? "(etapa final)"
                        : "(próxima etapa)";
            }
        }

        item.dataset.stepState = estado;
    });
}

function ocultarAvisoConfirmacaoRevisao() {
    if (avisoConfirmacaoRevisao) {
        avisoConfirmacaoRevisao.classList.add("hidden");
    }
}

function mostrarAvisoConfirmacaoRevisao() {
    if (!avisoConfirmacaoRevisao) {
        return;
    }

    avisoConfirmacaoRevisao.classList.remove("hidden");
    avisoConfirmacaoRevisao.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

function irParaEtapa(etapa, opcoes = {}) {
    const { rolar = true } = opcoes;

    fecharPopoverAjudaAtivo();
    etapaAtual = etapa;

    ocultarAvisoConfirmacaoRevisao();

    if (etapaIdentificacao) {
        etapaIdentificacao.classList.toggle("hidden", etapa !== 1);
    }

    if (etapaPreenchimento) {
        etapaPreenchimento.classList.toggle("hidden", etapa !== 2);
    }

    if (etapaRevisao) {
        etapaRevisao.classList.toggle("hidden", etapa !== 3);
    }

    if (etapaConclusao) {
        etapaConclusao.classList.toggle("hidden", etapa !== 4);
    }

    if (etapa === 3) {
        renderizarResumoRevisao();
    }

    atualizarStepper(etapa);

    if (etapa === 4 && etapaConclusao) {
        etapaConclusao.focus({ preventScroll: !rolar });
    }

    if (rolar && stepperSolicitacao) {
        stepperSolicitacao.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function avancarParaPreenchimento() {
    if (transicaoEtapaEmAndamento || solicitacaoConfirmada) {
        return false;
    }

    transicaoEtapaEmAndamento = true;

    try {
        const opcaoSelecionada = document.querySelector(
            'input[name="tipoAlteracao"]:checked'
        );
        const tipoSelecionado = opcaoSelecionada ? opcaoSelecionada.value : "";

        if (!tipoSelecionado) {
            definirErroTipoAlteracao(
                "Selecione um tipo de alteração para continuar."
            );
            if (opcoesTipoAlteracao && opcoesTipoAlteracao[0]) {
                opcoesTipoAlteracao[0].focus();
            }
            erroTipoAlteracao?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
            return false;
        }

        if (
            tipoSelecionado === "alteracao_rateio" ||
            !TIPOS_ALTERACAO_DISPONIVEIS.includes(tipoSelecionado)
        ) {
            definirErroTipoAlteracao(
                "A opção Valores / Rateio ainda não está implementada. Selecione Correção de informações ou Alteração de participantes para continuar."
            );
            opcaoSelecionada?.focus();
            erroTipoAlteracao?.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });
            return false;
        }

        limparErroTipoAlteracao();
        exibirFormularioPorTipo(tipoSelecionado);
        irParaEtapa(2);
        return true;
    } finally {
        transicaoEtapaEmAndamento = false;
    }
}

function avancarPorSelecaoCartao(opcao) {
    if (
        !opcao ||
        opcao.disabled ||
        etapaAtual !== 1 ||
        transicaoEtapaEmAndamento ||
        solicitacaoConfirmada
    ) {
        return false;
    }

    if (navegacaoTecladoTipoAtiva) {
        navegacaoTecladoTipoAtiva = false;
        return false;
    }

    if (!opcao.checked) {
        opcao.checked = true;
    }

    tratarMudancaTipoAlteracao({ target: opcao });
    return avancarParaPreenchimento();
}

function voltarParaIdentificacao() {
    if (solicitacaoConfirmada) {
        return false;
    }

    irParaEtapa(1);
    return true;
}

function obterPrimeiroCampoInvalidoCorrecao() {
    if (!listaCorrecoesInformacoes) {
        return null;
    }

    return listaCorrecoesInformacoes.querySelector(
        ".card-ajuste input.is-invalid, .card-ajuste select.is-invalid, .card-ajuste textarea.is-invalid"
    );
}

function avancarParaRevisao() {
    if (solicitacaoConfirmada) {
        return false;
    }

    const tipoSelecionado = document.querySelector(
        'input[name="tipoAlteracao"]:checked'
    )?.value || "";

    if (!TIPOS_ALTERACAO_DISPONIVEIS.includes(tipoSelecionado)) {
        irParaEtapa(1);
        avancarParaPreenchimento();
        return false;
    }

    if (tipoSelecionado === "correcao_informacoes") {
        const resultado = validarCorrecaoInformacoes();

        if (!resultado.valido) {
            const primeiroInvalido = obterPrimeiroCampoInvalidoCorrecao();

            if (primeiroInvalido) {
                primeiroInvalido.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
                primeiroInvalido.focus();
            }

            return false;
        }

        irParaEtapa(3);
        return true;
    }

    if (tipoSelecionado === "alteracao_participantes") {
        if (!sincronizarQuantidadeParticipantesAntesEnvio()) {
            return false;
        }

        const resultado = validarAlteracaoParticipantes();

        if (!resultado.valido) {
            if (resultado.primeiroCampoInvalido) {
                resultado.primeiroCampoInvalido.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });
                resultado.primeiroCampoInvalido.focus();
            }

            return false;
        }

        irParaEtapa(3);
        return true;
    }

    return false;
}

function voltarParaPreenchimento() {
    if (solicitacaoConfirmada) {
        return false;
    }

    ocultarAvisoConfirmacaoRevisao();
    irParaEtapa(2);
    return true;
}

// ======================================================
// ETAPA 4 - TELA DE REVISÃO DA SOLICITAÇÃO
// ======================================================

const ROTULOS_TIPO_ALTERACAO_REVISAO = {
    correcao_informacoes: "Correção de informações",
    alteracao_participantes: "Alteração de participantes"
};

const ROTULOS_CAMPO_CORRECAO_REVISAO = {
    beneficiario: "Nome do Beneficiário",
    conselho: "Conselho de Classe",
    cnpj: "CNPJ",
    uf: "UF",
    valor: "Valor",
    tipoDespesa: "Tipo de Despesa",
    tipoParticipante: "Tipo de Participante"
};

const ROTULOS_TIPO_PARTICIPANTE_REVISAO = {
    beneficiario: "Profissional da área de saúde",
    empresa: "Empresa/Cliente",
    colaborador_libbs: "Colaborador Libbs",
    convidado_negocio: "Convidado de Negócio"
};

const ROTULOS_TIPO_DESPESA_REVISAO = {
    aulas_palestras_consultorias: "Aulas, Palestras e Consultorias",
    brindes: "Brindes",
    educacao_continuada: "Educação Continuada",
    hospedagens: "Hospedagens",
    inscricoes_eventos: "Inscrições em Eventos",
    refeicoes: "Refeições",
    transportes_passagens: "Transportes / Passagens",
    brindes_presentes: "Brindes / Presentes"
};

function formatarMoedaBrlRevisao(centavos) {
    if (!Number.isInteger(centavos)) {
        return "—";
    }

    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL"
    }).format(centavos / 100);
}

function formatarDataHoraBrasileiraRevisao(valorDatetime) {
    const texto = String(valorDatetime || "").trim();
    if (!texto) {
        return "—";
    }

    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(texto);
    if (match) {
        return `${match[3]}/${match[2]}/${match[1]} às ${match[4]}:${match[5]}`;
    }

    return texto;
}

function formatarCnpjRevisao(cnpjSemMascara) {
    const texto = String(cnpjSemMascara || "").trim();
    if (!texto) {
        return "—";
    }

    return formatarMascaraCnpj(texto);
}

function obterRotuloTipoDespesaRevisao(valor) {
    return ROTULOS_TIPO_DESPESA_REVISAO[valor] || valor || "—";
}

function obterRotuloTipoParticipanteRevisao(valor) {
    return ROTULOS_TIPO_PARTICIPANTE_REVISAO[valor] || valor || "—";
}

function criarElementoTexto(tag, className, texto) {
    const elemento = document.createElement(tag);
    if (className) {
        elemento.className = className;
    }
    if (texto !== undefined && texto !== null) {
        elemento.textContent = String(texto);
    }
    return elemento;
}

function criarBlocoDadoResumo(rotulo, valor, opcoes = {}) {
    const {
        destaque = false,
        tabular = false,
        multilinha = false
    } = opcoes;

    const container = criarElementoTexto(
        "div",
        destaque
            ? "min-w-0 rounded-[10px] border-[1px] border-solid border-[#93aefc] bg-[#f8faff] px-[14px] py-[12px]"
            : "min-w-0 rounded-[10px] border-[1px] border-solid border-[#dbe3ef] bg-[#ffffff] px-[14px] py-[12px]"
    );

    const elRotulo = criarElementoTexto(
        "span",
        "block text-[12px] leading-[1.35] font-semibold tracking-[0.01em] text-[#475569]",
        rotulo
    );

    const classesValor = [
        "mt-[4px] block text-[15px] leading-[1.45] text-[#0f172a] break-words",
        destaque ? "font-bold text-[#163bd7]" : "font-semibold",
        tabular ? "tabular-nums" : "",
        multilinha ? "whitespace-pre-wrap" : ""
    ].filter(Boolean).join(" ");

    const textoValor =
        valor !== undefined && valor !== null && String(valor).trim() !== ""
            ? String(valor)
            : "—";

    const elValor = criarElementoTexto("span", classesValor, textoValor);

    container.appendChild(elRotulo);
    container.appendChild(elValor);
    return container;
}

function renderizarResumoCorrecaoInformacoes(lote) {
    const fragmento = document.createDocumentFragment();

    // Cartão de visão geral
    const cardResumoGeral = criarElementoTexto(
        "div",
        "rounded-[12px] border-[1px] border-solid border-[#dbe3ef] bg-[#f8fafc] p-[16px] md:p-[20px]"
    );

    const tituloGeral = criarElementoTexto(
        "h3",
        "m-0 mb-[14px] text-[14px] leading-[1.35] font-bold tracking-[0.02em] text-[#334155]",
        "RESUMO GERAL DA SOLICITAÇÃO"
    );
    cardResumoGeral.appendChild(tituloGeral);

    const gridGeral = criarElementoTexto(
        "div",
        "grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-4"
    );

    const qtdLinhas = lote.registros.length;
    const textoQtdLinhas =
        qtdLinhas === 1 ? "1 linha" : `${qtdLinhas} linhas`;

    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Tipo de alteração",
            ROTULOS_TIPO_ALTERACAO_REVISAO[lote.tipoAlteracao] || "Correção de informações",
            { destaque: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo("Quantidade de linhas", textoQtdLinhas, { tabular: true })
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Solicitante",
            lote.solicitante || "Preenchimento automático"
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Data da solicitação",
            formatarDataHoraBrasileiraRevisao(lote.dataSolicitacao),
            { tabular: true }
        )
    );

    cardResumoGeral.appendChild(gridGeral);
    fragmento.appendChild(cardResumoGeral);

    // Cartões por linha de correção
    const listaCardsLinhas = criarElementoTexto("div", "flex flex-col gap-[16px]");

    lote.registros.forEach((registro, indice) => {
        const numeroLinha = registro.registro || (indice + 1);
        const cardLinha = criarElementoTexto(
            "article",
            "rounded-[12px] border-[1px] border-solid border-[#cbd5e1] bg-[#f8fafc] p-[16px] md:p-[20px]"
        );

        // Cabeçalho do card da linha
        const cabecalho = criarElementoTexto(
            "div",
            "mb-[16px] flex flex-wrap items-center justify-between gap-[10px] border-0 border-b-[1px] border-solid border-[#dbe3ef] pb-[12px]"
        );

        const grupoTitulo = criarElementoTexto("div", "flex flex-wrap items-center gap-[10px]");
        const badgeLinha = criarElementoTexto(
            "span",
            "inline-flex h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#163bd7] px-[8px] text-[13.5px] font-bold text-[#ffffff] tabular-nums",
            `#${numeroLinha}`
        );
        const tituloLinha = criarElementoTexto(
            "h3",
            "m-0 text-[16px] leading-[1.35] font-bold text-[#0f172a]",
            `Linha ${numeroLinha}`
        );
        grupoTitulo.appendChild(badgeLinha);
        grupoTitulo.appendChild(tituloLinha);

        const badgeCodigo = criarElementoTexto(
            "div",
            "rounded-[8px] border-[1px] border-solid border-[#c7d6ff] bg-[#eef3ff] px-[12px] py-[6px] text-[13.5px] font-bold text-[#163bd7] tabular-nums",
            `Código CONCUR: ${registro.codigoConcur || "—"}`
        );

        cabecalho.appendChild(grupoTitulo);
        cabecalho.appendChild(badgeCodigo);
        cardLinha.appendChild(cabecalho);

        // Campos selecionados para correção
        const chavesSelecionadas = Object.keys(registro.correcoes || {});
        const blocoCamposSelecionados = criarElementoTexto("div", "mb-[14px]");
        const rotuloCampos = criarElementoTexto(
            "span",
            "block mb-[8px] text-[12px] leading-[1.35] font-semibold tracking-[0.01em] text-[#475569]",
            "Campos selecionados para correção"
        );
        blocoCamposSelecionados.appendChild(rotuloCampos);

        const listaTags = criarElementoTexto("div", "flex flex-wrap gap-[8px]");
        chavesSelecionadas.forEach((chave) => {
            const rotulo = ROTULOS_CAMPO_CORRECAO_REVISAO[chave] || chave;
            const tag = criarElementoTexto(
                "span",
                "inline-flex items-center rounded-[8px] border-[1px] border-solid border-[#c7d6ff] bg-[#ffffff] px-[10px] py-[5px] text-[13px] font-semibold text-[#163bd7]",
                rotulo
            );
            listaTags.appendChild(tag);
        });
        blocoCamposSelecionados.appendChild(listaTags);
        cardLinha.appendChild(blocoCamposSelecionados);

        // Novos valores informados (somente os campos selecionados)
        const rotuloNovosValores = criarElementoTexto(
            "span",
            "block mb-[8px] text-[12px] leading-[1.35] font-semibold tracking-[0.01em] text-[#475569]",
            "Novos valores informados"
        );
        cardLinha.appendChild(rotuloNovosValores);

        const gridValores = criarElementoTexto(
            "div",
            "grid grid-cols-1 gap-[12px] md:grid-cols-2"
        );

        const correcoes = registro.correcoes || {};

        if ("beneficiario" in correcoes && "conselho" in correcoes && correcoes.conselho) {
            const textoConselhoFormatado =
                correcoes.conselho.conselhoFormatado ||
                formatarConselho(
                    correcoes.conselho.numeroConselho,
                    correcoes.conselho.estadoConselho
                ) ||
                "—";

            const painelProfissional = criarElementoTexto(
                "div",
                "md:col-span-2 rounded-[10px] border-[1px] border-solid border-[#c7d6ff] bg-[#f8faff] p-[14px]"
            );

            const tituloPainel = criarElementoTexto(
                "span",
                "block mb-[10px] text-[12px] leading-[1.35] font-bold tracking-[0.02em] text-[#163bd7]",
                "DADOS CADASTRAIS DO PROFISSIONAL DE SAÚDE"
            );
            painelProfissional.appendChild(tituloPainel);

            const gridProfissional = criarElementoTexto(
                "div",
                "grid grid-cols-1 gap-[10px] sm:grid-cols-2 lg:grid-cols-3"
            );

            gridProfissional.appendChild(
                criarBlocoDadoResumo("Novo Nome do Beneficiário", correcoes.beneficiario)
            );
            gridProfissional.appendChild(
                criarBlocoDadoResumo(
                    "Conselho de Classe",
                    correcoes.conselho.conselhoClasse || "—"
                )
            );
            gridProfissional.appendChild(
                criarBlocoDadoResumo(
                    "Número do Conselho",
                    correcoes.conselho.numeroConselho || "—",
                    { tabular: true }
                )
            );
            gridProfissional.appendChild(
                criarBlocoDadoResumo(
                    "UF do Conselho",
                    correcoes.conselho.estadoConselho || "—"
                )
            );
            gridProfissional.appendChild(
                criarBlocoDadoResumo(
                    "Conselho Formatado",
                    textoConselhoFormatado,
                    { tabular: true }
                )
            );

            painelProfissional.appendChild(gridProfissional);
            gridValores.appendChild(painelProfissional);
        } else {
            if ("beneficiario" in correcoes) {
                gridValores.appendChild(
                    criarBlocoDadoResumo("Novo Nome do Beneficiário", correcoes.beneficiario)
                );
            }

            if ("conselho" in correcoes && correcoes.conselho) {
                const textoConselho =
                    correcoes.conselho.conselhoFormatado ||
                    formatarConselho(
                        correcoes.conselho.numeroConselho,
                        correcoes.conselho.estadoConselho
                    ) ||
                    "—";

                if (correcoes.conselho.conselhoClasse) {
                    gridValores.appendChild(
                        criarBlocoDadoResumo(
                            "Conselho de Classe",
                            correcoes.conselho.conselhoClasse
                        )
                    );
                }

                gridValores.appendChild(
                    criarBlocoDadoResumo(
                        "Número do Conselho",
                        correcoes.conselho.numeroConselho || "—",
                        { tabular: true }
                    )
                );
                gridValores.appendChild(
                    criarBlocoDadoResumo(
                        "UF do Conselho",
                        correcoes.conselho.estadoConselho || "—"
                    )
                );
                gridValores.appendChild(
                    criarBlocoDadoResumo("Conselho Formatado", textoConselho, { tabular: true })
                );
            }
        }

        if ("cnpj" in correcoes) {
            gridValores.appendChild(
                criarBlocoDadoResumo(
                    "Novo CNPJ",
                    formatarCnpjRevisao(correcoes.cnpj),
                    { tabular: true }
                )
            );
        }

        if ("uf" in correcoes) {
            gridValores.appendChild(
                criarBlocoDadoResumo("Nova UF", correcoes.uf)
            );
        }

        if ("valor" in correcoes) {
            gridValores.appendChild(
                criarBlocoDadoResumo(
                    "Novo Valor",
                    formatarMoedaBrlRevisao(correcoes.valor),
                    { tabular: true }
                )
            );
        }

        if ("tipoDespesa" in correcoes) {
            gridValores.appendChild(
                criarBlocoDadoResumo(
                    "Novo Tipo de Despesa",
                    obterRotuloTipoDespesaRevisao(correcoes.tipoDespesa)
                )
            );
        }

        if ("tipoParticipante" in correcoes) {
            gridValores.appendChild(
                criarBlocoDadoResumo(
                    "Novo Tipo de Participante",
                    obterRotuloTipoParticipanteRevisao(correcoes.tipoParticipante)
                )
            );
        }

        cardLinha.appendChild(gridValores);

        // Justificativa da linha
        const blocoJustificativa = criarElementoTexto("div", "mt-[14px]");
        blocoJustificativa.appendChild(
            criarBlocoDadoResumo("Justificativa", registro.justificativa, {
                multilinha: true
            })
        );
        cardLinha.appendChild(blocoJustificativa);

        listaCardsLinhas.appendChild(cardLinha);
    });

    fragmento.appendChild(listaCardsLinhas);
    return fragmento;
}

function renderizarResumoAlteracaoParticipantes(solicitacao) {
    const fragmento = document.createDocumentFragment();

    // Cartão de dados principais do lançamento
    const cardResumoGeral = criarElementoTexto(
        "div",
        "rounded-[12px] border-[1px] border-solid border-[#dbe3ef] bg-[#f8fafc] p-[16px] md:p-[20px]"
    );

    const tituloGeral = criarElementoTexto(
        "h3",
        "m-0 mb-[14px] text-[14px] leading-[1.35] font-bold tracking-[0.02em] text-[#334155]",
        "RESUMO DO LANÇAMENTO"
    );
    cardResumoGeral.appendChild(tituloGeral);

    const gridGeral = criarElementoTexto(
        "div",
        "grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-3"
    );

    const tipoDespesaGeral =
        solicitacao.participantes[0]?.tipoDespesa ||
        (tipoDespesaParticipantes ? tipoDespesaParticipantes.value.trim() : "");

    const somaValoresDistribuidos = solicitacao.participantes.reduce(
        (acumulado, participante) =>
            acumulado + (Number.isInteger(participante.valor) ? participante.valor : 0),
        0
    );

    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Tipo de alteração",
            ROTULOS_TIPO_ALTERACAO_REVISAO[solicitacao.tipoAlteracao] || "Alteração de participantes",
            { destaque: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Código CONCUR do lançamento",
            solicitacao.codigoConcur,
            { tabular: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Valor Total do Lançamento",
            formatarMoedaBrlRevisao(solicitacao.valorTotal),
            { destaque: true, tabular: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Soma dos valores distribuídos",
            formatarMoedaBrlRevisao(somaValoresDistribuidos),
            { destaque: true, tabular: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Tipo de Despesa",
            obterRotuloTipoDespesaRevisao(tipoDespesaGeral)
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Quantidade de participantes",
            solicitacao.quantidadeParticipantes === 1
                ? "1 participante"
                : `${solicitacao.quantidadeParticipantes} participantes`,
            { tabular: true }
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Solicitante",
            solicitacao.solicitante || "Preenchimento automático"
        )
    );
    gridGeral.appendChild(
        criarBlocoDadoResumo(
            "Data da solicitação",
            formatarDataHoraBrasileiraRevisao(solicitacao.dataSolicitacao),
            { tabular: true }
        )
    );

    cardResumoGeral.appendChild(gridGeral);
    fragmento.appendChild(cardResumoGeral);

    // Participantes em cards
    const listaParticipantes = criarElementoTexto("div", "flex flex-col gap-[16px]");

    solicitacao.participantes.forEach((participante, indice) => {
        const numeroParticipante = participante.numero || (indice + 1);
        const cardParticipante = criarElementoTexto(
            "article",
            "rounded-[12px] border-[1px] border-solid border-[#cbd5e1] bg-[#f8fafc] p-[16px] md:p-[20px]"
        );

        const cabecalho = criarElementoTexto(
            "div",
            "mb-[16px] flex flex-wrap items-center justify-between gap-[10px] border-0 border-b-[1px] border-solid border-[#dbe3ef] pb-[12px]"
        );

        const grupoTitulo = criarElementoTexto("div", "flex flex-wrap items-center gap-[10px]");
        const badgeNumero = criarElementoTexto(
            "span",
            "inline-flex h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-[8px] bg-[#163bd7] px-[8px] text-[13.5px] font-bold text-[#ffffff] tabular-nums",
            String(numeroParticipante)
        );
        const tituloParticipante = criarElementoTexto(
            "h3",
            "m-0 text-[16px] leading-[1.35] font-bold text-[#0f172a] break-words",
            `Participante ${numeroParticipante}`
        );
        grupoTitulo.appendChild(badgeNumero);
        grupoTitulo.appendChild(tituloParticipante);

        const badgeValor = criarElementoTexto(
            "div",
            "rounded-[8px] border-[1px] border-solid border-[#c7d6ff] bg-[#eef3ff] px-[12px] py-[6px] text-[13.5px] font-bold text-[#163bd7] tabular-nums",
            `Valor calculado: ${formatarMoedaBrlRevisao(participante.valor)}`
        );

        cabecalho.appendChild(grupoTitulo);
        cabecalho.appendChild(badgeValor);
        cardParticipante.appendChild(cabecalho);

        const gridDados = criarElementoTexto(
            "div",
            "grid grid-cols-1 gap-[12px] sm:grid-cols-2 lg:grid-cols-3"
        );

        gridDados.appendChild(
            criarBlocoDadoResumo("Nome do Beneficiário", participante.nomeBeneficiario)
        );
        gridDados.appendChild(
            criarBlocoDadoResumo(
                "Tipo de Participante",
                obterRotuloTipoParticipanteRevisao(participante.tipoParticipante)
            )
        );

        if (participante.tipoParticipante === "beneficiario") {
            const textoConselho =
                participante.conselhoFormatado ||
                formatarConselho(
                    participante.numeroConselho,
                    participante.estadoConselho
                ) ||
                "—";

            gridDados.appendChild(
                criarBlocoDadoResumo(
                    "Conselho de Classe",
                    textoConselho,
                    { tabular: true }
                )
            );
        } else if (participante.tipoParticipante === "empresa") {
            gridDados.appendChild(
                criarBlocoDadoResumo(
                    "CNPJ",
                    formatarCnpjRevisao(participante.cnpj),
                    { tabular: true }
                )
            );
        }

        gridDados.appendChild(criarBlocoDadoResumo("UF", participante.uf));
        gridDados.appendChild(
            criarBlocoDadoResumo(
                "Quantidade utilizada no rateio",
                String(participante.quantidadeRateio ?? 1),
                { tabular: true }
            )
        );
        gridDados.appendChild(
            criarBlocoDadoResumo(
                "Valor individual calculado",
                formatarMoedaBrlRevisao(participante.valor),
                { destaque: true, tabular: true }
            )
        );
        cardParticipante.appendChild(gridDados);
        listaParticipantes.appendChild(cardParticipante);
    });

    fragmento.appendChild(listaParticipantes);

    // Justificativa geral da alteração
    fragmento.appendChild(
        criarBlocoDadoResumo("Justificativa da alteração", solicitacao.justificativa, {
            multilinha: true
        })
    );

    return fragmento;
}

function renderizarResumoRevisao() {
    if (!conteudoRevisaoSolicitacao) {
        return;
    }

    conteudoRevisaoSolicitacao.replaceChildren();
    ocultarAvisoConfirmacaoRevisao();

    const tipoSelecionado = document.querySelector(
        'input[name="tipoAlteracao"]:checked'
    )?.value || "";

    if (tipoSelecionado === "correcao_informacoes") {
        const lote = montarLoteCorrecaoInformacoes({ normalizarNomes: false });
        conteudoRevisaoSolicitacao.appendChild(
            renderizarResumoCorrecaoInformacoes(lote)
        );
        return;
    }

    if (tipoSelecionado === "alteracao_participantes") {
        const solicitacao = montarSolicitacaoAlteracaoParticipantes({
            normalizarNomes: false
        });
        if (solicitacao) {
            conteudoRevisaoSolicitacao.appendChild(
                renderizarResumoAlteracaoParticipantes(solicitacao)
            );
            return;
        }
    }

    const avisoIndisponivel = criarElementoTexto(
        "div",
        "rounded-[12px] border-[1px] border-solid border-[#fca5a5] bg-[#fef2f2] p-[16px] text-[14px] font-medium text-[#b91c1c]",
        "Não foi possível montar o resumo porque existem campos obrigatórios pendentes ou inválidos."
    );
    conteudoRevisaoSolicitacao.appendChild(avisoIndisponivel);
}

function atualizarEstadoBotaoConfirmar(desabilitado) {
    if (!btnConfirmarSolicitacao) {
        return;
    }

    btnConfirmarSolicitacao.disabled = desabilitado;
    btnConfirmarSolicitacao.setAttribute(
        "aria-busy",
        desabilitado && confirmacaoSolicitacaoEmAndamento ? "true" : "false"
    );
}

function confirmarSolicitacao() {
    // Proteção exclusiva de frontend contra cliques duplicados.
    // A futura API deverá implementar chave/controle de idempotência no servidor
    // para impedir gravações duplicadas no banco de dados.
    if (
        confirmacaoSolicitacaoEmAndamento ||
        solicitacaoConfirmada ||
        etapaAtual !== 3
    ) {
        return false;
    }

    confirmacaoSolicitacaoEmAndamento = true;
    atualizarEstadoBotaoConfirmar(true);
    ocultarAvisoConfirmacaoRevisao();

    try {
        const tipoSelecionado = document.querySelector(
            'input[name="tipoAlteracao"]:checked'
        )?.value || "";

        if (!TIPOS_ALTERACAO_DISPONIVEIS.includes(tipoSelecionado)) {
            atualizarEstadoBotaoConfirmar(false);
            irParaEtapa(1);
            avancarParaPreenchimento();
            return false;
        }

        if (tipoSelecionado === "correcao_informacoes") {
            const resultado = validarCorrecaoInformacoes();

            if (!resultado.valido) {
                atualizarEstadoBotaoConfirmar(false);
                irParaEtapa(2);
                const primeiroInvalido = obterPrimeiroCampoInvalidoCorrecao();

                if (primeiroInvalido) {
                    primeiroInvalido.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                    primeiroInvalido.focus();
                }

                return false;
            }

            const lote = montarLoteCorrecaoInformacoes();
            const jsonLote = JSON.stringify(lote, null, 2);

            console.log(
                "Dados preparados para processamento (Correção de informações):",
                lote
            );
            console.log(
                "JSON gerado (Correção de informações):",
                jsonLote
            );

            solicitacaoConfirmada = true;
            confirmacaoSolicitacaoEmAndamento = false;
            atualizarEstadoBotaoConfirmar(true);
            irParaEtapa(4);
            return true;
        }

        if (tipoSelecionado === "alteracao_participantes") {
            if (!sincronizarQuantidadeParticipantesAntesEnvio()) {
                atualizarEstadoBotaoConfirmar(false);
                irParaEtapa(2);
                return false;
            }

            const resultado = validarAlteracaoParticipantes();

            if (!resultado.valido) {
                atualizarEstadoBotaoConfirmar(false);
                irParaEtapa(2);

                if (resultado.primeiroCampoInvalido) {
                    resultado.primeiroCampoInvalido.scrollIntoView({
                        behavior: "smooth",
                        block: "center"
                    });
                    resultado.primeiroCampoInvalido.focus();
                }

                return false;
            }

            const solicitacao = montarSolicitacaoAlteracaoParticipantes();

            if (!solicitacao) {
                atualizarEstadoBotaoConfirmar(false);
                irParaEtapa(2);
                return false;
            }

            const jsonSolicitacao = JSON.stringify(solicitacao, null, 2);

            console.log(
                "Dados preparados para processamento (Alteração de participantes):",
                solicitacao
            );
            console.log(
                "JSON gerado (Alteração de participantes):",
                jsonSolicitacao
            );

            solicitacaoConfirmada = true;
            confirmacaoSolicitacaoEmAndamento = false;
            atualizarEstadoBotaoConfirmar(true);
            irParaEtapa(4);
            return true;
        }

        atualizarEstadoBotaoConfirmar(false);
        return false;
    } finally {
        confirmacaoSolicitacaoEmAndamento = false;
        if (!solicitacaoConfirmada) {
            atualizarEstadoBotaoConfirmar(false);
        }
    }
}

function iniciarNovaSolicitacao() {
    resetarDadosFormularioSolicitacao();

    const usuarioAtual =
        window.PortalCorrecoesAuth &&
        typeof window.PortalCorrecoesAuth.obterUsuarioAtual === "function"
            ? window.PortalCorrecoesAuth.obterUsuarioAtual()
            : null;

    if (usuarioAtual) {
        aplicarUsuarioDemonstrativoNoPortal(usuarioAtual);
    } else {
        preencherDataSolicitacao();
    }

    irParaEtapa(1);
    return true;
}

function fecharConclusaoPortal() {
    if (
        window.PortalCorrecoesAuth &&
        typeof window.PortalCorrecoesAuth.sairDemonstracao === "function"
    ) {
        return window.PortalCorrecoesAuth.sairDemonstracao();
    }

    limparEstadoPortalAoSair();
    return true;
}


// ======================================================
// ELEMENTOS DO DOM
// ======================================================

const stepperSolicitacao =
    document.querySelector(
        'nav[aria-label="Etapas da solicitação"]'
    );

const itensStepper =
    document.querySelectorAll(
        'nav[aria-label="Etapas da solicitação"] [data-step]'
    );

const etapaIdentificacao =
    document.getElementById("etapaIdentificacao");

const etapaPreenchimento =
    document.getElementById("etapaPreenchimento");

const etapaRevisao =
    document.getElementById("etapaRevisao");

const etapaConclusao =
    document.getElementById("etapaConclusao");

const erroTipoAlteracao =
    document.getElementById("erroTipoAlteracao");

const textoErroTipoAlteracao =
    erroTipoAlteracao
        ? erroTipoAlteracao.querySelector("[data-erro-tipo-texto]")
        : null;

const btnAvancarEtapa1 =
    document.getElementById("btnAvancarEtapa1");

const btnVoltarIdentificacao =
    document.getElementById("btnVoltarIdentificacao");

const btnRevisarSolicitacao =
    document.getElementById("btnRevisarSolicitacao");

const btnVoltarPreenchimento =
    document.getElementById("btnVoltarPreenchimento");

const btnConfirmarSolicitacao =
    document.getElementById("btnConfirmarSolicitacao");

const btnNovaSolicitacao =
    document.getElementById("btnNovaSolicitacao");

const btnFecharConclusao =
    document.getElementById("btnFecharConclusao");

const conteudoRevisaoSolicitacao =
    document.getElementById("conteudoRevisaoSolicitacao");

const avisoConfirmacaoRevisao =
    document.getElementById("avisoConfirmacaoRevisao");

const formSolicitacao =
    document.getElementById("formSolicitacao");

const containerAjustes =
    document.getElementById("containerAjustes");

const campoSolicitante =
    document.getElementById("solicitante");

const campoDataSolicitacao =
    document.getElementById("dataSolicitacao");

const btnAdicionar =
    document.getElementById("btnAdicionar");

const opcoesTipoAlteracao =
    document.querySelectorAll(
        'input[name="tipoAlteracao"]'
    );

const acoesFormulario =
    document.getElementById(
        "acoesFormulario"
    );

const formCorrecaoInformacoes =
    document.getElementById(
        "formCorrecaoInformacoes"
    );

const listaCorrecoesInformacoes =
    document.getElementById(
        "listaCorrecoesInformacoes"
    );

const formAlteracaoParticipantes =
    document.getElementById(
        "formAlteracaoParticipantes"
    );

const codigoConcurParticipantes =
    document.getElementById(
        "codigoConcurParticipantes"
    );

const valorTotalParticipantes =
    document.getElementById(
        "valorTotalParticipantes"
    );

const tipoDespesaParticipantes =
    document.getElementById(
        "tipoDespesaParticipantes"
    );

const secaoParticipantesAlteracao =
    document.getElementById(
        "secaoParticipantesAlteracao"
    );

const contadorParticipantesAlteracao =
    document.getElementById(
        "contadorParticipantesAlteracao"
    );

const btnAdicionarParticipante =
    document.getElementById(
        "btnAdicionarParticipante"
    );

const listaParticipantesAlteracao =
    document.getElementById(
        "listaParticipantesAlteracao"
    );

const justificativaParticipantes =
    document.getElementById(
        "justificativaParticipantes"
    );

const templateParticipanteAlteracao =
    document.getElementById(
        "templateParticipanteAlteracao"
    );

const modalConfirmarDescarteParticipantes =
    document.getElementById(
        "modalConfirmarDescarteParticipantes"
    );

const mensagemModalDescarteParticipantes =
    document.getElementById(
        "mensagemModalDescarteParticipantes"
    );

const btnCancelarDescarteParticipantes =
    document.getElementById(
        "btnCancelarDescarteParticipantes"
    );

const btnConfirmarDescarteParticipantes =
    document.getElementById(
        "btnConfirmarDescarteParticipantes"
    );

// ======================================================
// INICIALIZAÇÃO E LIMPEZA DE SESSÃO DEMONSTRATIVA
// ======================================================

function aplicarUsuarioDemonstrativoNoPortal(usuario) {
    if (campoSolicitante) {
        campoSolicitante.value = usuario && usuario.email ? usuario.email : "";
    }

    preencherDataSolicitacao();
}

function limparEstadoCorrecaoInformacoes() {
    if (!listaCorrecoesInformacoes || !formCorrecaoInformacoes) {
        return;
    }

    const cards = Array.from(
        listaCorrecoesInformacoes.querySelectorAll(".card-ajuste")
    );

    cards.forEach((card) => {
        if (card !== formCorrecaoInformacoes) {
            card.remove();
        }
    });

    formCorrecaoInformacoes
        .querySelectorAll("input, select, textarea")
        .forEach((campo) => {
            if (campo.type === "checkbox" || campo.type === "radio") {
                campo.checked = false;
            } else if (campo.tagName === "SELECT") {
                campo.selectedIndex = 0;
            } else {
                campo.value = "";
            }

            delete campo.dataset.centavos;
        });

    formCorrecaoInformacoes
        .querySelectorAll("[data-campo]")
        .forEach((containerCampo) => {
            containerCampo.classList.add("hidden");
        });

    formCorrecaoInformacoes
        .querySelectorAll(".is-invalid")
        .forEach((elemento) => {
            elemento.classList.remove("is-invalid");
        });

    formCorrecaoInformacoes
        .querySelectorAll("input, select, textarea, .grupo-campos-correcao")
        .forEach((elemento) => {
            elemento.removeAttribute("aria-invalid");
            elemento.removeAttribute("aria-describedby");
        });

    formCorrecaoInformacoes
        .querySelectorAll(".invalid-feedback")
        .forEach((feedback) => {
            feedback.textContent = "";
        });

    formCorrecaoInformacoes
        .querySelectorAll(".campo-correcao")
        .forEach((checkbox) => {
            checkbox.disabled = false;
            checkbox.removeAttribute("aria-disabled");
            delete checkbox.dataset.preservarMarcacaoPorTipo;
            checkbox.closest(".portal-tile")?.removeAttribute("title");
        });

    resetarBotoesAjudaContainer(formCorrecaoInformacoes);
    sincronizarTipoValidacaoNomeLinha(formCorrecaoInformacoes);
    sincronizarCamposConselhoLinhaCorrecao(formCorrecaoInformacoes);
    sincronizarCnpjLinhaCorrecaoPorTipo(formCorrecaoInformacoes);
    renumerarRegistros();
}

function limparEstadoAlteracaoParticipantes() {
    confirmacaoDescartePendente = null;
    elementoFocoAnteriorModal = null;

    if (
        modalConfirmarDescarteParticipantes &&
        !modalConfirmarDescarteParticipantes.classList.contains("hidden")
    ) {
        modalConfirmarDescarteParticipantes.classList.add("hidden");
    }

    if (codigoConcurParticipantes) {
        codigoConcurParticipantes.value = "";
        limparErroCampoParticipantes(codigoConcurParticipantes);
    }

    if (valorTotalParticipantes) {
        valorTotalParticipantes.value = "";
        delete valorTotalParticipantes.dataset.centavos;
        limparErroCampoParticipantes(valorTotalParticipantes);
    }

    if (tipoDespesaParticipantes) {
        tipoDespesaParticipantes.selectedIndex = 0;
        limparErroCampoParticipantes(tipoDespesaParticipantes);
    }

    if (justificativaParticipantes) {
        justificativaParticipantes.value = "";
        limparErroCampoParticipantes(justificativaParticipantes);
    }

    if (formAlteracaoParticipantes) {
        formAlteracaoParticipantes
            .querySelectorAll(".is-invalid")
            .forEach((elemento) => {
                elemento.classList.remove("is-invalid");
            });

        formAlteracaoParticipantes
            .querySelectorAll("input, select, textarea")
            .forEach((elemento) => {
                elemento.removeAttribute("aria-invalid");
                elemento.removeAttribute("aria-describedby");
            });

        formAlteracaoParticipantes
            .querySelectorAll(".invalid-feedback")
            .forEach((feedback) => {
                feedback.textContent = "";
            });

        resetarBotoesAjudaContainer(formAlteracaoParticipantes);
    }

    inicializarParticipantesAlteracao();
}

function resetarDadosFormularioSolicitacao() {
    transicaoEtapaEmAndamento = false;
    confirmacaoSolicitacaoEmAndamento = false;
    solicitacaoConfirmada = false;
    navegacaoTecladoTipoAtiva = false;
    atualizarEstadoBotaoConfirmar(false);

    opcoesTipoAlteracao.forEach((opcao) => {
        opcao.checked = false;
    });

    limparErroTipoAlteracao();
    limparEstadoCorrecaoInformacoes();
    limparEstadoAlteracaoParticipantes();

    if (conteudoRevisaoSolicitacao) {
        conteudoRevisaoSolicitacao.replaceChildren();
    }

    ocultarAvisoConfirmacaoRevisao();

    if (containerAjustes) {
        containerAjustes.classList.add("hidden");
    }

    if (listaCorrecoesInformacoes) {
        listaCorrecoesInformacoes.classList.add("hidden");
    }

    if (formCorrecaoInformacoes) {
        formCorrecaoInformacoes.classList.add("hidden");
    }

    if (formAlteracaoParticipantes) {
        formAlteracaoParticipantes.classList.add("hidden");
    }

    if (btnAdicionar) {
        btnAdicionar.classList.add("hidden");
    }

    if (acoesFormulario) {
        acoesFormulario.classList.add("hidden");
    }
}

function limparEstadoPortalAoSair() {
    fecharPopoverAjudaAtivo();
    resetarDadosFormularioSolicitacao();

    if (campoSolicitante) {
        campoSolicitante.value = "";
    }

    if (campoDataSolicitacao) {
        campoDataSolicitacao.value = "";
    }

    irParaEtapa(1, { rolar: false });
}

function inicializarFormulario() {

    preencherDataSolicitacao();

    renumerarRegistros();

    inicializarParticipantesAlteracao();

    irParaEtapa(1, { rolar: false });

    if (
        window.PortalCorrecoesAuth &&
        typeof window.PortalCorrecoesAuth.registrarManipuladores === "function"
    ) {
        window.PortalCorrecoesAuth.registrarManipuladores({
            aoEntrar: aplicarUsuarioDemonstrativoNoPortal,
            aoSair: limparEstadoPortalAoSair
        });

        const usuarioAtual =
            typeof window.PortalCorrecoesAuth.obterUsuarioAtual === "function"
                ? window.PortalCorrecoesAuth.obterUsuarioAtual()
                : null;

        if (usuarioAtual) {
            aplicarUsuarioDemonstrativoNoPortal(usuarioAtual);
        }
    }

}


// ======================================================
// DADOS GERAIS
// ======================================================
function preencherDataSolicitacao() {

    const agora = new Date();

    const ano =
        agora.getFullYear();

    const mes =
        String(agora.getMonth() + 1)
            .padStart(2, "0");

    const dia =
        String(agora.getDate())
            .padStart(2, "0");

    const hora =
        String(agora.getHours())
            .padStart(2, "0");

    const minuto =
        String(agora.getMinutes())
            .padStart(2, "0");

    campoDataSolicitacao.value =
        `${ano}-${mes}-${dia}T${hora}:${minuto}`;
}


// ====================================================
// ATUALIZAR IDENTIFICADORES DO REGISTRO
// ====================================================
function atualizarIdentificadoresRegistro(card, numeroRegistro) {

    const elementosComId = card.querySelectorAll("[id]");

    elementosComId.forEach((elemento) => {
        if (!elemento.dataset.baseId) {
            elemento.dataset.baseId = elemento.id.replace(/-\d+$/, "");
        }

        elemento.id = `${elemento.dataset.baseId}-${numeroRegistro}`;
    });

    const labels = card.querySelectorAll("label[for]");

    labels.forEach((label) => {
        if (!label.dataset.baseFor) {
            const forOriginal = label.getAttribute("for");
            label.dataset.baseFor = forOriginal.replace(/-\d+$/, "");
        }

        label.setAttribute(
            "for",
            `${label.dataset.baseFor}-${numeroRegistro}`
        );
    });

    const elementosComLabelledBy = card.querySelectorAll("[aria-labelledby]");

    elementosComLabelledBy.forEach((elemento) => {
        if (!elemento.dataset.baseAriaLabelledby) {
            elemento.dataset.baseAriaLabelledby = (
                elemento.getAttribute("aria-labelledby") || ""
            ).replace(/-\d+$/, "");
        }

        if (elemento.dataset.baseAriaLabelledby) {
            elemento.setAttribute(
                "aria-labelledby",
                `${elemento.dataset.baseAriaLabelledby}-${numeroRegistro}`
            );
        }
    });

    const elementosComDescribedBy = card.querySelectorAll("[aria-describedby]");

    elementosComDescribedBy.forEach((elemento) => {
        const tokensAtualizados = (elemento.getAttribute("aria-describedby") || "")
            .split(/\s+/)
            .map((token) => token.trim())
            .filter(Boolean)
            .map((token) => {
                if (token.startsWith("erro-")) {
                    const baseToken = token.replace(/-\d+$/, "");
                    return `${baseToken}-${numeroRegistro}`;
                }
                return token;
            });

        if (tokensAtualizados.length > 0) {
            elemento.setAttribute("aria-describedby", tokensAtualizados.join(" "));
        }
    });
}





// ======================================================
// RENUMERAR REGISTROS
// ======================================================
function renumerarRegistros() {

    const registros =
        containerAjustes.querySelectorAll(
            ".card-ajuste"
        );

    registros.forEach(
        (registro, indice) => {

            const numero =
                indice + 1;

            // Atualiza número lógico do registro
            registro.dataset.registro =
                numero;

            // Atualiza IDs dos campos e labels
            atualizarIdentificadoresRegistro(
                registro,
                numero
            );

        }
    );
}

// ======================================================
// ADICIONAR LINHA DE CORREÇÃO
// ======================================================

function adicionarRegistro() {

    const lista = document.getElementById(
        "listaCorrecoesInformacoes"
    );

    const formularioOriginal = document.getElementById(
        "formCorrecaoInformacoes"
    );

    // Conta quantas linhas existem
    const quantidadeLinhas = lista.querySelectorAll(
        ".card-ajuste"
    ).length;

    const numeroNovaLinha = quantidadeLinhas + 1;

    // Clona o formulário original
    const novaLinha = formularioOriginal.cloneNode(true);
    novaLinha.classList.add("relative");

    // Remove o ID duplicado do formulário
    novaLinha.removeAttribute("id");


    // Identifica a nova linha
    novaLinha.dataset.registro = numeroNovaLinha;

    // Garante que fique visível
    novaLinha.classList.remove("hidden");

    // Limpa os campos da nova linha
    novaLinha.querySelectorAll(
        "input, select, textarea"
    ).forEach((campo) => {

        if (
            campo.type === "checkbox" ||
            campo.type === "radio"
        ) {
            campo.checked = false;
        } else if (campo.tagName === "SELECT") {
            campo.selectedIndex = 0;
        } else {
            campo.value = "";
        }

        delete campo.dataset.centavos;

    });

    // Limpa eventuais indicações de erro e atributos ARIA clonados
    novaLinha.querySelectorAll(
        ".is-invalid"
    ).forEach((campo) => {
        campo.classList.remove("is-invalid");
    });

    novaLinha.querySelectorAll(
        "input, select, textarea, .grupo-campos-correcao"
    ).forEach((elemento) => {
        elemento.removeAttribute("aria-invalid");
        elemento.removeAttribute("aria-describedby");
    });

    novaLinha.querySelectorAll(
        ".invalid-feedback"
    ).forEach((feedback) => {
        feedback.textContent = "";
    });

    resetarBotoesAjudaContainer(novaLinha);

    // Oculta os campos dinâmicos inicialmente
    novaLinha.querySelectorAll(
        "[data-campo]"
    ).forEach((campo) => {

        campo.classList.add("hidden");

    });

    novaLinha
        .querySelectorAll(".campo-correcao")
        .forEach((checkbox) => {
            checkbox.disabled = false;
            checkbox.removeAttribute("aria-disabled");
            delete checkbox.dataset.preservarMarcacaoPorTipo;
            checkbox.closest(".portal-tile")?.removeAttribute("title");
        });

    sincronizarTipoValidacaoNomeLinha(novaLinha);
    sincronizarCamposConselhoLinhaCorrecao(novaLinha);
    sincronizarCnpjLinhaCorrecaoPorTipo(novaLinha);

    // ======================================================
    // BOTÃO REMOVER LINHA
    // ======================================================

    const containerBotao = document.createElement("div");

    containerBotao.className = "mt-[18px] border-0 border-t-[1px] border-solid border-[#e2e8f0] pt-[16px] sm:mt-0 sm:border-t-0 sm:pt-0 sm:absolute sm:top-[18px] sm:right-[18px] md:top-[24px] md:right-[28px]";

    const botaoRemover = document.createElement("button");

    botaoRemover.type = "button";

    botaoRemover.className =
        "btn-remover-linha-dinamica inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border-[1px] border-solid border-[#dc2626] bg-[#ffffff] px-[16px] py-[10px] text-center text-[14.5px] leading-[1.4] font-semibold text-[#dc2626] select-none touch-manipulation transition-[color,background-color,border-color,box-shadow] duration-150 ease-in-out hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-[#ffffff] focus:shadow-[0_0_0_3px_rgba(220,38,38,0.18)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]/50 active:border-[#b91c1c] active:bg-[#b91c1c] active:text-[#ffffff] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-65 sm:w-auto sm:text-[13.5px]";

    botaoRemover.textContent = "Remover Linha";

    botaoRemover.addEventListener("click", function () {
        fecharPopoverAjudaAtivo();

        novaLinha.remove();

        renumerarRegistros();

    });

    containerBotao.appendChild(botaoRemover);

    // Insere abaixo da justificativa no mobile; posicionado no topo direito em sm+
    novaLinha.appendChild(containerBotao);


    // Adiciona ao final da lista
    lista.appendChild(novaLinha);

    // Garante IDs únicos após inserção
    renumerarRegistros();

    console.log(
        `Linha ${numeroNovaLinha} adicionada.`
    );
}


// ======================================================
// MONTAR LOTE - CORREÇÃO DE INFORMAÇÕES
// ======================================================

function obterDadosLinhaCorrecaoInformacoes(linha, indice, opcoes = {}) {

    const { normalizarNomes = true } = opcoes;

    const numeroRegistro =
        Number(linha.dataset.registro) || (indice + 1);

    const campoCodigo = linha.querySelector(
        '[data-base-id="codigoLinha"], [id^="codigoLinha"]'
    );

    const campoJustificativa = linha.querySelector(
        '[data-base-id="justificativaCorrecao"], [id^="justificativaCorrecao"]'
    );

    const correcoes = {};

    const checkboxesSelecionados = Array.from(
        linha.querySelectorAll(".campo-correcao:checked")
    ).filter((checkbox) => !checkbox.disabled);

    checkboxesSelecionados.forEach((checkbox) => {

        const identificadorCampo = checkbox.value;

        if (identificadorCampo === "beneficiario") {

            const campo = linha.querySelector(
                '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
            );

            if (campo) {
                correcoes.beneficiario = normalizarNomes
                    ? normalizarNomeBeneficiario(campo.value)
                    : campo.value.trim();
            }

            if (deveExibirConselhoVinculadoLinhaCorrecao(linha)) {

                const campoConselhoClasse = linha.querySelector(
                    '[data-base-id="novoConselhoClasse"], [id^="novoConselhoClasse"]'
                );

                const campoNumero = linha.querySelector(
                    '[data-base-id="novoNumeroConselho"], [id^="novoNumeroConselho"]'
                );

                const campoEstado = linha.querySelector(
                    '[data-base-id="novoEstadoConselho"], [id^="novoEstadoConselho"]'
                );

                const conselhoClasse = campoConselhoClasse
                    ? campoConselhoClasse.value.trim().toUpperCase()
                    : "";

                const numeroConselho = campoNumero
                    ? campoNumero.value.trim()
                    : "";

                const estadoConselho = campoEstado
                    ? campoEstado.value.trim()
                    : "";

                // Segurança futura: o backend deve recalcular conselhoFormatado
                // após revalidar conselhoClasse, numeroConselho e estadoConselho no servidor.
                correcoes.conselho = {
                    conselhoClasse: conselhoClasse,
                    numeroConselho: numeroConselho,
                    estadoConselho: estadoConselho,
                    conselhoFormatado: formatarConselho(
                        numeroConselho,
                        estadoConselho
                    )
                };

            }

        } else if (identificadorCampo === "cnpj") {

            if (!cnpjPermitidoLinhaCorrecao(linha)) {
                return;
            }

            const campo = linha.querySelector(
                '[data-base-id="novoCnpj"], [id^="novoCnpj"]'
            );

            if (campo) {
                correcoes.cnpj = campo.value
                    .trim()
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "");
            }

        } else if (identificadorCampo === "uf") {

            const campo = linha.querySelector(
                '[data-base-id="novaUf"], [id^="novaUf"]'
            );

            if (campo) {
                correcoes.uf = campo.value.trim();
            }

        } else if (identificadorCampo === "valor") {

            const campo = linha.querySelector(
                '[data-base-id="novoValorCorrecao"], [id^="novoValorCorrecao"]'
            );

            if (campo) {
                correcoes.valor = converterValorParaCentavos(campo.value);
            }

        } else if (identificadorCampo === "tipoDespesa") {

            const campo = linha.querySelector(
                '[data-base-id="novoTipoDespesa"], [id^="novoTipoDespesa"]'
            );

            if (campo) {
                correcoes.tipoDespesa = campo.value.trim();
            }

        } else if (identificadorCampo === "tipoParticipante") {

            const campo = linha.querySelector(
                '[data-base-id="novoTipoParticipante"], [id^="novoTipoParticipante"]'
            );

            if (campo) {
                correcoes.tipoParticipante = campo.value.trim();
            }

        }

    });

    return {
        registro: numeroRegistro,
        codigoConcur: campoCodigo ? campoCodigo.value.trim() : "",
        correcoes: correcoes,
        justificativa: campoJustificativa ? campoJustificativa.value.trim() : ""
    };
}

function montarLoteCorrecaoInformacoes(opcoes = {}) {

    const linhas = listaCorrecoesInformacoes.querySelectorAll(
        ".card-ajuste"
    );

    const registros = Array.from(linhas).map((linha, indice) =>
        obterDadosLinhaCorrecaoInformacoes(linha, indice, opcoes)
    );

    return {
        solicitante: campoSolicitante ? campoSolicitante.value.trim() : "",
        dataSolicitacao: campoDataSolicitacao ? campoDataSolicitacao.value : "",
        tipoAlteracao: "correcao_informacoes",
        registros: registros
    };
}


// ======================================================
// MONTAR SOLICITAÇÃO - ALTERAÇÃO DE PARTICIPANTES
// ======================================================

function obterDadosParticipanteAlteracao(
    bloco,
    indice,
    valorCalculadoCentavos,
    opcoes = {}
) {
    const {
        normalizarNomes = true,
        tipoDespesa: tipoDespesaOpcao = "",
        quantidadeRateio: quantidadeRateioOpcao = null
    } = opcoes;

    const numeroSequencial =
        Number(bloco.dataset.participanteIndice) || (indice + 1);

    const nomeBruto = bloco
        .querySelector('[data-campo-participante="beneficiario"]')
        ?.value || "";

    const nomeBeneficiario = normalizarNomes
        ? normalizarNomeBeneficiario(nomeBruto)
        : nomeBruto.trim();

    const tipoParticipante = bloco
        .querySelector('[data-campo-participante="tipoParticipante"]')
        ?.value.trim() || "";

    const uf = bloco
        .querySelector('[data-campo-participante="uf"]')
        ?.value.trim() || "";

    const tipoDespesa =
        tipoDespesaOpcao ||
        (tipoDespesaParticipantes ? tipoDespesaParticipantes.value.trim() : "");

    const quantidadeRateio = Number.isSafeInteger(quantidadeRateioOpcao)
        ? quantidadeRateioOpcao
        : obterQuantidadeEfetivaParticipante(bloco);

    const participante = {
        numero: numeroSequencial,
        nomeBeneficiario: nomeBeneficiario,
        tipoParticipante: tipoParticipante,
        uf: uf,
        quantidadeRateio: quantidadeRateio,
        valor: valorCalculadoCentavos,
        tipoDespesa: tipoDespesa
    };

    if (tipoParticipante === "beneficiario") {
        const numeroConselho = bloco
            .querySelector('[data-campo-participante="numeroConselho"]')
            ?.value.trim() || "";

        const estadoConselho = bloco
            .querySelector('[data-campo-participante="estadoConselho"]')
            ?.value.trim() || "";

        participante.numeroConselho = numeroConselho;
        participante.estadoConselho = estadoConselho;
        // Segurança futura: o backend deve recalcular conselhoFormatado
        // a partir de numeroConselho e estadoConselho validados.
        participante.conselhoFormatado = formatarConselho(
            numeroConselho,
            estadoConselho
        );
    } else if (tipoParticipante === "empresa") {
        const cnpjBruto = bloco
            .querySelector('[data-campo-participante="cnpj"]')
            ?.value || "";

        participante.cnpj = cnpjBruto
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");
    }
    // Pendência de negócio: colaborador_libbs e convidado_negocio são identificados
    // inicialmente apenas pelo nome completo (sem conselho nem CNPJ). A definição
    // futura de identificador cadastral único (ex.: matrícula/CPF/e-mail) e o
    // tratamento específico no reporte ao Portal da Transparência dependem de regra de negócio.

    return participante;
}

function montarSolicitacaoAlteracaoParticipantes(opcoes = {}) {
    if (!listaParticipantesAlteracao || !valorTotalParticipantes || !tipoDespesaParticipantes) {
        return null;
    }

    const blocos = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    const quantidadeAutomatica = blocos.length;
    const tipoDespesaGeral = tipoDespesaParticipantes.value.trim();

    const valorTotalCentavos = converterValorParaCentavos(
        valorTotalParticipantes.value
    );

    if (
        quantidadeAutomatica <= 0 ||
        !avaliarNovoTipoDespesa(tipoDespesaGeral).valido ||
        valorTotalCentavos === null ||
        !Number.isSafeInteger(valorTotalCentavos) ||
        valorTotalCentavos <= 0
    ) {
        return null;
    }

    const quantidadesRateio = blocos.map((bloco) =>
        obterQuantidadeEfetivaParticipante(bloco)
    );

    if (
        quantidadesRateio.some(
            (quantidade) => !Number.isSafeInteger(quantidade) || quantidade < 1
        )
    ) {
        return null;
    }

    const rateio = calcularRateioParticipantesCentavos(
        valorTotalCentavos,
        quantidadesRateio
    );

    if (!rateio.valido || rateio.valoresCentavos.length !== blocos.length) {
        return null;
    }

    const valoresCartoesConsistentes = blocos.every((bloco, indice) => {
        const campoValor = bloco.querySelector(
            '[data-campo-participante="valor"]'
        );
        if (!campoValor) {
            return true;
        }
        const avaliacaoValor = avaliarValorIndividualRateio(campoValor.value);
        return (
            avaliacaoValor.valido &&
            avaliacaoValor.centavos === rateio.valoresCentavos[indice]
        );
    });

    if (!valoresCartoesConsistentes) {
        return null;
    }

    const participantes = blocos.map((bloco, indice) =>
        obterDadosParticipanteAlteracao(
            bloco,
            indice,
            rateio.valoresCentavos[indice],
            {
                ...opcoes,
                tipoDespesa: tipoDespesaGeral,
                quantidadeRateio: quantidadesRateio[indice]
            }
        )
    );

    const somaValores = participantes.reduce(
        (acumulado, participante) => acumulado + participante.valor,
        0
    );

    const todosCompletos = participantes.every((participante) => {
        const camposBaseCompletos =
            participante.nomeBeneficiario !== "" &&
            participante.uf !== "" &&
            Number.isSafeInteger(participante.quantidadeRateio) &&
            participante.quantidadeRateio >= 1 &&
            Number.isSafeInteger(participante.valor) &&
            participante.valor >= 0 &&
            participante.tipoDespesa !== "";

        if (!camposBaseCompletos) {
            return false;
        }

        if (participante.tipoParticipante === "beneficiario") {
            return (
                Boolean(participante.numeroConselho) &&
                Boolean(participante.estadoConselho) &&
                Boolean(participante.conselhoFormatado) &&
                !("cnpj" in participante)
            );
        }

        if (participante.tipoParticipante === "empresa") {
            return (
                Boolean(participante.cnpj) &&
                !("numeroConselho" in participante) &&
                !("estadoConselho" in participante) &&
                !("conselhoFormatado" in participante)
            );
        }

        if (
            participante.tipoParticipante === "colaborador_libbs" ||
            participante.tipoParticipante === "convidado_negocio"
        ) {
            return (
                !("numeroConselho" in participante) &&
                !("estadoConselho" in participante) &&
                !("conselhoFormatado" in participante) &&
                !("cnpj" in participante)
            );
        }

        return false;
    });

    if (
        !todosCompletos ||
        participantes.length !== quantidadeAutomatica ||
        somaValores !== valorTotalCentavos
    ) {
        return null;
    }

    return {
        solicitante: campoSolicitante ? campoSolicitante.value.trim() : "",
        dataSolicitacao: campoDataSolicitacao ? campoDataSolicitacao.value : "",
        tipoAlteracao: "alteracao_participantes",
        codigoConcur: codigoConcurParticipantes
            ? codigoConcurParticipantes.value.trim()
            : "",
        valorTotal: valorTotalCentavos,
        quantidadeParticipantes: quantidadeAutomatica,
        participantes: participantes,
        justificativa: justificativaParticipantes
            ? justificativaParticipantes.value.trim()
            : ""
    };
}


// ======================================================
// ENVIO
// ======================================================

function tratarEnvioFormulario(event) {

    event.preventDefault();

    if (etapaAtual === 1) {
        avancarParaPreenchimento();
        return;
    }

    if (etapaAtual === 2) {
        avancarParaRevisao();
        return;
    }

    return;
}


// ======================================================
// EVENTOS
// ======================================================

opcoesTipoAlteracao.forEach((opcao) => {
    const labelCartao = opcao.closest("label");

    if (labelCartao) {
        const marcarAtivacaoPonteiro = () => {
            navegacaoTecladoTipoAtiva = false;
        };

        labelCartao.addEventListener("pointerdown", marcarAtivacaoPonteiro);
        labelCartao.addEventListener("mousedown", marcarAtivacaoPonteiro);
        labelCartao.addEventListener("touchstart", marcarAtivacaoPonteiro, {
            passive: true
        });
    }

    opcao.addEventListener("keydown", (event) => {
        if (
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight" ||
            event.key === "ArrowUp" ||
            event.key === "ArrowDown" ||
            event.key === " "
        ) {
            navegacaoTecladoTipoAtiva = true;
        }
    });

    opcao.addEventListener("keyup", (event) => {
        if (
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight" ||
            event.key === "ArrowUp" ||
            event.key === "ArrowDown" ||
            event.key === " "
        ) {
            setTimeout(() => {
                navegacaoTecladoTipoAtiva = false;
            }, 0);
        }
    });

    opcao.addEventListener(
        "change",
        tratarMudancaTipoAlteracao
    );

    opcao.addEventListener("click", () => {
        avancarPorSelecaoCartao(opcao);
    });
});

if (btnAvancarEtapa1) {
    btnAvancarEtapa1.addEventListener(
        "click",
        avancarParaPreenchimento
    );
}

if (btnVoltarIdentificacao) {
    btnVoltarIdentificacao.addEventListener(
        "click",
        voltarParaIdentificacao
    );
}

if (btnRevisarSolicitacao) {
    btnRevisarSolicitacao.addEventListener(
        "click",
        avancarParaRevisao
    );
}

if (btnVoltarPreenchimento) {
    btnVoltarPreenchimento.addEventListener(
        "click",
        voltarParaPreenchimento
    );
}

if (btnConfirmarSolicitacao) {
    btnConfirmarSolicitacao.addEventListener(
        "click",
        confirmarSolicitacao
    );
}

if (btnNovaSolicitacao) {
    btnNovaSolicitacao.addEventListener(
        "click",
        iniciarNovaSolicitacao
    );
}

if (btnFecharConclusao) {
    btnFecharConclusao.addEventListener(
        "click",
        fecharConclusaoPortal
    );
}


btnAdicionar.addEventListener(
    "click",
    adicionarRegistro
);


formSolicitacao.addEventListener(
    "submit",
    tratarEnvioFormulario
);


document.addEventListener(
    "DOMContentLoaded",
    inicializarFormulario
);


// ======================================================
// CAMPOS DINÂMICOS - CORREÇÃO DE INFORMAÇÕES
// ======================================================

function limparApenasErrosContainer(containerCampo, opcoes = {}) {
    if (!containerCampo) {
        return;
    }

    const { fecharPopoverSeAtivo = true } = opcoes;

    const campos = containerCampo.querySelectorAll(
        "input, select, textarea"
    );

    campos.forEach((campo) => {
        const feedback =
            campo.parentElement?.querySelector(".invalid-feedback");

        limparEstadoErroElemento(campo, feedback, {
            removerAriaInvalid: true
        });
    });

    containerCampo.querySelectorAll(
        ".is-invalid"
    ).forEach((elemento) => {
        elemento.classList.remove("is-invalid");
        elemento.removeAttribute("aria-invalid");
        elemento.removeAttribute("aria-describedby");
    });

    containerCampo.querySelectorAll(
        ".invalid-feedback"
    ).forEach((feedback) => {
        feedback.textContent = "";
    });

    const possuiAjudaAberta = Boolean(
        containerCampo.querySelector('[data-ajuda-botao][aria-expanded="true"]')
    );
    resetarBotoesAjudaContainer(containerCampo);
    if (fecharPopoverSeAtivo && possuiAjudaAberta) {
        fecharPopoverAjudaAtivo();
    }
}

function limparCamposDinamicos(containerCampo) {

    const campos = containerCampo.querySelectorAll(
        "input, select, textarea"
    );

    campos.forEach((campo) => {
        if (campo.tagName === "SELECT") {
            campo.selectedIndex = 0;
        } else {
            campo.value = "";
        }

        delete campo.dataset.centavos;

        const feedback =
            campo.parentElement?.querySelector(".invalid-feedback");

        limparEstadoErroElemento(campo, feedback, {
            removerAriaInvalid: true
        });
    });

    containerCampo.querySelectorAll(
        ".is-invalid"
    ).forEach((elemento) => {
        elemento.classList.remove("is-invalid");
        elemento.removeAttribute("aria-invalid");
        elemento.removeAttribute("aria-describedby");
    });

    const feedbacks = containerCampo.querySelectorAll(
        ".invalid-feedback"
    );

    feedbacks.forEach((feedback) => {
        feedback.textContent = "";
    });

    resetarBotoesAjudaContainer(containerCampo);
    fecharPopoverAjudaAtivo();
}

function limparErroGrupoCorrecaoSeValido(card) {
    if (!card || !validarCamposCorrecaoSelecionados(card)) {
        return;
    }

    const grupoCampos = card.querySelector(".grupo-campos-correcao");
    const feedbackCampos = grupoCampos
        ? grupoCampos.parentElement.querySelector(".invalid-feedback")
        : null;
    const checkboxes = card.querySelectorAll(".campo-correcao");
    const idFeedbackCampos = garantirIdFeedbackCampo(grupoCampos, feedbackCampos);

    limparEstadoErroElemento(grupoCampos, feedbackCampos, {
        idFeedback: idFeedbackCampos
    });

    checkboxes.forEach((checkbox) => {
        limparEstadoErroElemento(checkbox, null, {
            limparFeedback: false,
            idFeedback: idFeedbackCampos
        });
    });
}

function sincronizarTipoValidacaoNomeLinha(card) {
    if (!card) {
        return;
    }

    const checkboxBeneficiario = card.querySelector(
        '.campo-correcao[value="beneficiario"]'
    );
    const checkboxTipoParticipante = card.querySelector(
        '.campo-correcao[value="tipoParticipante"]'
    );
    const containerTipoValidacao = card.querySelector(
        "[data-container-tipo-validacao-nome]"
    );
    const selectTipoValidacao = card.querySelector(
        "[data-campo-validacao-tipo-nome]"
    );

    const deveExibir = Boolean(
        checkboxBeneficiario &&
        checkboxBeneficiario.checked &&
        !(checkboxTipoParticipante && checkboxTipoParticipante.checked)
    );

    if (containerTipoValidacao) {
        containerTipoValidacao.classList.toggle("hidden", !deveExibir);
    }

    if (!deveExibir && selectTipoValidacao) {
        if (!checkboxBeneficiario || !checkboxBeneficiario.checked) {
            selectTipoValidacao.selectedIndex = 0;
        }
        const feedback =
            selectTipoValidacao.parentElement?.querySelector(".invalid-feedback");
        limparEstadoErroElemento(selectTipoValidacao, feedback, {
            removerAriaInvalid: true
        });
    }
}

function sincronizarCamposConselhoLinhaCorrecao(card) {
    if (!card) {
        return;
    }

    const containerConselho = card.querySelector(
        '[data-base-id="campoNovoConselho"], [id^="campoNovoConselho"]'
    );

    if (!containerConselho) {
        return;
    }

    const deveExibir = deveExibirConselhoVinculadoLinhaCorrecao(card);
    const estavaOculto = containerConselho.classList.contains("hidden");

    if (deveExibir) {
        containerConselho.classList.remove("hidden");
    } else {
        containerConselho.classList.add("hidden");
        limparApenasErrosContainer(containerConselho, {
            fecharPopoverSeAtivo: !estavaOculto
        });
    }
}

function sincronizarCnpjLinhaCorrecaoPorTipo(card) {
    if (!card) {
        return;
    }

    const checkboxCnpj = card.querySelector(
        '.campo-correcao[value="cnpj"]'
    );
    const containerCnpj = card.querySelector(
        '[data-campo="cnpj"]'
    );

    if (!checkboxCnpj || !containerCnpj) {
        return;
    }

    const cnpjPermitido = cnpjPermitidoLinhaCorrecao(card);
    const tileCnpj = checkboxCnpj.closest(".portal-tile");

    if (!cnpjPermitido) {
        if (!checkboxCnpj.disabled) {
            checkboxCnpj.dataset.preservarMarcacaoPorTipo = checkboxCnpj.checked
                ? "true"
                : "false";
        }

        const estavaOculto = containerCnpj.classList.contains("hidden");
        checkboxCnpj.checked = false;
        checkboxCnpj.disabled = true;
        checkboxCnpj.setAttribute("aria-disabled", "true");
        if (tileCnpj) {
            tileCnpj.setAttribute(
                "title",
                "CNPJ não se aplica a Profissional da área de saúde."
            );
        }

        containerCnpj.classList.add("hidden");
        limparApenasErrosContainer(containerCnpj, {
            fecharPopoverSeAtivo: !estavaOculto
        });
    } else {
        const estavaDesabilitado = checkboxCnpj.disabled;
        checkboxCnpj.disabled = false;
        checkboxCnpj.removeAttribute("aria-disabled");
        if (tileCnpj) {
            tileCnpj.removeAttribute("title");
        }

        if (
            estavaDesabilitado &&
            checkboxCnpj.dataset.preservarMarcacaoPorTipo === "true"
        ) {
            checkboxCnpj.checked = true;
        }
        delete checkboxCnpj.dataset.preservarMarcacaoPorTipo;

        containerCnpj.classList.toggle("hidden", !checkboxCnpj.checked);
    }

    limparErroGrupoCorrecaoSeValido(card);
}

listaCorrecoesInformacoes.addEventListener(
    "change",
    function (event) {

        const checkbox = event.target.closest(".campo-correcao");

        if (!checkbox) {
            return;
        }

        const card = checkbox.closest(".card-ajuste");

        if (!card) {
            return;
        }

        limparErroGrupoCorrecaoSeValido(card);

        const containerCampo = card.querySelector(
            `[data-campo="${checkbox.value}"]`
        );

        if (!containerCampo) {
            return;
        }

        if (checkbox.checked) {
            containerCampo.classList.remove("hidden");
        } else {
            containerCampo.classList.add("hidden");
            limparCamposDinamicos(containerCampo);
            if (checkbox.value === "cnpj") {
                delete checkbox.dataset.preservarMarcacaoPorTipo;
            }
            if (checkbox.value === "beneficiario") {
                const containerConselho = card.querySelector(
                    '[data-base-id="campoNovoConselho"], [id^="campoNovoConselho"]'
                );
                if (containerConselho) {
                    containerConselho.classList.add("hidden");
                    limparCamposDinamicos(containerConselho);
                }
            }
        }

        sincronizarTipoValidacaoNomeLinha(card);
        sincronizarCamposConselhoLinhaCorrecao(card);
        sincronizarCnpjLinhaCorrecaoPorTipo(card);

        if (
            checkbox.value === "tipoParticipante" ||
            checkbox.value === "beneficiario"
        ) {
            atualizarValidacaoNomeLinhaCorrecaoPorTipo(card);
        }

    }
);

// ======================================================
// MÁSCARA - NOVO CNPJ (NUMÉRICO E ALFANUMÉRICO)
// ======================================================

function formatarMascaraCnpj(valor) {
    const limpo = (valor || "")
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, "");

    const raiz = limpo.slice(0, 12);
    const dv = limpo.slice(12).replace(/\D/g, "").slice(0, 2);
    const base = raiz + dv;

    let formatado = base.slice(0, 2);

    if (base.length > 2) {
        formatado += "." + base.slice(2, 5);
    }

    if (base.length > 5) {
        formatado += "." + base.slice(5, 8);
    }

    if (base.length > 8) {
        formatado += "/" + base.slice(8, 12);
    }

    if (base.length > 12) {
        formatado += "-" + base.slice(12, 14);
    }

    return formatado;
}

listaCorrecoesInformacoes.addEventListener(
    "input",
    function (event) {

        const campoCnpj = event.target.closest(
            '[data-base-id="novoCnpj"], [id^="novoCnpj"]'
        );

        if (!campoCnpj) {
            return;
        }

        campoCnpj.value = formatarMascaraCnpj(campoCnpj.value);

    }
);

// ======================================================
// MÁSCARA MONETÁRIA - NOVO VALOR (BRL)
// ======================================================

function formatarMascaraValor(valor) {
    const digitos = (valor || "").replace(/\D/g, "");

    if (digitos === "" || (/^0+$/.test(digitos) && digitos.length === 2)) {
        return "";
    }

    const semZeros = digitos.replace(/^0+/, "") || "0";
    const textoCentavos = semZeros.padStart(3, "0");
    const parteInteira = textoCentavos.slice(0, -2);
    const parteDecimal = textoCentavos.slice(-2);

    const parteInteiraFormatada = parteInteira.replace(
        /\B(?=(\d{3})+(?!\d))/g,
        "."
    );

    return `R$ ${parteInteiraFormatada},${parteDecimal}`;
}

listaCorrecoesInformacoes.addEventListener(
    "input",
    function (event) {

        const campoValor = event.target.closest(
            '[data-base-id="novoValorCorrecao"], [id^="novoValorCorrecao"]'
        );

        if (!campoValor) {
            return;
        }

        const valorFormatado = formatarMascaraValor(campoValor.value);
        campoValor.value = valorFormatado;

        if (valorFormatado === "") {
            delete campoValor.dataset.centavos;
        } else {
            const centavos = converterValorParaCentavos(valorFormatado);
            campoValor.dataset.centavos = centavos !== null ? String(centavos) : "";
        }

    }
);

function obterChaveBaseCampoCorrecao(campo) {
    if (!campo) {
        return "";
    }

    return (campo.dataset.baseId || campo.id || "").replace(/-\d+$/, "");
}

function avaliarCampoIndividualCorrecao(campo) {
    const chave = obterChaveBaseCampoCorrecao(campo);
    const valor = campo ? campo.value : "";

    if (chave === "codigoLinha") {
        if (!validarCodigoConcur(valor)) {
            return {
                valido: false,
                mensagem: "O Código CONCUR é obrigatório."
            };
        }

        if (!validarFormatoCodigoConcur(valor)) {
            return {
                valido: false,
                mensagem: "Código CONCUR inválido. Utilize o formato KNK7YI-1.1."
            };
        }

        return { valido: true, mensagem: "" };
    }

    if (chave === "justificativaCorrecao") {
        if (!validarJustificativa(valor)) {
            return {
                valido: false,
                mensagem: "Informe a justificativa da correção."
            };
        }

        return { valido: true, mensagem: "" };
    }

    if (chave === "tipoParticipanteValidacaoNome") {
        return avaliarNovoTipoParticipante(
            valor,
            "Selecione o tipo de participante para validar o nome."
        );
    }

    if (chave === "novoBeneficiario") {
        const card = campo ? campo.closest(".card-ajuste") : null;
        const contextoTipo = obterTipoParticipanteLinhaCorrecao(card);

        if (valor.trim() === "") {
            return {
                valido: false,
                mensagem: "Informe o novo nome do beneficiário."
            };
        }

        if (
            contextoTipo.tipo === "beneficiario" ||
            contextoTipo.tipo === "empresa"
        ) {
            return avaliarNomeBeneficiarioPorTipo(valor, contextoTipo.tipo);
        }

        if (
            /[\u0000-\u001F\u007F-\u009F]/.test(valor) ||
            /[\p{Extended_Pictographic}\uFE0F]/u.test(valor)
        ) {
            return avaliarNomeBeneficiarioPorTipo(valor, "empresa");
        }

        return { valido: true, mensagem: "" };
    }

    if (chave === "novoConselhoClasse") {
        return validarConselhoClasse(valor);
    }

    if (chave === "novoNumeroConselho") {
        return validarNumeroConselho(valor);
    }

    if (chave === "novoEstadoConselho") {
        if (valor.trim() === "" || !validarEstado(valor)) {
            return {
                valido: false,
                mensagem: "Selecione a nova UF do conselho."
            };
        }

        return { valido: true, mensagem: "" };
    }

    if (chave === "novoCnpj") {
        return avaliarCnpj(valor);
    }

    if (chave === "novaUf") {
        return avaliarNovaUf(valor);
    }

    if (chave === "novoValorCorrecao") {
        return avaliarNovoValor(valor);
    }

    if (chave === "novoTipoDespesa") {
        return avaliarNovoTipoDespesa(valor);
    }

    if (chave === "novoTipoParticipante") {
        return avaliarNovoTipoParticipante(valor);
    }

    return null;
}

function aplicarFiltroNomeProfissionalNoCampo(campo) {
    if (!campo) {
        return;
    }

    const valorAnterior = campo.value;
    const valorFiltrado = sanitizarNomeProfissionalSaude(valorAnterior);

    if (valorFiltrado === valorAnterior) {
        return;
    }

    const posicaoCursor = typeof campo.selectionStart === "number"
        ? campo.selectionStart
        : valorAnterior.length;
    const prefixoFiltrado = sanitizarNomeProfissionalSaude(
        valorAnterior.slice(0, posicaoCursor)
    );

    campo.value = valorFiltrado;

    if (
        document.activeElement === campo &&
        typeof campo.setSelectionRange === "function"
    ) {
        const novaPosicao = prefixoFiltrado.length;
        campo.setSelectionRange(novaPosicao, novaPosicao);
    }
}

function processarEntradaNomeCorrecao(campo) {
    if (!campo) {
        return;
    }

    const card = campo.closest(".card-ajuste");
    const contextoTipo = obterTipoParticipanteLinhaCorrecao(card);

    if (contextoTipo.tipo === "beneficiario") {
        aplicarFiltroNomeProfissionalNoCampo(campo);
    }

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");
    const valorAtual = campo.value;

    if (valorAtual.trim() === "") {
        if (campo.classList.contains("is-invalid")) {
            aplicarEstadoErroElemento(
                campo,
                feedback,
                "Informe o novo nome do beneficiário."
            );
        }
        return;
    }

    if (
        contextoTipo.tipo === "beneficiario" ||
        contextoTipo.tipo === "empresa"
    ) {
        const resultado = avaliarNomeBeneficiarioPorTipo(
            valorAtual,
            contextoTipo.tipo
        );

        if (!resultado.valido) {
            aplicarEstadoErroElemento(campo, feedback, resultado.mensagem);
        } else {
            limparEstadoErroElemento(campo, feedback);
        }
        return;
    }

    const resultadoBase = avaliarNomeBeneficiarioPorTipo(valorAtual, "empresa");
    if (
        !resultadoBase.valido &&
        (
            /[\u0000-\u001F\u007F-\u009F]/.test(valorAtual) ||
            /[\p{Extended_Pictographic}\uFE0F]/u.test(valorAtual)
        )
    ) {
        aplicarEstadoErroElemento(campo, feedback, resultadoBase.mensagem);
    } else if (campo.classList.contains("is-invalid")) {
        limparEstadoErroElemento(campo, feedback);
    }
}

function atualizarValidacaoNomeLinhaCorrecaoPorTipo(card) {
    if (!card) {
        return;
    }

    const checkboxBeneficiario = card.querySelector(
        '.campo-correcao[value="beneficiario"]'
    );
    const campoNovoBeneficiario = card.querySelector(
        '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
    );

    if (
        !checkboxBeneficiario ||
        !checkboxBeneficiario.checked ||
        !campoNovoBeneficiario
    ) {
        return;
    }

    const feedback =
        campoNovoBeneficiario.parentElement?.querySelector(".invalid-feedback");
    const contextoTipo = obterTipoParticipanteLinhaCorrecao(card);
    const valorAtual = campoNovoBeneficiario.value;

    if (valorAtual.trim() === "") {
        if (campoNovoBeneficiario.classList.contains("is-invalid")) {
            aplicarEstadoErroElemento(
                campoNovoBeneficiario,
                feedback,
                "Informe o novo nome do beneficiário."
            );
        }
        return;
    }

    if (
        contextoTipo.tipo === "beneficiario" ||
        contextoTipo.tipo === "empresa"
    ) {
        const resultado = avaliarNomeBeneficiarioPorTipo(
            valorAtual,
            contextoTipo.tipo
        );

        if (!resultado.valido) {
            aplicarEstadoErroElemento(
                campoNovoBeneficiario,
                feedback,
                resultado.mensagem
            );
        } else {
            limparEstadoErroElemento(campoNovoBeneficiario, feedback);
        }
        return;
    }

    if (campoNovoBeneficiario.classList.contains("is-invalid")) {
        const resultadoBase = avaliarNomeBeneficiarioPorTipo(valorAtual, "empresa");
        if (
            !resultadoBase.valido &&
            (
                /[\u0000-\u001F\u007F-\u009F]/.test(valorAtual) ||
                /[\p{Extended_Pictographic}\uFE0F]/u.test(valorAtual)
            )
        ) {
            aplicarEstadoErroElemento(
                campoNovoBeneficiario,
                feedback,
                resultadoBase.mensagem
            );
        } else {
            limparEstadoErroElemento(campoNovoBeneficiario, feedback);
        }
    }
}

function limparErroCampoCorrecaoSeValido(campo) {
    if (!campo || !campo.classList.contains("is-invalid")) {
        return;
    }

    const resultado = avaliarCampoIndividualCorrecao(campo);

    if (!resultado) {
        return;
    }

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");

    if (resultado.valido) {
        limparEstadoErroElemento(campo, feedback);
    } else {
        aplicarEstadoErroElemento(campo, feedback, resultado.mensagem);
    }
}

listaCorrecoesInformacoes.addEventListener(
    "compositionstart",
    function (event) {
        const campoNome = event.target.closest(
            '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
        );
        if (campoNome) {
            campoNome.dataset.emComposicao = "true";
        }
    }
);

listaCorrecoesInformacoes.addEventListener(
    "compositionend",
    function (event) {
        const campoNome = event.target.closest(
            '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
        );
        if (!campoNome) {
            return;
        }
        delete campoNome.dataset.emComposicao;
        processarEntradaNomeCorrecao(campoNome);
    }
);

listaCorrecoesInformacoes.addEventListener(
    "input",
    function (event) {
        const campo = event.target.closest("input, select, textarea");

        if (!campo || campo.classList.contains("campo-correcao")) {
            return;
        }

        const chave = obterChaveBaseCampoCorrecao(campo);
        if (chave === "novoBeneficiario") {
            if (event.isComposing || campo.dataset.emComposicao === "true") {
                return;
            }
            processarEntradaNomeCorrecao(campo);
            return;
        }

        limparErroCampoCorrecaoSeValido(campo);
    }
);

listaCorrecoesInformacoes.addEventListener(
    "change",
    function (event) {
        const campo = event.target.closest("input, select, textarea");

        if (!campo || campo.classList.contains("campo-correcao")) {
            return;
        }

        const chave = obterChaveBaseCampoCorrecao(campo);
        limparErroCampoCorrecaoSeValido(campo);

        if (
            chave === "novoTipoParticipante" ||
            chave === "tipoParticipanteValidacaoNome"
        ) {
            const card = campo.closest(".card-ajuste");
            sincronizarCamposConselhoLinhaCorrecao(card);
            sincronizarCnpjLinhaCorrecaoPorTipo(card);
            atualizarValidacaoNomeLinhaCorrecaoPorTipo(card);
        }
    }
);

// ======================================================
// ALTERAÇÃO DE PARTICIPANTES
// ======================================================

let quantidadeParticipantesAtual = 0;
let confirmacaoDescartePendente = null;
let elementoFocoAnteriorModal = null;

function definirErroCampoParticipantes(campo, mensagem) {
    if (!campo) {
        return;
    }

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");

    aplicarEstadoErroElemento(campo, feedback, mensagem);
}

function atualizarEstadoErroBlocoParticipante(bloco) {
    if (!bloco) {
        return;
    }

    const camposInvalidos = bloco.querySelectorAll(
        "input.is-invalid, select.is-invalid, textarea.is-invalid"
    );

    const possuiErros = camposInvalidos.length > 0;
    bloco.classList.toggle("is-invalid", possuiErros);

    const badgeErroBloco = bloco.querySelector("[data-participante-erro]");
    if (badgeErroBloco && !possuiErros) {
        badgeErroBloco.textContent = "";
        badgeErroBloco.classList.add("hidden");
    }
}

function limparErroCampoParticipantes(campo) {
    if (!campo) {
        return;
    }

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");

    limparEstadoErroElemento(campo, feedback);

    atualizarEstadoErroBlocoParticipante(
        campo.closest("[data-participante-bloco]")
    );
}

function blocoParticipanteTemDados(bloco) {
    const campos = bloco.querySelectorAll("input, select, textarea");

    return Array.from(campos).some((campo) => {
        if (
            campo.readOnly ||
            campo.dataset.campoParticipante === "valor" ||
            campo.closest(".hidden")
        ) {
            return false;
        }

        const valor = campo.value.trim();

        if (campo.dataset.campoParticipante === "quantidadeRateio") {
            return valor !== "" && valor !== "1";
        }

        return valor !== "";
    });
}

function formatarCentavosParaBrl(centavos) {
    if (!Number.isSafeInteger(centavos) || centavos < 0) {
        return "";
    }

    if (centavos === 0) {
        return "R$ 0,00";
    }

    return formatarMascaraValor(String(centavos));
}

function limparValoresCalculadosParticipantes(blocos) {
    blocos.forEach((bloco) => {
        const campoValor = bloco.querySelector(
            '[data-campo-participante="valor"]'
        );

        if (campoValor) {
            campoValor.value = "";
            delete campoValor.dataset.centavos;
        }
    });
}

function recalcularRateioParticipantes() {
    if (!listaParticipantesAlteracao) {
        return;
    }

    const blocos = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    if (!valorTotalParticipantes) {
        limparValoresCalculadosParticipantes(blocos);
        return;
    }

    const resultadoValorTotal = avaliarNovoValor(
        valorTotalParticipantes.value,
        "Informe o valor total do lançamento.",
        "O valor total do lançamento deve ser maior que zero."
    );

    if (!resultadoValorTotal.valido) {
        limparValoresCalculadosParticipantes(blocos);
        limparErroCampoParticipantes(valorTotalParticipantes);
        return;
    }

    if (blocos.length === 0) {
        limparErroCampoParticipantes(valorTotalParticipantes);
        return;
    }

    const quantidades = blocos.map((bloco) =>
        obterQuantidadeEfetivaParticipante(bloco)
    );

    if (
        quantidades.some(
            (quantidade) => !Number.isSafeInteger(quantidade) || quantidade < 1
        )
    ) {
        limparValoresCalculadosParticipantes(blocos);
        limparErroCampoParticipantes(valorTotalParticipantes);
        return;
    }

    const resultadoRateio = calcularRateioParticipantesCentavos(
        resultadoValorTotal.centavos,
        quantidades
    );

    if (!resultadoRateio.valido) {
        limparValoresCalculadosParticipantes(blocos);
        definirErroCampoParticipantes(
            valorTotalParticipantes,
            resultadoRateio.mensagem
        );
        return;
    }

    limparErroCampoParticipantes(valorTotalParticipantes);

    blocos.forEach((bloco, indice) => {
        const campoValor = bloco.querySelector(
            '[data-campo-participante="valor"]'
        );

        if (!campoValor) {
            return;
        }

        const centavos = resultadoRateio.valoresCentavos[indice];
        campoValor.value = formatarCentavosParaBrl(centavos);
        campoValor.dataset.centavos = String(centavos);
        limparErroCampoParticipantes(campoValor);
    });
}

function atualizarIdentificadoresBlocoParticipante(bloco, indice) {
    if (!bloco) {
        return;
    }

    bloco.dataset.participanteIndice = String(indice);

    const badgeNumero = bloco.querySelector(
        "[data-participante-numero]"
    );
    if (badgeNumero) {
        badgeNumero.textContent = String(indice);
    }

    const titulo = bloco.querySelector(
        "[data-participante-titulo]"
    );
    if (titulo) {
        titulo.textContent = `Participante ${indice}`;
    }

    const badgeErro = bloco.querySelector(
        "[data-participante-erro]"
    );
    if (badgeErro && !badgeErro.classList.contains("hidden") && badgeErro.textContent.trim() !== "") {
        badgeErro.textContent = `Participante ${indice} com erro de preenchimento`;
    }

    const btnRemover = bloco.querySelector(
        "[data-remover-participante]"
    );
    if (btnRemover) {
        btnRemover.setAttribute("aria-label", `Remover Participante ${indice}`);
    }

    const labels = bloco.querySelectorAll("[data-label-para]");
    labels.forEach((label) => {
        const chave = label.dataset.labelPara;
        if (chave) {
            label.setAttribute(
                "for",
                `participante-${indice}-${chave}`
            );
        }
    });

    const campos = bloco.querySelectorAll("[data-campo-participante]");
    campos.forEach((campo) => {
        const chave = campo.dataset.campoParticipante;
        if (chave) {
            campo.id = `participante-${indice}-${chave}`;
        }
    });

    const feedbacks = bloco.querySelectorAll("[data-feedback-para]");
    feedbacks.forEach((feedback) => {
        const chave = feedback.dataset.feedbackPara;
        if (chave) {
            feedback.id = `erro-participante-${indice}-${chave}`;
        }
        if (
            chave === "quantidadeRateio" &&
            feedback.textContent.includes("Participante ")
        ) {
            feedback.textContent = feedback.textContent.replace(
                /Participante \d+/,
                `Participante ${indice}`
            );
        }
    });

    const ajudas = bloco.querySelectorAll("[data-ajuda-para]");
    ajudas.forEach((ajuda) => {
        const chave = ajuda.dataset.ajudaPara;
        if (chave) {
            ajuda.id = `ajuda-participante-${indice}-${chave}`;
        }
    });

    const botoesAjuda = bloco.querySelectorAll("[data-ajuda-botao-para]");
    botoesAjuda.forEach((botao) => {
        const chave = botao.dataset.ajudaBotaoPara;
        if (chave) {
            botao.id = `btnAjuda-participante-${indice}-${chave}`;
        }
    });

    const elementosDescribedBy = bloco.querySelectorAll("[aria-describedby]");
    elementosDescribedBy.forEach((elemento) => {
        const tokensAtualizados = (elemento.getAttribute("aria-describedby") || "")
            .split(/\s+/)
            .map((token) => token.trim())
            .filter(Boolean)
            .map((token) =>
                token.replace(
                    /^(erro|ajuda)-participante-\d+-(.+)$/,
                    `$1-participante-${indice}-$2`
                )
            );

        if (tokensAtualizados.length > 0) {
            elemento.setAttribute("aria-describedby", tokensAtualizados.join(" "));
        }
    });
}

function criarBlocoParticipante(indice) {
    if (!templateParticipanteAlteracao) {
        return null;
    }

    const fragmento =
        templateParticipanteAlteracao.content.cloneNode(true);

    const bloco = fragmento.querySelector(
        "[data-participante-bloco]"
    );

    if (!bloco) {
        return null;
    }

    atualizarIdentificadoresBlocoParticipante(bloco, indice);

    const botoesAjuda = bloco.querySelectorAll("[data-ajuda-botao-para]");
    botoesAjuda.forEach((botao) => {
        botao.setAttribute("aria-expanded", "false");
    });

    const campoBeneficiario = bloco.querySelector(
        '[data-campo-participante="beneficiario"]'
    );
    const ajudaBeneficiario = bloco.querySelector(
        '[data-ajuda-para="beneficiario"]'
    );

    if (campoBeneficiario) {
        campoBeneficiario.disabled = true;
        if (ajudaBeneficiario && ajudaBeneficiario.id) {
            sincronizarAriaDescribedBy(
                campoBeneficiario,
                ajudaBeneficiario.id,
                true
            );
        }
    }

    atualizarQuantidadeCondicionalParticipante(bloco);

    return bloco;
}

function renumerarParticipantesAlteracao() {
    if (!listaParticipantesAlteracao) {
        return;
    }

    const blocos = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    const total = blocos.length;
    quantidadeParticipantesAtual = total;

    blocos.forEach((bloco, indice) => {
        atualizarIdentificadoresBlocoParticipante(bloco, indice + 1);

        const btnRemover = bloco.querySelector("[data-remover-participante]");
        if (btnRemover) {
            const impedirRemocao = total <= 1;
            btnRemover.disabled = impedirRemocao;
            btnRemover.setAttribute("aria-disabled", impedirRemocao ? "true" : "false");
            if (impedirRemocao) {
                btnRemover.setAttribute("title", "É necessário manter pelo menos 1 participante.");
            } else {
                btnRemover.removeAttribute("title");
            }
        }
    });

    if (contadorParticipantesAlteracao) {
        contadorParticipantesAlteracao.textContent =
            total === 1 ? "1 participante" : `${total} participantes`;
    }
}

function sincronizarVisibilidadeSecaoParticipantes() {
    if (!secaoParticipantesAlteracao) {
        return false;
    }

    const tipoDespesa = tipoDespesaParticipantes
        ? tipoDespesaParticipantes.value.trim()
        : "";
    const exibir =
        typeof avaliarNovoTipoDespesa === "function"
            ? avaliarNovoTipoDespesa(tipoDespesa).valido
            : tipoDespesa !== "";
    const estavaOculta =
        secaoParticipantesAlteracao.classList.contains("hidden");

    secaoParticipantesAlteracao.classList.toggle("hidden", !exibir);
    secaoParticipantesAlteracao.setAttribute(
        "aria-hidden",
        exibir ? "false" : "true"
    );

    if (!exibir) {
        limparApenasErrosContainer(secaoParticipantesAlteracao, {
            fecharPopoverSeAtivo: !estavaOculta
        });
    } else if (estavaOculta) {
        limparApenasErrosContainer(secaoParticipantesAlteracao, {
            fecharPopoverSeAtivo: false
        });
    }

    return exibir;
}

function inicializarParticipantesAlteracao() {
    if (!listaParticipantesAlteracao) {
        return;
    }

    listaParticipantesAlteracao.replaceChildren();
    listaParticipantesAlteracao.classList.remove("hidden");

    const primeiroBloco = criarBlocoParticipante(1);
    if (primeiroBloco) {
        listaParticipantesAlteracao.appendChild(primeiroBloco);
    }

    renumerarParticipantesAlteracao();
    recalcularRateioParticipantes();
    sincronizarVisibilidadeSecaoParticipantes();
}

function adicionarParticipanteAlteracao() {
    if (!listaParticipantesAlteracao) {
        return null;
    }

    const blocosAtuais = listaParticipantesAlteracao.querySelectorAll(
        "[data-participante-bloco]"
    );
    const proximoIndice = blocosAtuais.length + 1;
    const novoBloco = criarBlocoParticipante(proximoIndice);

    if (!novoBloco) {
        return null;
    }

    listaParticipantesAlteracao.appendChild(novoBloco);
    listaParticipantesAlteracao.classList.remove("hidden");
    renumerarParticipantesAlteracao();
    recalcularRateioParticipantes();

    return novoBloco;
}

function removerBlocoParticipanteConfirmado(bloco) {
    if (!listaParticipantesAlteracao || !bloco) {
        return false;
    }

    const blocosAtuais = listaParticipantesAlteracao.querySelectorAll(
        "[data-participante-bloco]"
    );

    if (blocosAtuais.length <= 1) {
        return false;
    }

    fecharPopoverAjudaAtivo();
    bloco.remove();
    renumerarParticipantesAlteracao();
    recalcularRateioParticipantes();
    return true;
}

function obterElementosFocaveisModalDescarte() {
    if (!modalConfirmarDescarteParticipantes) {
        return [];
    }

    const seletores = [
        "button:not([disabled])",
        "[href]",
        "input:not([disabled])",
        "select:not([disabled])",
        "textarea:not([disabled])",
        '[tabindex]:not([tabindex="-1"])'
    ].join(", ");

    return Array.from(
        modalConfirmarDescarteParticipantes.querySelectorAll(seletores)
    ).filter((elemento) => !elemento.closest(".hidden"));
}

function abrirModalDescarteParticipantes(bloco, elementoAcionador) {
    fecharPopoverAjudaAtivo();

    if (!modalConfirmarDescarteParticipantes) {
        removerBlocoParticipanteConfirmado(bloco);
        return;
    }

    const elementoAtivo = elementoAcionador || document.activeElement;

    if (!confirmacaoDescartePendente) {
        elementoFocoAnteriorModal =
            elementoAtivo instanceof HTMLElement &&
            elementoAtivo !== document.body &&
            elementoAtivo !== document.documentElement &&
            !modalConfirmarDescarteParticipantes.contains(elementoAtivo)
                ? elementoAtivo
                : null;
    }

    confirmacaoDescartePendente = {
        bloco: bloco
    };

    if (mensagemModalDescarteParticipantes) {
        const numeroParticipante =
            Number(bloco?.dataset?.participanteIndice) || 1;

        mensagemModalDescarteParticipantes.textContent =
            `Existem dados preenchidos que serão perdidos ao remover o Participante ${numeroParticipante}. Deseja descartar este participante?`;
    }

    modalConfirmarDescarteParticipantes.classList.remove("hidden");

    const focaveis = obterElementosFocaveisModalDescarte();

    if (btnCancelarDescarteParticipantes) {
        btnCancelarDescarteParticipantes.focus();
    } else if (focaveis.length > 0) {
        focaveis[0].focus();
    }
}

function fecharModalDescarteParticipantes(confirmado) {
    if (!modalConfirmarDescarteParticipantes) {
        confirmacaoDescartePendente = null;
        elementoFocoAnteriorModal = null;
        return;
    }

    const pendencia = confirmacaoDescartePendente;
    const elementoRetorno = elementoFocoAnteriorModal;
    confirmacaoDescartePendente = null;
    elementoFocoAnteriorModal = null;

    modalConfirmarDescarteParticipantes.classList.add("hidden");

    if (confirmado && pendencia && pendencia.bloco) {
        removerBlocoParticipanteConfirmado(pendencia.bloco);
    }

    if (
        elementoRetorno &&
        document.contains(elementoRetorno) &&
        !elementoRetorno.disabled &&
        !elementoRetorno.closest(".hidden")
    ) {
        elementoRetorno.focus();
    } else if (btnAdicionarParticipante) {
        btnAdicionarParticipante.focus();
    }
}

function solicitarRemocaoParticipante(bloco, elementoAcionador) {
    if (!listaParticipantesAlteracao || !bloco) {
        return false;
    }

    const blocosAtuais = listaParticipantesAlteracao.querySelectorAll(
        "[data-participante-bloco]"
    );

    if (blocosAtuais.length <= 1) {
        return false;
    }

    if (blocoParticipanteTemDados(bloco)) {
        abrirModalDescarteParticipantes(bloco, elementoAcionador);
        return false;
    }

    return removerBlocoParticipanteConfirmado(bloco);
}

function processarEntradaNomeParticipante(campo) {
    if (!campo) {
        return;
    }

    const bloco = campo.closest("[data-participante-bloco]");
    const selectTipo = bloco
        ? bloco.querySelector('[data-campo-participante="tipoParticipante"]')
        : null;
    const tipoParticipante = selectTipo ? selectTipo.value.trim() : "";

    if (
        tipoParticipante === "beneficiario" ||
        tipoParticipante === "colaborador_libbs" ||
        tipoParticipante === "convidado_negocio"
    ) {
        aplicarFiltroNomeProfissionalNoCampo(campo);
    }

    const valorAtual = campo.value;

    if (valorAtual.trim() === "") {
        if (campo.classList.contains("is-invalid")) {
            definirErroCampoParticipantes(
                campo,
                "Informe o nome do beneficiário."
            );
        }
        return;
    }

    if (TIPOS_PARTICIPANTE_ALTERACAO.includes(tipoParticipante)) {
        const resultado = avaliarNomeBeneficiarioPorTipo(
            valorAtual,
            tipoParticipante
        );

        if (!resultado.valido) {
            definirErroCampoParticipantes(campo, resultado.mensagem);
        } else {
            limparErroCampoParticipantes(campo);
        }
        return;
    }

    const resultadoBase = avaliarNomeBeneficiarioPorTipo(valorAtual, "empresa");
    if (
        !resultadoBase.valido &&
        (
            /[\u0000-\u001F\u007F-\u009F]/.test(valorAtual) ||
            /[\p{Extended_Pictographic}\uFE0F]/u.test(valorAtual)
        )
    ) {
        definirErroCampoParticipantes(campo, resultadoBase.mensagem);
    } else if (campo.classList.contains("is-invalid")) {
        limparErroCampoParticipantes(campo);
    }
}

function revalidarNomeParticipanteAoTrocarTipo(bloco, tipo) {
    if (!bloco) {
        return;
    }

    const campoBeneficiario = bloco.querySelector(
        '[data-campo-participante="beneficiario"]'
    );

    if (!campoBeneficiario) {
        return;
    }

    const valorAtual = campoBeneficiario.value;

    if (valorAtual.trim() === "") {
        if (campoBeneficiario.classList.contains("is-invalid")) {
            definirErroCampoParticipantes(
                campoBeneficiario,
                "Informe o nome do beneficiário."
            );
        }
        return;
    }

    if (TIPOS_PARTICIPANTE_ALTERACAO.includes(tipo)) {
        const resultado = avaliarNomeBeneficiarioPorTipo(valorAtual, tipo);

        if (!resultado.valido) {
            definirErroCampoParticipantes(
                campoBeneficiario,
                resultado.mensagem
            );
        } else {
            limparErroCampoParticipantes(campoBeneficiario);
        }
        return;
    }

    if (campoBeneficiario.classList.contains("is-invalid")) {
        const resultadoBase = avaliarNomeBeneficiarioPorTipo(valorAtual, "empresa");
        if (
            !resultadoBase.valido &&
            (
                /[\u0000-\u001F\u007F-\u009F]/.test(valorAtual) ||
                /[\p{Extended_Pictographic}\uFE0F]/u.test(valorAtual)
            )
        ) {
            definirErroCampoParticipantes(
                campoBeneficiario,
                resultadoBase.mensagem
            );
        } else {
            limparErroCampoParticipantes(campoBeneficiario);
        }
    }
}

function obterQuantidadeEfetivaParticipante(bloco) {
    if (!bloco) {
        return 1;
    }

    const tipoDespesaGeral = tipoDespesaParticipantes
        ? tipoDespesaParticipantes.value.trim()
        : "";
    const selectTipo = bloco.querySelector(
        '[data-campo-participante="tipoParticipante"]'
    );
    const tipoParticipante = selectTipo ? selectTipo.value.trim() : "";
    const config = obterConfiguracaoQuantidadeParticipante(
        tipoDespesaGeral,
        tipoParticipante
    );

    if (!config.editavel) {
        return config.quantidadeFixa || 1;
    }

    const campoQuantidade = bloco.querySelector(
        '[data-campo-participante="quantidadeRateio"]'
    );
    const resultado = avaliarQuantidadeRateioParticipante(
        campoQuantidade ? campoQuantidade.value : ""
    );

    return resultado.valido ? resultado.valor : null;
}

function atualizarQuantidadeCondicionalParticipante(bloco) {
    if (!bloco) {
        return;
    }

    const grupoQuantidade = bloco.querySelector("[data-grupo-quantidade-rateio]");
    const campoQuantidade = bloco.querySelector(
        '[data-campo-participante="quantidadeRateio"]'
    );
    const rotuloQuantidade = bloco.querySelector("[data-rotulo-quantidade-rateio]");
    const btnAjudaQuantidade = bloco.querySelector(
        '[data-ajuda-botao-para="quantidadeRateio"]'
    );
    const selectTipo = bloco.querySelector(
        '[data-campo-participante="tipoParticipante"]'
    );

    const tipoDespesaGeral = tipoDespesaParticipantes
        ? tipoDespesaParticipantes.value.trim()
        : "";
    const tipoParticipante = selectTipo ? selectTipo.value.trim() : "";

    const config = obterConfiguracaoQuantidadeParticipante(
        tipoDespesaGeral,
        tipoParticipante
    );

    const contextoAnterior = bloco.dataset.contextoQuantidade || "";
    const ultimoContextoEditavel =
        bloco.dataset.ultimoContextoEditavelQuantidade || "";

    if (!config.editavel) {
        if (grupoQuantidade) {
            const estavaOculto = grupoQuantidade.classList.contains("hidden");
            grupoQuantidade.classList.add("hidden");
            limparApenasErrosContainer(grupoQuantidade, {
                fecharPopoverSeAtivo: !estavaOculto
            });
        }

        bloco.dataset.contextoQuantidade = "fixo";
        bloco.dataset.quantidadeRateio = "1";
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (rotuloQuantidade) {
        rotuloQuantidade.textContent = config.rotulo;
    }

    if (btnAjudaQuantidade) {
        btnAjudaQuantidade.setAttribute(
            "aria-label",
            `Ajuda rápida: ${config.rotulo}`
        );
    }

    if (campoQuantidade) {
        const contextoIncompativel =
            ultimoContextoEditavel !== "" &&
            ultimoContextoEditavel !== config.contexto;
        const resultadoAtual = avaliarQuantidadeRateioParticipante(
            campoQuantidade.value
        );
        const retornandoDeFixoComInvalido =
            contextoAnterior !== config.contexto && !resultadoAtual.valido;

        if (contextoIncompativel || retornandoDeFixoComInvalido) {
            campoQuantidade.value = "1";
            limparErroCampoParticipantes(campoQuantidade);
        } else if (contextoIncompativel === false && contextoAnterior !== config.contexto) {
            limparErroCampoParticipantes(campoQuantidade);
        }

        const resultadoFinal = avaliarQuantidadeRateioParticipante(
            campoQuantidade.value
        );
        bloco.dataset.quantidadeRateio = resultadoFinal.valido
            ? String(resultadoFinal.valor)
            : "";
        campoQuantidade.dataset.quantidadeRateio = bloco.dataset.quantidadeRateio;
    }

    if (grupoQuantidade) {
        grupoQuantidade.classList.remove("hidden");
    }

    bloco.dataset.contextoQuantidade = config.contexto;
    bloco.dataset.ultimoContextoEditavelQuantidade = config.contexto;
    atualizarEstadoErroBlocoParticipante(bloco);
}

function atualizarQuantidadeCondicionalTodosParticipantes() {
    if (!listaParticipantesAlteracao) {
        return;
    }

    const blocos = listaParticipantesAlteracao.querySelectorAll(
        "[data-participante-bloco]"
    );
    blocos.forEach((bloco) => {
        atualizarQuantidadeCondicionalParticipante(bloco);
    });
}

function processarEntradaQuantidadeParticipante(campo) {
    if (!campo) {
        return;
    }

    const bloco = campo.closest("[data-participante-bloco]");
    if (campo.closest("[data-grupo-quantidade-rateio].hidden")) {
        if (bloco) {
            bloco.dataset.quantidadeRateio = "1";
        }
        return;
    }

    const numeroParticipante = Number(bloco?.dataset?.participanteIndice) || 1;
    const resultado = avaliarQuantidadeRateioParticipante(
        campo.value,
        numeroParticipante
    );

    if (resultado.valido) {
        limparErroCampoParticipantes(campo);
        campo.dataset.quantidadeRateio = String(resultado.valor);
        if (bloco) {
            bloco.dataset.quantidadeRateio = String(resultado.valor);
        }
        return;
    }

    campo.dataset.quantidadeRateio = "";
    if (bloco) {
        bloco.dataset.quantidadeRateio = "";
    }

    if (campo.value.trim() !== "" || campo.classList.contains("is-invalid")) {
        definirErroCampoParticipantes(campo, resultado.mensagem);
    }
}

function atualizarCamposCondicionaisParticipante(selectTipo) {
    const bloco = selectTipo.closest("[data-participante-bloco]");

    if (!bloco) {
        return;
    }

    const grupoConselho = bloco.querySelector("[data-grupo-conselho]");
    const grupoCnpj = bloco.querySelector("[data-grupo-cnpj]");
    const campoBeneficiario = bloco.querySelector(
        '[data-campo-participante="beneficiario"]'
    );
    const ajudaBeneficiario = bloco.querySelector(
        '[data-ajuda-para="beneficiario"]'
    );
    const tipo = selectTipo.value.trim();
    const tipoReconhecido = TIPOS_PARTICIPANTE_ALTERACAO.includes(tipo);

    if (tipoReconhecido) {
        if (campoBeneficiario) {
            campoBeneficiario.disabled = false;
            if (ajudaBeneficiario && ajudaBeneficiario.id) {
                sincronizarAriaDescribedBy(
                    campoBeneficiario,
                    ajudaBeneficiario.id,
                    false
                );
            }
        }
        if (ajudaBeneficiario) {
            ajudaBeneficiario.classList.add("hidden");
        }
    }

    if (tipo === "beneficiario") {
        if (grupoConselho) {
            grupoConselho.classList.remove("hidden");
        }
        if (grupoCnpj) {
            const cnpjEstavaOculto = grupoCnpj.classList.contains("hidden");
            grupoCnpj.classList.add("hidden");
            limparApenasErrosContainer(grupoCnpj, {
                fecharPopoverSeAtivo: !cnpjEstavaOculto
            });
        }
        revalidarNomeParticipanteAoTrocarTipo(bloco, tipo);
        atualizarQuantidadeCondicionalParticipante(bloco);
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (tipo === "empresa") {
        if (grupoCnpj) {
            grupoCnpj.classList.remove("hidden");
        }
        if (grupoConselho) {
            const conselhoEstavaOculto = grupoConselho.classList.contains("hidden");
            grupoConselho.classList.add("hidden");
            limparApenasErrosContainer(grupoConselho, {
                fecharPopoverSeAtivo: !conselhoEstavaOculto
            });
        }
        revalidarNomeParticipanteAoTrocarTipo(bloco, tipo);
        atualizarQuantidadeCondicionalParticipante(bloco);
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (
        tipo === "colaborador_libbs" ||
        tipo === "convidado_negocio"
    ) {
        if (grupoConselho) {
            const conselhoEstavaOculto = grupoConselho.classList.contains("hidden");
            grupoConselho.classList.add("hidden");
            limparApenasErrosContainer(grupoConselho, {
                fecharPopoverSeAtivo: !conselhoEstavaOculto
            });
        }
        if (grupoCnpj) {
            const cnpjEstavaOculto = grupoCnpj.classList.contains("hidden");
            grupoCnpj.classList.add("hidden");
            limparApenasErrosContainer(grupoCnpj, {
                fecharPopoverSeAtivo: !cnpjEstavaOculto
            });
        }
        revalidarNomeParticipanteAoTrocarTipo(bloco, tipo);
        atualizarQuantidadeCondicionalParticipante(bloco);
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (campoBeneficiario) {
        campoBeneficiario.disabled = true;
        const feedbackBeneficiario =
            campoBeneficiario.parentElement?.querySelector(".invalid-feedback");
        limparEstadoErroElemento(campoBeneficiario, feedbackBeneficiario, {
            removerAriaInvalid: true
        });
        if (ajudaBeneficiario && ajudaBeneficiario.id) {
            sincronizarAriaDescribedBy(
                campoBeneficiario,
                ajudaBeneficiario.id,
                true
            );
        }
    }

    if (ajudaBeneficiario) {
        ajudaBeneficiario.classList.remove("hidden");
    }

    if (grupoConselho) {
        const conselhoEstavaOculto = grupoConselho.classList.contains("hidden");
        grupoConselho.classList.add("hidden");
        limparApenasErrosContainer(grupoConselho, {
            fecharPopoverSeAtivo: !conselhoEstavaOculto
        });
    }

    if (grupoCnpj) {
        const cnpjEstavaOculto = grupoCnpj.classList.contains("hidden");
        grupoCnpj.classList.add("hidden");
        limparApenasErrosContainer(grupoCnpj, {
            fecharPopoverSeAtivo: !cnpjEstavaOculto
        });
    }

    revalidarNomeParticipanteAoTrocarTipo(bloco, tipo);
    atualizarQuantidadeCondicionalParticipante(bloco);
    atualizarEstadoErroBlocoParticipante(bloco);
}

function sincronizarQuantidadeParticipantesAntesEnvio() {
    if (confirmacaoDescartePendente) {
        return false;
    }

    return true;
}

if (valorTotalParticipantes) {
    valorTotalParticipantes.addEventListener("input", () => {
        const valorFormatado = formatarMascaraValor(
            valorTotalParticipantes.value
        );
        valorTotalParticipantes.value = valorFormatado;

        if (valorFormatado === "") {
            delete valorTotalParticipantes.dataset.centavos;
        } else {
            const centavos = converterValorParaCentavos(valorFormatado);
            valorTotalParticipantes.dataset.centavos =
                centavos !== null ? String(centavos) : "";
        }

        recalcularRateioParticipantes();
    });
}

if (btnAdicionarParticipante) {
    btnAdicionarParticipante.addEventListener("click", () => {
        adicionarParticipanteAlteracao();
    });
}

if (tipoDespesaParticipantes) {
    tipoDespesaParticipantes.addEventListener("change", () => {
        const possuiTipoDespesaValido =
            sincronizarVisibilidadeSecaoParticipantes();
        if (possuiTipoDespesaValido) {
            atualizarQuantidadeCondicionalTodosParticipantes();
        }
        recalcularRateioParticipantes();
    });
}

if (formAlteracaoParticipantes) {
    formAlteracaoParticipantes.addEventListener("input", (event) => {
        const campo = event.target.closest("input, select, textarea");

        if (
            !campo ||
            campo === valorTotalParticipantes ||
            campo.dataset.campoParticipante === "beneficiario" ||
            campo.dataset.campoParticipante === "quantidadeRateio"
        ) {
            return;
        }

        if (campo.value.trim() !== "") {
            limparErroCampoParticipantes(campo);
        }
    });

    formAlteracaoParticipantes.addEventListener("change", (event) => {
        const campo = event.target.closest("input, select, textarea");

        if (
            !campo ||
            campo === valorTotalParticipantes ||
            campo.dataset.campoParticipante === "beneficiario" ||
            campo.dataset.campoParticipante === "quantidadeRateio"
        ) {
            return;
        }

        if (campo.value.trim() !== "") {
            limparErroCampoParticipantes(campo);
        }
    });
}

if (listaParticipantesAlteracao) {
    listaParticipantesAlteracao.addEventListener("click", (event) => {
        const btnRemover = event.target.closest("[data-remover-participante]");
        if (!btnRemover) {
            return;
        }

        const bloco = btnRemover.closest("[data-participante-bloco]");
        if (bloco) {
            solicitarRemocaoParticipante(bloco, btnRemover);
        }
    });

    listaParticipantesAlteracao.addEventListener("change", (event) => {
        const campoQuantidade = event.target.closest(
            '[data-campo-participante="quantidadeRateio"]'
        );

        if (campoQuantidade) {
            processarEntradaQuantidadeParticipante(campoQuantidade);
            recalcularRateioParticipantes();
            return;
        }

        const selectTipo = event.target.closest(
            '[data-campo-participante="tipoParticipante"]'
        );

        if (!selectTipo) {
            return;
        }

        atualizarCamposCondicionaisParticipante(selectTipo);
        recalcularRateioParticipantes();
    });

    listaParticipantesAlteracao.addEventListener(
        "compositionstart",
        (event) => {
            const campoBeneficiario = event.target.closest(
                '[data-campo-participante="beneficiario"]'
            );
            if (campoBeneficiario) {
                campoBeneficiario.dataset.emComposicao = "true";
            }
        }
    );

    listaParticipantesAlteracao.addEventListener(
        "compositionend",
        (event) => {
            const campoBeneficiario = event.target.closest(
                '[data-campo-participante="beneficiario"]'
            );
            if (!campoBeneficiario) {
                return;
            }
            delete campoBeneficiario.dataset.emComposicao;
            processarEntradaNomeParticipante(campoBeneficiario);
        }
    );

    listaParticipantesAlteracao.addEventListener("input", (event) => {
        const campoCnpj = event.target.closest(
            '[data-campo-participante="cnpj"]'
        );

        if (campoCnpj) {
            campoCnpj.value = formatarMascaraCnpj(campoCnpj.value);
            return;
        }

        const campoQuantidade = event.target.closest(
            '[data-campo-participante="quantidadeRateio"]'
        );

        if (campoQuantidade) {
            processarEntradaQuantidadeParticipante(campoQuantidade);
            recalcularRateioParticipantes();
            return;
        }

        const campoBeneficiario = event.target.closest(
            '[data-campo-participante="beneficiario"]'
        );

        if (campoBeneficiario) {
            if (
                event.isComposing ||
                campoBeneficiario.dataset.emComposicao === "true"
            ) {
                return;
            }
            processarEntradaNomeParticipante(campoBeneficiario);
        }
    });
}

if (btnCancelarDescarteParticipantes) {
    btnCancelarDescarteParticipantes.addEventListener("click", () => {
        fecharModalDescarteParticipantes(false);
    });
}

if (btnConfirmarDescarteParticipantes) {
    btnConfirmarDescarteParticipantes.addEventListener("click", () => {
        fecharModalDescarteParticipantes(true);
    });
}

if (modalConfirmarDescarteParticipantes) {
    modalConfirmarDescarteParticipantes.addEventListener("click", (event) => {
        if (event.target === modalConfirmarDescarteParticipantes) {
            fecharModalDescarteParticipantes(false);
        }
    });
}

document.addEventListener("keydown", (event) => {
    if (
        !modalConfirmarDescarteParticipantes ||
        modalConfirmarDescarteParticipantes.classList.contains("hidden")
    ) {
        return;
    }

    if (event.key === "Escape") {
        event.preventDefault();
        fecharModalDescarteParticipantes(false);
        return;
    }

    if (event.key === "Tab") {
        const focaveis = obterElementosFocaveisModalDescarte();

        if (focaveis.length === 0) {
            event.preventDefault();
            return;
        }

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        const ativo = document.activeElement;

        if (event.shiftKey) {
            if (
                ativo === primeiro ||
                !modalConfirmarDescarteParticipantes.contains(ativo)
            ) {
                event.preventDefault();
                ultimo.focus();
            }
        } else if (
            ativo === ultimo ||
            !modalConfirmarDescarteParticipantes.contains(ativo)
        ) {
            event.preventDefault();
            primeiro.focus();
        }
    }
});