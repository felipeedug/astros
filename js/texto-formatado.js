// Usado pelo site (js/paginas-especialistas.js) e pelo gerador das páginas dos artigos (tools/gerar_artigos.mjs).
const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Textos da página: "## Título", "- item", **negrito**, *itálico* e [texto](https://link);
// linha em branco separa os parágrafos.
const marcas = (t) => escapar(t)
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
export function textoFormatado(texto) {
  const saida = [];
  for (const bloco of String(texto || '').replace(/\r/g, '').split(/\n\s*\n/)) {
    let tipo = null, linhas = [];
    const fechar = () => {
      if (linhas.length) saida.push(tipo === 'lista' ? `<ul>${linhas.map((l) => `<li>${l}</li>`).join('')}</ul>` : `<p>${linhas.join('<br>')}</p>`);
      tipo = null; linhas = [];
    };
    for (const linha of bloco.split('\n').map((l) => l.trim()).filter(Boolean)) {
      if (/^#{1,3} /.test(linha)) { fechar(); saida.push(`<h3>${marcas(linha.replace(/^#+ /, ''))}</h3>`); continue; }
      const item = /^[-•] /.test(linha);
      const novo = item ? 'lista' : 'texto';
      if (tipo && tipo !== novo) fechar();
      tipo = novo;
      linhas.push(marcas(item ? linha.slice(2) : linha));
    }
    fechar();
  }
  return saida.join('');
}
