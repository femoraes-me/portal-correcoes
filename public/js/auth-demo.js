// ======================================================
// ACESSO CORPORATIVO DEMONSTRATIVO (SEM AUTENTICAÇÃO REAL)
// Preparado para substituição futura por Microsoft Entra ID.
// ======================================================

(function (global) {
    "use strict";

    const TEMPO_TRANSICAO_DEMO_MS = 350;

    // Usuário estritamente fictício para demonstração visual.
    // Na implementação futura, a identidade virá de sessão autenticada
    // e validada pelo servidor (Microsoft Entra ID), nunca do frontend.
    const USUARIO_DEMONSTRACAO = Object.freeze({
        nome: "Usuário Demonstração",
        email: "demo@example.invalid",
        modo: "demonstracao"
    });

    const estadoDemonstrativo = {
        autenticado: false,
        carregando: false,
        usuario: null
    };

    const manipuladoresCicloVida = {
        aoEntrar: null,
        aoSair: null
    };

    let timerLoginDemonstrativo = null;

    function obterElementosAuthDemo() {
        return {
            telaLogin: document.getElementById("telaLoginCorporativo"),
            conteudoPortal: document.getElementById("conteudoPortalCorrecoes"),
            btnEntrar: document.getElementById("btnEntrarCorporativo"),
            iconeEntrar: document.getElementById("iconeEntrarCorporativo"),
            spinnerEntrar: document.getElementById("spinnerEntrarCorporativo"),
            textoBtnEntrar: document.getElementById("textoBtnEntrarCorporativo"),
            statusLogin: document.getElementById("statusLoginDemo"),
            nomeUsuarioCabecalho: document.getElementById("nomeUsuarioCabecalho"),
            emailUsuarioCabecalho: document.getElementById("emailUsuarioCabecalho"),
            btnSairPortal: document.getElementById("btnSairPortal")
        };
    }

    function atualizarEstadoBotaoLogin(carregando) {
        const {
            btnEntrar,
            iconeEntrar,
            spinnerEntrar,
            textoBtnEntrar,
            statusLogin
        } = obterElementosAuthDemo();

        if (btnEntrar) {
            btnEntrar.disabled = carregando;
            btnEntrar.setAttribute("aria-busy", carregando ? "true" : "false");
        }

        if (iconeEntrar) {
            iconeEntrar.classList.toggle("hidden", carregando);
        }

        if (spinnerEntrar) {
            spinnerEntrar.classList.toggle("hidden", !carregando);
        }

        if (textoBtnEntrar) {
            textoBtnEntrar.textContent = carregando
                ? "Conectando em modo demonstração..."
                : "Entrar com conta corporativa";
        }

        if (statusLogin) {
            statusLogin.textContent = carregando
                ? "Preparando ambiente de demonstração..."
                : "";
            statusLogin.classList.toggle("hidden", !carregando);
        }
    }

    function atualizarIdentificacaoCabecalho(usuario) {
        const { nomeUsuarioCabecalho, emailUsuarioCabecalho } =
            obterElementosAuthDemo();

        if (nomeUsuarioCabecalho) {
            nomeUsuarioCabecalho.textContent = usuario ? usuario.nome : "";
        }

        if (emailUsuarioCabecalho) {
            emailUsuarioCabecalho.textContent = usuario ? usuario.email : "";
        }
    }

    function exibirTelaLogin() {
        const { telaLogin, conteudoPortal, btnEntrar } = obterElementosAuthDemo();

        if (conteudoPortal) {
            conteudoPortal.classList.add("hidden");
        }

        if (telaLogin) {
            telaLogin.classList.remove("hidden");
        }

        global.scrollTo({ top: 0, behavior: "auto" });

        if (btnEntrar) {
            btnEntrar.focus();
        }
    }

    function exibirPortal() {
        const { telaLogin, conteudoPortal } = obterElementosAuthDemo();

        if (telaLogin) {
            telaLogin.classList.add("hidden");
        }

        if (conteudoPortal) {
            conteudoPortal.classList.remove("hidden");
        }

        global.scrollTo({ top: 0, behavior: "auto" });
    }

    function entrarDemonstracao() {
        if (estadoDemonstrativo.carregando || estadoDemonstrativo.autenticado) {
            return false;
        }

        estadoDemonstrativo.carregando = true;
        atualizarEstadoBotaoLogin(true);

        clearTimeout(timerLoginDemonstrativo);
        timerLoginDemonstrativo = setTimeout(() => {
            timerLoginDemonstrativo = null;
            estadoDemonstrativo.carregando = false;
            estadoDemonstrativo.autenticado = true;
            estadoDemonstrativo.usuario = USUARIO_DEMONSTRACAO;

            atualizarEstadoBotaoLogin(false);
            atualizarIdentificacaoCabecalho(USUARIO_DEMONSTRACAO);

            if (typeof manipuladoresCicloVida.aoEntrar === "function") {
                manipuladoresCicloVida.aoEntrar(USUARIO_DEMONSTRACAO);
            }

            exibirPortal();
        }, TEMPO_TRANSICAO_DEMO_MS);

        return true;
    }

    function sairDemonstracao() {
        clearTimeout(timerLoginDemonstrativo);
        timerLoginDemonstrativo = null;

        estadoDemonstrativo.carregando = false;
        estadoDemonstrativo.autenticado = false;
        estadoDemonstrativo.usuario = null;

        atualizarEstadoBotaoLogin(false);
        atualizarIdentificacaoCabecalho(null);

        if (typeof manipuladoresCicloVida.aoSair === "function") {
            manipuladoresCicloVida.aoSair();
        }

        exibirTelaLogin();
        return true;
    }

    function registrarManipuladores(opcoes = {}) {
        if (typeof opcoes.aoEntrar === "function") {
            manipuladoresCicloVida.aoEntrar = opcoes.aoEntrar;
        }

        if (typeof opcoes.aoSair === "function") {
            manipuladoresCicloVida.aoSair = opcoes.aoSair;
        }
    }

    function inicializarInterfaceAuthDemo() {
        const { btnEntrar, btnSairPortal } = obterElementosAuthDemo();

        if (btnEntrar) {
            btnEntrar.addEventListener("click", entrarDemonstracao);
        }

        if (btnSairPortal) {
            btnSairPortal.addEventListener("click", sairDemonstracao);
        }

        atualizarEstadoBotaoLogin(false);
        atualizarIdentificacaoCabecalho(null);
    }

    document.addEventListener(
        "DOMContentLoaded",
        inicializarInterfaceAuthDemo
    );

    global.PortalCorrecoesAuth = Object.freeze({
        obterEstado: () => ({
            autenticado: estadoDemonstrativo.autenticado,
            carregando: estadoDemonstrativo.carregando,
            usuario: estadoDemonstrativo.usuario
        }),
        estaAutenticado: () => Boolean(estadoDemonstrativo.autenticado),
        obterUsuarioAtual: () => estadoDemonstrativo.usuario,
        entrarDemonstracao,
        sairDemonstracao,
        registrarManipuladores
    });
})(window);
