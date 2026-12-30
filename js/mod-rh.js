/* RH — todos solicitam (troca de plantão, extra, RPA, justificativa de ponto, atestado, falta, banco de horas);
   gestores autorizam. Quem participa do pedido não autoriza (o banco impede).
   Pedido autorizado de troca, extra, atestado, falta ou banco de horas entra sozinho na escala. */
(function () {
  'use strict';
  const U = window.UPA, esc = U.esc;
  const TIPOS = { troca: 'Troca de plantão', extra: 'Plantão extra', rpa: 'RPA', ponto: 'Justificativa de ponto', atestado: 'Atestado médico', falta: 'Falta', bh: 'Banco de horas (folga)' };
  const NA_ESCALA = ['troca', 'extra', 'atestado', 'falta', 'bh'];
  const mesma = m => String(m || '').trim() !== '' && String(m).trim() === String(U.ctx.matricula || '').trim();
  const participa = r => r.criado_por === U.ctx.id || (r.tipo === 'troca' && mesma(r.segundo_matricula)) || (r.tipo === 'falta' && mesma((r.dados || {}).matriculaFalta));
  const ST = { aguardando_colega: ['Aguardando colega', 'amarelo'], pendente: ['Aguardando autorização', 'azul'], autorizada: ['Autorizada', 'verde'], recusada: ['Recusada', 'vermelho'], cancelada: ['Cancelada', ''] };
  const TURNO_R = ['Dia (07h–19h)', 'Noite (19h–07h)', '24h (07h–07h)'];
  const CAMPOS_TIPO = {
    troca: [
      { n: 'dataOrigem', rotulo: 'Dia a ser trocado', tipo: 'date', obrig: true }, { n: 'turnoOrigem', rotulo: 'Turno do dia trocado', tipo: 'select', opcoes: TURNO_R, obrig: true },
      { n: 'dataDest', rotulo: 'Dia em que irá trabalhar', tipo: 'date', obrig: true }, { n: 'turnoDest', rotulo: 'Turno desse dia', tipo: 'select', opcoes: TURNO_R, obrig: true },
      { n: 'membro2Nome', rotulo: 'Nome do 2º membro (colega)', obrig: true, max: 120 }, { n: 'membro2Mat', rotulo: 'Matrícula do 2º membro', obrig: true, max: 20 },
      { n: 'motivo', rotulo: 'Motivo', tipo: 'textarea', max: 400, col: '1 / -1' }],
    extra: [{ n: 'data', rotulo: 'Data do plantão extra', tipo: 'date', obrig: true }, { n: 'turno', rotulo: 'Turno', tipo: 'select', opcoes: TURNO_R, obrig: true }, { n: 'justificativa', rotulo: 'Justificativa', tipo: 'textarea', obrig: true, max: 500, col: '1 / -1' }],
    rpa: [{ n: 'servico', rotulo: 'Serviço prestado', obrig: true, max: 200 }, { n: 'periodo', rotulo: 'Período', obrig: true, max: 80, ph: 'Ex.: 01/10 a 15/10' }, { n: 'valor', rotulo: 'Valor (R$)', tipo: 'number', obrig: true, min: 0, step: '0.01' }, { n: 'banco', rotulo: 'Banco', max: 60 }, { n: 'conta', rotulo: 'Agência / conta', max: 60 }],
    ponto: [{ n: 'data', rotulo: 'Data', tipo: 'date', obrig: true }, { n: 'turno', rotulo: 'Turno', tipo: 'select', opcoes: TURNO_R, obrig: true }, { n: 'texto', rotulo: 'Justificativa', tipo: 'textarea', obrig: true, max: 500, col: '1 / -1' }],
    atestado: [{ n: 'data', rotulo: 'Início do afastamento', tipo: 'date', obrig: true }, { n: 'dias', rotulo: 'Dias de afastamento', tipo: 'number', obrig: true, min: 1, step: '1' }, { n: 'retorno', rotulo: 'Retorno previsto', tipo: 'date' }, { n: 'cid', rotulo: 'CID', max: 20 }, { n: 'medico', rotulo: 'Médico / CRM', max: 120 }, { n: 'obs', rotulo: 'Observações', tipo: 'textarea', max: 300, col: '1 / -1' }],
    falta: [{ n: 'matriculaFalta', rotulo: 'Matrícula de quem faltou', obrig: true, max: 20 }, { n: 'nomeFalta', rotulo: 'Nome de quem faltou', obrig: true, max: 120 }, { n: 'data', rotulo: 'Dia da falta', tipo: 'date', obrig: true }, { n: 'turno', rotulo: 'Turno', tipo: 'select', opcoes: TURNO_R, obrig: true }, { n: 'texto', rotulo: 'Motivo / justificativa', tipo: 'textarea', obrig: true, max: 400, col: '1 / -1' }],
    bh: [{ n: 'data', rotulo: 'Dia da folga', tipo: 'date', obrig: true }, { n: 'turno', rotulo: 'Turno', tipo: 'select', opcoes: TURNO_R, obrig: true }, { n: 'texto', rotulo: 'Observação', tipo: 'textarea', max: 400, col: '1 / -1' }],
  };
  const abs = p => new URL(p, location.href).href;

  function linhasDados(r) {
    const d = r.dados || {}, L = (a, b) => `<tr><td style="width:35%;background:#f0f4fa;font-weight:700">${esc(a)}</td><td>${esc(b || '-')}</td></tr>`;
    const D = U.fmtData;
    switch (r.tipo) {
      case 'troca': return L('Dia a ser trocado', `${D(d.dataOrigem)} — ${d.turnoOrigem}`) + L('Dia a trabalhar (troca)', `${D(d.dataDest)} — ${d.turnoDest}`) + (d.motivo ? L('Motivo', d.motivo) : '') + L('2º membro', `${r.segundo_nome} — ${r.segundo_matricula}`);
      case 'extra': return L('Data do extra', D(d.data)) + L('Turno', d.turno) + L('Justificativa', d.justificativa);
      case 'rpa': return L('Serviço prestado', d.servico) + L('Período', d.periodo) + L('Valor', 'R$ ' + Number(d.valor || 0).toFixed(2).replace('.', ',')) + (d.banco ? L('Banco / conta', `${d.banco} / ${d.conta || ''}`) : '');
      case 'ponto': return L('Data', D(d.data)) + L('Turno', d.turno) + L('Justificativa', d.texto);
      case 'atestado': return L('Início do afastamento', D(d.data)) + L('Dias de afastamento', d.dias) + L('Retorno previsto', d.retorno ? D(d.retorno) : '') + L('CID', d.cid) + L('Médico / CRM', d.medico) + (d.obs ? L('Observações', d.obs) : '') + L('Anexo', r.anexo_path ? 'anexado' : 'não anexado');
      case 'falta': return L('Quem faltou', `${d.nomeFalta} — ${d.matriculaFalta}`) + L('Dia da falta', D(d.data)) + L('Turno', d.turno) + L('Motivo', d.texto);
      case 'bh': return L('Dia da folga', D(d.data)) + L('Turno', d.turno) + (d.texto ? L('Observação', d.texto) : '');
      default: return '';
    }
  }

  async function imprimirDoc(r) {
    let anexo = '';
    if (r.tipo === 'atestado' && r.anexo_path && /\.(png|jpe?g|webp)$/i.test(r.anexo_path)) {
      try { anexo = `<h4 style="margin-top:14px">Cópia do atestado</h4><img src="${await U.urlAssinada('rh-anexos', r.anexo_path, 600)}" style="max-width:100%;max-height:520px;display:block;margin:6px auto;border:1px solid #aaa">`; } catch (e) { /* segue sem a imagem */ }
    }
    const sig = (img, nome, cargo, mat, quando) => `<div class="assin" style="width:30%;vertical-align:top">${img ? `<img src="${img}">` : ''}<div class="linha"><b>${esc(nome)}</b><br>${esc(cargo)}<br>${esc(mat || '')}<br><small>Rio de Janeiro, ${U.fmtDH(quando)}</small></div></div>`;
    U.imprimir(`
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #00008B;padding-bottom:8px;margin-bottom:12px">
        <img src="${abs('img/logo-upa.png')}" style="height:62px"><div style="text-align:center;flex:1"><div style="font-weight:700;text-decoration:underline;color:#00008B">DOCUMENTAÇÃO DE FORMALIZAÇÃO</div><div style="color:#00008B;font-weight:700">${esc(TIPOS[r.tipo]).toUpperCase()}</div></div><img src="${abs('img/logo-gnosis.jpg')}" style="height:54px"></div>
      <h4>1. Identificação do colaborador</h4><table>
        <tr><td style="width:35%;background:#f0f4fa;font-weight:700">Nome</td><td>${esc(r.criado_por_nome)}</td></tr>
        <tr><td style="background:#f0f4fa;font-weight:700">Função</td><td>${esc(r.profissao)}</td></tr>
        <tr><td style="background:#f0f4fa;font-weight:700">Matrícula</td><td>${esc(r.matricula)}</td></tr>
        <tr><td style="background:#f0f4fa;font-weight:700">Setor / unidade</td><td>${esc(r.setor || 'UPA Rocinha')}</td></tr>
        <tr><td style="background:#f0f4fa;font-weight:700">Data de envio</td><td>${U.fmtDH(r.criado_em)}</td></tr>
        <tr><td style="background:#f0f4fa;font-weight:700">Situação</td><td>${ST[r.status][0]}</td></tr></table>
      <h4>2. Dados da solicitação — ${esc(TIPOS[r.tipo])}</h4><table>${linhasDados(r)}</table>${anexo}
      <h4>3. Assinaturas</h4><div style="display:flex;gap:14px;justify-content:space-between">
        ${sig(r.assinatura, r.criado_por_nome, r.profissao, r.matricula, r.criado_em)}
        ${r.tipo === 'troca' ? sig(r.segundo_assinatura, r.segundo_nome, '2º membro da troca', r.segundo_matricula, r.segundo_em) : ''}
        ${r.status === 'autorizada' ? sig(r.assinatura_gestor, r.decidido_por_nome, 'Gestor', '', r.decidido_em) : `<div class="assin" style="width:30%"><i style="color:#888">${r.status === 'recusada' ? 'Recusada: ' + esc(r.decisao_obs || '') : 'Aguardando autorização'}</i></div>`}</div>
      <p style="text-align:center;font-size:10px;color:#888;margin-top:26px">Criado por ${esc(r.criado_por_nome)}${r.decidido_por_nome ? ' · Editado/decidido por ' + esc(r.decidido_por_nome) : ''} · Emitido em ${U.fmtDH(new Date())} | GIUS (Gestão Inteligente nas Unidades de Saúde)</p>`, 'Documento RH');
  }

  /* janela de assinatura (retorna dataURL ou null) */
  function pedirAssinatura(titulo, texto) {
    return new Promise(res => {
      let feito = false; const fim = v => { if (!feito) { feito = true; res(v); } };
      let pad;
      const m = U.modal({ titulo, largura: 460, corpo: `${texto ? `<p style="margin-bottom:8px">${esc(texto)}</p>` : ''}<canvas id="as-cv" width="400" height="140" style="width:100%;border:1.5px dashed var(--gray-300);border-radius:8px;background:#fff"></canvas><div class="ajuda">Assine com o dedo ou o mouse dentro do quadro.</div>`,
        botoes: [{ rotulo: 'Limpar', acao: () => { pad.limpar(); return false; } }, { rotulo: 'Cancelar', acao: () => { fim(null); } },
          { rotulo: 'Confirmar', classe: 'btn-primary', acao: () => { if (pad.vazio()) { U.toast('Faça a assinatura.', 'erro'); return false; } fim(pad.dataUrl()); } }] });
      pad = U.assinatura(m.el.querySelector('#as-cv'));
      m.el.querySelector('.upa-x').addEventListener('click', () => fim(null));
    });
  }

  function nova(el, depois) {
    el.innerHTML = `<div class="cx"><div class="grade2"><div class="campo"><label class="fl">Tipo de solicitação *</label><select id="rh-tipo"><option value="">Selecione...</option>${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
      <div class="campo"><label class="fl">Setor / unidade *</label><input type="text" id="rh-setor" maxlength="80" value="UPA Rocinha"></div></div><div id="rh-campos"></div></div>`;
    let tipo = '', pad = null;
    el.querySelector('#rh-tipo').onchange = e => {
      tipo = e.target.value; const box = el.querySelector('#rh-campos');
      if (!tipo) { box.innerHTML = ''; return; }
      box.innerHTML = U.camposHtml(CAMPOS_TIPO[tipo], tipo === 'falta' ? { matriculaFalta: U.ctx.matricula, nomeFalta: U.ctx.nome } : null, 2) +
        (NA_ESCALA.includes(tipo) ? '<div class="ajuda">Depois de autorizado, o pedido entra sozinho na escala.</div>' : '') +
        (tipo === 'atestado' ? '<label class="fl">Foto ou PDF do atestado (até 5 MB)</label><input type="file" id="rh-anexo" accept="image/*,.pdf">' : '') +
        `<label class="fl">Sua assinatura *</label><canvas id="rh-as" width="400" height="140" style="width:100%;max-width:420px;border:1.5px dashed var(--gray-300);border-radius:8px;background:#fff"></canvas><div class="barra" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" id="rh-lim">Limpar assinatura</button></div>
         <div class="barra"><button class="btn btn-primary" id="rh-env"><i class="fas fa-paper-plane"></i> Enviar solicitação</button></div>
         ${tipo === 'troca' ? '<div class="ajuda">A troca só segue para o gestor depois que o colega indicado assinar (aba "Para eu assinar" no RH dele).</div>' : ''}`;
      pad = U.assinatura(box.querySelector('#rh-as'));
      /* só gestor registra falta de outra pessoa */
      if (tipo === 'falta' && !U.can('rh', 'editar')) ['#f_matriculaFalta', '#f_nomeFalta'].forEach(x => { box.querySelector(x).readOnly = true; });
      box.querySelector('#rh-lim').onclick = () => pad.limpar();
      box.querySelector('#rh-env').onclick = async ev => {
        const v = U.lerCampos(box, CAMPOS_TIPO[tipo]); if (!v) return;
        const setor = el.querySelector('#rh-setor').value.trim();
        if (!setor) { U.toast('Informe o setor.', 'erro'); return; }
        if (pad.vazio()) { U.toast('Assine no quadro antes de enviar.', 'erro'); return; }
        const btn = ev.currentTarget; btn.disabled = true;
        try {
          const reg = { tipo, setor, profissao: U.ctx.funcao, assinatura: pad.dataUrl(), dados: v };
          if (tipo === 'troca') { reg.segundo_nome = v.membro2Nome; reg.segundo_matricula = String(v.membro2Mat).trim(); delete v.membro2Nome; delete v.membro2Mat; }
          const arq = tipo === 'atestado' && box.querySelector('#rh-anexo').files[0];
          if (arq) {
            if (arq.size > 5 * 1024 * 1024) throw new Error('Arquivo maior que 5 MB.');
            reg.anexo_path = await U.enviarArquivo('rh-anexos', `${U.ctx.id}/${Date.now()}_${U.nomeSeguro(arq.name)}`, arq);
          }
          await U.db(window.sb.from('rh_solicitacoes').insert(reg));
          U.toast('Solicitação enviada.'); depois();
        } catch (e) { U.erro(e); } finally { btn.disabled = false; }
      };
    };
  }

  function situacaoEscala(r) {
    if (r.status !== 'autorizada' || !NA_ESCALA.includes(r.tipo)) return '';
    const caixa = (tag, titulo, msg) => `<div style="margin-top:6px"><span class="tag ${tag}">${titulo}</span>${msg ? `<div class="ajuda">${esc(msg)}</div>` : ''}</div>`;
    if (r.escala_status === 'lancado') return caixa('verde', 'Lançado na escala', r.escala_msg);
    if (r.escala_status === 'nao_lancado') return caixa('vermelho', 'Não entrou na escala', r.escala_msg);
    return caixa('amarelo', 'Ainda não está na escala', '');
  }
  function avisoEscala(status, msg) {
    if (status === 'lancado') U.toast('Autorizada e lançada na escala.');
    else U.modal({ titulo: 'Autorizada, mas não entrou na escala', largura: 460, corpo: `<p>${esc(msg)}</p><p style="margin-top:8px">Corrija a escala e toque em <b>Lançar na escala</b> no Histórico.</p>`, botoes: [{ rotulo: 'Entendi', classe: 'btn-primary' }] });
  }

  const cartao = (r, botoes) => `<div class="cx"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><b>${esc(TIPOS[r.tipo])}</b> <span class="tag ${ST[r.status][1]}">${ST[r.status][0]}</span><div class="ajuda">${esc(r.criado_por_nome)} · mat. ${esc(r.matricula)} · ${esc(r.profissao)} · enviada ${U.fmtDH(r.criado_em)}</div></div></div>
      <table style="margin-top:8px">${linhasDados(r)}</table>
      ${r.decisao_obs ? `<div class="ajuda">Observação do gestor: ${esc(r.decisao_obs)}</div>` : ''}
      ${r.decidido_por_nome ? `<div class="ajuda">Decisão de ${esc(r.decidido_por_nome)} em ${U.fmtDH(r.decidido_em)}</div>` : ''}
      ${situacaoEscala(r)}
      <div class="barra" style="margin:8px 0 0">${botoes}</div></div>`;

  async function minhas(el) {
    const l = await U.db(window.sb.from('rh_solicitacoes').select('*').eq('criado_por', U.ctx.id).order('criado_em', { ascending: false }).limit(100));
    el.innerHTML = l.length ? l.map(r => cartao(r, `${r.status === 'autorizada' ? `<button class="btn btn-ghost btn-sm" data-pr="${r.id}"><i class="fas fa-print"></i> Documento</button>` : ''}${['aguardando_colega', 'pendente'].includes(r.status) ? `<button class="btn btn-ghost btn-sm" data-cn="${r.id}"><i class="fas fa-ban"></i> Cancelar</button>` : ''}${r.anexo_path ? `<button class="btn btn-ghost btn-sm" data-an="${r.anexo_path}"><i class="fas fa-paperclip"></i> Anexo</button>` : ''}`)).join('') : '<div class="vazio">Você ainda não fez solicitações.</div>';
    ligar(el, l, () => minhas(el));
  }

  async function paraAssinar(el) {
    const l = (await U.db(window.sb.from('rh_solicitacoes').select('*').eq('status', 'aguardando_colega').eq('segundo_matricula', U.ctx.matricula).order('criado_em')));
    el.innerHTML = l.length ? l.map(r => cartao(r, `<button class="btn btn-green btn-sm" data-as="${r.id}"><i class="fas fa-signature"></i> Assinar troca</button>`)).join('') : '<div class="vazio">Nenhuma troca aguardando a sua assinatura.</div>';
    el.querySelectorAll('[data-as]').forEach(b => b.onclick = async () => {
      const a = await pedirAssinatura('Assinar troca de plantão', 'Ao assinar você confirma que concorda com a troca.'); if (!a) return;
      try { await U.db(window.sb.rpc('rh_colega_assinar', { p_id: b.dataset.as, p_assinatura: a })); U.toast('Troca assinada. Enviada ao gestor.'); paraAssinar(el); } catch (e) { U.erro(e); }
    });
  }

  async function autorizar(el) {
    const l = await U.db(window.sb.from('rh_solicitacoes').select('*').order('criado_em', { ascending: false }).limit(300));
    const pend = l.filter(r => r.status === 'pendente'), resto = l.filter(r => r.status !== 'pendente' && r.status !== 'aguardando_colega');
    el.innerHTML = `<div class="section-title">Aguardando autorização (${pend.length})</div>` +
      (pend.map(r => cartao(r, r.criado_por === U.ctx.id ? '<span class="ajuda">Você não pode autorizar a própria solicitação.</span>' : participa(r) ? '<span class="ajuda">Você participa deste pedido: outro gestor precisa autorizar.</span>' : `<button class="btn btn-green btn-sm" data-ok="${r.id}"><i class="fas fa-check"></i> Autorizar</button><button class="btn btn-ghost btn-sm" data-no="${r.id}"><i class="fas fa-xmark"></i> Recusar</button>${r.anexo_path ? `<button class="btn btn-ghost btn-sm" data-an="${r.anexo_path}"><i class="fas fa-paperclip"></i> Anexo</button>` : ''}`)).join('') || '<div class="vazio">Nada pendente.</div>') +
      `<div class="section-title" style="margin-top:18px">Histórico</div>` + (resto.map(r => cartao(r, `${r.status === 'autorizada' && NA_ESCALA.includes(r.tipo) && r.escala_status !== 'lancado' && !participa(r) ? `<button class="btn btn-primary btn-sm" data-lan="${r.id}"><i class="fas fa-calendar-check"></i> Lançar na escala</button>` : ''}<button class="btn btn-ghost btn-sm" data-pr="${r.id}"><i class="fas fa-print"></i> Documento</button>${r.anexo_path ? `<button class="btn btn-ghost btn-sm" data-an="${r.anexo_path}"><i class="fas fa-paperclip"></i> Anexo</button>` : ''}`)).join('') || '<div class="vazio">—</div>');
    el.querySelectorAll('[data-ok]').forEach(b => b.onclick = async () => {
      const a = await pedirAssinatura('Autorizar solicitação', 'Assine para autorizar.'); if (!a) return;
      try {
        await U.db(window.sb.rpc('rh_decidir', { p_id: b.dataset.ok, p_aprovar: true, p_obs: null, p_assinatura: a }));
        const x = (await U.db(window.sb.from('rh_solicitacoes').select('*').eq('id', b.dataset.ok).limit(1)))[0] || {};
        if (x.escala_status) avisoEscala(x.escala_status, x.escala_msg); else U.toast('Solicitação autorizada.');
        autorizar(el);
      } catch (e) { U.erro(e); }
    });
    el.querySelectorAll('[data-lan]').forEach(b => b.onclick = async () => {
      if (!await U.confirmar('Lançar este pedido na escala agora?', 'Lançar')) return;
      b.disabled = true;
      try { const x = await U.db(window.sb.rpc('rh_lancar_escala', { p_id: b.dataset.lan })); avisoEscala(x.status, x.mensagem); autorizar(el); } catch (e) { U.erro(e); b.disabled = false; }
    });
    el.querySelectorAll('[data-no]').forEach(b => b.onclick = async () => {
      const m = await U.pedirMotivo('Recusar solicitação', 'Informe o motivo da recusa.'); if (!m) return;
      try { await U.db(window.sb.rpc('rh_decidir', { p_id: b.dataset.no, p_aprovar: false, p_obs: m, p_assinatura: null })); U.toast('Solicitação recusada.'); autorizar(el); } catch (e) { U.erro(e); }
    });
    ligar(el, l, () => autorizar(el));
  }

  function ligar(el, lista, recarregar) {
    el.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => imprimirDoc(lista.find(r => r.id === b.dataset.pr)));
    el.querySelectorAll('[data-an]').forEach(b => b.onclick = () => U.abrirArquivo('rh-anexos', b.dataset.an));
    el.querySelectorAll('[data-cn]').forEach(b => b.onclick = async () => {
      if (!await U.confirmar('Cancelar esta solicitação?', 'Cancelar solicitação', true)) return;
      try { await U.db(window.sb.rpc('rh_cancelar', { p_id: b.dataset.cn })); U.toast('Solicitação cancelada.'); recarregar(); } catch (e) { U.erro(e); }
    });
  }

  /* Relatório do mês: trocas, extras e RPAs por colaborador (só gestores) */
  async function relatorioMes(el) {
    const hoje = new Date(), MES0 = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}`;
    let todas = [];
    try { todas = await U.db(window.sb.from('rh_solicitacoes').select('*').in('tipo', ['troca', 'extra', 'rpa']).order('criado_em', { ascending: false }).limit(2000)); } catch (e) { U.erro(e); }
    const estilo = 'padding:9px;border:1.5px solid var(--gray-200);border-radius:6px;font-size:15px';
    el.innerHTML = `<div class="cx"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">
        <div><label class="fl">Mês</label><input type="month" id="rl-mes" value="${MES0}" style="${estilo}"></div>
        <div><label class="fl">Tipo</label><select id="rl-tipo" style="${estilo}"><option value="">Troca, extra e RPA</option><option value="troca">Troca</option><option value="extra">Extra</option><option value="rpa">RPA</option></select></div>
        <div><label class="fl">Situação</label><select id="rl-st" style="${estilo}"><option value="autorizada">Só autorizadas</option><option value="">Todas</option></select></div></div></div><div id="rl-corpo"></div>`;
    const dataRef = r => { const d = r.dados || {}; return r.tipo === 'troca' ? [d.dataOrigem, d.dataDest] : r.tipo === 'extra' ? [d.data] : [String(r.criado_em).slice(0, 10)]; };
    const detalhe = r => { const d = r.dados || {}; return r.tipo === 'troca' ? `Dia ${U.fmtData(d.dataOrigem)} (${d.turnoOrigem}) ↔ ${U.fmtData(d.dataDest)} (${d.turnoDest}) com ${r.segundo_nome} (${r.segundo_matricula})` : r.tipo === 'extra' ? `${U.fmtData(d.data)} · ${d.turno}` : `${d.servico || ''} · ${d.periodo || ''} · R$ ${Number(d.valor || 0).toFixed(2).replace('.', ',')}`; };
    const desenhar = () => {
      const mes = el.querySelector('#rl-mes').value, tipo = el.querySelector('#rl-tipo').value, st = el.querySelector('#rl-st').value;
      const l = todas.filter(r => (!tipo || r.tipo === tipo) && (!st || r.status === st) && dataRef(r).some(x => String(x || '').slice(0, 7) === mes))
        .sort((a, b) => (a.criado_por_nome || '').localeCompare(b.criado_por_nome || '', 'pt-BR') || String(a.criado_em).localeCompare(String(b.criado_em)));
      const por = {}; l.forEach(r => { const k = r.criado_por_nome + '|' + r.matricula; (por[k] = por[k] || { nome: r.criado_por_nome, mat: r.matricula, troca: 0, extra: 0, rpa: 0 })[r.tipo]++; });
      const resumo = Object.values(por).sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR'));
      const cabR = ['Colaborador', 'Matrícula', 'Trocas', 'Extras', 'RPAs'], linR = resumo.map(x => [x.nome, x.mat, x.troca, x.extra, x.rpa]);
      const cabD = ['Colaborador', 'Matrícula', 'Tipo', 'Detalhe', 'Situação', 'Pedido em', 'Decidido por'], linD = l.map(r => [r.criado_por_nome, r.matricula, TIPOS[r.tipo], detalhe(r), ST[r.status][0], U.fmtDH(r.criado_em), r.decidido_por_nome || '']);
      const tab = (cab, lin) => `<table class="tb"><thead><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${lin.map(x => `<tr>${x.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
      const sem = !l.length, tituloMes = mes.split('-').reverse().join('/');
      el.querySelector('#rl-corpo').innerHTML = `<div class="barra" style="margin:10px 0"><button class="btn btn-ghost" id="rl-xr">Baixar resumo (Excel)</button><button class="btn btn-ghost" id="rl-xd">Baixar detalhado (Excel)</button><button class="btn btn-primary" id="rl-pr"><i class="fas fa-print"></i> Imprimir</button></div>
        <div class="cx"><h4>Resumo por colaborador — ${esc(tituloMes)}</h4>${sem ? '<div class="vazio">Nada neste filtro.</div>' : tab(cabR, linR)}</div>
        <div class="cx"><h4>Detalhe</h4>${sem ? '<div class="vazio">Nada neste filtro.</div>' : tab(cabD, linD)}</div>`;
      const q = id => el.querySelector(id), nome = `rh_${mes}`;
      q('#rl-xr').onclick = () => { if (sem) U.toast('Nada para baixar.', 'erro'); else U.baixarCsv(nome + '_resumo.csv', cabR, linR); };
      q('#rl-xd').onclick = () => { if (sem) U.toast('Nada para baixar.', 'erro'); else U.baixarCsv(nome + '_detalhe.csv', cabD, linD); };
      q('#rl-pr').onclick = () => { if (sem) { U.toast('Nada para imprimir.', 'erro'); return; } U.imprimir(U.cabecalho('Trocas, extras e RPAs', 'UPA Rocinha · ' + tituloMes) + '<h3>Resumo por colaborador</h3>' + tab(cabR, linR) + '<h3 style="margin-top:14px">Detalhe</h3>' + tab(cabD, linD) + U.rodape(U.ctx.nome), 'Relatório RH do mês'); };
    };
    ['#rl-mes', '#rl-tipo', '#rl-st'].forEach(id => { el.querySelector(id).onchange = desenhar; });
    desenhar();
  }

  U.registrar({
    id: 'rh', label: 'RH', icone: 'fa-id-badge', cor: 'c-rh',
    home() {
      U.vigiar(async () => {
        const a = await U.db(window.sb.from('rh_solicitacoes').select('id').eq('status', 'aguardando_colega').eq('segundo_matricula', U.ctx.matricula));
        U.pendencia('rh_ass', 'rh', 'ass', a.length, `${a.length === 1 ? '1 troca de plantão aguarda' : a.length + ' trocas de plantão aguardam'} a sua assinatura`);
        if (U.can('rh', 'editar')) {
          const p = (await U.db(window.sb.from('rh_solicitacoes').select('id, criado_por, tipo, segundo_matricula, dados').eq('status', 'pendente'))).filter(r => !participa(r));
          U.pendencia('rh_aut', 'rh', 'aut', p.length, `${p.length === 1 ? '1 solicitação aguarda' : p.length + ' solicitações aguardam'} a sua autorização`);
        }
      });
    },
    async render(el) {
      let ctl;
      const pede = U.can('rh', 'criar');
      /* quem não faz pedidos só vê "Para eu assinar" se houver uma troca esperando a assinatura dele */
      const assina = pede || (await U.db(window.sb.from('rh_solicitacoes').select('id').eq('status', 'aguardando_colega').eq('segundo_matricula', U.ctx.matricula))).length > 0;
      const abas = [];
      if (pede) abas.push({ id: 'nova', rotulo: 'Nova solicitação', render: c => nova(c, () => ctl.abrir('min')) }, { id: 'min', rotulo: 'Minhas solicitações', render: minhas });
      if (assina) abas.push({ id: 'ass', rotulo: 'Para eu assinar', render: paraAssinar });
      if (U.can('rh', 'editar')) abas.push({ id: 'aut', rotulo: 'Autorizações (gestores)', render: autorizar }, { id: 'rel', rotulo: 'Relatório do mês', render: relatorioMes });
      if (!abas.length) { el.innerHTML = '<div class="vazio">Nada disponível para o seu acesso no momento.</div>'; return; }
      ctl = U.abas(el, abas, !pede && U.can('rh', 'editar') ? 'aut' : undefined);
    },
  });
})();
