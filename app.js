(() => {
// true = publica só perfis com "Revisão" marcada na planilha; false = publica todos os "Feito" (os não revisados ganham o selo "Em revisão")
const SOMENTE_REVISADOS = false;

const $ = s => document.querySelector(s);
const view = $("#view");
const TODOS = window.DADOS || [];
const D = TODOS.filter(p => !SOMENTE_REVISADOS || p.revisado);
const PRONTOS = D.filter(p => p.pronto);
const R = window.RESULTADO;
const COR = ["#1f4fd8","#65a59c","#5d85ed","#8cc671","#427cad","#338e22","#99a3b7","#c5ccdc"];
const COR_PARTIDO = {PL:"#1b2f6b",PT:"#d1202f","União":"#4aa3df",PSD:"#f5a623",PP:"#d9541e",Republicanos:"#138a72",MDB:"#3fa34d",
  Podemos:"#8e6bbf",PSB:"#e7c92b",PSOL:"#a3195b",PCdoB:"#7f1d1d",PSDB:"#2c6fbb",Novo:"#ff9f43",PV:"#8bc34a",PDT:"#e0457b",
  Avante:"#00acc1",PRD:"#6d4c41",Solidariedade:"#9e9d24","Missão":"#607d8b",Rede:"#4db6ac","Sem partido":"#9aa3b2"};
const corP = k => COR_PARTIDO[k] || "#99a3b7";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
// só deixa passar links http(s): bloqueia javascript:, data: etc.
const safeUrl = u => { try { const x = new URL(u); return x.protocol === "http:" || x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } };
const ini = n => n.split(" ").filter(Boolean).slice(0,2).map(w => w[0]).join("");
const count = (arr, f) => { const m = {}; arr.forEach(x => [].concat(f(x)).forEach(k => { if (k) m[k] = (m[k]||0)+1; })); return Object.entries(m).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],"pt")); };
const sel = (id, arr, ph, v) => `<select id="${id}" class="${v?"ativo":""}"><option value="">${ph}</option>${[...new Set(arr)].filter(Boolean).sort((a,b)=>a.localeCompare(b,"pt")).map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("")}</select>`;
const avatar = p => `<div class="av">${p.foto ? `<img src="${esc(p.foto)}" alt="" loading="lazy">` : esc(ini(p.nome))}</div>`;
const selo = p => !p.pronto ? `<span class="badge cinza">Em produção</span>` : !p.revisado ? `<span class="badge">Em revisão</span>` : "";

function bars(pairs, corDe){ const max = Math.max(...pairs.map(p=>p[1]),1);
  return pairs.map(([k,v],i) => `<div class="bar"><span>${esc(k)}</span><i style="width:${v/max*100}%${corDe?`;background:${corDe(k,i)}`:""}"></i><em>${v}</em></div>`).join(""); }

// cor fixa por área temática (mesma cor em selos e gráficos): tons espaçados pelo ângulo áureo, na ordem alfabética das áreas
const TEMAS = [...new Set(TODOS.flatMap(p => p.areas || []))].sort((x,y) => x.localeCompare(y,"pt"));
const matizTema = k => Math.round((Math.max(0, TEMAS.indexOf(k)) * 137.508) % 360);
const corTema = k => `hsl(${matizTema(k)} 62% 46%)`;
const chipTema = k => `<span class="chip tema" style="--h:${matizTema(k)}">${esc(k)}</span>`;
// cor da fatia i: paleta da marca nas 8 primeiras; depois tons distintos (ângulo áureo) para caber todos os grupos
const corFatia = (k, i) => i < COR.length ? COR[i] : `hsl(${Math.round((i * 137.5) % 360)} 52% 48%)`;
function donut(pairs, grande, corDe = corFatia){ const tot = pairs.reduce((a,p)=>a+p[1],0)||1; let acc = 0; const r=42, c=2*Math.PI*r;
  const segs = pairs.map(([k,v],i) => { const len = v/tot*c; const gap = pairs.length > 1 && len > 1 ? 0.6 : 0; const s = `<circle r="${r}" cx="60" cy="60" fill="none" stroke="${corDe(k,i)}" stroke-width="18" stroke-dasharray="${len-gap} ${c-len+gap}" stroke-dashoffset="${-acc}" transform="rotate(-90 60 60)"><title>${esc(k)}: ${v} (${Math.round(v/tot*100)}%)</title></circle>`; acc += len; return s; }).join("");
  const leg = pairs.map(([k,v],i) => `<div><i style="background:${corDe(k,i)}"></i>${esc(k)} <b>${v}</b> <span style="color:var(--muted)">(${Math.round(v/tot*100)}%)</span></div>`).join("");
  return `<div class="donut${grande?" grande":""}"><svg ${grande?"":'width="140" height="140" '}viewBox="0 0 120 120" role="img" aria-label="Gráfico de rosca">${segs}</svg><div class="legend">${leg}</div></div>`; }

// Hemiciclo: cadeiras em arcos concêntricos, agrupadas por partido (da esquerda para a direita)
// calcHemi devolve as posições (num quadro de 220x120); é usado pelo SVG da tela e pelo PNG exportado
function calcHemi(pairs){
  const N = pairs.reduce((a,p)=>a+p[1],0); if (!N) return null;
  const rows = Math.max(2, Math.round(Math.sqrt(N/6))), Ri = 60, Ro = 104, cx = 110, cy = 110;
  const radii = Array.from({length:rows}, (_,i) => Ri + i*(Ro-Ri)/(rows-1));
  const soma = radii.reduce((a,b)=>a+b,0);
  const n = radii.map(r => Math.max(2, Math.round(N*r/soma)));
  let dif = N - n.reduce((a,b)=>a+b,0); for (let i = rows-1; dif !== 0; i = (i-1+rows)%rows) { n[i] += Math.sign(dif); dif -= Math.sign(dif); }
  const seats = [];
  radii.forEach((r,i) => { for (let k = 0; k < n[i]; k++) { const a = Math.PI*(1 - k/(n[i]-1)); seats.push({x:cx+r*Math.cos(a), y:cy-r*Math.sin(a), a, r}); } });
  seats.sort((s,t) => t.a - s.a || s.r - t.r);
  const gap = (Ro-Ri)/(rows-1), arco = Math.min(...radii.map((r,i) => Math.PI*r/(n[i]-1))), dot = 0.46*Math.min(gap, arco);
  let idx = 0;
  const grupos = pairs.map(([k,v]) => { const cs = seats.slice(idx, idx+v); idx += v; return {k, v, seats: cs}; });
  return {N, dot, grupos};
}
function hemiciclo(pairs, rotulo){
  const g = calcHemi(pairs); if (!g) return "";
  const grupos = g.grupos.map(({k,v,seats}) => `<g class="par" fill="${corP(k)}" data-p="${esc(k)}" data-n="${v}">${seats.map(s => `<circle cx="${s.x.toFixed(1)}" cy="${s.y.toFixed(1)}" r="${g.dot.toFixed(2)}"/>`).join("")}</g>`).join("");
  return `<svg class="hemi-svg" viewBox="0 0 220 120" data-total="${g.N}" role="img" aria-label="Hemiciclo: ${g.N} ${esc(rotulo)}">${grupos}<text x="110" y="97" text-anchor="middle" class="hemi-n">${g.N}</text><text x="110" y="110" text-anchor="middle" class="hemi-l">${esc(rotulo)}</text></svg>`;
}
const gridPartidos = pairs => `<div class="pgrid">${pairs.map(([k,v]) => `<div class="pcell" style="--c:${corP(k)}" data-p="${esc(k)}" data-n="${v}"><span>${esc(k)}</span><b>${v}</b></div>`).join("")}</div>`;
const tip = document.createElement("div"); tip.className = "tip"; tip.hidden = true; document.body.appendChild(tip);
function ligarHover(){
  document.querySelectorAll(".hemi").forEach(h => {
    const svg = h.querySelector(".hemi-svg"); if (!svg) return;
    const tot = +svg.dataset.total, grupos = [...svg.querySelectorAll(".par")], cels = [...h.querySelectorAll(".pcell")];
    const alvo = ev => ev.target.closest(".par,.pcell");
    const mover = ev => { tip.style.left = Math.max(8, Math.min(ev.clientX + 14, innerWidth - tip.offsetWidth - 8)) + "px"; tip.style.top = (ev.clientY + 18) + "px"; };
    const esconder = () => { svg.classList.remove("has-hover"); h.querySelectorAll(".on").forEach(x => x.classList.remove("on")); tip.hidden = true; };
    const mostrar = (el, ev) => {
      const p = el.dataset.p, n = +el.dataset.n;
      svg.classList.add("has-hover");
      grupos.forEach(g => g.classList.toggle("on", g.dataset.p === p));
      cels.forEach(c => c.classList.toggle("on", c.dataset.p === p));
      tip.innerHTML = `<i style="background:${corP(p)}"></i><b>${esc(p)}</b> · ${n} cadeira${n === 1 ? "" : "s"} (${Math.round(n / tot * 100)}%)`;
      tip.hidden = false; mover(ev);
    };
    const tratar = ev => { const el = alvo(ev); if (el) mostrar(el, ev); else if (!ev.target.closest("svg")) esconder(); };
    h.addEventListener("mouseover", tratar);
    h.addEventListener("click", tratar); // toque no celular
    h.addEventListener("mousemove", ev => { if (!tip.hidden) mover(ev); });
    h.addEventListener("mouseleave", esconder);
  });
}

// ---------- Baixar gráficos em PNG ----------
// A imagem é desenhada num <canvas> no próprio navegador e salva localmente: nada é enviado a servidor
// e nenhum script de terceiros é usado. Só entram fontes e imagens do próprio site (senão o navegador bloquearia o download).
const FT = '"Poppins", system-ui, sans-serif', FD = '"Bebas Neue", Impact, sans-serif';
const btnDl = id => `<button class="dl" id="${id}" type="button" title="Baixar este gráfico em PNG">⬇ Baixar PNG</button>`;
const carregarImagem = src => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
const rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); };
function quebrar(ctx, texto, maxW){ const linhas = []; let l = ""; String(texto).split(" ").forEach(p => { const t = l ? l + " " + p : p; if (ctx.measureText(t).width > maxW && l) { linhas.push(l); l = p; } else l = t; }); if (l) linhas.push(l); return linhas; }
function cortar(ctx, texto, maxW){ let t = String(texto); while (t.length > 1 && ctx.measureText(t).width > maxW) t = t.slice(0, -1); return t === String(texto) ? t : t.trimEnd() + "…"; }

