// ======================================================
// FORMULÁRIO
// Portal de Correções
// ======================================================

// ======================================================
// NAVEGAÇÃO ENTRE ETAPAS E TIPO DE ALTERAÇÃO
// ======================================================

let etapaAtual = 1;
const TIPOS_ALTERACAO_DISPONIVEIS = [
    "correcao_informacoes",
    "alteracao_participantes"
];

function exibirFormularioPorTipo(eventoOuTipo) {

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
        atualizarContadorRegistros();

        return;
    }

    // Alteração de participantes
    if (tipoSelecionado === "alteracao_participantes") {

        if (formAlteracaoParticipantes) {
            formAlteracaoParticipantes.classList.remove("hidden");
        }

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

function irParaEtapa(etapa, opcoes = {}) {
    const { rolar = true } = opcoes;

    etapaAtual = etapa;

    if (etapaIdentificacao) {
        etapaIdentificacao.classList.toggle("hidden", etapa !== 1);
    }

    if (etapaPreenchimento) {
        etapaPreenchimento.classList.toggle("hidden", etapa !== 2);
    }

    if (etapaRevisao) {
        etapaRevisao.classList.toggle("hidden", etapa !== 3);
    }

    atualizarStepper(etapa);

    if (rolar && stepperSolicitacao) {
        stepperSolicitacao.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function avancarParaPreenchimento() {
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
}

function voltarParaIdentificacao() {
    irParaEtapa(1);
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
    irParaEtapa(2);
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

const btnEnviar =
    document.getElementById("btnEnviar");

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

const formularioLegado =
    document.getElementById(
        "formularioLegado"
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

const quantidadeParticipantes =
    document.getElementById(
        "quantidadeParticipantes"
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
// INICIALIZAÇÃO
// ======================================================

function inicializarFormulario() {

    preencherDataSolicitacao();

    renumerarRegistros();

    irParaEtapa(1, { rolar: false });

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


// ======================================================
// CONTADOR DE REGISTROS
// ======================================================
function atualizarContadorRegistros() {

    const registros =
        containerAjustes.querySelectorAll(".card-ajuste");

    const quantidade =
        registros.length;

    const descricao =
        quantidade === 1
            ? "registro"
            : "registros";

    btnEnviar.textContent =
        `Enviar Lote (${quantidade} ${descricao})`;
}

// ======================================================
// LIMPEZA DE NOVO REGISTRO
// ======================================================
function limparRegistro(card) {

    const campos =
        card.querySelectorAll(
            "input, select, textarea"
        );

    campos.forEach((campo) => {
        if (campo.tagName === "SELECT") {
            campo.selectedIndex = 0;
        } else {
            campo.value = "";
        }
    });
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

            // Atualiza badge
            const badge =
                registro.querySelector(
                    ".numero-registro"
                );

            // Atualiza título
            const titulo =
                registro.querySelector(
                    ".texto-titulo-registro"
                );

            if (badge) {
                badge.textContent =
                    `#${numero}`;
            }

            if (titulo) {
                titulo.textContent =
                    `REGISTRO DE AJUSTE #${numero}`;
            }

            // Atualiza IDs dos campos e labels
            atualizarIdentificadoresRegistro(
                registro,
                numero
            );

        }
    );

    atualizarContadorRegistros();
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

    // Limpa eventuais indicações de erro clonadas
    novaLinha.querySelectorAll(
        ".is-invalid"
    ).forEach((campo) => {
        campo.classList.remove("is-invalid");
    });

    novaLinha.querySelectorAll(
        ".invalid-feedback"
    ).forEach((feedback) => {
        feedback.textContent = "";
    });

    // Oculta os campos dinâmicos inicialmente
    novaLinha.querySelectorAll(
        "[data-campo]"
    ).forEach((campo) => {

        campo.classList.add("hidden");

    });

    // ======================================================
    // BOTÃO REMOVER LINHA
    // ======================================================

    const containerBotao = document.createElement("div");

    containerBotao.className = "absolute top-[18px] right-[18px] md:top-[24px] md:right-[28px]";

    const botaoRemover = document.createElement("button");

    botaoRemover.type = "button";

    botaoRemover.className =
        "inline-flex min-h-[46px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[10px] border-[1px] border-solid border-[#dc2626] bg-[#ffffff] px-[14px] py-[10px] text-center text-[13.5px] leading-[1.4] font-semibold text-[#dc2626] select-none transition-[color,background-color,border-color,box-shadow] duration-150 ease-in-out hover:border-[#dc2626] hover:bg-[#dc2626] hover:text-[#ffffff] focus:shadow-[0_0_0_3px_rgba(220,38,38,0.18)] focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dc2626]/50 active:border-[#b91c1c] active:bg-[#b91c1c] active:text-[#ffffff] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-65";

    botaoRemover.textContent = "Remover Linha";

    botaoRemover.addEventListener("click", function () {

        novaLinha.remove();

        renumerarRegistros();

    });

    containerBotao.appendChild(botaoRemover);

    // Insere o botão no início do card
    novaLinha.prepend(containerBotao);


    // Adiciona ao final da lista
    lista.appendChild(novaLinha);

    // Garante IDs únicos e atualiza o contador do lote
    renumerarRegistros();

    console.log(
        `Linha ${numeroNovaLinha} adicionada.`
    );
}

// ======================================================
// CRIAR BOTÃO DE REMOVER REGISTRO
// ======================================================
function adicionarBotaoRemover(card) {

    const tituloRegistro =
        card.querySelector(".titulo-registro");

    if (
        tituloRegistro.querySelector(
            ".btn-remover-registro"
        )
    ) {
        return;
    }

    const botaoRemover =
        document.createElement("button");

    botaoRemover.type = "button";
    botaoRemover.className = "btn-remover-registro";

    const icone =
        document.createElement("span");

    icone.className = "icone-remover";
    icone.textContent = "×";

    const texto =
        document.createElement("span");

    texto.textContent = "Remover";

    botaoRemover.appendChild(icone);
    botaoRemover.appendChild(texto);

    tituloRegistro.appendChild(botaoRemover);
}

// ======================================================
// FUNÇÃO QUE FAZ A REMOÇÃO DO FORMULÁRIO CRIADO
// ======================================================
function removerRegistro(card) {

    const registros =
        containerAjustes.querySelectorAll(".card-ajuste");

    // Segurança: nunca permitir zero registros
    if (registros.length <= 1) {
        return;
    }

    card.remove();

    renumerarRegistros();

}


// ======================================================
// COLETAR DADOS DO REGISTRO
// ======================================================

function obterDadosRegistro(card) {

    return {

        identificacao:
            card.querySelector(
                '[name="identificacao"]'
            ).value.trim(),

        justificativa:
            card.querySelector(
                '[name="justificativa"]'
            ).value.trim(),

        objeto:
            card.querySelector(
                '[name="objeto"]'
            ).value.trim(),

        data:
            card.querySelector(
                '[name="data"]'
            ).value,

        valor:
            card.querySelector(
                '[name="valor"]'
            ).value,

        estado:
            card.querySelector(
                '[name="estado"]'
            ).value,

        cidade:
            card.querySelector(
                '[name="cidade"]'
            ).value.trim(),

        tipoBrinde:
            card.querySelector(
                '[name="tipoBrinde"]'
            ).value.trim(),

        beneficiario:
            card.querySelector(
                '[name="beneficiario"]'
            ).value.trim(),

        funcao:
            card.querySelector(
                '[name="funcao"]'
            ).value.trim(),

        empresa:
            card.querySelector(
                '[name="empresa"]'
            ).value.trim(),

        tipoParticipante:
            card.querySelector(
                '[name="tipoParticipante"]'
            ).value.trim(),

        cnpj:
            card.querySelector(
                '[name="cnpj"]'
            ).value.trim(),

        numeroConselho:
            card.querySelector(
                '[name="numeroConselho"]'
            ).value.trim(),

        estadoConselho:
            card.querySelector(
                '[name="estadoConselho"]'
            ).value,

        comentario:
            card.querySelector(
                '[name="comentario"]'
            ).value.trim()

    };
}


// ======================================================
// MONTAR LOTE
// ======================================================

function montarLote() {

    const cards =
        document.querySelectorAll(
            ".card-ajuste"
        );

    const ajustes =
        Array.from(cards).map(
            obterDadosRegistro
        );

    return {

        solicitante:
            campoSolicitante.value,

        dataSolicitacao:
            campoDataSolicitacao.value,

        ajustes: ajustes

    };
}


// ======================================================
// MONTAR LOTE - CORREÇÃO DE INFORMAÇÕES
// ======================================================

function obterDadosLinhaCorrecaoInformacoes(linha, indice) {

    const numeroRegistro =
        Number(linha.dataset.registro) || (indice + 1);

    const campoCodigo = linha.querySelector(
        '[data-base-id="codigoLinha"], [id^="codigoLinha"]'
    );

    const campoJustificativa = linha.querySelector(
        '[data-base-id="justificativaCorrecao"], [id^="justificativaCorrecao"]'
    );

    const correcoes = {};

    const checkboxesSelecionados = linha.querySelectorAll(
        ".campo-correcao:checked"
    );

    checkboxesSelecionados.forEach((checkbox) => {

        const identificadorCampo = checkbox.value;

        if (identificadorCampo === "beneficiario") {

            const campo = linha.querySelector(
                '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
            );

            if (campo) {
                correcoes.beneficiario = campo.value.trim();
            }

        } else if (identificadorCampo === "conselho") {

            const campoNumero = linha.querySelector(
                '[data-base-id="novoNumeroConselho"], [id^="novoNumeroConselho"]'
            );

            const campoEstado = linha.querySelector(
                '[data-base-id="novoEstadoConselho"], [id^="novoEstadoConselho"]'
            );

            correcoes.conselho = {
                numeroConselho: campoNumero
                    ? campoNumero.value.trim()
                    : "",
                estadoConselho: campoEstado
                    ? campoEstado.value.trim()
                    : ""
            };

        } else if (identificadorCampo === "cnpj") {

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

        } else if (identificadorCampo === "data") {

            const campo = linha.querySelector(
                '[data-base-id="novaData"], [id^="novaData"]'
            );

            if (campo) {
                correcoes.data = campo.value;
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

function montarLoteCorrecaoInformacoes() {

    const linhas = listaCorrecoesInformacoes.querySelectorAll(
        ".card-ajuste"
    );

    const registros = Array.from(linhas).map(
        obterDadosLinhaCorrecaoInformacoes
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

function obterDadosParticipanteAlteracao(bloco, indice, valorCalculadoCentavos) {
    const numeroSequencial =
        Number(bloco.dataset.participanteIndice) || (indice + 1);

    const nomeBeneficiario = bloco
        .querySelector('[data-campo-participante="beneficiario"]')
        ?.value.trim() || "";

    const tipoParticipante = bloco
        .querySelector('[data-campo-participante="tipoParticipante"]')
        ?.value.trim() || "";

    const uf = bloco
        .querySelector('[data-campo-participante="uf"]')
        ?.value.trim() || "";

    const tipoDespesa = bloco
        .querySelector('[data-campo-participante="tipoDespesa"]')
        ?.value.trim() || "";

    const data = bloco
        .querySelector('[data-campo-participante="data"]')
        ?.value || "";

    const participante = {
        numero: numeroSequencial,
        nomeBeneficiario: nomeBeneficiario,
        tipoParticipante: tipoParticipante,
        uf: uf,
        valor: valorCalculadoCentavos,
        tipoDespesa: tipoDespesa,
        data: data
    };

    if (tipoParticipante === "beneficiario") {
        participante.numeroConselho = bloco
            .querySelector('[data-campo-participante="numeroConselho"]')
            ?.value.trim() || "";

        participante.estadoConselho = bloco
            .querySelector('[data-campo-participante="estadoConselho"]')
            ?.value.trim() || "";
    } else if (tipoParticipante === "empresa") {
        const cnpjBruto = bloco
            .querySelector('[data-campo-participante="cnpj"]')
            ?.value || "";

        participante.cnpj = cnpjBruto
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9]/g, "");
    }

    return participante;
}

function montarSolicitacaoAlteracaoParticipantes() {
    if (!listaParticipantesAlteracao || !valorTotalParticipantes || !quantidadeParticipantes) {
        return null;
    }

    const blocos = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    const analiseQuantidade = avaliarQuantidadeParticipantes(
        quantidadeParticipantes.value
    );

    const valorTotalCentavos = converterValorParaCentavos(
        valorTotalParticipantes.value
    );

    if (
        !analiseQuantidade.valido ||
        analiseQuantidade.valor !== blocos.length ||
        valorTotalCentavos === null ||
        valorTotalCentavos <= 0
    ) {
        return null;
    }

    const rateio = calcularRateioParticipantesCentavos(
        valorTotalCentavos,
        analiseQuantidade.valor
    );

    if (!rateio.valido || rateio.valoresCentavos.length !== blocos.length) {
        return null;
    }

    const participantes = blocos.map((bloco, indice) =>
        obterDadosParticipanteAlteracao(
            bloco,
            indice,
            rateio.valoresCentavos[indice]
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
            Number.isInteger(participante.valor) &&
            participante.valor > 0 &&
            participante.tipoDespesa !== "" &&
            participante.data !== "";

        if (!camposBaseCompletos) {
            return false;
        }

        if (participante.tipoParticipante === "beneficiario") {
            return (
                Boolean(participante.numeroConselho) &&
                Boolean(participante.estadoConselho) &&
                !("cnpj" in participante)
            );
        }

        if (participante.tipoParticipante === "empresa") {
            return (
                Boolean(participante.cnpj) &&
                !("numeroConselho" in participante) &&
                !("estadoConselho" in participante)
            );
        }

        return false;
    });

    if (
        !todosCompletos ||
        participantes.length !== analiseQuantidade.valor ||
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
        quantidadeParticipantes: analiseQuantidade.valor,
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

    // Enquanto a tela de revisão (Etapa 4) não estiver completa,
    // nenhum envio ou geração direta de JSON deve ocorrer no submit.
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

    opcao.addEventListener(
        "change",
        tratarMudancaTipoAlteracao
    );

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


// Evento para capturar clique e remover registro
containerAjustes.addEventListener(
    "click",
    function (event) {

        const botaoRemover =
            event.target.closest(".btn-remover-registro");

        if (!botaoRemover) {
            return;
        }

        const card =
            botaoRemover.closest(".card-ajuste");

        if (!card) {
            return;
        }

        removerRegistro(card);

    }
);


// ======================================================
// CAMPOS DINÂMICOS - CORREÇÃO DE INFORMAÇÕES
// ======================================================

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
    });

    containerCampo.querySelectorAll(
        ".is-invalid"
    ).forEach((elemento) => {
        elemento.classList.remove("is-invalid");
    });

    const feedbacks = containerCampo.querySelectorAll(
        ".invalid-feedback"
    );

    feedbacks.forEach((feedback) => {
        feedback.textContent = "";
    });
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

// ======================================================
// ALTERAÇÃO DE PARTICIPANTES
// ======================================================

let quantidadeParticipantesAtual = 0;
let timerReducaoParticipantes = null;
let confirmacaoDescartePendente = null;

function definirErroCampoParticipantes(campo, mensagem) {
    if (!campo) {
        return;
    }

    campo.classList.add("is-invalid");

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");

    if (feedback) {
        feedback.textContent = mensagem;
    }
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

    campo.classList.remove("is-invalid");

    const feedback =
        campo.parentElement?.querySelector(".invalid-feedback");

    if (feedback) {
        feedback.textContent = "";
    }

    atualizarEstadoErroBlocoParticipante(
        campo.closest("[data-participante-bloco]")
    );
}

function blocoParticipanteTemDados(bloco) {
    const campos = bloco.querySelectorAll("input, select, textarea");

    return Array.from(campos).some((campo) => {
        if (
            campo.readOnly ||
            campo.dataset.campoParticipante === "valor"
        ) {
            return false;
        }

        return campo.value.trim() !== "";
    });
}

function formatarCentavosParaBrl(centavos) {
    if (!Number.isInteger(centavos) || centavos <= 0) {
        return "";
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

    const resultadoRateio = calcularRateioParticipantesCentavos(
        resultadoValorTotal.centavos,
        blocos.length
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

    return bloco;
}

function aplicarQuantidadeParticipantes(novaQuantidade) {
    if (!listaParticipantesAlteracao) {
        return;
    }

    const blocosAtuais = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    if (novaQuantidade > blocosAtuais.length) {
        for (let i = blocosAtuais.length + 1; i <= novaQuantidade; i += 1) {
            const novoBloco = criarBlocoParticipante(i);
            if (novoBloco) {
                listaParticipantesAlteracao.appendChild(novoBloco);
            }
        }
    } else if (novaQuantidade < blocosAtuais.length) {
        for (let i = blocosAtuais.length - 1; i >= novaQuantidade; i -= 1) {
            blocosAtuais[i].remove();
        }
    }

    quantidadeParticipantesAtual = novaQuantidade;

    if (novaQuantidade > 0) {
        listaParticipantesAlteracao.classList.remove("hidden");
    } else {
        listaParticipantesAlteracao.classList.add("hidden");
    }

    recalcularRateioParticipantes();
}

function abrirModalDescarteParticipantes(novaQuantidade, indicesComDados) {
    if (!modalConfirmarDescarteParticipantes) {
        aplicarQuantidadeParticipantes(novaQuantidade);
        return;
    }

    confirmacaoDescartePendente = {
        novaQuantidade: novaQuantidade
    };

    if (mensagemModalDescarteParticipantes) {
        const listaNomes = indicesComDados
            .map((numero) => `Participante ${numero}`)
            .join(", ");

        mensagemModalDescarteParticipantes.textContent =
            `Existem dados preenchidos que serão perdidos ao reduzir a quantidade (${listaNomes}). Deseja descartar esses participantes?`;
    }

    modalConfirmarDescarteParticipantes.classList.remove("hidden");

    if (btnCancelarDescarteParticipantes) {
        btnCancelarDescarteParticipantes.focus();
    }
}

function fecharModalDescarteParticipantes(confirmado) {
    if (!modalConfirmarDescarteParticipantes) {
        confirmacaoDescartePendente = null;
        return;
    }

    const pendencia = confirmacaoDescartePendente;
    confirmacaoDescartePendente = null;

    modalConfirmarDescarteParticipantes.classList.add("hidden");

    if (confirmado && pendencia) {
        aplicarQuantidadeParticipantes(pendencia.novaQuantidade);
        limparErroCampoParticipantes(quantidadeParticipantes);
    } else if (quantidadeParticipantes) {
        quantidadeParticipantes.value =
            quantidadeParticipantesAtual > 0
                ? String(quantidadeParticipantesAtual)
                : "";
        limparErroCampoParticipantes(quantidadeParticipantes);
    }

    if (quantidadeParticipantes) {
        quantidadeParticipantes.focus();
    }
}

function processarReducaoParticipantes(novaQuantidade) {
    if (!listaParticipantesAlteracao) {
        return;
    }

    const blocosAtuais = Array.from(
        listaParticipantesAlteracao.querySelectorAll(
            "[data-participante-bloco]"
        )
    );

    const indicesComDados = [];

    for (let i = novaQuantidade; i < blocosAtuais.length; i += 1) {
        if (blocoParticipanteTemDados(blocosAtuais[i])) {
            indicesComDados.push(i + 1);
        }
    }

    if (indicesComDados.length > 0) {
        abrirModalDescarteParticipantes(
            novaQuantidade,
            indicesComDados
        );
        return;
    }

    aplicarQuantidadeParticipantes(novaQuantidade);
}

function atualizarQuantidadeParticipantesPorEntrada(imediato) {
    if (!quantidadeParticipantes) {
        return;
    }

    clearTimeout(timerReducaoParticipantes);

    const texto = quantidadeParticipantes.value.trim();
    const analise = avaliarQuantidadeParticipantes(texto);

    if (analise.vazio) {
        if (imediato) {
            if (quantidadeParticipantesAtual > 0) {
                definirErroCampoParticipantes(
                    quantidadeParticipantes,
                    "Informe a quantidade total de participantes (mínimo 1)."
                );
            } else {
                limparErroCampoParticipantes(quantidadeParticipantes);
            }
        } else {
            limparErroCampoParticipantes(quantidadeParticipantes);
        }
        return;
    }

    if (!analise.valido) {
        definirErroCampoParticipantes(
            quantidadeParticipantes,
            analise.mensagem
        );
        return;
    }

    limparErroCampoParticipantes(quantidadeParticipantes);

    const novaQuantidade = analise.valor;

    if (novaQuantidade === quantidadeParticipantesAtual) {
        return;
    }

    if (novaQuantidade > quantidadeParticipantesAtual) {
        aplicarQuantidadeParticipantes(novaQuantidade);
        return;
    }

    if (imediato) {
        processarReducaoParticipantes(novaQuantidade);
        return;
    }

    timerReducaoParticipantes = setTimeout(() => {
        if (confirmacaoDescartePendente) {
            return;
        }
        processarReducaoParticipantes(novaQuantidade);
    }, 650);
}

function atualizarCamposCondicionaisParticipante(selectTipo) {
    const bloco = selectTipo.closest("[data-participante-bloco]");

    if (!bloco) {
        return;
    }

    const grupoConselho = bloco.querySelector("[data-grupo-conselho]");
    const grupoCnpj = bloco.querySelector("[data-grupo-cnpj]");
    const tipo = selectTipo.value;

    if (tipo === "beneficiario") {
        if (grupoConselho) {
            grupoConselho.classList.remove("hidden");
        }
        if (grupoCnpj) {
            grupoCnpj.classList.add("hidden");
            limparCamposDinamicos(grupoCnpj);
        }
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (tipo === "empresa") {
        if (grupoCnpj) {
            grupoCnpj.classList.remove("hidden");
        }
        if (grupoConselho) {
            grupoConselho.classList.add("hidden");
            limparCamposDinamicos(grupoConselho);
        }
        atualizarEstadoErroBlocoParticipante(bloco);
        return;
    }

    if (grupoConselho) {
        grupoConselho.classList.add("hidden");
        limparCamposDinamicos(grupoConselho);
    }

    if (grupoCnpj) {
        grupoCnpj.classList.add("hidden");
        limparCamposDinamicos(grupoCnpj);
    }

    atualizarEstadoErroBlocoParticipante(bloco);
}

function sincronizarQuantidadeParticipantesAntesEnvio() {
    clearTimeout(timerReducaoParticipantes);

    if (confirmacaoDescartePendente) {
        return false;
    }

    const analiseQuantidade = avaliarQuantidadeParticipantes(
        quantidadeParticipantes ? quantidadeParticipantes.value : ""
    );

    if (!analiseQuantidade.valido) {
        return true;
    }

    if (analiseQuantidade.valor > quantidadeParticipantesAtual) {
        aplicarQuantidadeParticipantes(analiseQuantidade.valor);
        return true;
    }

    if (analiseQuantidade.valor < quantidadeParticipantesAtual) {
        processarReducaoParticipantes(analiseQuantidade.valor);
        if (confirmacaoDescartePendente) {
            return false;
        }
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

if (quantidadeParticipantes) {
    quantidadeParticipantes.addEventListener("input", () => {
        atualizarQuantidadeParticipantesPorEntrada(false);
    });

    quantidadeParticipantes.addEventListener("change", () => {
        atualizarQuantidadeParticipantesPorEntrada(true);
    });

    quantidadeParticipantes.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            atualizarQuantidadeParticipantesPorEntrada(true);
        }
    });
}

if (formAlteracaoParticipantes) {
    formAlteracaoParticipantes.addEventListener("input", (event) => {
        const campo = event.target.closest("input, select, textarea");

        if (
            !campo ||
            campo === quantidadeParticipantes ||
            campo === valorTotalParticipantes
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
            campo === quantidadeParticipantes ||
            campo === valorTotalParticipantes
        ) {
            return;
        }

        if (campo.value.trim() !== "") {
            limparErroCampoParticipantes(campo);
        }
    });
}

if (listaParticipantesAlteracao) {
    listaParticipantesAlteracao.addEventListener("change", (event) => {
        const selectTipo = event.target.closest(
            '[data-campo-participante="tipoParticipante"]'
        );

        if (!selectTipo) {
            return;
        }

        atualizarCamposCondicionaisParticipante(selectTipo);
    });

    listaParticipantesAlteracao.addEventListener("input", (event) => {
        const campoCnpj = event.target.closest(
            '[data-campo-participante="cnpj"]'
        );

        if (campoCnpj) {
            campoCnpj.value = formatarMascaraCnpj(campoCnpj.value);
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
        event.key === "Escape" &&
        modalConfirmarDescarteParticipantes &&
        !modalConfirmarDescarteParticipantes.classList.contains("hidden")
    ) {
        fecharModalDescarteParticipantes(false);
    }
});