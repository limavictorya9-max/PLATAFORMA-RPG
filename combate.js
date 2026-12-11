/* Vertex VTT — regras do combate e o painel lateral.
   Regras: um alvo = d20 + bônus contra a Defesa (20 natural dobra o dano, 1 natural erra).
   Área = cada um rola d20 + DES contra 10 + bônus; quem passa toma metade. */

/* ---------- Peças no mapa ---------- */
function makeToken(s, x, y, init) {
  const words = s.name.replace(/[^\p{L} ]/gu, '');
  return {
    ...JSON.parse(JSON.stringify(s)), sheetId: s.id,
    x, y, init, max: s.hp, maxMana: s.mana, used: {},
    short: (words.slice(0, s.size > 1 ? 4 : 3) || '?').toUpperCase()
  };
}
const fromLibrary = (id) => library.find((s) => s.id === id) || DEFAULT_LIBRARY.find((s) => s.id === id);
const start = () => ({
  kae: makeToken(heroSheet, 5, 4, 18),
  lyr: makeToken(LYRA, 3, 7, 11),
  gob: makeToken(fromLibrary('goblin'), 9, 3, 21),
  ogr: makeToken(fromLibrary('ogro'), 11, 5, 14)
});

/* ---------- Quem é quem ---------- */
const actorKey = () => (role === 'gm' ? turn : 'kae');
const actor = () => tokens[actorKey()];
const canControl = () => mode === 'combat' && (role === 'gm' || turn === 'kae') && actor().hp > 0;
const alive = () => Object.keys(tokens).filter((k) => tokens[k].hp > 0);
const order = () => alive().sort((a, b) => tokens[b].init - tokens[a].init);
const foes = () => alive().filter((k) => !tokens[k].ally);
const isFoe = (a, b) => !!tokens[a].ally !== !!tokens[b].ally;
const enemiesOf = (key) => alive().filter((k) => isFoe(key, k));
const firstName = (t) => t.name.split(' ')[0];
const meters = (squares) => (squares * 1.5).toLocaleString('pt-BR') + ' m';

function cellsOf(t, x = t.x, y = t.y) {
  const list = [];
  for (let i = 0; i < t.size; i++) for (let j = 0; j < t.size; j++) list.push([x + i, y + j]);
  return list;
}
const gap = (cells, x, y) => Math.min(...cells.map(([cx, cy]) => Math.max(Math.abs(cx - x), Math.abs(cy - y))));
const distance = (a, b) => Math.min(...cellsOf(b).map(([x, y]) => gap(cellsOf(a), x, y)));
const wall = (x, y) => x < 1 || y < 1 || x > 14 || y > 8 || (mapKind === 'crypt' && WALLS.includes(x + ',' + y));
const blocked = (x, y, ignore) => wall(x, y) || alive().some((k) => k !== ignore && cellsOf(tokens[k]).some(([cx, cy]) => cx === x && cy === y));
const fits = (t, x, y, key) => cellsOf(t, x, y).every(([cx, cy]) => !blocked(cx, cy, key));
const nearestFoe = (key) => enemiesOf(key).sort((a, b) => distance(tokens[key], tokens[a]) - distance(tokens[key], tokens[b]))[0];

/* ---------- Dados e resultado ---------- */
function rollDice(expr) {
  const m = expr.match(DICE);
  const rolls = Array.from({ length: +m[1] }, () => d(+m[2]));
  const mod = m[4] ? (m[3] === '-' ? -m[4] : +m[4]) : 0;
  const total = Math.max(0, rolls.reduce((a, b) => a + b, 0) + mod);
  return { total, dice: rolls.map((value) => ({ sides: +m[2], value })), text: `${expr} [${rolls.join(', ')}]${mod ? ' ' + signed(mod) : ''} = ${total}` };
}

