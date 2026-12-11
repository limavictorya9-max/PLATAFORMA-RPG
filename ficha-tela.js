/* Vertex VTT — ficha em tela cheia, subir de nível, XP e envio de imagens. */

/* XP total necessário para chegar ao próximo nível: 1.000, 3.000, 6.000, 10.000... */
const xpFor = (level) => (level * (level - 1) * 1000) / 2;

/* Reduz a imagem enviada para caber no armazenamento do navegador. */
function readImage(file, size, done) {
  if (!file) return;
  if (!file.type.startsWith('image/')) { toast('Esse arquivo não é uma imagem. Escolha um JPG ou PNG.', 'Fechar', undefined, true); return; }
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const scale = Math.min(1, size / Math.max(img.width, img.height));
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * scale), height: Math.round(img.height * scale) });
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    done(canvas.toDataURL('image/jpeg', .85));
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast('Não consegui abrir essa imagem. Tente outro arquivo.', 'Fechar', undefined, true); };
  img.src = url;
}

/* Salva o personagem e atualiza a peça no mapa. */
function commitHero(next) {
  heroSheet = normalize(next);
  saveSheets();
  applyHero();
  updateToken('kae', heroSheet);
  render();
  if ($('fichaDlg').open) drawFicha();
}

const fichaDlg = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'fichaDlg' }));
const upDlg = document.body.appendChild(Object.assign(document.createElement('dialog'), { id: 'upDlg' }));
fichaDlg.setAttribute('aria-label', 'Ficha do personagem');
upDlg.setAttribute('aria-labelledby', 'upTitle');
let fichaRoll = '';

