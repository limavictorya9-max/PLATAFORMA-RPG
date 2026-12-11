/* Tela inicial "Meus jogos". Depende de art.js e do script principal de lobby.html. */
(function () {
  const style = document.createElement('style');
  style.textContent = `
#home{min-height:100%;background:radial-gradient(1000px 520px at 80% -10%,rgba(106,72,245,.18),transparent 70%),var(--void)}
.nav{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 32px;border-bottom:1px solid var(--line)}
.me{display:flex;align-items:center;gap:10px;font-weight:600;font-size:13px}
.me .avatar{border-color:var(--violet-2);width:38px;height:38px}
.home-body{max-width:1180px;margin:0 auto;padding:28px 32px 56px;display:flex;flex-direction:column;gap:32px}
.feature{position:relative;display:flex;align-items:flex-end;min-height:300px;border-radius:22px;overflow:hidden;border:1px solid var(--line-2)}
.feature>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.feature::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(8,9,13,.95),rgba(8,9,13,.65) 45%,rgba(8,9,13,.05))}
.feature .text{position:relative;z-index:1;padding:32px;display:flex;flex-direction:column;gap:10px;max-width:520px}
.feature h1{font-size:clamp(28px,4vw,42px)}
.feature .text .btn{align-self:flex-start;margin-top:8px;min-height:50px;padding:0 26px;font-size:15px}
.kicker{color:var(--amber-soft);font-size:13px;font-weight:600}
.toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.toolbar h2{font-size:22px}
.toolbar .tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.toolbar .field{width:220px;min-height:44px}
.games{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:18px}
.game{display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--surface);border:1px solid var(--line);transition:transform .2s var(--ease),border-color .2s}
.game:hover{transform:translateY(-4px);border-color:var(--violet-2)}
.game .cover{position:relative;aspect-ratio:16/9}
.game .cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.game .cover span{position:absolute;top:10px;left:10px;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:600;background:rgba(8,9,13,.85)}
.game .cover span.gm{color:var(--amber-soft)}
.game .info{padding:14px;display:flex;flex-direction:column;gap:10px;flex:1}
.game h3{font-size:16px}
.game .btn{margin-top:auto}
.empty{grid-column:1/-1;padding:32px;text-align:center;border:1px dashed var(--line-2);border-radius:16px;color:var(--text-2)}
.back{margin-right:auto;margin-left:16px}
@media (max-width:600px){.nav,.home-body{padding-inline:16px}.toolbar .field{width:100%}}
`;
  document.head.appendChild(style);

  const games = [
    { name: 'Alvorecer do Desencanto', system: 'Tormenta20', role: 'Jogador', when: 'Sessão 12, na Taverna do Corvo Caolho', cover: () => ART.tavern() },
    { name: 'O Choro de um Indigente', system: 'Tormenta20', role: 'Jogador', when: 'Sem data marcada', cover: () => ART.city() },
    { name: 'A Lista de Babel', system: 'D&D 5e', role: 'Mestre', when: 'Sem data marcada', cover: () => ART.world(311, 'brasa') },
    { name: 'O Descendente', system: 'Tormenta20', role: 'Jogador', when: 'Sem data marcada', cover: () => ART.world(77, 'verde') },
    { name: 'Ventos da Mudança', system: 'Tormenta20', role: 'Mestre', when: 'Pausada', cover: () => ART.world(1204, 'gelo'), archived: true },
    { name: 'Pandemônio', system: 'Sistema próprio', role: 'Jogador', when: 'Pausada', cover: () => ART.world(58, 'arcano'), archived: true }
  ];
  games.forEach((g) => (g.image = g.cover()));

  const safe = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let archived = false, query = '';

  const home = document.createElement('div');
  home.id = 'home';
  home.innerHTML = `
    <nav class="nav"><div class="logo"><svg width="32" height="32"><use href="#logo"/></svg>VERTEX</div><div class="me">Meu perfil<span class="avatar">EU</span></div></nav>
    <main class="home-body">
      <section class="feature">
        <img src="${games[0].image}" alt="">
        <div class="text">
          <span class="kicker">Continue de onde parou</span>
          <h1>${games[0].name}</h1>
          <p>Aisha entrou na taverna atrás de respostas. Garrick parece saber mais sobre a cripta do que admite.</p>
          <p class="muted">Sessão 12 · Tormenta20 · 3 pessoas já estão na mesa</p>
          <button class="btn primary" data-play="0">Entrar na sessão</button>
        </div>
      </section>
      <section class="stack">
        <div class="toolbar">
          <h2>Meus jogos</h2>
          <div class="tools">
            <label for="gameSearch" class="muted">Buscar</label><input class="field" id="gameSearch" type="search">
            <div class="segment" role="group" aria-label="Filtrar jogos"><button data-filter="active" aria-pressed="true">Ativos</button><button data-filter="archived" aria-pressed="false">Arquivados</button></div>
            <button class="btn primary" id="newGame">Criar jogo</button>
          </div>
        </div>
        <div class="games" id="games"></div>
      </section>
    </main>
    <dialog id="newDlg" aria-labelledby="newTitle">
      <form method="dialog" class="dlg">
        <h2 id="newTitle">Criar jogo</h2>
        <label for="newName">Nome da campanha</label>
        <input class="field" id="newName" maxlength="60" autocomplete="off">
        <p class="muted" id="newError" role="alert"></p>
        <div class="row"><button class="btn" type="button" id="cancelNew">Cancelar</button><button class="btn primary" id="createNew">Criar jogo</button></div>
      </form>
    </dialog>`;
  document.body.prepend(home);

  function drawGames() {
    const list = games.map((g, i) => ({ g, i })).filter(({ g }) => !!g.archived === archived && g.name.toLowerCase().includes(query));
    $('games').innerHTML = list.length
      ? list.map(({ g, i }) => `<article class="game">
          <div class="cover"><img src="${g.image}" alt=""><span class="${g.role === 'Mestre' ? 'gm' : ''}">${g.role}</span></div>
          <div class="info"><h3>${safe(g.name)}</h3><p class="muted">${g.system}<br>${g.when}</p>
          <button class="btn" ${g.archived ? `data-restore="${i}">Restaurar jogo` : `data-play="${i}">Jogar`}</button></div>
        </article>`).join('')
      : `<div class="empty">${query ? 'Nenhum jogo com esse nome.' : 'Nenhum jogo arquivado.'}</div>`;
  }

  /* Botão de voltar no lobby */
  const back = document.createElement('button');
  back.className = 'btn ghost back';
  back.textContent = '← Meus jogos';
  document.querySelector('#lobby header .logo').after(back);
  back.onclick = () => { $('lobby').hidden = true; home.hidden = false; };

  function play(i) {
    const g = games[i];
    document.querySelector('.lobby-grid h1').textContent = g.name;
    document.querySelector('.lobby-grid h1 + p').textContent = g.system + ' · ' + g.when;
    document.querySelector(`[data-role="${g.role === 'Mestre' ? 'gm' : 'player'}"]`).click();
    home.hidden = true;
    $('lobby').hidden = false;
    window.scrollTo(0, 0);
  }

  home.addEventListener('click', (e) => {
    const el = e.target.closest('[data-play],[data-restore],[data-filter]');
    if (!el) return;
    if (el.dataset.play) play(Number(el.dataset.play));
    else if (el.dataset.restore) {
      const g = games[el.dataset.restore];
      g.archived = false;
      g.when = 'Sem data marcada';
      drawGames();
      toast(g.name + ' voltou para os ativos', 'Desfazer', () => { g.archived = true; g.when = 'Pausada'; drawGames(); });
    } else {
      archived = el.dataset.filter === 'archived';
      home.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', b === el));
      drawGames();
    }
  });
  $('gameSearch').oninput = (e) => { query = e.target.value.trim().toLowerCase(); drawGames(); };
  $('newGame').onclick = () => { $('newName').value = ''; $('newError').textContent = ''; $('newDlg').showModal(); };
  $('cancelNew').onclick = () => $('newDlg').close();
  $('createNew').onclick = (e) => {
    e.preventDefault();
    const name = $('newName').value.trim();
    if (!name) { $('newError').textContent = 'Escreva um nome para a campanha.'; $('newName').focus(); return; }
    games.push({ name, system: 'Sistema livre', role: 'Mestre', when: 'Nova', image: ART.world(name.length * 97 + games.length, 'arcano') });
    $('newDlg').close();
    if (archived) home.querySelector('[data-filter="active"]').click();
    else drawGames();
    toast('Jogo criado: ' + name);
  };

  drawGames();
  $('lobby').hidden = true;
})();
