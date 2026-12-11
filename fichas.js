/* Vertex VTT — fichas de jogador, NPC e monstro: dados, salvamento e o editor. */

const ATTR_NAMES = ['FOR', 'DES', 'CON', 'INT', 'SAB', 'CAR'];
const SKILL_LIST = [['Acrobacia', 'DES'], ['Adestramento', 'CAR'], ['Atletismo', 'FOR'], ['Atuação', 'CAR'], ['Cavalgar', 'DES'], ['Conhecimento', 'INT'], ['Cura', 'SAB'], ['Diplomacia', 'CAR'], ['Enganação', 'CAR'], ['Furtividade', 'DES'], ['Intimidação', 'CAR'], ['Luta', 'FOR'], ['Percepção', 'SAB'], ['Pontaria', 'DES']];
const DICE = /^(\d{1,2})d(\d{1,3})\s*(?:([+-])\s*(\d{1,3}))?$/i;

/* Habilidade: efeito "dano" ou "cura"; area 0 = um alvo só; alcance e área em quadrados. */
const skill = (name, dice, bonus, range, extra = {}) => ({ name, effect: 'dano', dice, bonus, range, shape: '', area: 0, cost: 0, uses: 0, ...extra });

const sheet = (id, kind, name, desc, hp, mana, ac, attrs, abilities, extra = {}) => ({
  id, kind, name, desc, hp, mana, ac, speed: 6, size: 1, ally: kind === 'jogador', trained: [], attrs: Object.fromEntries(ATTR_NAMES.map((n, i) => [n, attrs[i]])), abilities, ...extra
});

const DEFAULT_HERO = sheet('hero', 'jogador', 'Aisha Al-Rimal', 'Qareen · Pivete · Feiticeira 1', 10, 6, 14, [2, 2, 0, 1, -2, 5], [
  skill('Adaga', '1d4+2', 2, 1),
  skill('Raio arcano', '2d6', 5, 12, { cost: 1 }),
  skill('Explosão de chamas', '2d6', 5, 8, { shape: 'esfera', area: 1, cost: 2 }),
  skill('Mãos flamejantes', '2d6', 4, 1, { shape: 'cone', area: 4, cost: 2 }),
  skill('Coluna de fogo', '3d6', 4, 8, { shape: 'cilindro', area: 1, cost: 3 }),
  skill('Relâmpago', '2d8', 4, 1, { shape: 'linha', area: 6, cost: 3 }),
  skill('Poção de cura', '1d8+2', 0, 1, { effect: 'cura', uses: 1 })
], { trained: ['Diplomacia'] });

const LYRA = sheet('lyra', 'npc', 'Lyra', 'Clériga aliada', 28, 8, 15, [1, 0, 2, 0, 3, 1], [
  skill('Maça', '1d8+1', 4, 1),
  skill('Luz curativa', '1d8+3', 0, 6, { effect: 'cura', cost: 2 })
], { ally: true });

const DEFAULT_LIBRARY = [
  sheet('goblin', 'monstro', 'Goblin', 'Pequeno e traiçoeiro', 12, 0, 13, [0, 2, 0, 0, -1, -1], [skill('Faca enferrujada', '1d4+1', 4, 1), skill('Pedrada', '1d3', 3, 6)]),
  sheet('ogro', 'monstro', 'Ogro', 'Grande, lento e forte', 44, 0, 13, [4, -1, 3, -2, -1, -2], [skill('Porrete', '1d6+2', 5, 1), skill('Pisão sísmico', '1d6', 2, 1, { shape: 'cubo', area: 1 })], { size: 2, speed: 4 }),
  sheet('esqueleto', 'monstro', 'Esqueleto', 'Morto-vivo', 13, 0, 13, [1, 2, 1, -2, -1, -3], [skill('Espada curta', '1d6+1', 4, 1)]),
  sheet('cultista', 'monstro', 'Cultista', 'Conjurador fanático', 9, 6, 12, [0, 1, 0, 1, 1, 2], [skill('Punhal', '1d4', 3, 1), skill('Chama sombria', '2d4', 4, 1, { shape: 'cone', area: 3, cost: 2 })]),
  sheet('aranha', 'monstro', 'Aranha gigante', 'Caçadora de teias', 26, 0, 14, [2, 3, 1, -4, 0, -3], [skill('Picada venenosa', '1d8+2', 5, 1)])
];