/* Usa a habilidade, gasta mana e aplica dano ou cura. `keys` são os atingidos. */
function resolve(userKey, ability, keys) {
  const user = tokens[userKey], lines = [], thrown = [];
  let die, total, headline;
  if (ability.cost) { lines.push(`Mana de ${firstName(user)}: ${user.mana} → ${user.mana - ability.cost}`); user.mana -= ability.cost; }
  if (ability.uses) user.used[ability.name] = (user.used[ability.name] || 0) + 1;

  const change = (t, amount) => {
    const before = t.hp;
    t.hp = Math.min(t.max, Math.max(0, t.hp + amount));
    return `vida ${before} → ${t.hp}${t.hp ? '' : ' (caiu)'}`;
  };

  if (ability.effect === 'cura') {
    const roll = rollDice(ability.dice);
    thrown.push(...roll.dice);
    lines.push(`Cura: ${roll.text}`);
    keys.forEach((k) => lines.push(`${tokens[k].name}: ${change(tokens[k], roll.total)}`));
    total = '+' + roll.total;
    headline = `${firstName(user)} usou ${ability.name}`;
  } else if (ability.area) {
    const roll = rollDice(ability.dice), difficulty = 10 + ability.bonus;
    thrown.push(...roll.dice);
    lines.push(`Dano em área: ${roll.text}`);
    keys.forEach((k) => {
      const t = tokens[k], test = d(20) + t.attrs.DES, resisted = test >= difficulty;
      const damage = resisted ? Math.floor(roll.total / 2) : roll.total;
      lines.push(`${t.name}: resistência ${test} contra ${difficulty}, ${resisted ? 'resistiu' : 'não resistiu'}. Dano ${damage}, ${change(t, -damage)}`);
    });
    if (!keys.length) lines.push('Ninguém estava na área.');
    total = roll.total;
    headline = `${firstName(user)} usou ${ability.name} (${keys.length} ${keys.length === 1 ? 'atingido' : 'atingidos'})`;
  } else {
    const t = tokens[keys[0]];
    die = d(20);
    thrown.push({ sides: 20, value: die });
    total = die + ability.bonus;
    const hit = die === 20 || (die !== 1 && total >= t.ac);
    lines.push(`Ataque: dado ${die} ${signed(ability.bonus)} = ${total} contra Defesa ${t.ac}`);
    if (hit) {
      const roll = rollDice(ability.dice), damage = roll.total * (die === 20 ? 2 : 1);
      thrown.push(...roll.dice);
      lines.push(`Dano: ${roll.text}${die === 20 ? `, crítico: ${damage}` : ''}`);
      lines.push(`${t.name}: ${change(t, -damage)}`);
      headline = `${firstName(user)} acertou ${t.name} com ${ability.name}: ${damage} de dano`;
    } else headline = `${firstName(user)} errou ${ability.name} em ${t.name}`;
  }

  lastResult = { headline, lines };
  showRoll(total, headline, die, lines);
  Dice3D.show(thrown, headline);
}

/* ---------- Ações de quem está no controle ---------- */
function targetFor(ability) {
  const key = actorKey(), chosen = tokens[target] && tokens[target].hp > 0 ? target : null;
  if (ability.effect === 'cura') return chosen && !isFoe(key, chosen) ? chosen : key;
  return chosen && isFoe(key, chosen) ? chosen : null;
}
function whyNot(i) {
  const me = actor(), a = me.abilities[i];
  if (mode !== 'combat') return 'Disponível no combate';
  if (me.hp <= 0) return `${firstName(me)} caiu`;
  if (!canControl()) return 'Aguarde seu turno';
  if (acted) return 'Você já agiu neste turno';
  if (a.uses && (me.used[a.name] || 0) >= a.uses) return 'Sem usos restantes';
  if (a.cost > me.mana) return `Mana insuficiente (precisa de ${a.cost})`;
  if (a.area) return '';
  const t = targetFor(a);
  if (!t) return 'Clique num inimigo no mapa para mirar';
  if (t !== actorKey() && distance(me, tokens[t]) > a.range) return `${tokens[t].name} está longe (alcance ${meters(a.range)})`;
  return '';
}
function act(i) {
  if (whyNot(i)) return;
  const a = actor().abilities[i];
  if (a.area) {
    aim = aim === i ? null : i;
    render();
    return;
  }
  aim = null; acted = true; lastMove = null;
  resolve(actorKey(), a, [targetFor(a)]);
  afterAction();
}
function castArea(x, y) {
  const a = actor().abilities[aim];
  if (!directional(a.shape) && gap(cellsOf(actor()), x, y) > a.range) { toast(`Longe demais. O alcance de ${a.name} é ${meters(a.range)}.`); return; }
  const hits = hitsFor(actorKey(), a, x, y).filter((k) => a.effect !== 'cura' || !isFoe(actorKey(), k));
  aim = null; acted = true; lastMove = null;
  resolve(actorKey(), a, hits);
  afterAction();
}
/* Depois de qualquer ação: acabou o combate? */
function afterAction() {
  if (!tokens[target] || tokens[target].hp <= 0) target = nearestFoe(actorKey()) || target;
  if (!foes().length) {
    clearTimeout(timer);
    const xp = rewardVictory();
    toast(xp ? `Combate vencido! +${xp.toLocaleString('pt-BR')} XP` : 'Combate vencido!', 'Voltar à cena', () => setMode('story'));
  }
  else if (tokens.kae.hp <= 0) { clearTimeout(timer); toast(`${firstName(tokens.kae)} caiu em combate.`, 'Recomeçar combate', restart, true); }
  render();
}
function restart() {
  tokens = start(); turn = 'kae'; target = 'gob'; move = tokens.kae.speed; acted = false; aim = null; lastMove = null; lastResult = null;
  render();
}

