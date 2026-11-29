/* Avisos Gerais — quadro de vidro no topo (todos veem; gestores publicam). */
(function () {
  'use strict';
  const U = window.UPA, esc = U.esc;
  const TIPOS = ['Info', 'Importante', 'Urgente', 'Evento', 'Escala', 'Treinamento'];
  const CAMPOS = [
    { n: 'tipo', rotulo: 'Tipo', tipo: 'select', opcoes: TIPOS, obrig: true, semVazio: true },
    { n: 'assunto', rotulo: 'Aviso', tipo: 'textarea', obrig: true, max: 300, linhas: 3 },
    { n: 'status', rotulo: 'Situação', tipo: 'select', opcoes: [['ATIVO', 'Ativo (aparece no topo)'], ['INATIVO', 'Inativo']], semVazio: true },
  ];
  let timer = null;

  async function listar(soAtivos) {
    let q = window.sb.from('avisos').select('*').order('data_hora', { ascending: false }).limit(soAtivos ? 12 : 200);
    if (soAtivos) q = q.eq('status', 'ATIVO');
    return U.db(q);
  }

  const CSS = `
    #banner-cards-wrap.av-quadro{flex:0 0 56%;max-width:56%;min-width:0;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.28);border-radius:16px;padding:12px;overflow:hidden;
      -webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.18)}
    .av-topo{display:flex;align-items:center;gap:8px;color:#fff;font-weight:800;font-size:14px;padding-bottom:8px;margin-bottom:10px;border-bottom:1px solid rgba(255,255,255,.25)}
    .av-num{background:#DC2626;border-radius:20px;font-size:11px;padding:1px 8px}
    .av-ver{margin-left:auto;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);color:#fff;border-radius:20px;font-family:inherit;font-size:11px;font-weight:700;line-height:1;padding:6px 12px;cursor:pointer}
    .av-janela{overflow:hidden}
    #banner-cards-wrap .carousel-track{position:relative}
    #banner-cards-wrap .notice-card{flex:0 0 calc((100% - 10px) / 2);min-width:0;max-width:none;text-align:left;font-family:inherit;cursor:pointer;border-radius:12px;display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start}
    #banner-cards-wrap .notice-card.special{border-color:rgba(255,255,255,.75)}
    #banner-cards-wrap .notice-card.special .nc-tag{background:#fff;color:#B91C1C;border-radius:20px;padding:2px 8px;margin-bottom:6px}
    #banner-cards-wrap .nc-title{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
    #banner-cards-wrap .nc-date{margin-top:4px}
    .av-vazio{color:rgba(255,255,255,.85);font-size:12px;padding:10px 2px}
    @media(max-width:900px){#banner-cards-wrap.av-quadro{flex-basis:60%;max-width:60%}}
    @media(max-width:600px){#banner-cards-wrap.av-quadro{flex:none;max-width:100%;width:100%;align-self:stretch;order:-1}#banner-cards-wrap .notice-card{flex-basis:100%}}`;

  function abrirAviso(a) {
    U.modal({ titulo: a.tipo || 'Aviso', largura: 460,
      corpo: `<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(a.assunto)}</p><div class="ajuda" style="margin-top:10px">${U.fmtDH(a.data_hora)}${a.criado_por_nome ? ' · ' + esc(a.criado_por_nome) : ''}</div>`,
      botoes: [{ rotulo: 'Fechar', classe: 'btn-primary' }] });
  }

  async function carrossel() {
    const quadro = document.getElementById('banner-cards-wrap');
    if (!document.getElementById('av-css')) { const st = document.createElement('style'); st.id = 'av-css'; st.textContent = CSS; document.head.appendChild(st); }
    if (timer) clearInterval(timer);
    let av = [], falhou = false;
    try { av = await listar(true); } catch (e) { falhou = true; }
    if (timer) clearInterval(timer);
    const pode = U.can('avisos', 'criar');
    quadro.classList.add('av-quadro');
    quadro.innerHTML =
      `<div class="av-topo"><i class="fas fa-bell"></i> Avisos Gerais${av.length ? ` <span class="av-num">${av.length}</span>` : ''}<button type="button" class="av-ver">${pode ? 'Publicar / editar' : 'Ver todos'}</button></div>` +
      (falhou ? '<div class="av-vazio">Não foi possível carregar os avisos. Atualize a página.</div>'
        : !av.length ? '<div class="av-vazio">Nenhum aviso no momento.</div>'
          : `<div class="av-janela"><div class="carousel-track" id="banner-cards">${av.map((a, i) => `<button type="button" data-av="${i}" class="notice-card${/urg|import/i.test(a.tipo) ? ' special' : ''}"><div class="nc-tag">${esc(a.tipo)}</div><div class="nc-title">${esc(a.assunto)}</div><div class="nc-date">${U.fmtDH(a.data_hora)}</div></button>`).join('')}</div></div><div class="carousel-dots" id="carousel-dots"></div>`);
    quadro.querySelector('.av-ver').onclick = () => U.go('avisos');
    quadro.querySelectorAll('[data-av]').forEach(b => b.onclick = () => abrirAviso(av[Number(b.dataset.av)]));
    const track = quadro.querySelector('#banner-cards'), dots = quadro.querySelector('#carousel-dots');
    if (!track) return;
    const cartoes = track.children;
    const visiveis = window.matchMedia('(max-width:600px)').matches ? 1 : 2;
    const paradas = Math.max(1, av.length - visiveis + 1);
    if (paradas < 2) return;
    dots.innerHTML = Array.from({ length: paradas }, (_, i) => `<button type="button" class="carousel-dot${i ? '' : ' active'}" aria-label="Aviso ${i + 1}"></button>`).join('');
    let i = 0;
    const ir = n => { i = (n + paradas) % paradas; track.style.transform = `translateX(-${cartoes[i].offsetLeft - cartoes[0].offsetLeft}px)`; dots.querySelectorAll('.carousel-dot').forEach((d, k) => d.classList.toggle('active', k === i)); };
    const rodar = () => { if (timer) clearInterval(timer); timer = setInterval(() => ir(i + 1), 6000); };
    dots.querySelectorAll('.carousel-dot').forEach((d, k) => d.onclick = () => { ir(k); rodar(); });
    /* no celular, arrastar o dedo passa o aviso */
    let x0 = null;
    track.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    track.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { ir(i + (dx < 0 ? 1 : -1)); rodar(); } }, { passive: true });
    rodar();
  }

  U.registrar({
    id: 'avisos', label: 'Avisos Gerais', icone: 'fa-bell', cor: 'c-avisos',
    home: carrossel,
    async render(el) {
      const pode = a => U.can('avisos', a);
      const desenhar = async () => {
        const av = await listar(false);
        el.innerHTML =
          (pode('criar') ? '' : U.leituraAviso('Somente gestores publicam avisos.')) +
          (pode('criar') ? '<div class="barra"><button class="btn btn-primary" id="av-novo"><i class="fas fa-plus"></i> Novo aviso</button></div>' : '') +
          U.tabela([
            { t: 'Tipo', f: a => `<span class="tag ${/urg/i.test(a.tipo) ? 'vermelho' : /import/i.test(a.tipo) ? 'amarelo' : 'azul'}">${esc(a.tipo)}</span>` },
            { t: 'Aviso', f: a => esc(a.assunto) },
            { t: 'Publicado', f: a => `${U.fmtDH(a.data_hora)}<div class="ajuda">${esc(a.criado_por_nome || '')}</div>` },
            { t: 'Situação', f: a => `<span class="tag ${a.status === 'ATIVO' ? 'verde' : ''}">${a.status === 'ATIVO' ? 'Ativo' : 'Inativo'}</span>` },
            ...(pode('editar') || pode('excluir') ? [{ t: '', f: a => `${pode('editar') ? `<button class="btn btn-ghost btn-icone" data-ed="${a.id}" title="Editar"><i class="fas fa-pen"></i></button> ` : ''}${pode('excluir') ? `<button class="btn btn-ghost btn-icone" data-ex="${a.id}" title="Excluir"><i class="fas fa-trash"></i></button>` : ''}` }] : []),
          ], av, 'Nenhum aviso publicado.');
        const novo = el.querySelector('#av-novo');
        const abrir = (reg) => U.formulario({
          titulo: reg ? 'Editar aviso' : 'Novo aviso', campos: CAMPOS, valores: reg || { tipo: 'Info', status: 'ATIVO' }, colunas: 1,
          aoSalvar: async v => {
            if (reg) await U.db(window.sb.from('avisos').update(v).eq('id', reg.id));
            else await U.db(window.sb.from('avisos').insert(v));
            U.toast('Aviso salvo.'); await desenhar(); carrossel();
          },
        });
        if (novo) novo.onclick = () => abrir(null);
        el.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => abrir(av.find(a => String(a.id) === b.dataset.ed)));
        el.querySelectorAll('[data-ex]').forEach(b => b.onclick = async () => {
          if (!await U.confirmar('Excluir este aviso?', 'Excluir', true)) return;
          try { await U.db(window.sb.from('avisos').delete().eq('id', b.dataset.ex)); U.toast('Aviso excluído.'); await desenhar(); carrossel(); } catch (e) { U.erro(e); }
        });
      };
      await desenhar();
    },
  });
})();