function drawFicha() {
  const s = heroSheet, t = tokens.kae;
  const floor = xpFor(s.level), next = xpFor(s.level + 1);
  const progress = Math.min(100, Math.max(0, ((s.xp - floor) / (next - floor)) * 100));
  const ready = s.xp >= next && s.level < 20;
  const initials = s.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const scroll = fichaDlg.querySelector('.fx-body')?.scrollTop || 0;

  fichaDlg.innerHTML = `
  <header class="fx-top">
    <div><h2>${s.name}</h2><span class="muted">${s.desc || 'Sem descrição'} · Nível ${s.level}</span></div>
    <div class="fx-actions">
      <button class="btn ${ready ? 'amber' : ''}" data-fx="up" ${s.level >= 20 ? 'disabled' : ''}>Subir de nível</button>
      <button class="btn" data-fx="edit">Editar ficha</button>
      <button class="btn" data-fx="new">Novo personagem</button>
      <button class="btn primary" data-fx="close">Fechar</button>
    </div>
  </header>
  <div class="fx-body">
    <section class="fx-col">
      <div class="fx-portrait">${s.image ? `<img src="${s.image}" alt="Retrato de ${s.name}">` : `<span aria-hidden="true">${initials}</span>`}</div>
      <button class="btn" data-fx="photo">${s.image ? 'Trocar retrato' : 'Enviar retrato'}</button>
      <input type="file" id="fxFile" accept="image/*" hidden>
      <div class="fx-vitals">
        <div><small>Vida</small><b>${t.hp}<i>/${t.max}</i></b></div>
        <div><small>Mana</small><b>${t.mana}<i>/${t.maxMana}</i></b></div>
        <div><small>Defesa</small><b>${s.ac}</b></div>
        <div><small>Anda</small><b>${meters(s.speed)}</b></div>
      </div>
      <div class="fx-xp">
        <div class="between"><strong>Experiência</strong><span class="mono">${s.xp.toLocaleString('pt-BR')} / ${next.toLocaleString('pt-BR')}</span></div>
        <div class="meter" role="progressbar" aria-label="Experiência até o próximo nível" aria-valuenow="${Math.round(progress)}"><i style="width:${progress}%;background:var(--amber)"></i></div>
        ${ready ? '<p class="fx-ready">Você já pode subir de nível.</p>' : ''}
        <form id="fxXp"><label for="fxXpValue" class="muted">Ganhou XP?</label><input class="field" id="fxXpValue" type="number" min="1" max="100000" placeholder="500"><button class="btn">Somar</button></form>
      </div>
    </section>
    <section class="fx-col">
      <h3>Atributos e perícias</h3>
      <p class="muted">Clique para rolar o dado.</p>
      <p class="fx-roll" role="status">${fichaRoll}</p>
      ${sheetHtml(s)}
    </section>
    <section class="fx-col">
      <h3>Habilidades e ataques</h3>
      ${s.abilities.map((a) => `<div class="fx-card"><strong>${a.name}</strong>${a.effect === 'dano' && !a.area ? `<span class="formula">${signed(a.bonus)}</span>` : ''}<small>${abilityInfo(a)}</small></div>`).join('') || '<p class="muted">Nenhuma habilidade. Use “Editar ficha” para criar.</p>'}
      <label for="fxBag"><h3>Mochila e anotações</h3></label>
      <textarea class="field" id="fxBag" maxlength="800" placeholder="Ex.: corda, 2 tochas, 30 moedas de ouro"></textarea>
    </section>
  </div>`;

  fichaDlg.querySelector('.fx-body').scrollTop = scroll;
  $('fxBag').value = s.bag;
  $('fxBag').oninput = (e) => { heroSheet.bag = e.target.value.replace(/[<>"&]/g, ''); saveSheets(); };
  $('fxFile').onchange = (e) => readImage(e.target.files[0], 360, (image) => commitHero({ ...heroSheet, image }));
  $('fxXp').onsubmit = (e) => {
    e.preventDefault();
    const gain = Math.round(+$('fxXpValue').value);
    if (!(gain > 0)) { $('fxXpValue').focus(); return; }
    commitHero({ ...heroSheet, xp: heroSheet.xp + gain });
  };
}
function openFicha() { fichaRoll = ''; drawFicha(); fichaDlg.showModal(); }

fichaDlg.addEventListener('click', (e) => {
  const el = e.target.closest('[data-fx],[data-check]');
  if (!el) return;
  if (el.dataset.check) {
    /* A rolagem é feita pelo clique geral da página; aqui só mostramos o resultado dentro da ficha. */
    setTimeout(() => { fichaRoll = `${$('rollText').textContent} → total ${$('die').textContent}`; fichaDlg.querySelector('.fx-roll').textContent = fichaRoll; });
  } else if (el.dataset.fx === 'close') fichaDlg.close();
  else if (el.dataset.fx === 'photo') $('fxFile').click();
  else if (el.dataset.fx === 'up') openLevelUp();
  else if (el.dataset.fx === 'edit') editSheet(heroSheet, (s) => commitHero(s));
  else if (el.dataset.fx === 'new') editSheet(blankSheet('jogador'), (s) => { tokens.kae.used = {}; commitHero(s); });
});

function openLevelUp() {
  const s = heroSheet, level = s.level + 1;
  const attack = level % 2 === 0, attribute = level % 4 === 0;
  upDlg.innerHTML = `<form class="dlg" id="upForm">
    <h2 id="upTitle">Subir para o nível ${level}</h2>
    <div class="up-grid">
      <label>Vida que ganha<input class="field" name="hp" type="number" min="0" max="50" value="${Math.max(1, 4 + s.attrs.CON)}"></label>
      <label>Mana que ganha<input class="field" name="mana" type="number" min="0" max="20" value="${s.mana ? 3 : 0}"></label>
    </div>
    ${attribute ? `<label>Aumentar um atributo em +1<select class="field" name="attr">${ATTR_NAMES.map((n) => `<option value="${n}">${n} (${signed(s.attrs[n])})</option>`).join('')}</select></label>` : ''}
    <p class="muted">${attack ? 'Neste nível seus ataques ganham +1. ' : ''}${attribute ? '' : `No nível ${Math.ceil((level + 1) / 4) * 4} você aumenta um atributo.`}</p>
    <label class="up-check"><input type="checkbox" name="skill">Criar uma habilidade nova em seguida</label>
    <div class="row"><button type="button" class="btn" data-up="cancel">Cancelar</button><button class="btn primary">Subir de nível</button></div>
  </form>`;
  upDlg.querySelector('[data-up]').onclick = () => upDlg.close();
  $('upForm').onsubmit = (e) => {
    e.preventDefault();
    const data = new FormData(e.target), next = JSON.parse(JSON.stringify(heroSheet));
    next.level = level;
    next.xp = Math.max(next.xp, xpFor(level));
    next.hp += num(data.get('hp'), 0, 50, 0);
    next.mana += num(data.get('mana'), 0, 20, 0);
    if (attribute) next.attrs[data.get('attr')] += 1;
    if (attack) next.abilities.forEach((a) => { if (a.effect === 'dano') a.bonus += 1; });
    upDlg.close();
    commitHero(next);
    toast(`${heroSheet.name} agora é nível ${level}`);
    if (data.get('skill')) editSheet(heroSheet, (s) => commitHero(s));
  };
  upDlg.showModal();
}

/* XP da vitória: 10 por ponto de vida dos inimigos derrubados. Uma vez por combate. */
let rewarded = null;
function rewardVictory() {
  if (rewarded === tokens) return 0;
  rewarded = tokens;
  const gain = Object.values(tokens).filter((t) => !t.ally).reduce((sum, t) => sum + t.max * 10, 0);
  heroSheet.xp += gain;
  tokens.kae.xp = heroSheet.xp;
  saveSheets();
  return gain;
}

/* Botões de acesso: no lobby e no painel de jogo. */
(function () {
  const button = Object.assign(document.createElement('button'), { className: 'btn', id: 'lobbyFicha', textContent: 'Montar ou editar minha ficha' });
  $('enterBtn').before(button);
  $('enterBtn').style.marginTop = '0';
  button.style.marginTop = 'auto';
  button.onclick = openFicha;

  /* Trocar a imagem da cena narrativa por uma ilustração ou foto própria. */
  const scene = Object.assign(document.createElement('button'), { className: 'btn scene-upload', textContent: 'Trocar imagem da cena' });
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', hidden: true });
  $('story').append(scene, input);
  scene.onclick = () => input.click();
  input.onchange = () => {
    readImage(input.files[0], 1600, (url) => {
      $('tavernImg').src = url;
      $('tavernImg').alt = 'Imagem da cena enviada por você';
      document.querySelector('.firelight').hidden = true;
    });
    input.value = '';
  };
})();