function moveTo(x, y) {
  if (!canControl()) return;
  const key = actorKey(), me = actor(), cost = Math.max(Math.abs(me.x - x), Math.abs(me.y - y));
  if (!cost || cost > move || !fits(me, x, y, key)) return;
  lastMove = { key, x: me.x, y: me.y, move };
  me.x = x; me.y = y; move -= cost;
  render();
}
function undo() {
  if (!lastMove || !tokens[lastMove.key]) return;
  Object.assign(tokens[lastMove.key], { x: lastMove.x, y: lastMove.y });
  move = lastMove.move; lastMove = null;
  render();
}
function selectToken(key) {
  if (aim !== null) { castArea(tokens[key].x, tokens[key].y); return; }
  target = key;
  render();
}

/* ---------- Turnos ---------- */
function nextTurn() {
  const list = order(), init = tokens[turn].init;
  turn = list.find((k) => tokens[k].init < init) || list[0];
  aim = null;
  move = tokens[turn].speed; acted = false; lastMove = null;
  if (!tokens[target] || tokens[target].hp <= 0 || !isFoe(turn, target)) target = nearestFoe(turn) || target;
  render();
}

/* ---------- Painel lateral ---------- */
const bar = (label, value, max, color) => `<div class="meter-row"><span class="muted">${label}</span><div class="meter"><i style="width:${max ? (value / max) * 100 : 0}%;background:${color}"></i></div><span class="mono">${value}/${max}</span></div>`;
const hpColor = (t) => (t.hp / t.max > .5 ? 'var(--hp)' : 'var(--danger)');

function abilityInfo(a) {
  return [a.effect === 'cura' ? `Cura ${a.dice}` : `Dano ${a.dice}`, a.area ? (a.shape === 'cone' || a.shape === 'linha' ? `${a.shape} de ${meters(a.area)}` : a.shape === 'cubo' ? `cubo de ${meters(a.area * 2 + 1)}` : `${a.shape} com raio ${meters(a.area)}`) : '', directional(a.shape) ? 'sai de você' : a.range > 1 ? `até ${meters(a.range)}` : 'toque', a.cost ? `${a.cost} de mana` : '', a.uses ? `${a.uses}× por combate` : ''].filter(Boolean).join(' · ');
}

function actionsHtml() {
  const me = actor();
  const buttons = me.abilities.map((a, i) => {
    const why = whyNot(i);
    const aimed = !why && !a.area && targetFor(a);
    return `<button class="action ${aim === i ? 'aiming' : ''}" data-act="${i}" ${why ? 'disabled' : ''}><span class="ico">${icon(a.effect === 'cura' ? 'heart' : a.area ? 'bolt' : 'sword')}</span><span><strong>${a.name}${aimed ? ` <span class="muted">em ${aimed === actorKey() ? 'si' : tokens[aimed].name}</span>` : ''}</strong><small>${abilityInfo(a)}</small>${why ? `<small class="why">${why}</small>` : ''}</span>${a.effect === 'dano' && !a.area ? `<span class="formula">${signed(a.bonus)}</span>` : ''}</button>`;
  }).join('') || '<div class="box muted">Esta ficha não tem habilidades. Edite a ficha para adicionar.</div>';
  const result = lastResult ? `<div class="box result" aria-live="polite"><strong>${lastResult.headline}</strong>${lastResult.lines.map((l) => `<span>${l}</span>`).join('')}</div>` : '';
  return buttons + result;
}

function sheetHtml(t) {
  return `<div class="attrs">${ATTR_NAMES.map((n) => `<button class="attr" data-check="${n}" data-mod="${t.attrs[n]}" aria-label="Rolar ${n}, modificador ${t.attrs[n]}"><small>${n}</small><b>${signed(t.attrs[n])}</b></button>`).join('')}</div>
    <h3 style="margin-top:8px;font-size:14px">Perícias</h3>
    ${SKILL_LIST.map(([n, attr]) => { const on = t.trained.includes(n), total = t.attrs[attr] + (on ? 2 : 0); return `<button class="skill" data-check="${n}" data-mod="${total}"><span class="dot ${on ? 'on' : ''}"></span><span>${n}${on ? ' <span class="muted">treinada</span>' : ''}</span><span class="muted">${attr}</span><b>${signed(total)}</b></button>`; }).join('')}`;
}

