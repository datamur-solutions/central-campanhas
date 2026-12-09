/* ==========================================================
   DEMO — APURACAO DO ROBO (dados ficticios)
   ==========================================================
   Simula a resposta de GET /api/internal/apuracao/dashboard,
   que no sistema real vem das tabelas gravadas pelo robo de
   apuracao (apuracao_funil, apuracao_serie_diaria,
   apuracao_tabulacao e apuracao_execucao).

   Os numeros sao gerados com semente fixa: a demonstracao
   mostra sempre o mesmo resultado.
   ========================================================== */

(function () {
  "use strict";

  const hoje = new Date();
  hoje.setHours(12, 0, 0, 0);

  const dia = off => {
    const d = new Date(hoje);
    d.setDate(d.getDate() + off);
    return d.toISOString().slice(0, 10);
  };

  const instante = (off, h, m) => {
    const d = new Date(hoje);
    d.setDate(d.getDate() + off);
    d.setHours(h, m || 0, 0, 0);
    return d.toISOString();
  };

  // gerador pseudoaleatorio com semente (mulberry32)
  let semente = 20261;
  const rnd = () => {
    semente |= 0; semente = (semente + 0x6D2B79F5) | 0;
    let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const entre = (a, b) => a + (b - a) * rnd();

  // campanha x EPS: ini/fim em dias relativos a hoje
  const PLANO = [
    { cam: "CAM-014", nome: "Reativação de inscritos do vestibular de inverno", produto: "GRADUACAO", tipo: "COMERCIAL", ini: -78, fim: -57, eps: [["VOXA", 6800, 210], ["LUMEN", 5200, 150]], meta_base: "MATRICULAS", status: "ENCERRADA" },
    { cam: "CAM-016", nome: "Incentivo de matrícula — Pós EAD", produto: "POS_GRADUACAO", tipo: "INCENTIVO", ini: -64, fim: -43, eps: [["VOXA", 3100, 95], ["PRISMA", 2600, 70]], meta_base: "VENDAS", status: "ENCERRADA" },
    { cam: "CAM-017", nome: "Boletos vencidos — Técnico presencial", produto: "TECNICO", tipo: "COMERCIAL", ini: -52, fim: -31, eps: [["LUMEN", 2400, 80], ["PRISMA", 1900, 55]], meta_base: "MATRICULAS", status: "ENCERRADA" },
    { cam: "CAM-019", nome: "Rematrícula 26.1 — base de inativos", produto: "GRADUACAO", tipo: "COMERCIAL", ini: -40, fim: -19, eps: [["VOXA", 7400, 260], ["LUMEN", 5600, 170]], meta_base: "MATRICULAS", status: "PRONTA_ENCERRAR" },
    { cam: "CAM-022", nome: "Rematrícula antecipada — Técnico", produto: "TECNICO", tipo: "COMERCIAL", ini: -16, fim: 5, eps: [["LUMEN", 2900, 95]], meta_base: "MATRICULAS", status: "EM_EXECUCAO" },
    { cam: "CAM-023", nome: "Ativação de leads frios — base do mês anterior", produto: "POS_GRADUACAO", tipo: "COMERCIAL", ini: -12, fim: 9, eps: [["VOXA", 4200, 120], ["PRISMA", 3300, 85]], meta_base: "MATRICULAS", status: "EM_EXECUCAO" }
  ];

  // qualidade relativa de cada EPS (afeta alo/efetividade/conversao)
  const FORCA = { VOXA: 1.08, LUMEN: 0.97, PRISMA: 0.9 };

  const funil = [];
  const serie = [];
  const tabulacao = [];
  const base = dia(-1);

  PLANO.forEach(p => {
    p.eps.forEach(([eps, mailing, meta]) => {
      const k = FORCA[eps];
      const encerrada = p.fim < 0;
      const corridos = Math.max(1, Math.min(0, p.fim) - p.ini + (encerrada ? 1 : 0));
      const total = p.fim - p.ini + 1;
      const avanco = encerrada ? 1 : corridos / total;

      const enviado = Math.round(mailing * entre(0.96, 0.995));
      const acionados = Math.round(enviado * entre(0.84, 0.93) * avanco);
      const tentativas = Math.round(acionados * entre(2.6, 3.4));
      const trabalhados = Math.round(acionados * entre(0.9, 0.97));
      const alo = Math.round(trabalhados * entre(0.36, 0.44) * k);
      const efetivos = Math.round(alo * entre(0.58, 0.68) * k);
      const vendas = Math.round(efetivos * entre(0.11, 0.15) * k);
      const matriculas = Math.round(vendas * entre(0.66, 0.78));
      const reacionados = Math.round(acionados * entre(0.42, 0.55));

      // faixas de tentativas por CPF
      const f1 = acionados * entre(0.24, 0.3), f2 = acionados * entre(0.2, 0.24), f3 = acionados * entre(0.15, 0.19);
      const f45 = acionados * entre(0.14, 0.18), f610 = acionados * entre(0.07, 0.1);
      const f11 = Math.max(0, acionados - f1 - f2 - f3 - f45 - f610);
      const faixas = { "1": Math.round(f1), "2": Math.round(f2), "3": Math.round(f3), "4-5": Math.round(f45), "6-10": Math.round(f610), "11+": Math.round(f11) };

      const realizado = p.meta_base === "VENDAS" ? vendas : matriculas;
      const metaProp = encerrada ? meta : Math.round(meta);

      funil.push({
        codigo_campanha: p.cam, eps, produto: p.produto, tipo_acao: p.tipo,
        status_apuracao: encerrada ? "FINAL" : "PARCIAL",
        periodo_ini: dia(p.ini), periodo_fim: dia(p.fim), janela_fim: dia(p.fim + 15),
        dt_base: base, fonte_funil: p.produto === "POS_GRADUACAO" ? "VIEW_FUNIL" : "LEAD_A_LEAD", fonte_matricula: "BASE_MATRICULA",
        mailing, mailing_enviado: enviado, leads_acionados: acionados, tentativas, trabalhados,
        alo, efetivos, vendas, matriculas, alunos: matriculas, leads_reacionados: reacionados,
        faixas_tentativas: p.produto === "POS_GRADUACAO" ? null : faixas,
        meta_base: p.meta_base, meta_eps: metaProp, atingimento: (realizado / metaProp) * 100,
        dt_apuracao: encerrada ? instante(p.fim + 2, 8, 5) : instante(0, 9, 4),
        nome_campanha: p.nome, status_campanha: p.status
      });

      // serie diaria: distribui o realizado pelos dias corridos
      const dias = encerrada ? total : corridos;
      const pesos = Array.from({ length: dias }, (_, i) => {
        const d = new Date(hoje); d.setDate(d.getDate() + p.ini + i);
        const fds = d.getDay() === 0 || d.getDay() === 6;
        return d.getDay() === 0 ? 0.03 : d.getDay() === 6 ? entre(0.45, 0.6) : entre(0.85, 1.15) * (i < 4 ? 1.25 : 1);
      });
      const soma = pesos.reduce((a, b) => a + b, 0);
      let rt = tentativas, rv = vendas, rm = matriculas;
      pesos.forEach((w, i) => {
        const ult = i === dias - 1;
        const t = ult ? rt : Math.round(tentativas * w / soma);
        const v = ult ? rv : Math.min(rv, Math.round(vendas * w / soma));
        const m = ult ? rm : Math.min(rm, Math.round(matriculas * w / soma));
        rt -= t; rv -= v; rm -= m;
        serie.push({ codigo_campanha: p.cam, eps, dia: dia(p.ini + i), tentativas: t, vendas: v, matriculas: m });
      });

      // esteira: matriculas que chegam depois do fechamento
      if (encerrada) {
        for (let i = 1; i <= 6; i++) {
          const m = Math.round(matriculas * entre(0.004, 0.012));
          if (m) serie.push({ codigo_campanha: p.cam, eps, dia: dia(p.fim + i), tentativas: 0, vendas: 0, matriculas: m });
        }
      }

      // tabulacoes
      const naoTrab = Math.max(0, enviado - trabalhados);
      const semContato = Math.max(0, trabalhados - alo);
      const T = [
        ["VENDA", "Contato efetivo", "Venda", "Inscrição confirmada", vendas],
        ["RETORNO", "Contato efetivo", "Retorno", "Agendou nova ligação", Math.round(efetivos * 0.22)],
        ["RECUSA", "Contato efetivo", "Recusa", "Sem interesse no momento", Math.round(efetivos * 0.31)],
        ["RECUSA", "Contato efetivo", "Recusa", "Valor da mensalidade", Math.round(efetivos * 0.17)],
        ["RECUSA", "Contato efetivo", "Recusa", "Já estuda em outra instituição", Math.round(efetivos * 0.08)],
        ["SEM_CONTATO", "Sem contato", "Não atende", "Caixa postal", Math.round(semContato * 0.58)],
        ["SEM_CONTATO", "Sem contato", "Não atende", "Chamada não completada", Math.round(semContato * 0.3)],
        ["CONTATO_INVALIDO", "Contato inválido", "Número inexistente", "", Math.round(semContato * 0.09)],
        ["OUTROS", "Outros", "Terceiro atendeu", "", Math.round(alo - efetivos)],
        ["NAO_TRABALHADO", "Não trabalhado", "Sem tentativa", "", naoTrab]
      ];
      T.forEach(([classe, t1, t2, t3, leads]) => {
        if (leads > 0) tabulacao.push({
          codigo_campanha: p.cam, eps, classificacao: classe,
          tabulacao_1: t1, tabulacao_2: t2, tabulacao_3: t3 || null,
          interacoes: classe === "NAO_TRABALHADO" ? 0 : Math.round(leads * entre(1.6, 3.1)), leads
        });
      });
    });
  });

  // ---- /api/internal/dashboard (aba Historico) ----
  const ENCERRAMENTO = {
    "CAM-014": ["SUCESSO", "Bateu 73% da meta de matrículas com custo por matrícula 18% abaixo da média do semestre.", "A VOXA converteu melhor nos primeiros 5 dias; a Lumen recuperou na segunda semana com reacionamento.", "Concentrar o mailing nos primeiros dias após a inscrição: a conversão cai pela metade depois do 7º dia."],
    "CAM-016": ["SUCESSO", "Incentivo superou a meta de vendas na VOXA (124%).", "O incentivo por venda acelerou a efetividade; a Prisma ficou abaixo por falta de posições de atendimento.", "Validar a capacidade da EPS antes do go-live, não só a meta."],
    "CAM-017": ["OPORTUNIDADE_MELHORIA", "Resultado de 51% da meta, com alô abaixo do esperado.", "Base de boletos vencidos tinha muitos telefones desatualizados (4% de contato inválido).", "Higienizar telefones antes de enviar o mailing para as EPS."]
  };
  const campanhasDash = PLANO.map(p => {
    const enc = ENCERRAMENTO[p.cam];
    const porEps = {};
    p.eps.forEach(([eps, , meta]) => { porEps[eps] = { meta }; });
    return {
      codigo_campanha: p.cam, nome_campanha: p.nome, produto: p.produto, tipo_acao: p.tipo,
      subtipo_acao: p.tipo === "COMERCIAL" ? "REOFERTA" : null,
      status_campanha: enc ? "ENCERRADA_EDUNOVA" : (p.fim < 0 ? "EM_ENCERRAMENTO" : "EM_EXECUCAO_EPS"),
      dt_criacao: dia(p.ini - 9), dt_inicio_prevista: dia(p.ini), dt_fim_prevista: dia(p.fim),
      escopos: [{ supercanal: "DIGITAL", modalidade: p.produto === "TECNICO" ? "PRESENCIAL" : "EAD" }],
      eps: p.eps.map(([e], j) => ({
        eps: e, liberada_para_eps: true, dt_liberacao_eps: dia(p.ini - 2),
        dt_go_live: dia(p.ini + (p.cam === "CAM-017" && j === 1 ? 2 : 0)),
        dt_fechamento_eps: p.fim < 0 ? dia(p.fim + 1) : null
      })), por_eps: porEps, metas: { base: p.meta_base },
      marcos: { cadastro: dia(p.ini - 9), envio_comercial: dia(p.ini - 8), validacao_comercial: dia(p.ini - 6), liberacao_eps: dia(p.ini - 3), go_live: dia(p.ini) },
      encerramento: enc ? { classificacao_resultado: enc[0], resumo: enc[1], analise_resultado: enc[2], aprendizados: enc[3], dt_encerramento: dia(p.fim + 4) } : null,
      copys: [], diario: []
    };
  });
  window.DEMO_DASHBOARD = { quantidade: campanhasDash.length, campanhas: campanhasDash };

  window.DEMO_APURACAO = {
    funil,
    serie_diaria: serie,
    tabulacao,
    ultima_execucao: {
      resultado: "OK",
      mensagem: "Rodada concluída: 5 campanha(s) x EPS apuradas, 1 pendência.",
      dt_base: base,
      dt_execucao: instante(0, 9, 4)
    },
    pendencias: [
      {
        codigo_campanha: "CAM-022", eps: "LUMEN", resultado: "PENDENCIA", motivo: "MAILING_SEM_CAM",
        mensagem: "2 arquivos de mailing chegaram sem o código CAM no nome. O robô separou os arquivos e avisou o Planejamento por e-mail.",
        dt_base: base, dt_execucao: instante(0, 8, 4)
      }
    ]
  };
})();