function pintarGrade(ctx, pairs, x, y, w){
  const cols = 5, gx = 36, gy = 34, cw = (w - gx*(cols-1))/cols, ch = 120;
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
  pairs.forEach(([k,v],i) => { const cx = x + (i%cols)*(cw+gx), cy = y + Math.floor(i/cols)*(ch+gy);
    ctx.fillStyle = corP(k); ctx.fillRect(cx, cy, cw, 7);
    ctx.fillStyle = "#5b6478"; ctx.font = `24px ${FT}`; ctx.fillText(k, cx, cy + 38);
    ctx.fillStyle = "#14192b"; ctx.font = `70px ${FD}`; ctx.fillText(String(v), cx, cy + 106); });
  return Math.ceil(pairs.length/cols)*(ch+gy) - gy;
}
function pintarHemi(ctx, pairs, rotulo, x, y, w){
  const g = calcHemi(pairs); if (!g) return 0; const s = w/220;
  g.grupos.forEach(({k,seats}) => { ctx.fillStyle = corP(k); seats.forEach(st => { ctx.beginPath(); ctx.arc(x + st.x*s, y + st.y*s, g.dot*s, 0, 2*Math.PI); ctx.fill(); }); });
  ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#14192b"; ctx.font = `${34*s}px ${FD}`; ctx.fillText(String(g.N), x + 110*s, y + 97*s);
  ctx.fillStyle = "#5b6478"; ctx.font = `${7*s}px ${FT}`; ctx.fillText(rotulo, x + 110*s, y + 110*s);
  return 120*s;
}
function pintarPainel(ctx, pairs, rotulo, x, y, w){ // hemiciclo centralizado + grade de partidos
  const hw = Math.min(1000, w), h1 = pintarHemi(ctx, pairs, rotulo, x + (w-hw)/2, y, hw);
  return h1 + 40 + pintarGrade(ctx, pairs, x, y + h1 + 40, w);
}
function pintarBarras(ctx, pairs, x, y, w, corDe){
  const lab = 330, val = 90, rowH = 54, barH = 26, max = Math.max(...pairs.map(p=>p[1]), 1), bw = w - lab - val;
  ctx.textBaseline = "middle";
  pairs.forEach(([k,v],i) => { const cy = y + i*rowH;
    ctx.fillStyle = "#14192b"; ctx.font = `26px ${FT}`; ctx.textAlign = "left"; ctx.fillText(cortar(ctx, k, lab - 20), x, cy + rowH/2);
    const gr = ctx.createLinearGradient(x + lab, 0, x + lab + bw, 0); gr.addColorStop(0, "#1f4fd8"); gr.addColorStop(1, "#5d85ed");
    ctx.fillStyle = corDe ? corDe(k,i) : gr; rrect(ctx, x + lab, cy + (rowH-barH)/2, Math.max(12, bw*v/max), barH, barH/2); ctx.fill();
    ctx.fillStyle = "#5b6478"; ctx.textAlign = "right"; ctx.fillText(String(v), x + w, cy + rowH/2); });
  ctx.textBaseline = "alphabetic"; return pairs.length*rowH;
}
function pintarRosca(ctx, pairs, corDe, x, y, w){
  const tot = pairs.reduce((a,p)=>a+p[1],0) || 1, R = 270, r = R*0.57, cx = x + R + 10, cy = y + R + 10; let ang = -Math.PI/2;
  pairs.forEach(([k,v],i) => { const a2 = ang + v/tot*2*Math.PI; ctx.beginPath(); ctx.arc(cx, cy, R, ang, a2); ctx.arc(cx, cy, r, a2, ang, true); ctx.closePath();
    ctx.fillStyle = corDe(k,i); ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ang = a2; });
  const lx = x + 2*R + 80, lw = w - (lx - x), cols = pairs.length > 24 ? 3 : pairs.length > 11 ? 2 : 1, rowH = cols === 3 ? 38 : 46, porCol = Math.ceil(pairs.length/cols), cw = lw/cols;
  const hLeg = porCol*rowH, ly = y + Math.max(0, (2*R + 20 - hLeg)/2);
  ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = `${cols === 3 ? 21 : 25}px ${FT}`;
  pairs.forEach(([k,v],i) => { const col = Math.floor(i/porCol), px = lx + col*cw, py = ly + (i%porCol)*rowH + rowH/2;
    ctx.fillStyle = corDe(k,i); rrect(ctx, px, py - 10, 20, 20, 5); ctx.fill();
    ctx.fillStyle = "#14192b"; ctx.fillText(cortar(ctx, `${k}  ${v} (${Math.round(v/tot*100)}%)`, cw - 40), px + 32, py); });
  ctx.textBaseline = "alphabetic"; return Math.max(2*R + 20, hLeg);
}

async function exportarPng(botao, {titulo, subtitulo, rodape, pintar, preparar, formato}){
  const rotulo = botao.textContent; botao.disabled = true; botao.textContent = "Gerando…";
  try {
    await Promise.all([document.fonts.load(`40px "Bebas Neue"`), document.fonts.load(`24px Poppins`), document.fonts.ready]);
    if (preparar) await preparar();
    const logo = await carregarImagem("assets/logo.png").catch(() => null);
    const W = 1600, M = 80, cw = W - 2*M, lw = 260, lh = logo ? lw*logo.height/logo.width : 0;
    const site = location.protocol.startsWith("http") ? location.host : "", data = new Date().toLocaleDateString("pt-BR");
    const medir = document.createElement("canvas").getContext("2d");
    medir.font = `28px ${FT}`; const linhasSub = quebrar(medir, subtitulo, cw);
    medir.font = `22px ${FT}`; const linhasRod = quebrar(medir, rodape, cw);
    const hGraf = pintar(medir, M, 0, cw);
    const yTit = M + lh + 80, ySub = yTit + 50, yGraf = ySub + linhasSub.length*40 + 40, yRod = yGraf + hGraf + 60;
    const H = Math.ceil(yRod + 30 + linhasRod.length*32 + 44 + M*0.6);
    const c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    if (logo) ctx.drawImage(logo, M, M, lw, lh);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#14192b"; ctx.font = `80px ${FD}`; ctx.fillText(titulo.toUpperCase(), M, yTit);
    ctx.fillStyle = "#427cad"; for (let i = 0; i < 12; i++) ctx.fillRect(M + i*12, yTit + 16, 5, 12);
    ctx.fillStyle = "#5b6478"; ctx.font = `28px ${FT}`; linhasSub.forEach((l,i) => ctx.fillText(l, M, ySub + 20 + i*40));
    pintar(ctx, M, yGraf, cw);
    ctx.fillStyle = "#dde2ec"; ctx.fillRect(M, yRod - 24, cw, 2);
    ctx.fillStyle = "#5b6478"; ctx.font = `22px ${FT}`; ctx.textAlign = "left"; linhasRod.forEach((l,i) => ctx.fillText(l, M, yRod + 14 + i*32));
    ctx.fillStyle = "#14192b"; ctx.font = `600 22px ${FT}`; ctx.fillText(`Mapa do Congresso${site ? " · " + site : ""} · gerado em ${data}`, M, yRod + 30 + linhasRod.length*32);
    const pdf = formato === "pdf";
    let blob = await new Promise((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error("sem imagem")), pdf ? "image/jpeg" : "image/png", 0.93));
    if (pdf) blob = new Blob([montarPdf(new Uint8Array(await blob.arrayBuffer()), c.width, c.height, titulo)], {type: "application/pdf"});
    const nome = titulo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `mapa-do-congresso-${nome}.${pdf ? "pdf" : "png"}`;
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  } catch (e) {
    alert("Não foi possível gerar a imagem. Se você abriu o site como arquivo do computador, use o endereço publicado do site.");
  } finally { botao.disabled = false; botao.textContent = rotulo; }
}

// PDF de uma página montado à mão: a imagem gerada vai dentro de um PDF (largura A4; páginas mais altas que o A4 quando o conteúdo é longo,
// para não cortar texto). Tudo no navegador, sem biblioteca externa. O texto fica como imagem (não é selecionável).
function montarPdf(jpeg, w, h, titulo){
  const enc = new TextEncoder(), partes = [], offs = []; let pos = 0;
  const add = d => { const b = typeof d === "string" ? enc.encode(d) : d; partes.push(b); pos += b.length; };
  const obj = (n, corpo, fluxo) => { offs[n] = pos; add(`${n} 0 obj\n${corpo}\n`); if (fluxo) { add("stream\n"); add(fluxo); add("\nendstream\n"); } add("endobj\n"); };
  const pw = 595.28, dh = pw * h / w, ph = Math.max(841.89, dh), f = n => n.toFixed(2);
  const conteudo = enc.encode(`q ${f(pw)} 0 0 ${f(dh)} 0 ${f(ph - dh)} cm /Im0 Do Q`);
  const ascii = String(titulo).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^\x20-\x7e]/g, "").replace(/[()\\]/g, "");
  add("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(pw)} ${f(ph)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  obj(5, `<< /Length ${conteudo.length} >>`, conteudo);
  obj(6, `<< /Title (${ascii}) /Creator (Mapa do Congresso) >>`);
  const xref = pos;
  add(`xref\n0 7\n0000000000 65535 f \n${[1,2,3,4,5,6].map(n => String(offs[n]).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const saida = new Uint8Array(pos); let o = 0; partes.forEach(p => { saida.set(p, o); o += p.length; });
  return saida;
}

// ---------- Perfil em imagem (mesma identidade dos gráficos: logo, título, rodapé com fonte e data) ----------
const rgbDe = hex => (hex.match(/[0-9a-f]{2}/gi) || ["99", "a3", "b7"]).slice(0, 3).map(v => parseInt(v, 16));
const misturar = (hex, outro, k) => { const a = rgbDe(hex), b = rgbDe(outro); return a.map((v, i) => Math.round(v * k + b[i] * (1 - k))).join(","); };
function fluxoPilulas(ctx, itens, x, y, larg){   // desenha selos em linhas; devolve a altura usada
  let cx = x, cy = y; const h = 42;
  ctx.textBaseline = "middle"; ctx.textAlign = "left";
  for (const {texto, fundo, borda, cor, peso} of itens) {
    ctx.font = `${peso || 400} 23px ${FT}`; const w = ctx.measureText(texto).width + 36;
    if (cx + w > x + larg && cx > x) { cx = x; cy += h + 12; }
    rrect(ctx, cx, cy, w, h, h/2); ctx.fillStyle = fundo; ctx.fill(); ctx.strokeStyle = borda; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = cor; ctx.fillText(texto, cx + 18, cy + h/2 + 1); cx += w + 12;
  }
  ctx.textBaseline = "alphabetic"; return cy + h - y;
}
function linhasDePalavras(ctx, texto, maxW){
  const linhas = []; let atual = [];
  texto.split(/\s+/).filter(Boolean).forEach(p => { const t = [...atual, p].join(" "); if (atual.length && ctx.measureText(t).width > maxW) { linhas.push(atual); atual = [p]; } else atual.push(p); });
  if (atual.length) linhas.push(atual); return linhas;
}
function pintarPerfil(ctx, p, foto, x, y, w){
  const fw = 360, fh = 450, gap = 56, cx0 = x + fw + gap, cw = w - fw - gap;
  ctx.save(); rrect(ctx, x, y, fw, fh, 28); ctx.clip();
  if (foto) { const r = Math.max(fw / foto.width, fh / foto.height), sw = fw / r, sh = fh / r; ctx.drawImage(foto, (foto.width - sw) / 2, (foto.height - sh) / 2, sw, sh, x, y, fw, fh); }
  else { ctx.fillStyle = "#e8eefc"; ctx.fillRect(x, y, fw, fh); ctx.fillStyle = "#1f4fd8"; ctx.font = `150px ${FD}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ini(p.nome), x + fw/2, y + fh/2); ctx.textBaseline = "alphabetic"; }
  ctx.restore();

  const neutro = {fundo: "#ffffff", borda: "#dde2ec", cor: "#5b6478"}, cor = corP(p.partido);
  const selos = [];
  if (p.partido || p.uf) selos.push(p.partido ? {texto: [p.partido, p.uf].filter(Boolean).join("/"), fundo: `rgba(${rgbDe(cor).join(",")},0.3)`, borda: `rgba(${rgbDe(cor).join(",")},0.7)`, cor: `rgb(${misturar(cor, "#14192b", 0.5)})`, peso: 600} : {texto: p.uf, ...neutro});
  selos.push({texto: p.casa, ...neutro});
  if (p.situacao) selos.push({texto: p.situacao, ...neutro});
  if (p.eleicao && p.eleicao !== p.situacao) selos.push({texto: p.eleicao, ...neutro});
  if (!p.revisado) selos.push({texto: "Em revisão", fundo: "#fff4d6", borda: "#f0d890", cor: "#8a5a00"});
  let cy = y + fluxoPilulas(ctx, selos, cx0, y, cw) + 30;

  const lab = 250, vw = cw - lab;
  const linha = (rotulo, texto) => { if (!texto) return;
    ctx.textAlign = "left"; ctx.fillStyle = "#5b6478"; ctx.font = `24px ${FT}`; ctx.fillText(rotulo, cx0, cy + 28);
    ctx.fillStyle = "#14192b"; ctx.font = `27px ${FT}`; const ls = linhasDePalavras(ctx, texto, vw);
    ls.forEach((l, i) => ctx.fillText(l.join(" "), cx0 + lab, cy + 28 + i * 38)); cy += Math.max(1, ls.length) * 38 + 14; };
  linha("Naturalidade", p.naturalidade); linha("Formação", p.formacao); linha("Ocupação", p.ocupacao); linha("Cargos políticos", p.cargos);
  if ((p.areas || []).length) {
    ctx.fillStyle = "#5b6478"; ctx.font = `24px ${FT}`; ctx.textAlign = "left"; ctx.fillText("Áreas temáticas", cx0, cy + 28);
    const hh = fluxoPilulas(ctx, p.areas.map(a => { const h = matizTema(a); return {texto: a, fundo: `hsl(${h}, 65%, 92%)`, borda: `hsl(${h}, 65%, 92%)`, cor: `hsl(${h}, 62%, 24%)`}; }), cx0 + lab, cy, vw);
    cy += hh + 14;
  }
  let ly = y + Math.max(fh, cy - y) + 64;
  ctx.fillStyle = "#14192b"; ctx.font = `54px ${FD}`; ctx.textAlign = "left"; ctx.fillText("MINIBIOGRAFIA", x, ly + 40);
  ctx.fillStyle = "#427cad"; for (let i = 0; i < 12; i++) ctx.fillRect(x + i*12, ly + 54, 5, 10);
  ly += 104; ctx.font = `27px ${FT}`; ctx.fillStyle = "#14192b";
  (p.minibio || "").split(/\n{2,}/).forEach(par => {
    const ls = linhasDePalavras(ctx, par, w);
    ls.forEach((ws, i) => { const ultima = i === ls.length - 1;
      if (ultima || ws.length === 1) ctx.fillText(ws.join(" "), x, ly);
      else { const soma = ws.reduce((s, t) => s + ctx.measureText(t).width, 0), esp = (w - soma) / (ws.length - 1); let px = x; ws.forEach(t => { ctx.fillText(t, px, ly); px += ctx.measureText(t).width + esp; }); }
      ly += 42; });
    ly += 22;
  });
  return ly - y - 22;
}
function baixarPerfil(botao, p, formato){
  let foto = null; const site = location.protocol.startsWith("http") ? `${location.origin}${location.pathname}#/parlamentar/${p.id}` : "";
  exportarPng(botao, {formato, titulo: p.nome, subtitulo: "Perfil parlamentar · Legislatura 2027–2031",
    rodape: `Fonte: dados abertos ${p.casa === "Senado Federal" ? "do Senado Federal" : "da Câmara dos Deputados"} e fontes públicas reunidas pelo projeto${site ? `. Fontes completas deste perfil: ${site}` : ". As fontes completas estão no perfil, no site."}`,
    preparar: async () => { foto = p.foto ? await carregarImagem(p.foto).catch(() => null) : null; },
    pintar: (ctx, x, y, w) => pintarPerfil(ctx, p, foto, x, y, w)});
}

