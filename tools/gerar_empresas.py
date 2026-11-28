# Gera o catálogo "Entre Estrelas para Empresas" a partir de um único conteúdo:
#   • empresas/index.html  → página do site (entreestrelas.com/empresas)
#   • conteudo/empresas/Entre-Estrelas-para-Empresas.pdf → apresentação para enviar ao RH
# Para mudar um texto: edite CONTEUDO abaixo e rode:  python tools/gerar_empresas.py
import html, pathlib, subprocess, urllib.parse

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
WHATSAPP = "5511959386070"
MSG = "Olá! Quero saber sobre os programas do Entre Estrelas para empresas."
LINK_WPP = f"https://wa.me/{WHATSAPP}?text={urllib.parse.quote(MSG)}"

CONTEUDO = {
  "titulo": "Autoconhecimento para equipes que se entendem melhor.",
  "sub": "Programas para departamentos que unem análises individuais e encontros conduzidos por especialistas em desenvolvimento humano. Cada pessoa entende melhor como pensa, sente e se comunica, e a equipe aprende a trabalhar com as diferenças.",
  "por_que": [
    ("🧭", "Análise individual para cada pessoa", "Uma leitura sensível e pessoal sobre talentos, desafios e forma de se comunicar, em linguagem simples."),
    ("🤝", "Encontros práticos com a equipe", "Dinâmicas conduzidas por especialistas, para levar o que cada um descobriu para o dia a dia do trabalho."),
    ("🔒", "Sigilo e respeito", "Cada pessoa recebe a própria análise. A empresa recebe apenas a visão do grupo, com o consentimento de todos."),
  ],
  "como": [
    ("Conversa inicial", "Entendemos com o RH ou a liderança o momento da equipe e o objetivo do programa."),
    ("Análises individuais", "Cada participante faz um cadastro simples (data, hora e local de nascimento) e recebe a sua análise pessoal."),
    ("Encontro com a equipe", "Online ou presencial, com dinâmicas sobre o tema escolhido."),
    ("Devolutiva para a liderança", "Visão do grupo, pontos de atenção e próximos passos sugeridos."),
  ],
  "programas": [
    {"nome": "Comunicação que conecta", "icone": "💬",
     "para": "Equipes com ruídos, atritos ou dificuldade de alinhamento.",
     "objetivo": "Entender o estilo de comunicação de cada pessoa e criar acordos de convivência que funcionem para todos.",
     "inclui": ["Análise individual: como você se comunica e o que precisa para ser compreendido", "Encontro de 2 horas sobre estilos de comunicação e como se adaptar ao outro", "Acordos de comunicação da equipe, construídos juntos"]},
    {"nome": "Reconhecimento e talentos", "icone": "⭐",
     "para": "Equipes que precisam de mais engajamento e motivação.",
     "objetivo": "Reconhecer o que cada um tem de melhor e valorizar as diferenças dentro do time.",
     "inclui": ["Análise individual: talentos naturais e o que motiva cada pessoa", "Dinâmica de reconhecimento entre colegas", "Mapa de talentos da equipe, em visão de grupo, para a liderança"]},
    {"nome": "Carreira e propósito", "icone": "🌱",
     "para": "Programas de desenvolvimento, PDI e momentos de mudança.",
     "objetivo": "Ajudar cada pessoa a enxergar seus caminhos de crescimento e o que dá sentido ao seu trabalho.",
     "inclui": ["Análise individual: carreira, vocação e amadurecimento profissional", "Encontro em grupo sobre propósito e escolhas de carreira", "Conversa individual de devolutiva (opcional)"]},
    {"nome": "Liderança consciente", "icone": "🧭",
     "para": "Gestoras, gestores e futuras lideranças.",
     "objetivo": "Conhecer o próprio estilo de liderança e entender melhor as pessoas da equipe.",
     "inclui": ["Análise individual da liderança: pontos fortes e pontos de atenção", "Leitura do perfil da equipe, em visão de grupo", "Sessão individual com cada líder"]},
  ],
  "formato": [
    ("Formato", "Online ou presencial"),
    ("Turmas", "Até 15 pessoas por encontro. Departamentos maiores, em mais turmas"),
    ("Duração", "Encontros de 2 horas, em um ou mais dias"),
    ("Valores", "Sob consulta, conforme o tamanho da equipe e o formato"),
  ],
  "facilitadores": [
    ("Ana Lia Vandoni", "Desenvolvimento humano e comunicação", "fonts/Participante-Ana%20Lia.jpeg",
     "Trajetória construída em multinacionais, especialista em desenvolvimento humano, educação e comunicação. Sua experiência em liderança e treinamento a tornou referência em traduzir conceitos complexos em uma linguagem simples, envolvente e acessível."),
    ("Mara Muniz", "Educadora · 39 anos de atuação", "fonts/Participante-Mara.jpeg",
     "Educadora formada em Pedagogia, com 39 anos de atuação em autoconhecimento, com atendimentos individuais e empresariais. Aprofundou-se em Psicologia Junguiana, Filosofia e Mitologia. Autora de “O Universo e Eu”."),
    ("Jussara Macedo", "Professora · Escolas e educação", "fonts/Participante-Jussara.jpeg",
     "Socióloga, pós-graduada em Sociopsicologia e psicanalista. Professora, dedica-se a processos reflexivos sobre as relações humanas e a singularidade de cada pessoa. É a referência do Entre Estrelas para escolas e instituições de ensino."),
    ("Felipe Gonçalves", "Fundador do Entre Estrelas", "fonts/Participante-Felipe.jpeg",
     "Cientista da Computação, com pós-graduação em Marketing e Finanças. Atuou em empresas como IBM e Microsoft. PNL Master, com formação em Psicologia Analítica e mais de 500 atendimentos em autoconhecimento."),
  ],
}

