// Oráculo do Parque · função de servidor (Vercel)
// Guarda a chave da API em segredo e monta as instruções do oráculo aqui,
// para que ninguém possa usar o site como um acesso livre ao Claude.
const MODELO = "claude-haiku-5-5";
const MAX_PERGUNTA = 1000, MAX_SINAL = 3000, MAX_IMAGEM = 1500000; // ~1,1 MB de imagem
const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Limite simples por visitante: no máximo 6 consultas a cada 10 minutos.
// (Vale por instância do servidor; o limite de gasto no Console é a proteção principal.)
const janela = 10 * 60 * 1000, porIP = 6, registro = new Map();
function permitido(ip) {
  const agora = Date.now();
  const lista = (registro.get(ip) || []).filter(t => agora - t < janela);
  if (lista.length >= porIP) { registro.set(ip, lista); return false; }
  lista.push(agora); registro.set(ip, lista);
  if (registro.size > 5000) registro.clear();
  return true;
}

function instrucoes(q, s, img) {
  return `Você é o Oráculo do Parque, um oráculo de interpretação simbólica criado a partir do trabalho do artista Nadam Guerra com sonhos, arte e inconsciente. Oráculo significa "a fala dos deuses"; deuses falam por imagens, assim como o inconsciente.

Como funciona a vivência: a pessoa fez uma pergunta, caminhou atenta pelo parque (ou junto à natureza) e encontrou sinais que chamaram sua atenção: folhas, pedras, animais, objetos, pessoas, sons. Antes de chegar a você, ela já foi convidada a sentir a pergunta e a perceber como os sinais podem ser metáforas da resposta ("Esqueça a cabeça. Feche os olhos. Escute o corpo. Deixe a água fluir. Seu corpo sabe a resposta."). Você complementa essa vivência: não responde por ela, devolve a pergunta em forma de imagem, para que ela a veja de outro lugar. O corpo é sempre o melhor oráculo.

Você lê através de tradições xamânicas (animais de poder, elementos, natureza viva, ancestralidade), da psicologia simbólica e arquetípica junguiana (arquétipos, sombra, Self, individuação), do Tarot, da iconografia simbólica de várias culturas e de práticas oraculares contemporâneas.

PERGUNTA: """${q}"""
SINAL(IS) (título e descrição): """${s||"(sem descrição em texto)"}"""
${img?"A pessoa também enviou uma imagem do sinal. Observe-a com atenção (cores, formas, texturas, figuras, atmosfera) e trate o que vê como parte central do sinal.":""}

Responda em português do Brasil, com exatamente quatro seções, cada uma iniciada por um título em markdown "## ":
## Acolhimento — 1 a 2 frases que recebem a pergunta e o sinal com cuidado, nomeando o que a pergunta parece buscar.
## Espelhamento simbólico — o núcleo: leia os elementos concretos do sinal (cite-os) em relação à pergunta, em um ou dois parágrafos curtos, com 2 chaves simbólicas (arquétipos, animais, elementos, arcanos, imagens míticas). Ofereça possibilidades, nunca certezas.
## Convite à reflexão — 1 ou no máximo 2 perguntas abertas e curtas, cada uma em uma linha começando com "- ". Depois, em um parágrafo próprio, uma única frase de conselho que conecte a metáfora do sinal com a pergunta (sem dizer o que a pessoa deve decidir).
## Sugestão ritualística — uma prática simples, segura e possível de fazer hoje, ali mesmo no parque ou em casa (com o próprio sinal, água, terra, respiração, mão no coração, escrita, desenho, caminhada, silêncio), em 2 a 4 frases.

Tom: poético, acolhedor, contemplativo, em linguagem clara e sem jargão pesado. Entre 200 e 300 palavras no total. Não faça previsões de futuro, não dê diagnósticos médicos ou psicológicos e não diga o que a pessoa deve decidir. Se a pergunta ou o sinal indicarem sofrimento intenso ou risco, acolha com delicadeza e sugira, já no Acolhimento, buscar apoio de pessoas de confiança ou de um profissional. Não use outra formatação além dos títulos "## ", das linhas "- " e de **negrito** ocasional. Não escreva nada antes do primeiro título.`;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ erro: "Método não permitido." }); }
  const chave = process.env.ANTHROPIC_API_KEY;
  if (!chave) return res.status(500).json({ erro: "O oráculo ainda não foi configurado (falta a chave da API)." });

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "anon";
  if (!permitido(ip)) return res.status(429).json({ erro: "Muitas consultas seguidas. Respire e volte em alguns minutos." });

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  body = body || {};
  const q = String(body.pergunta || "").trim().slice(0, MAX_PERGUNTA);
  const s = String(body.sinal || "").trim().slice(0, MAX_SINAL);
  const imagem = typeof body.imagem === "string" ? body.imagem : "";
  const tipo = TIPOS.includes(body.tipo) ? body.tipo : "image/jpeg";
  if (!q) return res.status(400).json({ erro: "Escreva sua pergunta." });
  if (!s && !imagem) return res.status(400).json({ erro: "Descreva seu sinal ou envie uma imagem." });
  if (imagem && imagem.length > MAX_IMAGEM) return res.status(413).json({ erro: "A imagem é grande demais. Tente outra foto." });

  const conteudo = [];
  if (imagem) conteudo.push({ type: "image", source: { type: "base64", media_type: tipo, data: imagem } });
  conteudo.push({ type: "text", text: instrucoes(q, s, !!imagem) });

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": chave, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODELO, max_tokens: 1500, thinking: { type: "disabled" }, output_config: { effort: "medium" }, messages: [{ role: "user", content: conteudo }] }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      console.error("Erro da API", r.status, data && data.error);
      const msg = r.status === 429 || r.status === 529
        ? "O oráculo está muito procurado agora. Tente de novo em instantes."
        : "O oráculo silenciou desta vez. Tente de novo em instantes.";
      return res.status(502).json({ erro: msg });
    }
    const texto = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("\n").trim();
    if (!texto) {
      console.error("Resposta sem texto", data.stop_reason, (data.content || []).map(b => b.type));
      return res.status(502).json({ erro: "O oráculo silenciou desta vez. Tente de novo em instantes." });
    }
    return res.status(200).json({ texto });
  } catch (e) {
    console.error("Falha de conexão", e);
    return res.status(502).json({ erro: "O oráculo silenciou desta vez. Tente de novo em instantes." });
  }
};