function drawSide() {
  const gm = role === 'gm', me = actor();
  const initials = me.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  $('hero').innerHTML = `<div style="display:flex;gap:12px;align-items:center"><span class="avatar ${me.ally ? '' : 'foe'}" style="width:52px;height:52px;font-size:16px">${me.image ? `<img src="${me.image}" alt="">` : initials}</span><div><h2>${me.name}</h2><span class="muted">${gm ? 'Vez desta criatura · ' : ''}${me.desc}</span></div></div>
    ${bar('Vida', me.hp, me.max, hpColor(me))}${me.maxMana ? bar('Mana', me.mana, me.maxMana, 'var(--mana)') : ''}
    <div class="chips"><span class="chip">Defesa <b>${me.ac}</b></span>${mode === 'combat' && canControl() ? `<span class="chip">Movimento <b>${meters(move)}</b></span><span class="chip ${acted ? 'spent' : ''}"><b>Ação</b></span>` : ''}</div>`;

  const tabs = gm ? [['actions', 'Ações'], ['creatures', 'Criaturas'], ['sheets', 'Na mesa'], ['chat', 'Chat'], ['notes', 'Notas']] : [['actions', 'Ações'], ['sheet', 'Ficha'], ['chat', 'Chat'], ['diary', 'Diário']];
  if (!tabs.some(([id]) => id === tab)) tab = tabs[0][0];
  $('tabs').innerHTML = tabs.map(([id, label]) => `<button role="tab" data-tab="${id}" aria-selected="${id === tab}">${label}</button>`).join('');

  let html = '';
  if (tab === 'actions') html = actionsHtml();
  if (tab === 'sheet') html = `<button class="btn primary" data-sheet="full" style="flex:none">Abrir ficha completa</button><div style="display:flex;gap:8px"><button class="btn" data-sheet="edit-hero" style="flex:1">Editar ficha</button><button class="btn" data-sheet="new-hero" style="flex:1">Novo personagem</button></div>` + sheetHtml(tokens.kae);
  if (tab === 'chat') html = chat.slice(-30).map((c) => `<div class="msg"><span><small>${safe(c.who)}</small>${safe(c.text)}${(c.lines || []).map((l) => `<small>${safe(l)}</small>`).join('')}</span>${c.total === undefined ? '' : `<b>${safe(c.total)}</b>`}</div>`).join('') + `<form class="chatform" id="chatForm"><input class="field" id="chatInput" aria-label="Mensagem ou comando de dados" placeholder="Mensagem ou /r 2d6+3" autocomplete="off"><button class="btn primary">Enviar</button></form>`;
  if (tab === 'diary') html = (clueSaved ? `<button class="box between" data-open-clue><span>Carta selada do conselheiro</span><span class="muted">Abrir</span></button>` : `<div class="box muted">As pistas que você salvar aparecem aqui.</div>`) + `<div class="box"><strong>Sessão 11</strong><br>O grupo chegou ao porto e descobriu que a guarda aceita suborno.</div>`;
  if (tab === 'creatures') html = `<div style="display:flex;gap:8px"><button class="btn primary" data-sheet="new-monstro" style="flex:1">Novo monstro</button><button class="btn" data-sheet="new-npc" style="flex:1">Novo NPC</button></div><label for="search" class="muted">Buscar nas suas fichas</label><input class="field" id="search" type="search" placeholder="Ex.: esqueleto"><div class="stack" id="results" style="gap:8px"></div>`;
  if (tab === 'sheets') html = order().map((k) => { const t = tokens[k]; return `<div class="box stack" style="gap:8px"><div style="display:flex;justify-content:space-between"><strong>${t.name}</strong><span class="muted">Defesa ${t.ac}</span></div>${bar('Vida', t.hp, t.max, hpColor(t))}${t.maxMana ? bar('Mana', t.mana, t.maxMana, 'var(--mana)') : ''}<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn" data-hp="${k}" data-by="-5">Dano 5</button><button class="btn" data-hp="${k}" data-by="5" ${t.hp >= t.max ? 'disabled' : ''}>Cura 5</button><button class="btn" data-sheet="token-${k}">Editar ficha</button></div></div>`; }).join('');
  if (tab === 'notes') html = `<label for="notes" class="muted">Notas da cena. Salvas neste navegador.</label><textarea class="field" id="notes"></textarea>`;

  const typing = $('chatInput') ? $('chatInput').value : '', focused = document.activeElement && document.activeElement.id === 'chatInput';
  $('tabBody').innerHTML = html;
  if (tab === 'chat') {
    $('chatInput').value = typing;
    if (focused) $('chatInput').focus();
    $('chatForm').onsubmit = (e) => { e.preventDefault(); send($('chatInput').value); };
    $('tabBody').scrollTop = $('tabBody').scrollHeight;
  }
  if (tab === 'notes') { $('notes').value = notes; $('notes').oninput = (e) => { notes = e.target.value; try { localStorage.setItem('vertex-notes', notes); } catch (err) {} }; }
  if (tab === 'creatures') { $('search').value = query; $('search').oninput = (e) => { query = e.target.value; drawResults(); }; drawResults(); }

  $('endTurnWrap').hidden = mode !== 'combat';
  $('endTurn').disabled = !gm && turn !== 'kae';
  $('endTurn').textContent = gm ? `Encerrar turno de ${tokens[turn].name}` : turn === 'kae' ? 'Encerrar meu turno' : `Vez de ${tokens[turn].name}…`;
}