e = html.escape
C = CONTEUDO

# ---------------------------------------------------------------- página do site
def pagina():
    por_que = "".join(f'<div class="ponto"><span class="ponto-icone">{i}</span><h3>{e(t)}</h3><p>{e(d)}</p></div>' for i, t, d in C["por_que"])
    como = "".join(f'<li><span class="passo-num">{n}</span><div><h3>{e(t)}</h3><p>{e(d)}</p></div></li>' for n, (t, d) in enumerate(C["como"], 1))
    programas = "".join(f'''<article class="programa"><div class="programa-icone">{p["icone"]}</div><h3>{e(p["nome"])}</h3>
      <p class="programa-para"><strong>Para:</strong> {e(p["para"])}</p><p>{e(p["objetivo"])}</p>
      <ul>{"".join(f"<li>{e(i)}</li>" for i in p["inclui"])}</ul></article>''' for p in C["programas"])
    formato = "".join(f'<div><span>{e(r)}</span><strong>{e(v)}</strong></div>' for r, v in C["formato"])
    facil = "".join(f'''<article class="pessoa"><img src="../{f}" alt="Foto de {e(n)}" loading="lazy"><h3>{e(n)}</h3>
      <p class="pessoa-papel">{e(papel)}</p><p>{e(bio)}</p></article>''' for n, papel, f, bio in C["facilitadores"])
    return f'''<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="only light">
  <title>Entre Estrelas para Empresas | Autoconhecimento para equipes</title>
  <meta name="description" content="{e(C["sub"])}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Entre Estrelas para Empresas">
  <meta property="og:description" content="{e(C["titulo"])} Programas de comunicação, reconhecimento, carreira e liderança para departamentos.">
  <meta property="og:url" content="https://entreestrelas.com/empresas/">
  <meta property="og:image" content="https://entreestrelas.com/images/compartilhar/empresas.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">
  <script src="../js/pixel.js?v=20261125-pixel"></script>
  <style>
    *{{box-sizing:border-box}} body{{margin:0;font-family:Montserrat,sans-serif;color:#2C3E50;background:#F7F3EE;line-height:1.6}}
    a{{color:inherit}} h1,h2,h3{{font-family:'Playfair Display',serif;color:#1E3A5F;line-height:1.2;margin:0 0 .6rem}}
    .topo{{display:flex;align-items:center;justify-content:space-between;padding:14px max(5vw,20px);background:#16304D}}
    .topo img{{height:54px}} .topo nav a{{color:#FAF8F5;text-decoration:none;font-weight:600;margin-left:22px}}
    .hero{{position:relative;overflow:hidden;padding:clamp(56px,9vw,110px) max(6vw,20px);color:#FAF8F5;text-align:center;
      background:radial-gradient(circle at 75% 20%,rgba(240,199,94,.22),transparent 40%),linear-gradient(165deg,#23476E,#16304D 60%,#0F2540)}}
    .selo{{display:inline-block;padding:8px 18px;border-radius:999px;background:#F0C75E;color:#16304D;font-weight:800;font-size:13px;letter-spacing:.14em;text-transform:uppercase}}
    .hero h1{{color:#FAF8F5;font-size:clamp(34px,5.4vw,58px);max-width:900px;margin:22px auto 18px}}
    .hero p{{max-width:760px;margin:0 auto;font-size:clamp(16px,2vw,19px);color:#D6DEE8}}
    .botao{{display:inline-block;margin-top:30px;padding:16px 32px;border-radius:999px;background:#F0C75E;color:#16304D;font-weight:800;text-decoration:none}}
    .botao:hover{{background:#E5B843}}
    section.bloco{{padding:clamp(44px,7vw,80px) max(6vw,20px);max-width:1180px;margin:0 auto}}
    .olho{{color:#B8902A;font-weight:800;font-size:13px;letter-spacing:.14em;text-transform:uppercase;margin:0 0 8px}}
    .bloco > h2{{font-size:clamp(28px,3.6vw,40px)}}
    .pontos{{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:20px;margin-top:28px}}
    .ponto{{background:#fff;border-radius:16px;padding:26px;box-shadow:0 8px 24px rgba(30,58,95,.08)}}
    .ponto-icone{{font-size:34px}} .ponto h3{{font-size:21px;margin-top:10px}}
    .passos{{list-style:none;padding:0;margin:28px 0 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}}
    .passos li{{display:flex;gap:16px;align-items:flex-start}}
    .passo-num{{flex:0 0 44px;height:44px;border-radius:50%;background:#1E3A5F;color:#F0C75E;display:flex;align-items:center;justify-content:center;font:700 20px 'Playfair Display',serif}}
    .passos h3{{font-size:19px;margin-bottom:4px}} .passos p{{margin:0}}
    .fundo-azul{{background:linear-gradient(165deg,#1B3A5C,#16304D)}}
    .fundo-azul .bloco > h2{{color:#FAF8F5}} .fundo-azul .olho{{color:#F0C75E}}
    .programas{{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:28px}}
    @media (max-width:760px){{.programas{{grid-template-columns:1fr}}}}
    .programa{{background:#FAF8F5;border-radius:18px;padding:28px;border-top:5px solid #F0C75E}}
    .programa-icone{{font-size:36px}} .programa h3{{font-size:23px;margin-top:8px}}
    .programa-para{{font-size:15px;color:#5A6270}}
    .programa ul{{padding-left:1.2rem;margin:12px 0 0}} .programa li{{margin:.4rem 0}} .programa li::marker{{content:'★  ';color:#C9A227}}
    .formato{{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:26px}}
    .formato div{{background:#fff;border-radius:14px;padding:20px}} .formato span{{display:block;color:#B8902A;font-weight:800;font-size:12px;letter-spacing:.12em;text-transform:uppercase}}
    .formato strong{{color:#1E3A5F;font-size:17px}}
    .pessoas{{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;margin-top:28px}}
    .pessoa{{background:#fff;border-radius:18px;padding:26px;text-align:center;box-shadow:0 8px 24px rgba(30,58,95,.08)}}
    .pessoa img{{width:120px;height:120px;border-radius:50%;object-fit:cover;border:3px solid #F0C75E}}
    .pessoa h3{{font-size:22px;margin-top:12px}} .pessoa-papel{{color:#B8902A;font-weight:700;font-size:14px;margin-top:-4px}}
    .pessoa p{{font-size:15px}}
    .final{{text-align:center;color:#FAF8F5}} .final h2{{color:#FAF8F5;font-size:clamp(28px,4vw,42px)}} .final p{{color:#D6DEE8;max-width:640px;margin:0 auto}}
    .rodape{{text-align:center;padding:26px;color:#5A6270;font-size:14px}}
  </style>
</head>
<body>
  <header class="topo">
    <a href="../index.html" aria-label="Entre Estrelas, início"><img src="../fonts/Logo%20Estrelas%20Novo%20Horizontal.png" alt="Entre Estrelas"></a>
    <nav><a href="../index.html">Site</a><a href="{e(LINK_WPP)}" target="_blank" rel="noopener noreferrer">Fale com a gente</a></nav>
  </header>

  <section class="hero">
    <span class="selo">Entre Estrelas para Empresas</span>
    <h1>{e(C["titulo"])}</h1>
    <p>{e(C["sub"])}</p>
    <a class="botao" href="{e(LINK_WPP)}" target="_blank" rel="noopener noreferrer">Quero conversar sobre a minha equipe</a>
  </section>

  <section class="bloco">
    <p class="olho">Por que o Entre Estrelas</p>
    <h2>Quando cada um se conhece, a equipe se entende.</h2>
    <div class="pontos">{por_que}</div>
  </section>

  <div class="fundo-azul"><section class="bloco">
    <p class="olho">Programas</p>
    <h2>Escolha o tema que a sua equipe precisa</h2>
    <div class="programas">{programas}</div>
  </section></div>

  <section class="bloco">
    <p class="olho">Como funciona</p>
    <h2>Simples para o RH, profundo para as pessoas</h2>
    <ol class="passos">{como}</ol>
    <div class="formato">{formato}</div>
  </section>

  <section class="bloco">
    <p class="olho">Quem conduz</p>
    <h2>Especialistas em desenvolvimento humano</h2>
    <div class="pessoas">{facil}</div>
  </section>

  <div class="fundo-azul"><section class="bloco final">
    <h2>Vamos conversar sobre a sua equipe?</h2>
    <p>Conte para a gente o momento do seu time. Montamos uma proposta sob medida, com o programa e o formato que fazem sentido para vocês.</p>
    <a class="botao" href="{e(LINK_WPP)}" target="_blank" rel="noopener noreferrer">Falar pelo WhatsApp</a>
  </section></div>

  <p class="rodape">Entre Estrelas · Todos somos feitos do pó de estrelas · <a href="../index.html">entreestrelas.com</a></p>
</body>
</html>
'''

