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
    containerAjustes.classList.remove("d-none");

    // Oculta inicialmente os formulários
    formCorrecaoInformacoes.classList.add("d-none");

    // Correção de informações
    if (tipoSelecionado === "correcao_informacoes") {

        formCorrecaoInformacoes.classList.remove("d-none");

        acoesFormulario.classList.remove("d-none");

        return;
    }

    // Outros tipos ainda não implementados
    acoesFormulario.classList.add("d-none");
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
    novaLinha.classList.add("position-relative");

    // Remove o ID duplicado do formulário
    novaLinha.removeAttribute("id");


    // Identifica a nova linha
    novaLinha.dataset.registro = numeroNovaLinha;

    // Garante que fique visível
    novaLinha.classList.remove("d-none");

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

        campo.classList.add("d-none");

    });

    // ======================================================
    // BOTÃO REMOVER LINHA
    // ======================================================

    const containerBotao = document.createElement("div");
    
    containerBotao.className = "position-absolute";
    containerBotao.style.top = "20px";
    containerBotao.style.right = "20px";

    const botaoRemover = document.createElement("button");

    botaoRemover.type = "button";

    botaoRemover.className =
        "btn btn-outline-danger";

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

        console.log(
             "Validação de Correção de Informações concluída."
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
            containerCampo.classList.remove("d-none");
        } else {
            containerCampo.classList.add("d-none");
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