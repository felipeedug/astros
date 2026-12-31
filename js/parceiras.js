// Indicações e repasses: o mesmo desenho na Central (admin.html) e na página da parceira (parceiras.html).
// Os números vêm prontos do banco (supabase/061): central_das_parceiras() e painel_da_parceira().
// Aqui não se calcula valor nenhum, só se mostra.

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const reais = (centavos) => (Number(centavos || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const dataBR = (d) => (d ? new Date(String(d).length === 10 ? `${d}T12:00:00` : d).toLocaleDateString('pt-BR') : '');
const plural = (n, um, varios) => `${n} ${Number(n) === 1 ? um : varios}`;

export async function carregarCentral(supabase) {
  const { data, error } = await supabase.rpc('central_das_parceiras');
  if (error) throw new Error(/central_das_parceiras|function|schema cache/i.test(error.message)
    ? 'A central ainda não está no banco: rode o arquivo supabase/061_central_das_parceiras.sql no SQL Editor.'
    : error.message);
  return data;
}

export async function carregarPainel(supabase, parceiroId = null) {
  const { data, error } = await supabase.rpc('painel_da_parceira', { p_parceiro: parceiroId || null });
  if (error) throw new Error(error.message);
  return data;
}

// "50% do Membro Fundador · 50% das outras compras (desde 01/12/2026)"
export function textoDasRegras(regras = []) {
  const r = Object.fromEntries(regras.map((x) => [x.categoria, x]));
  const parte = (x, nome) => (x ? `${Number(x.percentual).toLocaleString('pt-BR')}% ${nome}${x.vale_desde ? ` (compras desde ${dataBR(x.vale_desde)})` : ''}` : '');
  return [parte(r.fundador, 'da associação de Membro Fundador'), parte(r.outras, 'das outras compras'),
    r.comunidade ? `${parte(r.comunidade, 'da comunidade')}: no anual, sobre o valor pago; no mensal, todo mês em que a pessoa renovar` : '', 'Horas de Acompanhamento não entram na indicação'].filter(Boolean).join(' · ');
}

// Regras com aceite (supabase/145). Sem o SQL no banco, devolve null e a página segue como antes.
const semSQL = (e) => /does not exist|schema cache|Could not find the function/i.test(e?.message || '');
export async function carregarRegras(supabase, parceiroId = null) {
  const { data, error } = await supabase.rpc('regras_da_parceria', { p_parceiro: parceiroId || null });
  if (error) { if (semSQL(error)) return null; throw new Error(error.message); }
  return data;
}
export async function aceitarRegras(supabase, versao) {
  const { data, error } = await supabase.rpc('aceitar_regras_da_parceria', { p_versao: versao });
  if (error) throw new Error(error.message);
  return data;
}
// Painel: Map de cliente -> data do aceite (null = falta aceitar)
export async function carregarAceites(supabase) {
  const { data, error } = await supabase.rpc('adm_aceites_da_parceria');
  if (error) { if (semSQL(error)) return null; throw new Error(error.message); }
  return new Map(data.map((a) => [a.cliente_id, a.aceito_em]));
}
export const quandoBR = (d) => new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const htmlRegras = (itens) => `<dl class="pc-regras">${itens.map((i) => `<div><dt>${esc(i.titulo)}</dt><dd>${esc(i.texto)}</dd></div>`).join('')}</dl>`;

export function textoFalta(falta) {
  return falta > 0 ? `falta pagar ${reais(falta)}` : falta < 0 ? `pago a mais ${reais(-falta)}` : 'em dia ✓';
}

// Metas da parceria: a 1ª meta é igual para todo mundo (25 Membros Fundadores com pagamento);
// a 2ª é o dobro (50), a 3ª o triplo (75) e assim por diante. O % é sempre sobre a 1ª meta,
// para dar para comparar todo mundo do mesmo jeito.
export function etapaDaMeta(feitos, meta) {
  const base = Number(meta) || 25;
  const f = Number(feitos || 0);
  const batidas = Math.floor(f / base);
  const alvo = (batidas + 1) * base;
  return { base, feitos: f, batidas, proxima: batidas + 1, alvo, faltam: alvo - f, pct: Math.round((f / base) * 100) };
}

// "1ª meta batida · rumo à 2ª: 31 de 50" ou "Faltam 7 para a 1ª meta"
export function textoEtapa(e) {
  if (!e.batidas) return `Faltam ${e.faltam} para a 1ª meta`;
  return `🎉 ${e.batidas === 1 ? '1ª meta batida' : `${e.batidas} metas batidas`} · rumo à ${e.proxima}ª: ${e.feitos} de ${e.alvo}`;
}

// "18 de 25 · 72%"; depois da 1ª meta, "31 · 124%" (o % é sempre sobre a 1ª meta)
export function numeroEtapa(e) {
  return e.batidas ? `${e.feitos} · ${e.pct}%` : `${e.feitos} de ${e.base} · ${e.pct}%`;
}

// Barra até a próxima meta, com um risquinho em cada meta já batida
export function htmlBarraEtapa(e, classe) {
  const cheio = Math.min(100, (e.feitos / e.alvo) * 100);
  const marcos = Array.from({ length: e.batidas }, (_, i) => `<i class="pc-marco" style="left:${(((i + 1) * e.base) / e.alvo) * 100}%"></i>`).join('');
  return `<span class="${classe}" aria-hidden="true" style="position:relative"><span style="width:${cheio.toFixed(1)}%"></span>${marcos}</span>`;
}

// Tabela do Painel: "18 de 25 · 72%" (sempre sobre a 1ª meta)
export function textoMeta(t) {
  if (!t.meta) return '';
  const e = etapaDaMeta(t.fundadores_pagos, t.meta);
  return `${numeroEtapa(e)}${e.batidas ? ' 🎉' : ''}`;
}

export function htmlMeta(t) {
  if (!t.meta) return '';
  const e = etapaDaMeta(t.fundadores_pagos, t.meta);
  return `<div class="pc-meta${e.batidas ? ' pc-meta--batida' : ''}">
    <div class="pc-meta-topo"><span>1ª meta: ${e.base} Membros Fundadores</span><strong>${numeroEtapa(e)}</strong></div>
    ${htmlBarraEtapa(e, 'pc-meta-barra')}
    <small>${textoEtapa(e)}${e.batidas ? ` (faltam ${e.faltam})` : ''}. Contam as indicações que viraram Membro Fundador com pagamento.</small>
  </div>`;
}

// Resumo de uma parceira: meta, o que entrou, repasse, pago e falta
export function htmlResumoParceira(t) {
  return `${htmlMeta(t)}<div class="pc-resumo">
    <div class="pc-bloco"><span>Indicações</span><strong>${t.pessoas}</strong><small>${plural(t.fundadores, 'virou Membro Fundador', 'viraram Membro Fundador')}</small></div>
    <div class="pc-bloco"><span>Valor que entrou</span><strong>${reais(Number(t.valor_fundador) + Number(t.valor_outras))}</strong><small>Fundador ${reais(t.valor_fundador)} · outras ${reais(t.valor_outras)}</small></div>
    <div class="pc-bloco"><span>Repasse</span><strong>${reais(t.devido)}</strong><small>Fundador ${reais(t.repasse_fundador)} · outras ${reais(t.repasse_outras)}</small></div>
    <div class="pc-bloco"><span>Já pago</span><strong>${reais(t.pago)}</strong></div>
    <div class="pc-bloco pc-bloco--azul"><span>${t.falta < 0 ? 'Pago a mais' : 'Falta pagar'}</span><strong>${reais(Math.abs(t.falta))}</strong>${t.falta === 0 ? '<small>em dia ✓</small>' : ''}</div>
  </div>`;
}

export function htmlRepasses(repasses, { admin = false } = {}) {
  if (!repasses.length) return '<p class="suave" style="margin:.3rem 0">Nenhum repasse registrado ainda.</p>';
  return `<ul class="pc-repasses">${repasses.map((r) => `<li><span>${dataBR(r.pago_em)}</span> <strong>${reais(r.valor)}</strong>
    ${r.observacao ? `<span class="suave">${esc(r.observacao)}</span>` : ''}
    ${admin && r.id ? `<button class="botao botao-leve botao-pequeno botao-perigo" data-excluir-repasse="${r.id}">Excluir</button>` : ''}</li>`).join('')}</ul>`;
}

const linkWhats = (numero) => {
  let d = String(numero || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.length <= 11) d = `55${d}`;
  return `https://wa.me/${d}`;
};

// Uma pessoa indicada: quando chegou, se virou Fundador, o que gerou e o que mais comprou (e quando)
function htmlPessoa(i, { admin }) {
  const outras = (i.compras || []).filter((c) => c.categoria === 'outras');
  const selo = i.fundador
    ? `<span class="selo pc-selo-fundador">★ Membro Fundador${i.fundador_desde ? ` desde ${dataBR(i.fundador_desde)}` : ''}${admin && !i.fundador_pago ? ' · sem pagamento' : ''}</span>`
    : '<span class="selo selo-cinza">Ainda não é Membro Fundador</span>';
  const whats = linkWhats(i.whatsapp);
  return `<li class="pc-pessoa">
    <div class="pc-pessoa-topo">
      <strong>${esc(i.nome)}</strong>
      <span class="suave">chegou em ${dataBR(i.desde)}</span>
    </div>
    <div class="pc-pessoa-selos">${selo}
      ${whats ? `<a class="pc-whats" href="${whats}" target="_blank" rel="noopener">WhatsApp ${esc(i.whatsapp)}</a>` : ''}
      ${admin && i.email ? `<span class="suave pc-email">${esc(i.email)}</span>` : ''}</div>
    <dl class="pc-valores">
      <div><dt>Membro Fundador</dt><dd>${reais(i.valor_fundador)} <span class="suave">→ repasse ${reais(i.repasse_fundador)}</span></dd></div>
      <div><dt>Outras compras</dt><dd>${reais(i.valor_outras)} <span class="suave">→ repasse ${reais(i.repasse_outras)}</span></dd></div>
    </dl>
    ${outras.length ? `<ul class="pc-compras">${outras.map((c) => `<li><span>${dataBR(c.quando)}</span> ${esc(c.descricao)}${c.presente ? ' <span class="suave">(presente que ela(e) deu)</span>' : ''} <span class="suave">· ${reais(c.valor)}</span></li>`).join('')}</ul>`
      : (i.fundador ? '<p class="suave pc-nada">Ainda não comprou mais nada.</p>' : '')}
  </li>`;
}

export function htmlIndicacoes(indicacoes, { admin = false } = {}) {
  if (!indicacoes.length) return '<p class="suave">Ninguém chegou pelo seu link ainda.</p>';
  return `<ul class="pc-pessoas">${indicacoes.map((i) => htmlPessoa(i, { admin })).join('')}</ul>`;
}

// Estilos usados pelas duas páginas (uma vez só)
export function garantirEstilos() {
  if (document.querySelector('#estilos-parceiras')) return;
  document.head.insertAdjacentHTML('beforeend', `<style id="estilos-parceiras">
    .pc-resumo { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: .6rem; margin: .8rem 0; }
    .pc-bloco { display: grid; gap: .2rem; align-content: start; padding: .8rem .9rem; border: 1px solid var(--linha); border-radius: 12px; background: #fff; color: var(--azul-marca); min-width: 0; }
    .pc-bloco span { font-size: .78rem; font-weight: 600; color: var(--texto); }
    .pc-bloco strong { font: 700 1.3rem/1.2 Montserrat, sans-serif; font-variant-numeric: lining-nums tabular-nums; letter-spacing: -.01em; overflow-wrap: anywhere; }
    .pc-bloco small { font-size: .74rem; color: var(--texto); }
    .pc-bloco--azul { background: #1E3A5F; border-color: #1E3A5F; }
    .pc-bloco--azul span, .pc-bloco--azul small { color: #DCE6F2; }
    .pc-bloco--azul strong { color: #F0C75E; }
    .pc-meta { margin: .8rem 0 .2rem; padding: .85rem 1rem; border-radius: 12px; background: #1E3A5F; color: #DCE6F2; }
    .pc-meta-topo { display: flex; flex-wrap: wrap; gap: .2rem .8rem; justify-content: space-between; align-items: baseline; font-size: .85rem; font-weight: 600; }
    .pc-meta-topo strong { color: #F0C75E; font: 700 1.2rem/1.2 Montserrat, sans-serif; font-variant-numeric: lining-nums; }
    .pc-meta-barra { display: block; height: 10px; margin: .55rem 0 .45rem; border-radius: 99px; background: rgba(255, 255, 255, .18); overflow: hidden; }
    .pc-meta-barra span { display: block; height: 100%; border-radius: 99px; background: #F0C75E; }
    .pc-meta small { font-size: .76rem; color: #DCE6F2; }
    .pc-meta--batida .pc-meta-topo strong { color: #F0C75E; }
    .pc-marco { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: rgba(255, 255, 255, .85); }
    .pc-regras { margin: .8rem 0; display: grid; gap: .6rem; }
    .pc-regras div { padding: .7rem .9rem; border-radius: 12px; background: #F4F7FB; }
    .pc-regras dt { font-weight: 700; color: var(--azul-marca); }
    .pc-regras dd { margin: .15rem 0 0; font-size: .92rem; color: #3E4A56; }
    .pc-aceite-ok { color: #1d5a2c; font-weight: 600; margin: 0; }
    .pc-repasses { margin: .4rem 0 .8rem; padding: 0; list-style: none; display: grid; gap: .35rem; }
    .pc-repasses li { display: flex; flex-wrap: wrap; gap: .3rem .7rem; align-items: center; padding: .45rem .7rem; border-radius: 10px; background: #F4F7FB; }
    .pc-pessoas { margin: 0; padding: 0; list-style: none; display: grid; gap: .7rem; }
    .pc-pessoa { padding: .8rem .95rem; border: 1px solid var(--linha); border-radius: 12px; background: #fff; min-width: 0; }
    .pc-pessoa-topo { display: flex; flex-wrap: wrap; gap: .2rem .7rem; align-items: baseline; justify-content: space-between; }
    .pc-pessoa-topo strong { color: var(--azul-marca); overflow-wrap: anywhere; }
    .pc-pessoa-topo .suave, .pc-email { font-size: .8rem; overflow-wrap: anywhere; }
    .pc-pessoa-selos { display: flex; flex-wrap: wrap; gap: .35rem .6rem; align-items: center; margin: .45rem 0; }
    .pc-selo-fundador { background: #FBF0CF; color: #1E3A5F; border: 1px solid rgba(201, 162, 39, .45); }
    .pc-whats { font-size: .82rem; font-weight: 600; color: #1d5a2c; }
    .pc-valores { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: .3rem .8rem; margin: .3rem 0; }
    .pc-valores div { min-width: 0; }
    .pc-valores dt { font-size: .74rem; font-weight: 600; color: var(--texto); }
    .pc-valores dd { margin: 0; font-size: .9rem; color: var(--azul-marca); font-weight: 600; }
    .pc-valores dd .suave { font-weight: 400; font-size: .8rem; }
    .pc-compras { margin: .45rem 0 0; padding: .5rem .7rem; list-style: none; border-radius: 10px; background: #F7F3EE; font-size: .84rem; display: grid; gap: .25rem; }
    .pc-compras li span:first-child { font-weight: 600; color: var(--azul-marca); margin-right: .3rem; }
    .pc-nada { margin: .3rem 0 0; font-size: .8rem; }
    .pc-tabela td, .pc-tabela th { white-space: nowrap; }
    .pc-tabela td:first-child { white-space: normal; min-width: 8rem; }
    .pc-tabela tr.pc-linha-sem td { color: var(--texto); font-style: italic; }
    .pc-tabela tr.pc-linha-total td { font-weight: 700; border-top: 2px solid var(--linha); }
    .pc-falta { font-weight: 700; color: #8a2f1c; }
    .pc-em-dia { color: #1d5a2c; font-weight: 600; }
    .pc-conferencia { margin: .8rem 0; padding: .7rem .9rem; border-radius: 10px; font-size: .85rem; }
    .pc-conferencia.ok { background: #E3F1E1; color: #2B5A2A; }
    .pc-conferencia.erro { background: #FBEAE5; color: #8a2f1c; }
  </style>`);
}
