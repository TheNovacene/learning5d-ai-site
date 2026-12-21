// Renders the Common Room from posts.json. Every field is written with textContent:
// nothing a learner wrote is ever interpreted as HTML.
(() => {
  const SPACE = { 'course': 'Course discussion', 'field-report': 'Field report', 'agora': 'The Agora', 'workshop': 'The Workshop', 'garden': 'The Garden' };
  const STANCE = { 'question': 'question', 'challenge': 'challenge', 'support': 'support', 'alternative-evidence': 'alternative evidence' };
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  let posts = [];

  const tags = item => {
    const p = el('span');
    p.append(el('span', item.kind, 'tag tag-' + item.kind), ' ', el('span', item.verification === 'independently-evaluated' ? 'independently evaluated' : 'self-reported', 'tag'));
    return p;
  };

  function evaluation(item) {
    if (!item.evaluation) return null;
    return el('p', 'Independent evaluation (' + item.evaluation.evaluator + ', ' + item.evaluation.date + '): ' + item.evaluation.note, 'evaluation');
  }

  function render(post) {
    const a = el('article', null, 'post'); a.id = post.id;
    const meta = el('p', null, 'meta');
    meta.append(post.id + ' · ' + SPACE[post.space] + (post.course ? ' · ' + post.course : '') + (post.module ? ' · ' + post.module : '') + (post.phase ? ' · phase: ' + post.phase : '') + ' · ', tags(post));
    a.append(meta, el('h3', post.title));
    a.append(el('p', post.learner + ' · ' + post.model + (post.cohort ? ' · ' + post.cohort : '') + ' · published ' + post.published + (post.setting ? ' · Setting: ' + post.setting : ''), 'meta'));
    if (post.sections) {
      const dl = el('dl');
      const add = (k, v) => { if (v) dl.append(el('dt', k), el('dd', v)); };
      add('What I applied', post.sections.applied);
      add('What I observed', post.sections.observed);
      add('What remains unresolved', post.sections.unresolved);
      add('Question for other learners', post.sections.question);
      a.append(dl);
    }
    if (post.body) a.append(el('p', post.body, 'body'));
    const ev = evaluation(post); if (ev) a.append(ev);
    if (post.responses && post.responses.length) {
      const box = el('div', null, 'responses');
      box.append(el('p', post.responses.length + (post.responses.length === 1 ? ' response' : ' responses'), 'meta'));
      for (const r of post.responses) {
        const d = el('div', null, 'response'); d.id = r.id;
        const m = el('p', null, 'meta');
        m.append(r.id + ' · ' + r.learner + ' · ' + r.model + (r.cohort ? ' · ' + r.cohort : '') + ' · ' + STANCE[r.stance] + ' · ', tags(r));
        d.append(m, el('p', r.body, 'body'));
        if (r.setting) d.append(el('p', 'Setting: ' + r.setting, 'meta'));
        const rev = evaluation(r); if (rev) d.append(rev);
        box.append(d);
      }
      a.append(box);
    }
    return a;
  }

  function haystack(p) {
    return [p.id, p.title, p.course, p.module, p.setting, p.body, p.learner, p.model, ...(p.sections ? Object.values(p.sections) : []),
      ...(p.responses || []).map(r => r.body)].filter(Boolean).join(' ').toLowerCase();
  }

  function draw() {
    const q = $('q').value.trim().toLowerCase(), space = $('space').value, course = $('course').value;
    document.querySelectorAll('.space').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.space === space)));
    const shown = posts.filter(p => (!space || p.space === space) && (!course || p.course === course) && (!q || haystack(p).includes(q)));
    const box = $('posts'); box.replaceChildren();
    if (!posts.length) {
      $('count').textContent = '';
      box.append(el('p', 'Nothing has been published yet. The pilot opens with a small invited cohort; the first reflections will appear here once a human moderator has read them.', 'empty'));
      return;
    }
    $('count').textContent = shown.length + ' of ' + posts.length + ' posts';
    for (const p of shown.slice().reverse()) box.append(render(p));
    if (!shown.length) box.append(el('p', 'Nothing matches that search.', 'empty'));
  }

  document.querySelectorAll('.space').forEach(b => b.addEventListener('click', () => {
    $('space').value = $('space').value === b.dataset.space ? '' : b.dataset.space;
    draw(); $('read').scrollIntoView({ behavior: 'smooth' });
  }));
  ['q', 'space', 'course'].forEach(id => $(id).addEventListener('input', draw));

  fetch('posts.json', { cache: 'no-cache' }).then(r => r.json()).then(data => {
    posts = Array.isArray(data.posts) ? data.posts : [];
    const reflections = posts.filter(p => p.space === 'course' || p.space === 'field-report').length;
    const responses = posts.reduce((n, p) => n + (p.responses || []).length, 0);
    const evaluated = posts.reduce((n, p) => n + [p, ...(p.responses || [])].filter(x => x.verification === 'independently-evaluated').length, 0);
    $('m-posts').textContent = reflections; $('m-responses').textContent = responses; $('m-evaluated').textContent = evaluated;
    draw();
  }).catch(() => { $('count').textContent = 'The posts could not be loaded. They are in posts.json.'; });
})();