const painelCasa = (pairs, rotulo) => `<div class="hemi">${hemiciclo(pairs, rotulo)}${gridPartidos(pairs)}</div>`;

function home(){
  const s26 = R.senado.partidos;
  const m = {}; s26.forEach(([k,v]) => m[k] = v);
  TODOS.filter(p => p.eleicao === "Eleito em 2022" && p.partido).forEach(p => m[p.partido] = (m[p.partido]||0)+1);
  const completa = Object.entries(m).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],"pt"));
  const nCompleta = completa.reduce((a,p)=>a+p[1],0);
  const novos = PRONTOS.filter(p => p.eleicao === "Eleito em 2026");
  view.innerHTML = `
  <h1>Congresso Nacional</h1>
  <p class="lead">Resultado das eleições de 2026 para o Senado e a Câmara dos Deputados, por partido, e os perfis de quem vai ocupar as cadeiras em 2027.</p>
  <div class="kpis">
    <div class="kpi"><b>${R.senado.eleitos}</b><span>senadores eleitos em 2026</span></div>
    <div class="kpi"><b>${nCompleta}</b><span>senadores na bancada completa</span></div>
    <div class="kpi"><b>${R.camara.total}</b><span>deputados federais eleitos</span></div>
    <div class="kpi"><b>${PRONTOS.length}</b><span>perfis publicados</span></div>
  </div>
  <div class="card painel"><div class="card-topo"><h2>Senado Federal</h2>${btnDl("dl_senado")}</div>
    ${painelCasa(completa,"senadores")}
    <p class="nota">Bancada completa: 54 eleitos em 2026 (mandato de 2027 a 2034) + 27 eleitos em 2022 (mandato até 2031).</p></div>
  <div class="card painel"><div class="card-topo"><h2>Câmara dos Deputados</h2>${btnDl("dl_camara")}</div>${painelCasa(R.camara.partidos,"deputados")}
    <p class="nota">${plural(PRONTOS.filter(p => p.casa === "Câmara dos Deputados").length, "perfil publicado", "perfis publicados")} entre os ${R.camara.total} eleitos; os demais estão em produção. Veja todos em Parlamentares.</p></div>
  <h2>Parlamentares com perfil publicado</h2>
  <div class="grid2">
    <div class="card"><div class="card-topo"><h3>Renovação entre os eleitos em 2026</h3>${btnDl("dl_renov")}</div>${donut(count(novos,p=>p.situacao))}</div>
    <div class="card"><div class="card-topo"><h3>Áreas temáticas</h3>${btnDl("dl_areas")}</div>${bars(count(PRONTOS,p=>p.areas).slice(0,8), k => corTema(k))}</div>
  </div>
  <p class="nota" style="margin-top:20px">${esc(R.fonte)}</p>`;
  ligarHover();
  const renov = count(novos, p => p.situacao), areasTop = count(PRONTOS, p => p.areas).slice(0,8);
  $("#dl_senado").onclick = e => exportarPng(e.currentTarget, {titulo:"Senado Federal: bancada completa", subtitulo:`${nCompleta} senadores por partido · ${R.senado.eleitos} eleitos em 2026 (mandato de 2027 a 2034) + ${nCompleta - R.senado.eleitos} eleitos em 2022 (mandato até 2031)`, rodape:`Fonte: ${R.fonte}; senadores eleitos em 2022 conforme a planilha do projeto.`, pintar:(ctx,x,y,w) => pintarPainel(ctx, completa, "senadores", x, y, w)});
  $("#dl_camara").onclick = e => exportarPng(e.currentTarget, {titulo:"Câmara dos Deputados: composição eleita em 2026", subtitulo:`${R.camara.total} deputados federais por partido`, rodape:`Fonte: ${R.fonte}`, pintar:(ctx,x,y,w) => pintarPainel(ctx, R.camara.partidos, "deputados", x, y, w)});
  $("#dl_renov").onclick = e => exportarPng(e.currentTarget, {titulo:"Renovação entre os parlamentares eleitos em 2026", subtitulo:`${novos.length} parlamentares eleitos em 2026 com perfil publicado (Câmara e Senado), por situação`, rodape:"Fonte: planilha de perfis do projeto (perfis prontos).", pintar:(ctx,x,y,w) => pintarRosca(ctx, renov, corFatia, x, y, w)});
  $("#dl_areas").onclick = e => exportarPng(e.currentTarget, {titulo:"Áreas temáticas dos parlamentares", subtitulo:`As 8 áreas mais frequentes entre os ${PRONTOS.length} parlamentares com perfil publicado (um parlamentar pode ter mais de uma área)`, rodape:"Fonte: planilha de perfis do projeto (perfis prontos).", pintar:(ctx,x,y,w) => pintarBarras(ctx, areasTop, x, y, w, k => corTema(k))});
}

const CASAS = ["Câmara dos Deputados","Senado Federal"];
const F = {q:"",casa:"",uf:"",partido:"",situacao:"",ocupacao:"",tema:""};
function lista(){
  view.innerHTML = `<h1>Parlamentares</h1><p class="lead">Busque por nome ou combine filtros. Os perfis prontos aparecem primeiro; os que ainda estão sendo feitos aparecem com o selo <b>Em produção</b>.</p>
  <div class="filters">
    <input id="q" type="search" placeholder="Buscar por nome…" value="${esc(F.q)}">
    ${sel("casa",CASAS,"Congresso Nacional",F.casa)}${sel("uf",D.map(p=>p.uf),"UF",F.uf)}${sel("partido",D.map(p=>p.partido),"Partido",F.partido)}${sel("situacao",PRONTOS.map(p=>p.situacao),"Situação",F.situacao)}${sel("ocupacao",PRONTOS.flatMap(p=>p.ocupacoes||[]),"Ocupação",F.ocupacao)}${sel("tema",PRONTOS.flatMap(p=>p.areas),"Tema",F.tema)}
    <button class="clear" id="clr" type="button">Limpar filtros</button>
  </div><div class="count" id="cnt"></div><div class="cards" id="cards"></div>`;
  const render = () => {
    const q = F.q.trim().toLowerCase();
    const r = D.filter(p => (!q||p.nome.toLowerCase().includes(q)) && (!F.casa||p.casa===F.casa) && (!F.uf||p.uf===F.uf) && (!F.partido||p.partido===F.partido) && (!F.situacao||p.situacao===F.situacao) && (!F.ocupacao||(p.ocupacoes||[]).includes(F.ocupacao)) && (!F.tema||(p.areas||[]).includes(F.tema))).sort((a,b)=>(b.pronto-a.pronto)||a.nome.localeCompare(b.nome,"pt"));
    $("#clr").classList.toggle("inativo", !Object.values(F).some(v => v));
    Object.keys(F).forEach(k => k!=="q" && $("#"+k).classList.toggle("ativo", !!F[k]));
    $("#cnt").textContent = `${r.length} parlamentar${r.length===1?"":"es"}`;
    $("#cards").innerHTML = r.map(p => `<a class="pcard ${p.casa==="Senado Federal"?"senado":"camara"}" href="#/parlamentar/${esc(p.id)}">${avatar(p)}<div><b>${esc(p.nome)}</b><small>${[p.partido,p.uf].filter(Boolean).map(esc).join("/")} · ${p.casa==="Senado Federal"?"Senado":"Câmara"}</small>${selo(p)}</div></a>`).join("") || `<p class="lead">${F.casa==="Câmara dos Deputados" ? "Os perfis dos deputados ainda estão em produção." : "Nenhum resultado."}</p>`;
  };
  Object.keys(F).forEach(k => { const el = $("#"+k); el.oninput = () => { F[k] = el.value; render(); }; });
  $("#clr").onclick = () => { Object.keys(F).forEach(k => F[k]=""); lista(); };
  render();
}

function relacionadas(p){
  const r = (window.NOTICIAS || []).filter(n => (n.parlamentares||[]).includes(p.id));
  return r.length ? `<h2>Notícias</h2><div class="news">${r.map(ncard).join("")}</div>` : "";
}
function ficha(id){
  const p = D.find(x => x.id === id);
  if (!p) { view.innerHTML = `${voltarPara()}<h1>Perfil não encontrado</h1>`; return; }
  const link = (u,t) => safeUrl(u) ? `<a href="${esc(safeUrl(u))}" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">${t}</a>` : "—";
  const cab = voltarPara();
  const foto = `<div class="foto">${p.foto?`<img src="${esc(p.foto)}" alt="Foto de ${esc(p.nome)}">`:"Sem foto"}</div>`;
  const chips = `<div>${p.partido||p.uf?`<span class="chip partido"${p.partido?` style="--c:${corP(p.partido)}"`:""}>${[p.partido,p.uf].filter(Boolean).map(esc).join("/")}</span>`:""}<span class="chip">${esc(p.casa)}</span>${p.situacao&&p.situacao!==p.eleicao?`<span class="chip">${esc(p.situacao)}</span>`:""}<span class="chip">${esc(p.eleicao)}</span> ${selo(p)}</div>`;
  if (!p.pronto) { view.innerHTML = `${cab}<div class="ficha">${foto}<div><h1>${esc(p.nome)}</h1>${chips}<p class="lead" style="margin-top:20px">O perfil deste parlamentar está em produção.</p>${relacionadas(p)}</div></div>`; return; }
  const linha = (k,v) => v ? `<dt>${k}</dt><dd>${v}</dd>` : "";
  view.innerHTML = `${cab}
  <div class="ficha">${foto}
  <div><h1>${esc(p.nome)}</h1>${chips}
    <div style="margin:14px 0 4px"><button class="dl" id="dl_perfil" type="button" title="Baixa este perfil como imagem (PNG), com o timbrado do projeto">⬇ Baixar perfil em imagem</button> <button class="dl" id="dl_perfil_pdf" type="button" title="Baixa este perfil em PDF, com o timbrado do projeto">⬇ Baixar perfil em PDF</button></div>
    <dl>${linha("Naturalidade",esc(p.naturalidade))}${linha("Formação",esc(p.formacao))}${linha("Ocupação",esc(p.ocupacao))}${linha("Cargos políticos",esc(p.cargos))}
    ${linha("Áreas temáticas",(p.areas||[]).map(chipTema).join(""))}
    ${linha("Página oficial",p.pagina_oficial?link(p.pagina_oficial,p.casa==="Senado Federal"?"Senado Federal":"Câmara dos Deputados"):"")}
    ${linha("Redes",(p.redes||[]).map(r=>link(r.url,esc(r.rotulo))).filter(x=>x!=="—").join(" · "))}</dl>
    <h2>Minibiografia</h2>
    <div class="minibio">${p.minibio.split(/\n{2,}/).map(t=>`<p>${esc(t)}</p>`).join("")}</div>
    <h2>Fontes</h2><ul class="fontes">${(p.fontes||[]).map(f=>`<li>${link(f,esc(f))}</li>`).join("")}</ul>
    ${relacionadas(p)}</div></div>`;
  $("#dl_perfil").onclick = e => baixarPerfil(e.currentTarget, p, "png");
  $("#dl_perfil_pdf").onclick = e => baixarPerfil(e.currentTarget, p, "pdf");
}