/* Tira caracteres que poderiam virar código na tela e limita os números. */
const clean = (text, max = 40) => String(text ?? '').replace(/[<>"&]/g, '').trim().slice(0, max);
const num = (value, min, max, fallback = min) => (Number.isFinite(+value) && value !== '' ? Math.min(max, Math.max(min, Math.round(+value))) : fallback);

/* Fichas antigas tinham só o tamanho da área: viram cubo. */
function withShape(a) {
  const known = ['esfera', 'cilindro', 'cone', 'linha', 'cubo'].includes(a.shape);
  return { ...a, shape: known ? a.shape : a.shape === undefined && +a.area > 0 ? 'cubo' : '' };
}

function normalize(s) {
  const kind = ['jogador', 'npc', 'monstro'].includes(s.kind) ? s.kind : 'monstro';
  return {
    id: clean(s.id) || 'f' + Date.now(), kind,
    name: clean(s.name) || 'Sem nome', desc: clean(s.desc, 60),
    level: num(s.level, 1, 20, 1), xp: num(s.xp, 0, 9999999, 0),
    bag: String(s.bag ?? '').replace(/[<>"&]/g, '').slice(0, 800),
    image: /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s.image) ? s.image : '',
    hp: num(s.hp, 1, 999, 10), mana: num(s.mana, 0, 99, 0), ac: num(s.ac, 1, 40, 10),
    speed: num(s.speed, 1, 12, 6), size: num(s.size, 1, 2, 1),
    ally: kind === 'jogador' ? true : kind === 'monstro' ? false : !!s.ally,
    trained: (s.trained || []).filter((n) => SKILL_LIST.some(([x]) => x === n)),
    attrs: Object.fromEntries(ATTR_NAMES.map((n) => [n, num((s.attrs || {})[n], -5, 15, 0)])),
    abilities: (s.abilities || []).slice(0, 10).map(withShape).map((a) => ({
      shape: a.shape,
      name: clean(a.name) || 'Ataque', effect: a.effect === 'cura' ? 'cura' : 'dano',
      dice: DICE.test(String(a.dice).trim()) ? String(a.dice).trim() : '1d6',
      bonus: num(a.bonus, -5, 30, 0), range: num(a.range, 1, 20, 1), area: a.shape ? num(a.area, 1, 12, 1) : 0, cost: num(a.cost, 0, 99, 0), uses: num(a.uses, 0, 20, 0)
    }))
  };
}

const saved = (() => { try { return JSON.parse(localStorage.getItem('vertex-fichas')) || {}; } catch (e) { return {}; } })();
let heroSheet = normalize(saved.hero || DEFAULT_HERO);
let library = (saved.library || DEFAULT_LIBRARY).map(normalize);
function saveSheets() {
  try { localStorage.setItem('vertex-fichas', JSON.stringify({ hero: heroSheet, library })); }
  catch (e) { toast('Não deu para salvar: o armazenamento do navegador está cheio. Remova alguma imagem.', 'Fechar', undefined, true); }
}

/* ---------- Editor de ficha ---------- */
(function () {
  const style = document.createElement('style');
  style.textContent = `
#sheetDlg{width:720px}
#sheetForm{display:flex;flex-direction:column;max-height:calc(100vh - 48px)}
#sheetForm>header,#sheetForm>footer{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:16px 20px;border-bottom:1px solid var(--line)}
#sheetForm>footer{border-bottom:0;border-top:1px solid var(--line);justify-content:flex-end}
.sf-body{overflow:auto;padding:16px 20px;display:flex;flex-direction:column;gap:14px}
.sf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px}
.sf-body label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--text-2);font-weight:600}
.sf-body .field{color:var(--text)}
.sf-body h3{font-size:14px;margin-top:4px}
.sf-wide{grid-column:span 2}
.sf-skills{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px}
.sf-skills label{flex-direction:row;align-items:center;gap:8px;min-height:36px;color:var(--text)}
.sf-ability{border:1px solid var(--line-2);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}
#sheetError{color:var(--danger-soft);font-size:13px;margin-right:auto}`;
  document.head.append(style);

  const dlg = document.createElement('dialog');
  dlg.id = 'sheetDlg';
  dlg.setAttribute('aria-labelledby', 'sheetTitle');
  document.body.append(dlg);

  let draft, done;
  const field = (label, name, value, attrs = 'type="number"', cls = '') => `<label class="${cls}">${label}<input class="field" name="${name}" value="${value}" ${attrs}></label>`;
  const select = (label, name, value, options) => `<label>${label}<select class="field" name="${name}">${options.map(([v, t]) => `<option value="${v}" ${String(v) === String(value) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;

  const abilityHtml = (a, i) => `<fieldset class="sf-ability" data-i="${i}">
    <div class="sf-grid">${field('Nome da habilidade', 'name', a.name, 'maxlength="40"', 'sf-wide')}${select('Efeito', 'effect', a.effect, [['dano', 'Causa dano'], ['cura', 'Cura']])}${field('Dados', 'dice', a.dice, 'placeholder="2d6+3"')}</div>
    <div class="sf-grid">${field('Bônus de ataque', 'bonus', a.bonus)}${field('Alcance (quadrados)', 'range', a.range)}${select('Formato', 'shape', a.shape, [['', 'Um alvo só'], ['esfera', 'Esfera (explosão)'], ['cilindro', 'Cilindro (coluna)'], ['cone', 'Cone'], ['linha', 'Linha'], ['cubo', 'Cubo']])}${field('Tamanho da área', 'area', a.area || 2)}${field('Custo de mana', 'cost', a.cost)}${field('Usos (0 = livre)', 'uses', a.uses)}</div>
    <button type="button" class="btn" data-remove="${i}" style="align-self:flex-end">Remover habilidade</button>
  </fieldset>`;

  function draw() {
    const s = draft, isPlayer = s.kind === 'jogador';
    dlg.innerHTML = `<form id="sheetForm" novalidate>
      <header><h2 id="sheetTitle">${isPlayer ? 'Ficha do personagem' : s.kind === 'npc' ? 'Ficha de NPC' : 'Ficha de monstro'}</h2><button type="button" class="btn" data-cancel>Cancelar</button></header>
      <div class="sf-body">
        <div class="sf-grid">${field('Nome', 'name', s.name, 'maxlength="40" required', 'sf-wide')}${field('Raça, classe ou descrição', 'desc', s.desc, 'maxlength="60"', 'sf-wide')}
          ${isPlayer ? '' : select('Tipo', 'kind', s.kind, [['monstro', 'Monstro'], ['npc', 'NPC']])}
          ${s.kind === 'npc' ? select('Lado', 'ally', s.ally ? 1 : 0, [[1, 'Aliado do grupo'], [0, 'Inimigo']]) : ''}</div>
        <div class="sf-grid">${field('Vida (PV)', 'hp', s.hp)}${field('Mana (PM)', 'mana', s.mana)}${field('Defesa', 'ac', s.ac)}${field('Anda (quadrados)', 'speed', s.speed)}${isPlayer ? '' : select('Tamanho', 'size', s.size, [[1, 'Normal'], [2, 'Grande']])}</div>
        <div class="sf-grid">${field('Nível', 'level', s.level || 1)}<label class="sf-wide">${isPlayer ? 'Retrato' : 'Imagem da criatura'} (opcional)<input class="field" type="file" name="photo" accept="image/*"></label>${s.image ? `<img src="${s.image}" alt="Imagem atual" style="width:64px;height:64px;object-fit:cover;border-radius:8px">` : ''}</div>
        <h3>Atributos (modificador)</h3>
        <div class="sf-grid">${ATTR_NAMES.map((n) => field(n, 'attr-' + n, s.attrs[n])).join('')}</div>
        <h3>Perícias treinadas (+2)</h3>
        <div class="sf-skills">${SKILL_LIST.map(([n]) => `<label><input type="checkbox" name="trained" value="${n}" ${s.trained.includes(n) ? 'checked' : ''}>${n}</label>`).join('')}</div>
        <h3>Habilidades e ataques</h3>
        ${s.abilities.map(abilityHtml).join('') || '<p class="muted">Nenhuma habilidade ainda. Adicione pelo menos uma para poder agir no combate.</p>'}
        <button type="button" class="btn" data-add-ability>Adicionar habilidade</button>
      </div>
      <footer><span id="sheetError" role="alert"></span><button class="btn primary">Salvar ficha</button></footer>
    </form>`;
  }

  /* Lê o que está digitado, sem corrigir nada, para não perder texto ao redesenhar. */
  function read() {
    const form = dlg.querySelector('form'), get = (root, n) => root.querySelector(`[name="${n}"]`);
    const body = form.querySelector('.sf-body');
    ['name', 'desc', 'hp', 'mana', 'ac', 'speed', 'size', 'kind'].forEach((n) => { const el = get(body.children[0], n) || get(body.children[1], n); if (el) draft[n] = el.value; });
    draft.level = get(body, 'level').value;
    const ally = get(body, 'ally');
    if (ally) draft.ally = ally.value === '1';
    ATTR_NAMES.forEach((n) => (draft.attrs[n] = get(body, 'attr-' + n).value));
    draft.trained = [...form.querySelectorAll('[name="trained"]:checked')].map((c) => c.value);
    draft.abilities = [...form.querySelectorAll('.sf-ability')].map((box) => Object.fromEntries(['name', 'effect', 'dice', 'bonus', 'range', 'shape', 'area', 'cost', 'uses'].map((n) => [n, get(box, n).value])));
  }

  dlg.addEventListener('click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    if (el.hasAttribute('data-cancel')) dlg.close();
    else if (el.hasAttribute('data-add-ability')) { read(); draft.abilities.push(skill('', '1d6', 0, 1)); draw(); dlg.querySelector('.sf-ability:last-of-type [name="name"]').focus(); }
    else if (el.hasAttribute('data-remove')) { read(); draft.abilities.splice(+el.dataset.remove, 1); draw(); }
  });
  dlg.addEventListener('change', (e) => {
    if (e.target.name === 'kind') { read(); draw(); }
    if (e.target.name === 'photo') readImage(e.target.files[0], 360, (image) => { read(); draft.image = image; draw(); });
  });
  dlg.addEventListener('submit', (e) => {
    e.preventDefault();
    read();
    const fail = (message, el) => { dlg.querySelector('#sheetError').textContent = message; el.focus(); };
    if (!clean(draft.name)) return fail('Dê um nome para a ficha.', dlg.querySelector('[name="name"]'));
    const boxes = [...dlg.querySelectorAll('.sf-ability')];
    for (let i = 0; i < draft.abilities.length; i++) {
      if (!clean(draft.abilities[i].name)) return fail('Dê um nome para cada habilidade.', boxes[i].querySelector('[name="name"]'));
      if (!DICE.test(draft.abilities[i].dice.trim())) return fail('Escreva os dados assim: 1d8 ou 2d6+3.', boxes[i].querySelector('[name="dice"]'));
    }
    dlg.close();
    done(normalize(draft));
  });

  window.editSheet = (source, onSave) => {
    draft = JSON.parse(JSON.stringify(source));
    done = onSave;
    draw();
    dlg.showModal();
  };
})();

const blankSheet = (kind) => sheet('f' + Date.now(), kind, '', '', kind === 'jogador' ? 12 : 10, kind === 'jogador' ? 4 : 0, 12, [0, 0, 0, 0, 0, 0], [skill('Ataque', '1d6', 3, 1)]);
