// ======================================================
// FORMULÁRIO
// Portal de Correções
// ======================================================

// ======================================================
// TIPO DE ALTERAÇÃO
// ======================================================

function exibirFormularioPorTipo(event) {

    const tipoSelecionado = event.target.value;

    // Exibe a área principal
    containerAjustes.classList.remove("hidden");

    // Oculta inicialmente os formulários
    listaCorrecoesInformacoes.classList.add("hidden");
    formCorrecaoInformacoes.classList.add("hidden");

    // Correção de informações
    if (tipoSelecionado === "correcao_informacoes") {

        listaCorrecoesInformacoes.classList.remove("hidden");
        formCorrecaoInformacoes.classList.remove("hidden");

        acoesFormulario.classList.remove("hidden");

        return;
    }

    // Outros tipos ainda não implementados
    acoesFormulario.classList.add("hidden");
}


// ======================================================
// ELEMENTOS DO DOM
// ======================================================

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

// ======================================================
// INICIALIZAÇÃO
// ======================================================

function inicializarFormulario() {

    preencherDataSolicitacao();

    renumerarRegistros();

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
// ENVIO
// ======================================================

function tratarEnvioFormulario(event) {

    event.preventDefault();

    const tipoSelecionado = document.querySelector(
        'input[name="tipoAlteracao"]:checked'
    )?.value;

    // --------------------------------------------------
    // CORREÇÃO DE INFORMAÇÕES
    // --------------------------------------------------

    if (tipoSelecionado === "correcao_informacoes") {

        const resultado = validarCorrecaoInformacoes();

        if (!resultado.valido) {
            return;
        }

        const lote = montarLoteCorrecaoInformacoes();
        const jsonLote = JSON.stringify(lote, null, 2);

        console.log(
            "Validação de Correção de Informações concluída."
        );
        console.log(
            "Objeto estruturado (Correção de informações):",
            lote
        );
        console.log(
            "JSON gerado (Correção de informações):",
            jsonLote
        );

        // Ainda não executamos o envio do formulário novo.
        return;
    }


    // --------------------------------------------------
    // FORMULÁRIO LEGADO
    // --------------------------------------------------

    const lote = montarLote();

    for (let i = 0; i < lote.ajustes.length; i++) {

        const resultado = validarRegistro(
            lote.ajustes[i]
        );

        if (!resultado.valido) {

            alert(
                `Registro #${i + 1}\n\n${resultado.erros.join("\n")}`
            );

            return;
        }
    }

    console.log(
        "Lote:",
        lote
    );
}


// ======================================================
// EVENTOS
// ======================================================

opcoesTipoAlteracao.forEach((opcao) => {

    opcao.addEventListener(
        "change",
        exibirFormularioPorTipo
    );

});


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