const S = {casa:"",partido:"",uf:"",situacao:"",ocupacao:"",tema:"",por:"partido",tipo:"barras"};
const FILTROS = ["casa","partido","uf","situacao","ocupacao","tema"];
const corDim = por => por === "partido" ? (k => corP(k)) : por === "tema" ? (k => corTema(k)) : null;
const DIMS = {uf:["Estado",p=>p.uf],partido:["Partido",p=>p.partido],situacao:["Situação",p=>p.situacao],tema:["Área temática",p=>p.areas],ocupacao:["Ocupação",p=>p.ocupacoes],eleicao:["Eleição",p=>p.eleicao]};
function estatisticas(){
  const r = PRONTOS.filter(p => (!S.casa||p.casa===S.casa)&&(!S.partido||p.partido===S.partido)&&(!S.uf||p.uf===S.uf)&&(!S.situacao||p.situacao===S.situacao)&&(!S.ocupacao||(p.ocupacoes||[]).includes(S.ocupacao))&&(!S.tema||p.areas.includes(S.tema)));
  const dados = count(r, DIMS[S.por][1]);
  const ativos = FILTROS.some(k=>S[k]);
  view.innerHTML = `<h1>Estatísticas</h1><p class="lead">Escolha filtros e como dividir os resultados. Exemplo: filtre o PL e divida por Estado. Base: ${PRONTOS.length} parlamentares com perfil publicado (Câmara e Senado).</p>
  <div class="dim"><b style="font-size:14px">Filtrar</b><div class="filters">
    ${sel("s_casa",CASAS,"Congresso Nacional",S.casa)}${sel("s_partido",PRONTOS.map(p=>p.partido),"Partido",S.partido)}${sel("s_uf",PRONTOS.map(p=>p.uf),"UF",S.uf)}${sel("s_situacao",PRONTOS.map(p=>p.situacao),"Situação",S.situacao)}${sel("s_ocupacao",PRONTOS.flatMap(p=>p.ocupacoes||[]),"Ocupação",S.ocupacao)}${sel("s_tema",PRONTOS.flatMap(p=>p.areas),"Tema",S.tema)}
    <button class="clear${ativos?"":" inativo"}" id="s_clr" type="button">Limpar filtros</button></div>
    <div class="filters"><label class="field">Dividir por<select id="s_por">${Object.entries(DIMS).map(([k,[n]])=>`<option value="${k}"${k===S.por?" selected":""}>${n}</option>`).join("")}</select></label>
    <label class="field">Gráfico<select id="s_tipo"><option value="barras"${S.tipo==="barras"?" selected":""}>Barras</option><option value="rosca"${S.tipo==="rosca"?" selected":""}>Rosca</option></select></label></div></div>
  <div class="kpis"><div class="kpi"><b>${r.length}</b><span>parlamentares no filtro</span></div><div class="kpi"><b>${Math.round(r.length/(PRONTOS.length||1)*100)}%</b><span>do total</span></div><div class="kpi"><b>${dados.length}</b><span>grupos em “${DIMS[S.por][0]}”</span></div></div>
  <div class="card"><div class="card-topo"><h3>Parlamentares por ${DIMS[S.por][0].toLowerCase()}</h3>${r.length ? btnDl("dl_stats") : ""}</div>${!r.length?`<p class="lead">${S.casa==="Câmara dos Deputados" ? "Os perfis dos deputados ainda estão em produção." : "Nenhum parlamentar com esses filtros."}</p>`:S.tipo==="rosca"?donut(dados,true,corDim(S.por)||corFatia):bars(dados.slice(0,20),corDim(S.por))}</div>`;
  const btn = $("#dl_stats");
  if (btn) btn.onclick = e => {
    const ROT = {casa:"Casa", partido:"Partido", uf:"UF", situacao:"Situação", ocupacao:"Ocupação", tema:"Tema"};
    const filtros = FILTROS.filter(k => S[k]).map(k => `${ROT[k]}: ${S[k]}`).join(" · ") || "sem filtros";
    exportarPng(e.currentTarget, {titulo:`Parlamentares por ${DIMS[S.por][0].toLowerCase()}`, subtitulo:`${r.length} parlamentares (${filtros})`,
      rodape:`Fonte: planilha de perfis do projeto (${PRONTOS.length} parlamentares com perfil publicado).`,
      pintar:(ctx,x,y,w) => S.tipo === "rosca" ? pintarRosca(ctx, dados, corDim(S.por) || corFatia, x, y, w) : pintarBarras(ctx, dados.slice(0,20), x, y, w, corDim(S.por))});
  };
  FILTROS.forEach(k => $("#s_"+k).onchange = e => { S[k]=e.target.value; estatisticas(); });
  ["por","tipo"].forEach(k => $("#s_"+k).onchange = e => { S[k]=e.target.value; estatisticas(); });
  const c = $("#s_clr"); if (c) c.onclick = () => { FILTROS.forEach(k=>S[k]=""); estatisticas(); };
}

const N = (window.NOTICIAS || []).slice().sort((a,b) => (b.data||"").localeCompare(a.data||""));
const fmtData = d => d ? new Date(d+"T12:00:00").toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"}) : "";
const ncard = n => `<a class="ncard" href="${esc(safeUrl(n.url)||"#")}" target="_blank" rel="noopener noreferrer"><div class="img">${safeUrl(n.imagem)?`<img src="${esc(safeUrl(n.imagem))}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith('Sem prévia')">`:"Sem prévia"}</div>
  <div class="body"><small>${esc(n.veiculo)}${n.data?" · "+fmtData(n.data):""}</small><h3>${esc(n.titulo)}</h3><p>${esc(n.resumo)}</p>
  <div>${(n.tags||[]).map(t=>`<span class="chip">${esc(t)}</span>`).join("")}</div><span class="go">Ler reportagem ↗</span></div></a>`;
const NF = {q:"",tag:"",veiculo:""};
function noticias(){
  const opts = (arr,ph,v) => `<option value="">${ph}</option>` + [...new Set(arr)].sort().map(x=>`<option${x===v?" selected":""}>${esc(x)}</option>`).join("");
  view.innerHTML = `<h1>Notícias</h1><p class="lead">Reportagens sobre o Congresso e os parlamentares, com prévia. Clique para ler na fonte original.</p>
  <div class="filters"><input id="n_q" type="search" placeholder="Buscar por título ou resumo…" value="${esc(NF.q)}">
    <select id="n_tag" class="${NF.tag?"ativo":""}">${opts(N.flatMap(n=>n.tags||[]),"Tema",NF.tag)}</select>
    <select id="n_veiculo" class="${NF.veiculo?"ativo":""}">${opts(N.map(n=>n.veiculo),"Veículo",NF.veiculo)}</select>
    <button class="clear" id="n_clr" type="button" ${NF.q||NF.tag||NF.veiculo?"":"hidden"}>Limpar filtros</button></div>
  <div class="count" id="n_cnt"></div><div class="news" id="n_list"></div>`;
  const draw = () => {
    const q = NF.q.trim().toLowerCase();
    const r = N.filter(n => (!q||(n.titulo+" "+n.resumo).toLowerCase().includes(q)) && (!NF.tag||(n.tags||[]).includes(NF.tag)) && (!NF.veiculo||n.veiculo===NF.veiculo));
    $("#n_cnt").textContent = `${r.length} notícia${r.length===1?"":"s"}`;
    $("#n_list").innerHTML = r.map(ncard).join("") || `<p class="lead">Nenhuma notícia encontrada.</p>`;
  };
  draw();
  $("#n_q").oninput = e => { NF.q = e.target.value; draw(); };
  ["tag","veiculo"].forEach(k => $("#n_"+k).onchange = e => { NF[k] = e.target.value; noticias(); });
  $("#n_clr").onclick = () => { NF.q = NF.tag = NF.veiculo = ""; noticias(); };
}

const SOBRE_NOS = [
  "Somos um grupo de estudantes de Ciência Política que acredita na importância do acesso à informação para o fortalecimento da participação política e da democracia.",
  "A partir dessa convicção, desenvolvemos, por iniciativa própria, uma plataforma independente e gratuita com o objetivo de reunir, organizar e tornar acessíveis informações sobre os parlamentares que irão compor o Congresso Nacional a partir de 2027.",
  "Nosso projeto reúne perfis de deputados federais e senadores, apresentando suas trajetórias pessoais e políticas, principais temas de interesse e áreas de atuação. Também disponibilizamos conteúdos explicativos sobre a política brasileira e o funcionamento de suas instituições.",
  "A iniciativa nasceu da percepção de que informações sobre nossos representantes, embora estejam disponíveis em diferentes fontes, nem sempre são de fácil acesso ou consulta. Por isso, buscamos concentrá-las em um único espaço, de maneira clara, objetiva e organizada.",
  "Queremos que a plataforma seja uma ferramenta de consulta tanto para cidadãos interessados em conhecer melhor seus representantes quanto para estudantes, pesquisadores, jornalistas, consultorias e profissionais que acompanham o Poder Legislativo.",
  "Nosso compromisso é com a divulgação de informações de caráter apartidário, a partir de fontes públicas, contribuindo para aproximar a sociedade das instituições políticas brasileiras.",
  "Acreditamos que conhecer quem nos representa é essencial para compreender, acompanhar e participar da política."
];
const sobre = () => view.innerHTML = `<h1>Sobre e metodologia</h1>
  <h2>Sobre nós</h2>
  <div class="texto-sobre">${SOBRE_NOS.map(t => `<p>${esc(t)}</p>`).join("")}</div>
  <h2>Metodologia</h2>
  <div class="card"><h3>Como um perfil chega ao site</h3><p>Os perfis são construídos a partir de critérios objetivos e fontes públicas verificáveis: dados oficiais do TSE, sites da Câmara dos Deputados, do Senado Federal e das Assembleias Legislativas, além de reportagens da imprensa. Informações sem fonte não foram utilizadas.</p><p>Cada perfil foi produzido por um membro da equipe e revisado por outra pessoa.</p></div>
  <h2>Equipe</h2><p class="lead">[a preencher]</p><h2>Contato</h2><p class="lead">[a preencher]</p>`;
