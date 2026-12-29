-- 129 · Talismã do novo ciclo (2027) à venda, com o guia da Mara numa página do site (rodar depois do 131).
-- R$ 35,90 para todos, inclusive para presentear (valor mínimo de qualquer produto: Felipe, 29/12/2026); quem tem plano ativo já recebe incluído.
-- As vendas fecham sozinhas em 01/01/2027, ao meio-dia, quando termina a hora de fazer. Pode rodar de novo.
update public.produtos set
  nome = 'Talismã do seu novo ciclo',
  descricao = 'Um guia da Mara Muniz para você criar, com as suas mãos, um símbolo do que quer fortalecer em 2027.',
  slogan = 'Um símbolo para o seu novo ciclo.',
  nivel = 'pago', tipo = 'vivencia', status = 'disponivel', ativo = true, previsao = null, inscricoes_abertas = false,
  preco_centavos = 3590, preco_membro_centavos = null, preco_presente_membro_centavos = null,
  permite_presente = true, fora_dos_planos = false,
  arquivo_caminho = null, link_acesso = 'guia.html?g=talisma',
  venda_ate = timestamptz '2027-01-01 12:00:00-03',
  pagina = $md$## Dê forma ao que você quer viver

Todo começo de ano a gente faz planos. Em poucas semanas, eles somem da memória. E se o seu coubesse na palma da mão?

Desde os tempos mais antigos, o ser humano usa símbolos para se lembrar do que é importante. O talismã é isso: um pequeno objeto, feito por você, que guarda a sua intenção para o ano.

> Você não está apenas moldando uma matéria. Está dando forma a um desejo e assumindo um compromisso com a sua própria evolução.

## Antes de comprar: você vai precisar do material

Você recebe o guia, e **o material não vem junto**. Compre em uma papelaria ou loja de artesanato até o dia 31, porque no dia 1º muitas lojas estão fechadas.

- **Massa de biscuit ou argila**: um pacote pequeno basta. Se for argila, prefira a que seca ao ar, sem forno
- **Um lápis com ponta ou um palito de dentes**, que você já deve ter em casa
- **Um cordão ou fita**, se quiser pendurar

Não precisa ter jeito para artesanato. O que vale é a sua intenção.

## O que você recebe

- **O guia do talismã**, com texto da Mara Muniz, para abrir no celular ou no computador
- **O passo a passo**, do material à peça pronta, com o desenho para seguir
- **A nossa indicação para você**: a partir dos seus dados de nascimento, mostramos qual área da sua vida recebe mais luz na virada
- **Ajuda para escolher as outras duas**: uma para estruturar e uma para cuidar
- **O seu guia em PDF, com o seu nome**, as suas três escolhas e a sua frase, na leitura que você preferir
- **Um grupo no WhatsApp**, só para quem está fazendo o talismã, para tirar dúvidas e fazer junto com a nossa equipe

O guia tem duas leituras: uma para todos, em linguagem simples, e outra para astrólogos ou estudantes de astrologia. Você escolhe qual quer ler e imprimir.

## Quando fazer

No dia **1º de janeiro de 2027, da meia-noite ao meio-dia**. Você faz em casa, no seu tempo, sozinho, sozinha ou com a família.

O guia fica na sua Minha área assim que o pagamento é confirmado. Abra antes, confira os seus dados de nascimento, entre no grupo, separe o material e escolha as suas palavras com calma no dia 31.

## Para quem é

Para quem quer começar o ano com presença, e ter por perto um lembrete do que decidiu cultivar.

É um convite ao autoconhecimento, e não uma promessa do que vai acontecer.$md$
where slug = 'talisma';
notify pgrst, 'reload schema';

select nome, preco_centavos / 100.0 as preco, link_acesso, venda_ate at time zone 'America/Sao_Paulo' as vende_ate from public.produtos where slug = 'talisma';