function drawResults() {
  const found = library.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));
  $('results').innerHTML = found.length
    ? found.map((s) => `<div class="box stack" style="gap:8px"><span><strong>${s.name}</strong> <span class="muted">${s.kind === 'npc' ? (s.ally ? 'NPC aliado' : 'NPC inimigo') : 'Monstro'}</span><br><span class="muted">${s.hp} PV · ${s.mana} PM · Defesa ${s.ac}</span></span><div style="display:flex;gap:6px"><button class="btn primary" data-add="${s.id}">Colocar no mapa</button><button class="btn" data-sheet="lib-${s.id}">Editar</button></div></div>`).join('')
    : `<div class="box muted">Nenhuma ficha com esse nome. Crie uma em “Novo monstro” ou “Novo NPC”.</div>`;
}

function addMonster(id) {
  const s = library.find((x) => x.id === id);
  if (!s) return;
  for (let x = 14; x >= 1; x--) for (let y = 1; y <= 8; y++) if (fits(s, x, y)) {
    const key = 'm' + ++added;
    const copies = Object.values(tokens).filter((t) => t.sheetId === id).length;
    tokens[key] = makeToken(s, x, y, d(20) + s.attrs.DES);
    if (copies) tokens[key].name += ' ' + (copies + 1);
    setMode('combat');
    toast(`${tokens[key].name} colocado no mapa`, 'Desfazer', () => { delete tokens[key]; if (turn === key) turn = 'kae'; if (target === key) target = foes()[0] || 'gob'; render(); });
    return;
  }
  toast('O mapa está cheio. Não há espaço para outra criatura.', 'Fechar', undefined, true);
}

/* Aplica a ficha editada na peça, mantendo posição, dano sofrido e mana gasta. */
function updateToken(key, s) {
  const old = tokens[key], next = makeToken(s, old.x, old.y, old.init);
  next.hp = Math.max(0, next.max - (old.max - old.hp));
  next.mana = Math.max(0, next.maxMana - (old.maxMana - old.mana));
  next.used = old.used;
  tokens[key] = next;
}
function applyHero() {
  const label = document.querySelector('[data-role="player"] .muted');
  label.textContent = `Controle ${heroSheet.name}`;
}
function openSheet(what) {
  if (what === 'full') openFicha();
  else if (what === 'edit-hero' || what === 'new-hero') {
    const fresh = what === 'new-hero';
    editSheet(fresh ? blankSheet('jogador') : heroSheet, (s) => {
      heroSheet = s; saveSheets(); applyHero();
      if (fresh) { const { x, y, init } = tokens.kae; tokens.kae = makeToken(s, x, y, init); } else updateToken('kae', s);
      aim = null; render(); toast(`Ficha de ${s.name} salva`);
    });
  } else if (what.startsWith('new-')) {
    editSheet(blankSheet(what.slice(4)), (s) => { library.unshift(s); saveSheets(); query = ''; render(); toast(`${s.name} salvo nas suas fichas`, 'Colocar no mapa', () => addMonster(s.id)); });
  } else if (what.startsWith('lib-')) {
    const i = library.findIndex((s) => s.id === what.slice(4));
    editSheet(library[i], (s) => { library[i] = s; saveSheets(); render(); toast(`Ficha de ${s.name} salva`); });
  } else {
    const key = what.slice(6), t = tokens[key];
    editSheet({ ...t, hp: t.max, mana: t.maxMana, id: t.sheetId }, (s) => {
      updateToken(key, s);
      if (key === 'kae') { heroSheet = s; saveSheets(); applyHero(); }
      aim = null; render(); toast(`Ficha de ${s.name} salva`);
    });
  }
}