// ---------- Processo legislativo (conteúdo explicativo, baseado na Constituição Federal de 1988, arts. 44 a 69) ----------
const N_SENADO = 81;
const quorum = n => ({ absoluta: Math.floor(n/2) + 1, tresQuintos: Math.ceil(n*3/5), doisTercos: Math.ceil(n*2/3), umTerco: Math.ceil(n/3) });
const PASSOS = [
  ["Iniciativa", "Alguém apresenta o projeto. Podem propor: deputados e senadores (individualmente ou por comissão), o Presidente da República, o STF, os tribunais superiores, o Procurador-Geral da República e os cidadãos (iniciativa popular, com assinaturas de 1% do eleitorado nacional distribuídas em pelo menos cinco estados). Alguns temas só podem ser propostos pelo Presidente, como a criação de cargos no serviço público federal. Todo projeto vem com uma <b>justificativa</b> (ou, no caso do Executivo, uma exposição de motivos) que explica o problema e a solução proposta."],
  ["Casa iniciadora", "Projetos do Presidente, do Judiciário e de iniciativa popular começam na Câmara dos Deputados. Os de deputados começam na Câmara e os de senadores, no Senado. A Casa onde o projeto começa é a <b>iniciadora</b>."],
  ["Comissões", "O projeto é distribuído às comissões temáticas (saúde, educação, economia etc.). Na Câmara, a Comissão de Constituição e Justiça e de Cidadania (CCJC) confere se ele respeita a Constituição. Um <b>relator</b> escreve o parecer e as comissões podem propor emendas. Em alguns casos, as comissões decidem sozinhas (caráter conclusivo na Câmara; decisão terminativa no Senado), a menos que haja recurso para levar o tema ao plenário."],
  ["Plenário", "Todos os parlamentares da Casa debatem e votam. O presidente da Casa, ouvidos os líderes dos partidos, define a <b>pauta</b>, ou seja, o que será votado e quando. A aprovação exige a maioria necessária para aquele tipo de norma (veja a tabela abaixo)."],
  ["Casa revisora", "O projeto segue para a outra Casa, que repete o caminho (comissões e plenário). Se for aprovado sem mudanças, vai à sanção. Se for alterado, volta à Casa iniciadora, que decide se aceita ou não as mudanças e tem a palavra final sobre o texto. O Congresso também pode rejeitar a proposta em qualquer etapa."],
  ["Sanção ou veto", "O Presidente da República tem 15 dias úteis para <b>sancionar</b> (concordar) ou <b>vetar</b> (discordar), no todo ou em parte, por considerar o texto inconstitucional ou contrário ao interesse público. Se não responder no prazo, há sanção tácita."],
  ["Análise do veto", "Se houve veto, deputados e senadores se reúnem em sessão conjunta e têm 30 dias para analisá-lo. Para derrubar o veto é preciso a maioria absoluta das duas Casas: __VETO__. Se o veto é mantido, vale a decisão do Presidente sobre aquele trecho."],
  ["Promulgação e publicação", "A lei é promulgada e publicada no Diário Oficial da União. Só depois da publicação ela passa a valer."]
];
const TIPOS_NORMA = [
  ["Emenda à Constituição (PEC)", "Altera o texto da Constituição (não pode abolir as cláusulas pétreas, como os direitos e garantias individuais).", "1/3 dos deputados ou dos senadores, Presidente da República ou mais da metade das Assembleias Legislativas.", "Dois turnos em cada Casa, com 3/5 dos votos: __TRES5__.", "Não. É promulgada pelas Mesas da Câmara e do Senado."],
  ["Lei complementar (PLP)", "Regulamenta temas que a Constituição manda tratar por esse tipo de lei (por exemplo, normas gerais de direito tributário).", "Deputados, senadores, Presidente, STF, tribunais superiores, PGR e iniciativa popular.", "Maioria absoluta em cada Casa: __ABS__.", "Sim."],
  ["Lei ordinária (PL)", "É a regra geral para os temas do dia a dia: criar benefícios, definir crimes e penas, instituir programas.", "Mesmos autores da lei complementar.", "Maioria simples: a maioria dos presentes, desde que presente a maioria dos membros da Casa.", "Sim."],
  ["Medida provisória (MPV)", "Ato do Presidente, com força de lei, para casos de relevância e urgência.", "Presidente da República.", "Vale desde a edição por 60 dias, prorrogáveis por mais 60. Precisa ser aprovada pela Câmara e pelo Senado nesse prazo, senão perde a eficácia.", "Já nasce em vigor. Se o Congresso aprovar mudanças, o texto vai à sanção."],
  ["Lei delegada", "Elaborada pelo Presidente, depois que o Congresso autoriza por resolução e define os limites.", "Presidente da República.", "O Congresso aprova a delegação por resolução.", "Não se aplica."],
  ["Decreto legislativo (PDL)", "Temas de competência exclusiva do Congresso, como aprovar tratados internacionais ou sustar atos do Executivo que extrapolem seu poder de regulamentar.", "Deputados, senadores e comissões.", "Maioria simples, em regra.", "Não. É promulgado pelo Presidente do Congresso."],
  ["Resolução (PR)", "Assuntos internos de cada Casa ou do Congresso, como regimentos e questões administrativas.", "Deputados, senadores e Mesas.", "Maioria simples, em regra.", "Não."]
];
const GLOSSARIO = [
  ["Apensamento", "Tramitação conjunta de proposições que tratam de matérias idênticas ou relacionadas."],
  ["Bancada e bloco", "Bancada é o conjunto de parlamentares de um mesmo partido, de um estado ou de um tema (como a bancada ruralista). Bloco é a união de partidos para atuar juntos na votação e na divisão de cargos."],
  ["Colégio de Líderes", "Reunião dos líderes dos partidos e blocos que negocia prioridades e ajuda a definir a pauta. Na Câmara é formalizado no regimento; no Senado, há reuniões de líderes, mas o presidente tem a prerrogativa de organizar a pauta."],
  ["Comissão", "Grupo menor de parlamentares que analisa os projetos por tema antes do plenário. Podem ser permanentes (como a CCJ), temporárias (como as CPIs) ou mistas."],
  ["CPI (Comissão Parlamentar de Inquérito)", "Comissão temporária que investiga um fato determinado, por prazo certo. Para ser criada, precisa do pedido de 1/3 dos membros da Casa. Não condena ninguém, mas pode convocar pessoas e requisitar documentos, e seus relatórios são encaminhados aos órgãos de controle."],
  ["Destaque", "Instrumento que separa trechos ou emendas de uma proposição para votação específica. Permite concordar com o projeto em geral e discordar de pontos determinados."],
  ["Emenda", "Proposta de alteração em um projeto que já está em discussão. Pode acrescentar, retirar ou modificar trechos."],
  ["Legislatura", "Período de quatro anos entre uma eleição e outra para o Congresso. A próxima, de 2027 a 2031, é a 58ª legislatura."],
  ["Maioria absoluta e maioria simples", "Maioria absoluta é mais da metade de todos os membros da Casa, estejam presentes ou não. Maioria simples é mais da metade dos presentes na votação, desde que haja quórum para votar."],
  ["Obstrução", "Estratégia regimental de parlamentares ou partidos para atrasar ou impedir uma votação, por exemplo afetando o quórum. Não é o mesmo que votar contra."],
  ["Orientação de bancada", "Indicação do líder do partido sobre como a bancada deve votar."],
  ["Pauta", "A lista do que será discutido e votado. Quem decide é o presidente da Casa, em conversa com os líderes dos partidos."],
  ["Pedido de vista", "Solicitação de prazo para examinar uma matéria antes de ela ser votada em comissão."],
  ["Plenário", "Reunião de todos os parlamentares de uma Casa, onde ocorrem os debates e as votações finais."],
  ["Promulgação", "Ato que declara que a lei existe e deve ser cumprida. É seguida pela publicação no Diário Oficial."],
  ["Questão de ordem", "Pedido ao presidente da Casa ou da comissão para esclarecer a interpretação ou a aplicação do regimento, indicando o artigo em dúvida."],
  ["Quórum", "Número mínimo de parlamentares necessário para abrir uma sessão ou para aprovar determinada matéria."],
  ["Relator", "Parlamentar escolhido para estudar um projeto e escrever o parecer que orienta a votação. É quem enquadra o tema e pode propor rejeitar, aprovar com ajustes ou substituir o texto."],
  ["Sanção e veto", "A sanção é a concordância do Presidente com o projeto aprovado pelo Congresso. O veto é a discordância, total ou parcial."],
  ["Sessão legislativa", "Período anual de trabalho do Congresso: de 2 de fevereiro a 17 de julho e de 1º de agosto a 22 de dezembro."],
  ["Substitutivo", "Emenda que altera o texto como um todo, substituindo-o."],
  ["Urgência", "Regime que acelera a votação de um projeto. O Presidente pode pedir urgência para projetos seus: Câmara e Senado têm 45 dias cada, e depois disso a pauta da Casa fica trancada."],
  ["Voto em separado", "Manifestação escrita de um integrante da comissão com entendimento próprio sobre a matéria."]
];