# ---------------------------------------------------------------- PDF (A4 deitado)
def pdf_html():
    uri = lambda p: (RAIZ / urllib.parse.unquote(p)).as_uri()
    logo = uri("fonts/Logo Estrelas Novo Horizontal.png")
    css = """<style>@page{size:297mm 210mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}
    body{font-family:Montserrat,sans-serif;color:#2C3E50}h1,h2,h3{font-family:'Playfair Display',serif;color:#1E3A5F;line-height:1.15}
    .pg{width:297mm;height:210mm;padding:16mm 18mm;position:relative;overflow:hidden;page-break-after:always;background:#F7F3EE}
    .az{background:radial-gradient(circle at 80% 18%,rgba(240,199,94,.22),transparent 40%),linear-gradient(165deg,#23476E,#16304D 60%,#0F2540);color:#FAF8F5}
    .az h1,.az h2,.az h3{color:#FAF8F5}
    .selo{display:inline-block;padding:2.2mm 5mm;border-radius:99px;background:#F0C75E;color:#16304D;font-weight:800;font-size:9pt;letter-spacing:.14em;text-transform:uppercase}
    .olho{color:#B8902A;font-weight:800;font-size:9pt;letter-spacing:.14em;text-transform:uppercase;margin-bottom:2mm}.az .olho{color:#F0C75E}
    .rod{position:absolute;left:18mm;right:18mm;bottom:9mm;display:flex;justify-content:space-between;align-items:center;font-size:8.5pt;color:#8A93A0}
    .rod img{height:9mm}.az .rod{color:#C9D3DE}
    .grid{display:grid;gap:6mm}.card{background:#fff;border-radius:5mm;padding:7mm}.az .card{background:rgba(250,248,245,.07);border:1px solid rgba(240,199,94,.3)}
    p{font-size:11pt;line-height:1.5}li{font-size:10.5pt;line-height:1.45;margin:1.4mm 0}ul{padding-left:5mm}li::marker{content:'★  ';color:#C9A227}
    </style>"""
    rod = lambda n, az=False: f'<div class="rod"><img src="{logo}"><span>Entre Estrelas para Empresas · entreestrelas.com/empresas · {n}</span></div>'
    p1 = f'''<div class="pg az" style="display:flex;flex-direction:column;justify-content:center;padding:22mm 26mm">
      <img src="{logo}" style="height:15mm;align-self:flex-start;margin-bottom:12mm"><span class="selo" style="align-self:flex-start">Entre Estrelas para Empresas</span>
      <h1 style="font-size:36pt;margin:8mm 0 6mm;max-width:210mm">{e(C["titulo"])}</h1>
      <p style="font-size:13pt;color:#D6DEE8;max-width:200mm">{e(C["sub"])}</p>
      <p style="margin-top:12mm;color:#F0C75E;font-weight:700">Programas de comunicação, reconhecimento, carreira e liderança para departamentos</p></div>'''
    pontos = "".join(f'<div class="card"><div style="font-size:20pt">{i}</div><h3 style="font-size:15pt;margin:2mm 0">{e(t)}</h3><p>{e(d)}</p></div>' for i, t, d in C["por_que"])
    passos = "".join(f'<div style="display:flex;gap:4mm"><span style="flex:0 0 10mm;height:10mm;border-radius:50%;background:#1E3A5F;color:#F0C75E;display:flex;align-items:center;justify-content:center;font:700 13pt Playfair Display,serif">{n}</span><div><h3 style="font-size:12.5pt">{e(t)}</h3><p style="font-size:10pt">{e(d)}</p></div></div>' for n, (t, d) in enumerate(C["como"], 1))
    p2 = f'''<div class="pg"><p class="olho">Por que o Entre Estrelas</p><h2 style="font-size:24pt;margin-bottom:7mm">Quando cada um se conhece, a equipe se entende.</h2>
      <div class="grid" style="grid-template-columns:repeat(3,1fr)">{pontos}</div>
      <p class="olho" style="margin-top:10mm">Como funciona</p><div class="grid" style="grid-template-columns:repeat(4,1fr);gap:5mm">{passos}</div>{rod(2)}</div>'''
    def prog(p):
        return f'''<div class="card" style="border-top:2mm solid #F0C75E"><div style="font-size:20pt">{p["icone"]}</div><h3 style="font-size:17pt;margin:2mm 0">{e(p["nome"])}</h3>
        <p style="font-size:10pt;opacity:.85"><strong>Para:</strong> {e(p["para"])}</p><p style="margin-top:2mm">{e(p["objetivo"])}</p>
        <ul style="margin-top:3mm">{"".join(f"<li>{e(i)}</li>" for i in p["inclui"])}</ul></div>'''
    p3 = f'''<div class="pg az"><p class="olho">Programas</p><h2 style="font-size:24pt;margin-bottom:7mm">Escolha o tema que a sua equipe precisa</h2>
      <div class="grid" style="grid-template-columns:1fr 1fr">{prog(C["programas"][0])}{prog(C["programas"][1])}</div>{rod(3)}</div>'''
    p4 = f'''<div class="pg az"><p class="olho">Programas</p><h2 style="font-size:24pt;margin-bottom:7mm">Desenvolvimento e liderança</h2>
      <div class="grid" style="grid-template-columns:1fr 1fr">{prog(C["programas"][2])}{prog(C["programas"][3])}</div>{rod(4)}</div>'''
    pessoas = "".join(f'''<div class="card" style="text-align:center"><img src="{uri(f)}" style="width:30mm;height:30mm;border-radius:50%;object-fit:cover;border:1mm solid #F0C75E">
      <h3 style="font-size:15pt;margin-top:3mm">{e(n)}</h3><p style="color:#B8902A;font-weight:700;font-size:9.5pt">{e(papel)}</p><p style="font-size:9pt;margin-top:2mm">{e(bio)}</p></div>''' for n, papel, f, bio in C["facilitadores"])
    p5 = f'''<div class="pg"><p class="olho">Quem conduz</p><h2 style="font-size:24pt;margin-bottom:7mm">Especialistas em desenvolvimento humano</h2>
      <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:5mm">{pessoas}</div>{rod(5)}</div>'''
    formato = "".join(f'<div class="card"><p class="olho">{e(r)}</p><p style="font-weight:700;color:#FAF8F5">{e(v)}</p></div>' for r, v in C["formato"])
    p6 = f'''<div class="pg az" style="display:flex;flex-direction:column;justify-content:center;padding:20mm 26mm">
      <p class="olho">Formato e investimento</p><div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:12mm">{formato}</div>
      <h2 style="font-size:28pt">Vamos conversar sobre a sua equipe?</h2>
      <p style="font-size:12.5pt;color:#D6DEE8;margin-top:4mm;max-width:200mm">Conte para a gente o momento do seu time. Montamos uma proposta sob medida, com o programa e o formato que fazem sentido para vocês.</p>
      <p style="margin-top:8mm;font-size:14pt;font-weight:800;color:#F0C75E">WhatsApp: (11) 95938-6070 · entreestrelas.com/empresas</p>{rod(6)}</div>'''
    return f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet">{css}</head>
<body>{p1}{p2}{p3}{p4}{p5}{p6}</body></html>'''

if __name__ == "__main__":
    (RAIZ / "empresas").mkdir(exist_ok=True)
    (RAIZ / "empresas" / "index.html").write_text(pagina(), encoding="utf-8")
    saida = RAIZ / "conteudo" / "empresas"; saida.mkdir(parents=True, exist_ok=True)
    tmp = saida / "_apresentacao.html"; tmp.write_text(pdf_html(), encoding="utf-8")
    pdf = saida / "Entre-Estrelas-para-Empresas.pdf"
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--allow-file-access-from-files", "--no-pdf-header-footer",
                    "--virtual-time-budget=10000", f"--print-to-pdf={pdf}", tmp.as_uri()], capture_output=True, timeout=180)
    print("página:", RAIZ / "empresas" / "index.html")
    print("pdf:", pdf, pdf.exists() and pdf.stat().st_size)