const tabela = (cab, linhas, min) => `<div class="tbl-wrap"><table class="tbl"${min ? ` style="min-width:${min}px"` : ""}><thead><tr>${cab.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${linhas.map(l => `<tr>${l.map((x, i) => `<${i ? "td" : "th scope=\"row\""}>${x}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const cartoes = itens => `<div class="mini-grid">${itens.map(([t, x, cl]) => `<div class="mini ${cl || ""}"><h4>${t}</h4><p>${x}</p></div>`).join("")}</div>`;
const MODULOS = [["01", "Fundamentos da política"], ["02", "Comissões parlamentares"], ["03", "Funcionamento do Plenário"], ["04", "O caminho das leis"], ["05", "Instrumentos regimentais"], ["06", "Votações no Congresso"]];

const processo = () => {
  const c = quorum(R.camara.total), s = quorum(N_SENADO);
  const par = (k, ca, se) => `<b>${ca[k]} deputados e ${se[k]} senadores</b>`;
  const sub = t => t.replace("__VETO__", par("absoluta", c, s)).replace("__TRES5__", par("tresQuintos", c, s)).replace("__ABS__", par("absoluta", c, s));
  const barras = (casa, q, tot, cor) => `<h4 class="bars-t">${casa} <span>${tot} membros</span></h4>${[["Maioria absoluta", "absoluta"], ["Três quintos", "tresQuintos"], ["Dois terços", "doisTercos"]].map(([t, k]) =>
    `<div class="bar-l"><span>${t}</span><b>${q[k]} votos</b></div><div class="bar-f"><i style="width:${(q[k] / tot * 100).toFixed(1)}%;background:${cor}"></i></div>`).join("")}`;
  const sec = (n, t, corpo) => `<section class="modulo" id="mod-${n}"><h2><span class="mod-n">Módulo ${n}</span>${t}</h2>${corpo}</section>`;
  const nota = (t) => `<div class="destaque">${t}</div>`;
  view.innerHTML = `<h1>Processo legislativo</h1>
  <p class="lead">Compreender o funcionamento das instituições é fundamental para exercer a cidadania. Mais do que conhecer os representantes eleitos, é importante entender como as leis são feitas, como se organizam os Poderes e de que maneira as decisões políticas são tomadas. Aqui você encontra a estrutura política brasileira, o funcionamento do Congresso Nacional e os principais instrumentos usados pelos parlamentares.</p>
  <div class="mods">${MODULOS.map(([n, t]) => `<button type="button" class="mod-card" data-mod="${n}"><small>Módulo ${n}</small><b>${t}</b></button>`).join("")}</div>

  ${sec("01", "Fundamentos da política", `
  <h3 class="sub">1.1. O que é política?</h3>
  <p class="texto-proc">A política é o conjunto de práticas, relações e processos pelos quais uma sociedade organiza a vida coletiva, administra conflitos e toma decisões que afetam a população. Ao contrário do que muitas vezes se imagina, ela não está restrita aos partidos, às eleições ou aos governantes: está na formulação de políticas públicas, na distribuição de recursos, na garantia de direitos e na participação dos cidadãos nas decisões coletivas.</p>
  <h3 class="sub">1.2. O que é processo legislativo?</h3>
  <p class="texto-proc">É o conjunto de procedimentos que orientam a elaboração, a discussão, a alteração e a aprovação das normas jurídicas. No âmbito federal, ocorre principalmente no Congresso Nacional, composto pela Câmara dos Deputados e pelo Senado Federal. É por meio dele que as propostas são debatidas, modificadas, aprovadas ou rejeitadas pelos representantes da população.</p>
  <h3 class="sub">1.3. O federalismo brasileiro</h3>
  <p class="texto-proc">O Brasil adota o federalismo como forma de Estado: as competências políticas e administrativas são divididas entre entes federativos que têm autonomia nos limites da Constituição Federal. Assim, as decisões são tomadas em diferentes níveis, considerando tanto os interesses nacionais quanto as necessidades regionais e locais.</p>
  <div class="fed"><div class="fed-topo">República Federativa do Brasil</div><div class="fed-filhos">
    <div><b>União</b><span>Âmbito nacional</span></div><div><b>Estados</b><span>26 estados brasileiros</span></div><div><b>Distrito Federal</b><span>Competências próprias</span></div><div><b>Municípios</b><span>Âmbito local</span></div></div>
    <p>Entes autônomos, sem subordinação hierárquica entre si.</p></div>
  <h3 class="sub">1.4. Os três Poderes da República</h3>
  <p class="texto-proc">A Constituição divide o poder do Estado em três Poderes, independentes e harmônicos entre si. Essa organização busca evitar a concentração de poder e garantir mecanismos de controle institucional.</p>
  ${cartoes([["Poder Executivo", "Administra o Estado, executa as políticas públicas e implementa as leis. No âmbito federal, é chefiado pelo presidente da República."], ["Poder Legislativo", "Elabora as leis e fiscaliza o Poder Executivo. No âmbito federal, é exercido pelo Congresso Nacional."], ["Poder Judiciário", "Resolve conflitos, aplica o Direito e garante o cumprimento das normas constitucionais e legais."]])}
  <h3 class="sub">1.5. Sistemas eleitorais brasileiros</h3>
  <p class="texto-proc">O Brasil usa dois sistemas para escolher seus representantes: o majoritário e o proporcional.</p>
  ${tabela(["", "Majoritário", "Proporcional"], [["Critério", "Vence quem tem mais votos, podendo haver segundo turno para chegar à maioria absoluta (50% dos votos + 1).", "As cadeiras são distribuídas conforme a votação dos partidos e federações e o desempenho dos candidatos."], ["Cargos", "Presidente, governador, prefeito e senador.", "Deputado federal, estadual ou distrital e vereador."]], 560)}
  <p class="nota" style="max-width:72ch">No sistema proporcional, o voto contribui para definir a representação dos partidos e federações, conforme a legislação eleitoral. <b>Exceção:</b> a cada eleição geral o Senado é renovado alternadamente em um terço ou dois terços das cadeiras, e o senador é eleito por maioria simples, mesmo sem chegar a 50% dos votos.</p>
  <h3 class="sub">1.6. Como é composto o Congresso Nacional?</h3>
  <p class="texto-proc">O Legislativo federal é <b>bicameral</b>: formado por duas Casas, que têm legitimidades diferentes. A Câmara representa a população, de forma proporcional. O Senado representa os estados, com o mesmo número de cadeiras para cada um. A ideia é produzir decisões mais estáveis e dar a cada projeto uma segunda revisão, equilibrando interesses distintos. Cada Casa tem três funções principais: <b>fazer leis</b> (inclusive mudar a Constituição), <b>fiscalizar o Executivo</b> e <b>representar a sociedade</b>.</p>
  <div class="casas">
    <div class="casa-card" style="--c:var(--verde-forte)"><h3>Câmara dos Deputados</h3>
      <ul><li><b>${R.camara.total} deputados federais</b>, que representam o povo.</li><li>Mandato de <b>4 anos</b>; a eleição renova toda a Casa.</li><li>Eleitos pelo sistema <b>proporcional</b>: cada estado tem número de vagas proporcional à população (mínimo de 8 e máximo de 70).</li><li>É onde começa a maioria dos projetos, inclusive as propostas do Executivo e as leis do orçamento. É a Casa que admite a acusação no impeachment.</li></ul></div>
    <div class="casa-card" style="--c:var(--blue)"><h3>Senado Federal</h3>
      <ul><li><b>${N_SENADO} senadores</b>, 3 por estado e 3 pelo Distrito Federal, que representam os estados.</li><li>Mandato de <b>8 anos</b>, com renovação alternada de 1/3 e de 2/3 das vagas a cada 4 anos. Em 2026, foram renovadas 54 vagas (2/3).</li><li>Eleição <b>majoritária</b>.</li><li>Tem competências próprias: sabatinar autoridades, aprovar tratados, julgar autoridades por crime de responsabilidade e decidir sobre temas fiscais e federativos.</li></ul></div>
  </div>`)}

  ${sec("02", "Comissões parlamentares", `
  <p class="texto-proc">Conheça os espaços especializados de discussão e deliberação do Legislativo.</p>
  <h3 class="sub">2.1. O que são as comissões?</h3>
  <p class="texto-proc">São órgãos formados por deputados ou senadores, responsáveis pela análise especializada dos projetos, pela realização de debates, pela fiscalização e pelo acompanhamento das ações do governo. Permitem examinar cada matéria conforme sua área temática, aprofundando a discussão técnica e política. A composição segue, tanto quanto possível, a proporcionalidade dos partidos e blocos. Nelas se ouvem especialistas e representantes da sociedade civil, e é nelas que a maior parte das negociações acontece antes de o projeto chegar ao plenário.</p>
  <h3 class="sub">2.2. Tipos de comissão</h3>
  ${tabela(["Tipo", "Finalidade"], [["Comissões permanentes", "Analisam matérias de áreas temáticas específicas e integram continuamente a estrutura legislativa."], ["Comissões especiais", "Criadas para analisar determinadas matérias ou situações previstas no regimento, como propostas de emenda à Constituição."], ["Comissões parlamentares de inquérito (CPIs)", "Investigam fatos determinados, por prazo certo. Podem convocar testemunhas e requisitar documentos, mas não condenam: seus achados vão aos órgãos de controle."], ["Comissões externas", "Acompanham situações ou cumprem missões específicas fora da sede legislativa."], ["Comissões mistas", "Reúnem deputados e senadores e podem ser permanentes ou temporárias. Exemplo: a Comissão Mista de Planos, Orçamentos Públicos e Fiscalização (CMO), que analisa o orçamento."]], 560)}
  <h3 class="sub">2.3. Comissões permanentes</h3>
  <p class="texto-proc">Funcionam de modo contínuo, cada uma com um tema (saúde, educação, economia, segurança pública, meio ambiente, constitucionalidade, agricultura, infraestrutura etc.). Na <b>Câmara</b>, exemplos são a Constituição e Justiça e de Cidadania (CCJC), a Finanças e Tributação (CFT) e a de Educação. No <b>Senado</b>, a de Assuntos Econômicos (CAE), a de Assuntos Sociais (CAS), a de Constituição, Justiça e Cidadania (CCJ) e a de Educação (CE). Veja a lista completa, com os membros, em <a href="#/casas/camara" style="color:var(--blue)">Câmara e Senado</a>.</p>
  ${nota("<b>Câmara e Senado não são iguais.</b> Na Câmara, as proposições passam obrigatoriamente pela CCJC, que examina a constitucionalidade, e pela Comissão de Finanças e Tributação quando há impacto orçamentário ou financeiro. No Senado, qualquer comissão pode avaliar a constitucionalidade, e a passagem pela CCJ não é obrigatória.")}
  <h3 class="sub">2.4. Como funciona uma reunião de comissão?</h3>
  <ol class="passos pequenos">${[["Abertura da reunião", "Verificação do quórum e início dos trabalhos pela presidência."], ["Apresentação do parecer", "O relator apresenta sua análise sobre a proposição."], ["Discussão da matéria", "Os parlamentares apresentam argumentos e posicionamentos."], ["Votação", "Os integrantes deliberam sobre o parecer e, quando cabível, sobre as alterações apresentadas."], ["Resultado", "A matéria segue para a próxima etapa de tramitação, tem a apreciação concluída ou é encaminhada conforme as regras aplicáveis."]].map(([t, x], i) => `<li class="passo"><span class="n">${i + 1}</span><div><h3>${t}</h3><p>${x}</p></div></li>`).join("")}</ol>
  <h3 class="sub">O papel do relator</h3>
  <p class="texto-proc">Poucos atores têm tanta influência sobre o resultado quanto o relator. Ao redigir o parecer, ele escolhe quais argumentos valorizar, quais dados considerar e como estruturar o texto final. As consultorias legislativas dão apoio técnico, mas a decisão é política. O relator define o enquadramento do projeto (custo fiscal, impacto regulatório, constitucionalidade ou relevância social) e pode ampliar, reduzir ou reorientar seu alcance, propondo rejeição, aprovação com ajustes ou um substitutivo. Por isso saber quem será o relator é uma etapa decisiva para entender o destino de uma proposta. No Senado, é comum a tramitação ser uma fase de reescrita do texto, com substitutivos extensos e mais aprofundados.</p>
  <h3 class="sub">2.5. O poder decisório das comissões</h3>
  <p class="texto-proc">Nem todos os projetos precisam passar pelo Plenário. Determinadas proposições podem ser aprovadas pelas próprias comissões, por meio da apreciação <b>conclusiva</b>, na Câmara, ou <b>terminativa</b>, no Senado, observadas as regras regimentais e a possibilidade de recurso ao Plenário.</p>
  <h3 class="sub">CPIs e o poder de investigação</h3>
  <p class="texto-proc">As CPIs, previstas na Constituição, estão entre os instrumentos mais fortes de controle político do Legislativo. Não têm competência para condenar, mas produzem fatos políticos e narrativas públicas, mudam temporariamente a agenda do Congresso, podem reorganizar coalizões e têm efeitos reputacionais e regulatórios que vão além do objeto investigado.</p>`)}

  ${sec("03", "Funcionamento do Plenário", `
  <p class="texto-proc">Entenda como acontecem os principais debates e decisões parlamentares.</p>
  <h3 class="sub">3.1. O que é o Plenário?</h3>
  <p class="texto-proc">É o órgão máximo de deliberação coletiva de cada Casa, em que todos os parlamentares discutem e votam as matérias. Além de votar proposições, é um espaço de debate político, de manifestação dos partidos, de negociação e de fiscalização. Cada Casa tem um único Plenário. Ele filtra com mais rigor o que é votado e costuma seguir a orientação das bancadas; por isso, a construção detalhada dos textos e o diálogo técnico acontecem com mais eficiência nas comissões. Quando já há consenso na comissão, o Plenário tende a funcionar como instância de formalização e publicidade da decisão.</p>
  <h3 class="sub">3.2. Quem organiza os trabalhos?</h3>
  ${tabela(["Ator", "Função"], [["Presidente da Casa", "Conduz as sessões, interpreta o Regimento e dirige os trabalhos. Define a pauta (a Ordem do Dia) e decide questões de ordem."], ["Mesa (Mesa Diretora, na Câmara)", "Organiza os trabalhos legislativos e administrativos da Casa. Eleita para mandato de dois anos."], ["Líderes partidários", "Representam suas bancadas e articulam posicionamentos e votações."], ["Líderes do Governo, da Maioria, da Minoria e da Oposição", "Exercem funções de representação e articulação política, conforme a estrutura regimental de cada Casa."], ["Parlamentares", "Apresentam propostas, discutem matérias e participam das deliberações."]], 560)}
  ${nota("<b>Diferenças entre as Casas.</b> Na Câmara, o <b>Colégio de Líderes</b> é formalizado e negocia as prioridades com a presidência: o peso de cada líder reflete o tamanho da bancada. No Senado, há reuniões de líderes, mas o presidente tem a prerrogativa regimental de elaborar a pauta e convocar sessões extraordinárias sozinho. No Senado, o termo correto é <b>Mesa do Senado</b> (sete senadores titulares: presidente, dois vice-presidentes e quatro secretários, com suplentes); os mesmos titulares formam a <b>Comissão Diretora</b>, que cuida da administração interna.")}
  <h3 class="sub">3.3. Tipos de sessões plenárias</h3>
  <ul class="lista-proc">
    <li><b>Sessões deliberativas ordinárias:</b> destinadas aos debates e votações, conforme a organização regular dos trabalhos.</li>
    <li><b>Sessões deliberativas extraordinárias:</b> convocadas fora da programação ordinária para deliberar sobre matérias.</li>
    <li><b>Sessões não deliberativas:</b> destinadas a pronunciamentos e debates, sem votação de matérias legislativas.</li>
    <li><b>Sessões solenes ou especiais:</b> destinadas a homenagens, comemorações e outras ocasiões institucionais.</li>
  </ul>
  <p class="texto-proc">Embora Câmara e Senado funcionem separadamente, há situações em que deputados e senadores se reúnem em <b>sessão conjunta do Congresso Nacional</b>, como na análise de vetos presidenciais e de certas matérias orçamentárias. Nesses casos, vale o Regimento Comum do Congresso Nacional.</p>`)}

  ${sec("04", "O caminho das leis", `
  <p class="texto-proc">Da apresentação de uma proposta à criação de uma nova lei.</p>
  <h3 class="sub">4.1. O que é um projeto de lei?</h3>
  <p class="texto-proc">É uma proposta formal para criar, modificar ou revogar uma norma jurídica. Ao ser apresentado, inicia um processo de análise e deliberação em que o texto pode ser alterado, aprovado ou rejeitado. Além dos parlamentares, outras autoridades, instituições e a própria população podem apresentar projetos, respeitadas as competências e condições da Constituição. A iniciativa popular, mesmo quando não é aprovada nos termos propostos, tem peso simbólico e pode pautar o debate público.</p>
  <h3 class="sub">4.2. Principais tipos de proposições</h3>
  <p class="texto-proc">Nem toda proposição legislativa é um projeto de lei. Cada espécie tem requisitos, procedimentos e quóruns próprios.</p>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tipo</th><th>Para que serve</th><th>Quem pode propor</th><th>Como é votada</th><th>Vai à sanção?</th></tr></thead>
    <tbody>${TIPOS_NORMA.map(l => `<tr>${l.map((x, i) => `<${i ? "td" : "th scope=\"row\""}>${sub(x)}</${i ? "td" : "th"}>`).join("")}</tr>`).join("")}</tbody></table></div>
  <h3 class="sub">4.3. Como um projeto de lei se transforma em lei?</h3>
  <p class="texto-proc">Este é o caminho de um projeto de lei ordinária. Cada Casa tem seu regimento interno, mas a Constituição fixa as regras gerais. Se a Casa revisora alterar o conteúdo, as mudanças voltam à Casa iniciadora. As PECs não vão à sanção: são promulgadas pelas Mesas da Câmara e do Senado depois de aprovadas.</p>
  <div class="fluxo">${[["Apresentação do projeto", "Iniciativa legislativa"], ["Distribuição às comissões", "Análise temática e técnica"], ["Deliberação na Casa iniciadora", "Comissões ou Plenário"], ["Análise na Casa revisora", "Câmara ou Senado"], ["Texto aprovado pelas duas Casas", "Encaminhamento ao Executivo"]].map(([t, x]) => `<div class="fx"><b>${t}</b><span>${x}</span></div>`).join('<div class="seta">↓</div>')}<div class="seta">↓</div><div class="fx pres"><b>Presidente da República</b></div>
    <div class="fx-duplo"><div><div class="fx ok"><b>Sanção</b></div><div class="seta">↓</div><div class="fx ok2"><b>Promulgação</b><span>e publicação da lei</span></div></div><div><div class="fx nao"><b>Veto total ou parcial</b></div><div class="seta">↓</div><div class="fx azul"><b>Congresso Nacional</b><span>mantém ou derruba o veto</span></div></div></div></div>
  <p class="texto-proc" style="margin-top:20px">Em detalhe:</p>
  <ol class="passos">${PASSOS.map(([t, x], i) => `<li class="passo"><span class="n">${i + 1}</span><div><h3>${t}</h3><p>${sub(x)}</p></div></li>`).join("")}</ol>
  <h3 class="sub">4.4. Regimes de tramitação</h3>
  ${tabela(["Regime", "Característica"], [["Ordinário", "Segue os procedimentos e prazos regulares de tramitação."], ["Prioridade", "Tem preferência em relação às matérias de tramitação ordinária, conforme as regras regimentais."], ["Urgência", "Acelera a apreciação da matéria, permitindo dispensar determinados procedimentos e prazos regimentais."]], 480)}
  <p class="nota" style="max-width:72ch">Urgência, decisões terminativas em comissão, comissões especiais e destaques em Plenário podem mudar bastante o tempo e os pontos de veto do processo. Por isso, na prática, o acordo político costuma pesar tanto quanto as regras escritas.</p>`)}

  ${sec("05", "Instrumentos regimentais", `
  <p class="texto-proc">A atuação parlamentar não se resume a apresentar e votar projetos. Deputados e senadores têm instrumentos regimentais para modificar propostas, pedir informações, organizar debates e influenciar o ritmo das votações.</p>
  <h3 class="sub">5.1. Regimento Interno</h3>
  <p class="texto-proc">É o conjunto de normas que organiza o funcionamento de uma Casa: atribuições dos parlamentares, competências das comissões, procedimentos de votação, direitos das lideranças e regras de condução dos trabalhos. No âmbito federal há três referências:</p>
  <ul class="lista-proc">
    <li><b>RICD:</b> Regimento Interno da Câmara dos Deputados.</li>
    <li><b>RISF:</b> Regimento Interno do Senado Federal.</li>
    <li><b>RCCN:</b> Regimento Comum do Congresso Nacional.</li>
  </ul>
  <h3 class="sub">5.2. Requerimentos</h3>
  <p class="texto-proc">São instrumentos para solicitar providências, informações ou a adoção de determinados procedimentos.</p>
  ${tabela(["Tipo de requerimento", "Finalidade"], [["Urgência", "Acelerar a tramitação de uma proposição."], ["Retirada de pauta", "Solicitar a retirada de determinada matéria da pauta."], ["Inversão de pauta", "Alterar a ordem de apreciação das matérias."], ["Adiamento de discussão", "Postergar o debate sobre uma proposição."], ["Adiamento de votação", "Postergar a deliberação de uma matéria."], ["Informação", "Solicitar formalmente informações a autoridades, conforme as regras constitucionais."], ["Audiência pública", "Solicitar debates com especialistas, autoridades ou representantes da sociedade civil sobre um tema ou projeto específico."], ["Verificação de votação", "Solicitar a verificação do resultado de uma votação simbólica, nos termos regimentais."]], 520)}
  <h3 class="sub">5.3. Emendas e outros instrumentos</h3>
  <p class="texto-proc">As emendas são proposições acessórias apresentadas para alterar o conteúdo de uma proposição principal durante a tramitação.</p>
  ${cartoes([["Emenda supressiva", "Retira parte do texto original."], ["Emenda aditiva", "Acrescenta conteúdo ao texto original."], ["Emenda modificativa", "Altera parte do conteúdo sem substituí-lo substancialmente."], ["Emenda substitutiva", "Substitui parte da proposição. Quando altera o conjunto do texto, é chamada de substitutivo."], ["Emenda aglutinativa", "Resulta da combinação de textos, nos casos admitidos pelo regimento."], ["Emenda de redação", "Corrige ortografia e gramática, sem alterar o sentido do texto."]])}
  <p class="nota" style="max-width:72ch">Existem também as emendas parlamentares ao orçamento, que podem ser acompanhadas no site Central das Emendas.</p>
  <p class="texto-proc" style="margin-top:18px">Outros instrumentos usados no dia a dia:</p>
  <ul class="lista-proc">
    <li><b>Questão de ordem:</b> pergunta ao presidente da Casa ou da comissão sobre a interpretação ou aplicação do regimento, com base em um artigo.</li>
    <li><b>Pedido de vista:</b> prazo para examinar uma matéria antes de ela ser votada em comissão.</li>
    <li><b>Voto em separado:</b> manifestação escrita de um integrante da comissão com entendimento próprio sobre a matéria.</li>
    <li><b>Apensamento:</b> tramitação conjunta de proposições idênticas ou relacionadas.</li>
    <li><b>Orientação de bancada:</b> indicação do líder do partido sobre como a bancada deve votar.</li>
    <li><b>Destaque:</b> separa dispositivos ou emendas para votação específica. Permite concordar com o projeto em geral e discordar de determinados trechos.</li>
  </ul>`)}

  ${sec("06", "Votações no Congresso", `
  <h3 class="sub">6.1. Tipos de votação</h3>
  ${cartoes([["Votação simbólica", "A manifestação é coletiva: quem concorda permanece parado e quem discorda se manifesta. A presidência observa e proclama o resultado."], ["Votação nominal", "Os votos são registrados individualmente, o que permite saber como cada parlamentar votou nas votações ostensivas."]])}
  <h3 class="sub">6.2. Tipos de maioria e quóruns de aprovação</h3>
  <div class="bars-box"><h4>Quantos votos são necessários?</h4>
    <div class="bars-2"><div>${barras("Câmara dos Deputados", c, R.camara.total, "var(--verde-forte)")}</div><div>${barras("Senado Federal", s, N_SENADO, "var(--blue)")}</div></div></div>
  <p class="texto-proc" style="margin-top:18px">Com as ${R.camara.total} cadeiras da Câmara e as ${N_SENADO} do Senado, estes são os números que aparecem nas votações:</p>
  <div class="quorum">${[
    ["Maioria absoluta", "absoluta", "Leis complementares e derrubada de veto"],
    ["Três quintos (3/5)", "tresQuintos", "Emendas à Constituição"],
    ["Dois terços (2/3)", "doisTercos", "Abrir processo de impeachment (Câmara) e condenar (Senado)"],
    ["Um terço (1/3)", "umTerco", "Criar uma CPI e propor emenda à Constituição"]
  ].map(([t, k, u]) => `<div class="q-card"><h3>${t}</h3><div class="q-nums"><span><b>${c[k]}</b> deputados</span><span><b>${s[k]}</b> senadores</span></div><p>${u}</p></div>`).join("")}</div>
  <h3 class="sub">6.3. Como o parlamentar se posiciona</h3>
  ${cartoes([["Sim", "Posicionamento favorável à matéria submetida à votação.", "sim"], ["Não", "Posicionamento contrário à matéria submetida à votação.", "nao"], ["Abstenção", "Registro de voto sem manifestação favorável ou contrária."], ["Obstrução", "Participação em estratégia regimental que pode afetar o quórum de votação."]])}
  <p class="texto-proc" style="margin-top:14px">A obstrução não equivale a um voto contrário à matéria, assim como a abstenção não equivale à ausência.</p>`)}

  <h2>Além de fazer leis: fiscalização</h2>
  <ul class="lista-proc">
    <li><b>CPIs:</b> investigam fatos determinados e podem convocar pessoas para depor.</li>
    <li><b>Convocação e pedidos de informação:</b> ministros e autoridades podem ser chamados a prestar esclarecimentos.</li>
    <li><b>Controle de atos do Executivo:</b> o Congresso pode sustar, por decreto legislativo, atos que extrapolem o poder de regulamentar.</li>
    <li><b>Contas públicas:</b> o Congresso julga as contas do Presidente da República, com o auxílio técnico do Tribunal de Contas da União (TCU), e aprova o orçamento federal.</li>
    <li><b>Impeachment:</b> a Câmara autoriza a abertura do processo (2/3 dos deputados) e o Senado julga e pode condenar (2/3 dos senadores).</li>
  </ul>

  <h2>Glossário</h2>
  <div class="glos">${GLOSSARIO.map(([t, x]) => `<details><summary>${t}</summary><p>${x}</p></details>`).join("")}</div>

  <p class="nota" style="margin-top:28px">Conteúdo informativo e simplificado, com base na Constituição Federal de 1988 (arts. 44 a 69), nos regimentos internos das duas Casas e no artigo “A Anatomia do Poder Legislativo: Câmara dos Deputados e Senado Federal” (Liz de Podestá Haje Cunha, Volpatti Advogados, LinkedIn, 23/01/2026). Para o texto completo, consulte a
  <a href="https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">Constituição Federal</a>, o site da
  <a href="https://www.camara.leg.br/" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">Câmara dos Deputados</a> e o do
  <a href="https://www.senado.leg.br/" target="_blank" rel="noopener noreferrer" style="color:var(--blue)">Senado Federal</a>.</p>`;
  view.querySelectorAll(".mod-card").forEach(b => b.onclick = () => document.getElementById("mod-" + b.dataset.mod)?.scrollIntoView({behavior: "smooth", block: "start"}));
};

// ---------- Câmara e Senado: Mesa Diretora, lideranças e comissões (dados de data/orgaos.js, gerados pelas APIs oficiais) ----------
const ORG = window.ORGAOS;
const normNome = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
const INDICE_PERFIL = {}; TODOS.forEach(p => (INDICE_PERFIL[normNome(p.nome)] = INDICE_PERFIL[normNome(p.nome)] || []).push(p));
// liga a pessoa ao perfil do site só quando o nome (e a UF) batem com um único parlamentar da mesma Casa
const perfilDe = (pe, casa) => { const c = (INDICE_PERFIL[normNome(pe.nome)] || []).filter(p => p.casa === casa && (!pe.uf || !p.uf || p.uf === pe.uf)); return c.length === 1 ? c[0] : null; };
const vago = pe => !pe || /^vago$/i.test((pe.nome || "").trim());
const nomeLink = (pe, casa) => { if (vago(pe)) return `<span class="vago">Vaga em aberto</span>`; const p = perfilDe(pe, casa); return p ? `<a href="#/parlamentar/${esc(p.id)}">${esc(pe.nome)}</a>` : esc(pe.nome); };
const seloPe = pe => !vago(pe) && (pe.partido || pe.uf) ? `<span class="chip partido"${pe.partido ? ` style="--c:${corP(pe.partido)}"` : ""}>${[pe.partido, pe.uf].filter(Boolean).map(esc).join("/")}</span>` : "";
// foto: a do perfil do site, se houver; senão a foto oficial baixada pelo script; senão as iniciais
const fotoPe = (pe, casa) => { const p = perfilDe(pe, casa); return (p && p.foto) || (pe.fid ? `assets/fotos-casas/${pe.fid}.jpg` : ""); };
const avPe = (pe, casa, tam = "") => { const f = vago(pe) ? "" : fotoPe(pe, casa); return `<span class="av pe ${tam}"><span>${vago(pe) ? "?" : esc(ini(pe.nome))}</span>${f ? `<img src="${esc(f)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</span>`; };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const COMISSAO_BUSCA = {camara: "", senado: ""};
const COM_ESTADO = {};
const CASA_DE = {camara: "Câmara dos Deputados", senado: "Senado Federal"};
const COR_CASA = {camara: "var(--verde-forte)", senado: "var(--blue)"};
const linkComissao = (chave, sigla) => `#/comissao/${chave}/${encodeURIComponent(sigla)}`;
const membrosTitulares = c => (c.membros || []).filter(m => m.tipo !== "Suplente");

function casas(qual){
  const chave = qual === "senado" ? "senado" : "camara", casa = CASA_DE[chave], d = ORG[chave], cor = COR_CASA[chave];
  const cardPessoa = (rotulo, pe) => `<div class="org-card"><small>${esc(rotulo)}</small><div class="org-linha">${avPe(pe, casa)}<div class="org-txt"><b>${nomeLink(pe, casa)}</b>${seloPe(pe)}</div></div></div>`;
  const cardLider = g => `<div class="org-card"><small>${esc(g.nome)}</small><div class="org-linha">${avPe(g.lider, casa)}<div class="org-txt"><b>${nomeLink(g.lider, casa)}</b>${seloPe(g.lider)}${g.vices ? `<em>${plural(g.vices, "vice-líder", "vice-líderes")}</em>` : ""}</div></div></div>`;
  const grade = (titulo, itens, ajuda) => itens.length ? `<h3 class="org-sub">${titulo}</h3>${ajuda ? `<p class="nota" style="margin:-6px 0 12px">${ajuda}</p>` : ""}<div class="org-grid">${itens.join("")}</div>` : "";
  const l = d.liderancas;
  view.innerHTML = `<h1>Câmara e Senado</h1>
  <p class="lead">Quem comanda cada Casa do Congresso: ${chave === "senado" ? "Mesa do Senado" : "Mesa Diretora"}, lideranças e comissões permanentes.</p>
  <div class="seg abas-casa"><a href="#/casas/camara" class="${chave === "camara" ? "on camara" : ""}">Câmara dos Deputados</a><a href="#/casas/senado" class="${chave === "senado" ? "on senado" : ""}">Senado Federal</a></div>
  <p class="aviso-org"><b>Composição atual</b> (${esc(ORG.legislatura)}), conforme os dados abertos oficiais de ${esc(ORG.geradoEm)}. A Mesa, as lideranças e as presidências de comissões devem ser renovadas no início da próxima legislatura, em fevereiro de 2027.</p>
  <div style="--c:${cor}">
  <h2>${chave === "senado" ? "Mesa do Senado" : "Mesa Diretora"}</h2>
  <p class="texto-proc">A Mesa dirige os trabalhos legislativos e a administração da Casa. É eleita pelos próprios parlamentares, para mandato de dois anos, e o presidente da Casa comanda as sessões.</p>
  <div class="org-grid">${d.mesa.map(m => cardPessoa(m.cargo, m)).join("")}</div>

  <h2>Lideranças</h2>
  <p class="texto-proc">Os líderes falam em nome dos partidos, dos blocos e do governo e, reunidos, ajudam a definir a pauta de votações.</p>
  ${grade(chave === "senado" ? "Governo, maioria, minoria e oposição" : "Governo", l.governo.map(cardLider))}
  ${grade("Blocos e federações", l.blocos.map(cardLider), "Partidos que atuam juntos nas votações.")}
  ${grade("Partidos", l.partidos.map(cardLider))}

  <h2>Comissões permanentes</h2>
  <p class="texto-proc">Analisam os projetos por tema antes de irem ao plenário. Presidente e vice-presidentes são escolhidos pelos membros de cada comissão. Clique em uma comissão para ver todos os parlamentares que participam dela.</p>
  <div class="filters"><input id="busca-com" type="search" placeholder="Buscar comissão, sigla ou presidente…" value="${esc(COMISSAO_BUSCA[chave])}"></div>
  <div class="count" id="cnt-com"></div><div class="org-grid com-grid" id="lista-com"></div></div>
  <p class="nota" style="margin-top:28px">Fonte: ${chave === "senado" ? "Dados Abertos do Senado Federal (legis.senado.leg.br/dadosabertos)" : "Dados Abertos da Câmara dos Deputados (dadosabertos.camara.leg.br)"}. Nomes ligados a um perfil levam à ficha do parlamentar.</p>`;
  const desenhar = () => {
    const q = normNome(COMISSAO_BUSCA[chave]);
    const r = d.comissoes.filter(c => !q || normNome(`${c.sigla} ${c.nome} ${c.presidente ? c.presidente.nome : ""}`).includes(q));
    $("#cnt-com").textContent = plural(r.length, "comissão", "comissões");
    $("#lista-com").innerHTML = r.map(c => { const nt = c.membros ? membrosTitulares(c).length : c.titulares, ns = c.membros ? c.membros.length - nt : c.suplentes;
      return `<div class="org-card com"><div class="com-topo"><span class="chip">${esc(c.sigla)}</span><em>${plural(nt, "titular", "titulares")} · ${plural(ns, "suplente", "suplentes")}</em></div>
      <b><a class="com-nome" href="${linkComissao(chave, c.sigla)}">${esc(c.nome)}</a></b>
      <div class="com-pres"><small>Presidente</small>${c.presidente ? `<div class="org-linha">${avPe(c.presidente, casa, "xs")}<div class="org-txt"><span>${nomeLink(c.presidente, casa)}</span>${seloPe(c.presidente)}</div></div>` : "<span>—</span>"}</div>
      ${c.vices.length ? `<div class="com-vice"><small>${c.vices.length > 1 ? "Vice-presidentes" : "Vice-presidente"}</small>${c.vices.map(v => `<span>${nomeLink(v, casa)} ${seloPe(v)}</span>`).join("")}</div>` : ""}
      <a class="com-ver" href="${linkComissao(chave, c.sigla)}">Ver todos os membros →</a></div>`; }).join("") || `<p class="lead">Nenhuma comissão encontrada.</p>`;
  };
  desenhar();
  $("#busca-com").oninput = e => { COMISSAO_BUSCA[chave] = e.target.value; desenhar(); };
}

function comissao(qual, sigla){
  const chave = qual === "senado" ? "senado" : "camara", casa = CASA_DE[chave], cor = COR_CASA[chave];
  const c = ORG[chave].comissoes.find(x => x.sigla === sigla);
  if (!c) { view.innerHTML = `${voltarPara()}<h1>Comissão não encontrada</h1>`; return; }
  const membros = c.membros || [], direcao = membros.filter(m => m.tipo !== "Titular" && m.tipo !== "Suplente"), tit = membros.filter(m => m.tipo === "Titular"), sup = membros.filter(m => m.tipo === "Suplente");
  const nTit = direcao.length + tit.length;
  const E = COM_ESTADO[chave + "/" + sigla] = COM_ESTADO[chave + "/" + sigla] || {q: "", partido: ""};
  const partidos = [...new Set(membros.map(m => m.partido).filter(Boolean))].sort((x, y) => x.localeCompare(y, "pt"));
  const cardMembro = m => `<div class="org-card membro"><div class="org-linha">${avPe(m, casa)}<div class="org-txt"><b>${nomeLink(m, casa)}</b>${seloPe(m)}${m.tipo !== "Titular" && m.tipo !== "Suplente" ? `<em>${esc(m.tipo)}</em>` : ""}</div></div></div>`;
  view.innerHTML = `${voltarPara()}
  <div style="--c:${cor}">
  <h1>${esc(c.nome)}</h1>
  <div><span class="chip">${esc(c.sigla)}</span><span class="chip">${esc(casa)}</span><span class="chip">${plural(nTit, "membro titular", "membros titulares")}</span><span class="chip">${plural(sup.length, "suplente", "suplentes")}</span>${c.vagas ? `<span class="chip">${plural(c.vagas, "vaga em aberto", "vagas em aberto")}</span>` : ""}</div>
  <p class="aviso-org">Composição atual, conforme os dados abertos oficiais de ${esc(ORG.geradoEm)}. Nomes ligados a um perfil levam à ficha do parlamentar.</p>
  ${direcao.length ? `<h2>Direção</h2><div class="org-grid">${direcao.map(cardMembro).join("")}</div>` : ""}
  <h2>Composição por partido</h2>
  <div class="card" style="max-width:640px">${bars(count(membros.filter(m => m.tipo !== "Suplente"), m => m.partido), k => corP(k))}<p class="nota">Considera os membros titulares (incluindo a direção).</p></div>
  <h2>Membros</h2>
  <div class="filters"><input id="busca-mem" type="search" placeholder="Buscar parlamentar…" value="${esc(E.q)}">
    <select id="par-mem" class="${E.partido ? "ativo" : ""}"><option value="">Partido</option>${partidos.map(p => `<option${p === E.partido ? " selected" : ""}>${esc(p)}</option>`).join("")}</select>
    <button class="clear inativo" id="lim-mem" type="button">Limpar filtros</button></div>
  <div id="membros-com"></div></div>`;
  const desenhar = () => {
    const q = normNome(E.q), ok = m => (!q || normNome(m.nome).includes(q)) && (!E.partido || m.partido === E.partido);
    const bloco = (titulo, lista) => { const f = lista.filter(ok); return lista.length ? `<h3 class="org-sub">${titulo} (${f.length}${f.length !== lista.length ? " de " + lista.length : ""})</h3>${f.length ? `<div class="org-grid">${f.map(cardMembro).join("")}</div>` : `<p class="lead">Ninguém encontrado.</p>`}` : ""; };
    $("#membros-com").innerHTML = bloco("Titulares", tit) + bloco("Suplentes", sup) || `<p class="lead">Esta comissão não tem membros listados.</p>`;
    $("#lim-mem").classList.toggle("inativo", !E.q && !E.partido); $("#par-mem").classList.toggle("ativo", !!E.partido);
  };
  desenhar();
  $("#busca-mem").oninput = e => { E.q = e.target.value; desenhar(); };
  $("#par-mem").onchange = e => { E.partido = e.target.value; desenhar(); };
  $("#lim-mem").onclick = () => { E.q = ""; E.partido = ""; $("#busca-mem").value = ""; $("#par-mem").value = ""; desenhar(); };
}

const wip = () => view.innerHTML = `<h1>Análises</h1><p class="lead">Cruzamentos e recortes temáticos.</p><div class="wip">🚧 Em construção — volte em breve.</div>`;

let rotaAtual = location.hash || "#/"; const origemDe = {}, rolagem = {};
const ehDetalhe = r => /^#\/(parlamentar|comissao)\//.test(r);
const ORIGENS = [["#/casas", "Câmara e Senado"], ["#/noticias", "Notícias"], ["#/estatisticas", "Estatísticas"], ["#/processo", "Processo legislativo"], ["#/parlamentares", "Parlamentares"], ["#/", "Panorama"]];
// botão "voltar" dos detalhes (perfil, comissão): leva à tela de onde a pessoa veio
const voltarPara = () => {
  const o = origemDe[rotaAtual] || (rotaAtual.startsWith("#/comissao/") ? `#/casas/${rotaAtual.split("/")[2]}` : "#/parlamentares");
  let rotulo = (ORIGENS.find(([p]) => o === p || o.startsWith(p + "/")) || ["", "Parlamentares"])[1];
  if (o.startsWith("#/comissao/")) { const [, , qual, sigla] = o.split("/"); const c = (ORG[qual] || {comissoes: []}).comissoes.find(x => x.sigla === decodeURIComponent(sigla || "")); rotulo = c ? `Comissão ${c.sigla}` : "Comissão"; }
  return `<a class="back" href="${esc(o)}">← ${esc(rotulo)}</a>`;
};
function route(){
  const anterior = rotaAtual; rolagem[anterior] = window.scrollY; rotaAtual = location.hash || "#/";
  if (rotaAtual.startsWith("#/parlamentar/") && !anterior.startsWith("#/parlamentar/")) origemDe[rotaAtual] = anterior;
  else if (rotaAtual.startsWith("#/comissao/") && !ehDetalhe(anterior)) origemDe[rotaAtual] = anterior;
  const voltandoDoPerfil = origemDe[anterior] === rotaAtual;
  const h = location.hash.replace(/^#\/?/,"").split("/");
  const r = h[0] || "home";
  ({home, parlamentares:lista, parlamentar:()=>ficha(decodeURIComponent(h[1]||"")), sobre, estatisticas, noticias, processo, casas:()=>casas(h[1]), comissao:()=>comissao(h[1], decodeURIComponent(h[2]||"")), analises:wip}[r] || home)();
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === (r==="parlamentar"?"lista":r==="parlamentares"?"lista":r==="comissao"?"casas":r)));
  tip.hidden = true;
  if(mob.matches) menu(false);
  window.scrollTo(0, voltandoDoPerfil ? (rolagem[rotaAtual] || 0) : 0); // ao voltar de um perfil, retoma o ponto da página onde a pessoa estava
}
const mob = matchMedia("(max-width:860px)"), app = $(".app"), side = $("#side"), btn = $("#menuBtn");
const aberto = () => mob.matches ? side.classList.contains("open") : !app.classList.contains("collapsed");
function sync(){ const o = aberto(); btn.textContent = o ? "✕" : "☰"; btn.setAttribute("aria-expanded", o); btn.setAttribute("aria-label", o ? "Fechar menu" : "Abrir menu"); $("#backdrop").classList.toggle("on", mob.matches && o); }
function menu(abrir){ if(mob.matches) side.classList.toggle("open", abrir); else { app.classList.toggle("collapsed", !abrir); try{ localStorage.setItem("menu", abrir?"1":"0"); }catch(e){} } sync(); }
btn.onclick = () => menu(!aberto());
$("#backdrop").onclick = () => menu(false);
addEventListener("keydown", e => { if(e.key==="Escape" && aberto() && mob.matches) menu(false); });
mob.onchange = () => { side.classList.remove("open"); sync(); };
try{ if(localStorage.getItem("menu")==="0") app.classList.add("collapsed"); }catch(e){}
sync();
addEventListener("hashchange", route); route();
})();
