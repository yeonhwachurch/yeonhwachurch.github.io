{
  const $ = id => document.getElementById(id);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const day = '일월화수목금토';
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const pc = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let timer;
  const toast = msg => { $('toast').textContent = msg; $('toast').classList.add('on'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('on'), 4000); };
  const copy = async (text, ok) => { try { await navigator.clipboard.writeText(text); toast(ok); } catch { toast(text); } };

  // 다가오는 주일 날짜 (주일 낮 12시가 지나면 다음 주)
  if ($('sunday')) {
    const sun = new Date(today);
    sun.setDate(sun.getDate() + (7 - sun.getDay()) % 7);
    if (now.getDay() === 0 && now.getHours() >= 12) sun.setDate(sun.getDate() + 7);
    $('sunday').textContent = `${sun.getMonth() + 1}월 ${sun.getDate()}일 주일`;
  }

  // 날짜가 지나지 않은 소식만
  if ($('newslist')) {
    const list = NEWS.map(n => ({ ...n, d: new Date(n.date + 'T00:00:00') })).filter(n => n.d >= today).sort((a, b) => a.d - b.d);
    for (const n of list) {
      const li = el('li'), t = el('time', `${n.d.getMonth() + 1}.${n.d.getDate()}`), box = el('div');
      t.dateTime = n.date;
      box.append(el('h3', n.title), el('span', `${day[n.d.getDay()]}요일 ${n.time}`), el('p', n.text));
      li.append(t, box);
      $('newslist').append(li);
    }
    $('news').hidden = !list.length;
  }

  // 새소식 이야기
  if ($('stories')) for (const s of STORIES.slice(0, 4)) {
    const li = el('li'), a = el('a'), pic = el('div', '', 'pic'), img = el('img');
    a.href = s.url; a.target = '_blank'; a.rel = 'noopener';
    img.src = s.img; img.alt = ''; img.loading = 'lazy';
    pic.append(img);
    a.append(pic, el('span', s.no), el('h3', s.title));
    li.append(a);
    $('stories').append(li);
  }

  // 영상 곳간 (종류를 누르면 펼쳐진다)
  if ($('corners')) for (const c of CORNERS) {
    const box = el('details'), sum = el('summary'), ul = el('ul');
    const link = (text, url, cls) => { const a = el('a', text, cls); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
    sum.append(el('b', c.name), el('span', c.text));
    for (const [title, id] of c.videos) { const li = el('li'); li.append(link(title, 'https://www.youtube.com/watch?v=' + id)); ul.append(li); }
    box.append(sum, ul);
    if (c.list) box.append(link('모두 이어 보기', 'https://www.youtube.com/playlist?list=' + c.list, 'go'));
    $('corners').append(box);
  }

  // 함께 해보고 싶은 것들: 고르는 칸
  if ($('programs')) {
    for (const g of PROGRAMS) {
      const set = el('fieldset'), box = el('div', '', 'picks');
      set.append(el('legend', g.name), box);
      for (const [name, text] of g.items) {
        const lab = el('label'), c = el('input'), s = el('span');
        c.type = 'checkbox'; c.name = '신청'; c.value = name;
        s.append(el('b', name)); if (text) s.append(el('small', text));
        s.dataset.name = name;
        lab.append(c, s); box.append(lab);
      }
      $('programs').append(set);
    }
    const f = $('programs').closest('form'), done = f.querySelector('.sent');
    let polls = {}, me = null;
    const need = p => PROGRAMS.flatMap(g => g.items).find(i => i[0] === p)?.[2] || OPEN_AT;
    const say = (n, p) => n < need(p) ? `${need(p)}명 중 ${n}명 신청` : polls[p]?.final ? `${polls[p].final}에 시작합니다` : polls[p] ? `${n}명 신청, 시간을 고르고 있습니다` : `${n}명 신청, 고를 시간을 준비하고 있습니다`;
    const show = r => {
      polls = r.polls || {};
      for (const s of $('programs').querySelectorAll('[data-name]')) {
        s.querySelector('em')?.remove();
        if (r.counts[s.dataset.name] > 0) s.append(el('em', say(r.counts[s.dataset.name], s.dataset.name)));
      }
      // 인원이 찬 모임: 시간 고르기. 문자로 받은 주소로 들어온 분만 누를 수 있다
      const names = Object.keys(polls).filter(p => me ? p === me.p : [...$('programs').querySelectorAll('[data-name]')].some(s => s.dataset.name === p));
      $('vote').hidden = !names.length; $('vote').textContent = '';
      for (const p of names) {
        const v = polls[p], box = el('div', '', 'ballot');
        box.append(el('h3', v.final ? `${p}, 날짜가 정해졌습니다` : `${p}, 언제가 좋으세요?`));
        if (v.final) box.append(el('p', v.final, 'fixed'));
        else {
          box.append(el('p', me ? (me.pick && v.options.some(o => o.at === me.pick) ? '골라 주셔서 고맙습니다. 바꾸시려면 다른 것을 누르세요. 목사님이 확정하면 문자로 알려 드립니다.' : '가장 좋은 것을 하나 눌러 주세요.') : '신청하신 분은 문자로 받으신 주소를 누르시면 여기서 고르실 수 있습니다.', 'soft'));
          for (const o of v.options) {
            const b = el(me ? 'button' : 'div', '', 'choice');
            b.append(el('b', o.label), el('span', `${o.votes}명`));
            if (me) { b.type = 'button'; b.setAttribute('aria-pressed', String(o.at === me.pick)); b.onclick = () => vote(o.at); }
            box.append(b);
          }
        }
        $('vote').append(box);
      }
    };
    const ask = async body => (await fetch(COUNT_URL, { method: 'POST', body: JSON.stringify(body) })).json();
    const vote = async at => {
      for (const b of $('vote').querySelectorAll('button')) b.disabled = true;
      try { const r = await ask({ vote: me.t, at }); if (!r.ok) throw 0; me.pick = r.pick; me.p = r.p; show(r); toast(r.pick === at ? '골랐습니다. 고맙습니다.' : '날짜가 이미 정해졌거나 후보가 바뀌었습니다.'); }
      catch { for (const b of $('vote').querySelectorAll('button')) b.disabled = false; toast('전해지지 않았습니다. 잠시 뒤 다시 눌러 주세요.'); }
    };
    show({ counts: JOINED });
    if (COUNT_URL) {
      const on = f.querySelector('.online'), btn = f.querySelector('[type=submit]');
      on.hidden = false; for (const x of on.querySelectorAll('input')) x.disabled = false;
      btn.textContent = '신청하기'; f.querySelector('.keep').hidden = true;
      addEventListener('hashchange', () => { if (/[#&]v=/.test(location.hash)) location.reload(); });
      const t = /[#&]v=([\w-]+)/.exec(location.hash)?.[1];
      (t ? ask({ vote: t }) : fetch(COUNT_URL).then(r => r.json())).then(r => {
        if (t && !r.ok) { toast('주소가 맞지 않습니다. 문자로 받으신 주소를 다시 눌러 주세요.'); return; }
        if (t) me = { t, p: r.p, pick: r.pick };
        show(r); if (t && !$('vote').hidden) $('vote').scrollIntoView({ block: 'center', behavior: 'instant' });
      }).catch(() => { if (t) toast('인터넷 연결을 확인하시고 다시 눌러 주세요.'); });
      f.send = async data => {
        const all = k => data.getAll(k).join(', '), picks = data.getAll('신청');
        btn.disabled = true; btn.textContent = '신청하는 중입니다';
        try {
          const r = await ask({ programs: picks, name: all('이름'), phone: all('전화번호'), age: all('나이대'), way: all('방법'), days: all('요일'), times: all('시간'), guardian: all('보호자 연락처'), memo: all('하고 싶은 말'), agree: all('동의'), website: all('website') });
          if (!r.ok) throw 0;
          show(r); f.reset(); f.dispatchEvent(new Event('change'));
          done.querySelector('.how2').textContent = `신청되었습니다. 인원이 모이면 시간을 3개까지 문자로 알려 드립니다. 그 가운데 하나를 골라 주세요.`;
          done.querySelector('pre').textContent = picks.map(p => `${p}: ${say(r.counts[p], p)}`).join('\n');
          done.querySelector('button').hidden = true; done.hidden = false; done.scrollIntoView({ block: 'center' });
        } catch { toast(`신청이 전해지지 않았습니다. 잠시 뒤 다시 하시거나 ${SMS_TO}으로 문자 주세요.`); }
        btn.disabled = false; btn.textContent = '신청하기';
      };
    }
    f.addEventListener('change', () => {
      const p = new FormData(f).getAll('신청');
      f.querySelector('.picked').textContent = p.length ? `고르신 것 ${p.length}개: ${p.join(', ')}` : '아직 고르지 않으셨습니다';
      const jump = f.querySelector('.jump'); jump.hidden = !p.length; jump.textContent = `${p.length}개 골랐습니다. 신청서 쓰기`;
    });
  }
  if ($('years')) for (let i = 0; i < 3; i++) $('years').append(el('option', `${now.getFullYear() - i}년`));
  for (const d of document.querySelectorAll('input[type=date]')) d.min = [today.getFullYear(), today.getMonth() + 1, today.getDate()].map(x => String(x).padStart(2, '0')).join('-');

  // 신청서를 문자로 (홈페이지에는 아무것도 저장하지 않는다)
  for (const f of document.querySelectorAll('form.sms')) {
    const done = f.querySelector('.sent'), pre = done.querySelector('pre');
    f.addEventListener('input', e => { for (const x of f.querySelectorAll(`[name="${e.target.name}"]`)) x.removeAttribute('aria-invalid'); done.hidden = true; });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const data = new FormData(f);
      if ($('programs') && f.contains($('programs')) && !data.getAll('신청').length) { toast('해보고 싶은 것을 하나 이상 골라 주세요.'); $('programs').querySelector('input').focus(); return; }
      const bad = [...f.elements].filter(x => x.willValidate && (!x.checkValidity() || (x.required && !x.value.trim())));
      for (const x of bad) x.setAttribute('aria-invalid', 'true');
      if (bad.length) {
        const n = bad[0].name;
        toast(n === '동의' ? '개인정보 안내를 읽고 동의해 주세요.' : n === '방법' ? '만나서 할지, 줌으로 할지 골라 주세요.' : n === '생년월일' ? '생년월일 숫자 6자리를 적어 주세요.' : n === '날짜' && bad[0].value ? '오늘이나 그 뒤의 날짜를 골라 주세요.' : `'${n}' 칸을 적어 주세요.`);
        bad[0].focus(); return;
      }
      if (f.send) {
        if (!/^0\d{8,10}$/.test(data.get('전화번호').replace(/\D/g, ''))) { toast('전화번호를 다시 확인해 주세요.'); f.elements['전화번호'].focus(); return; }
        f.send(data); return;
      }
      const lines = [`[곡성연화교회 ${f.dataset.title}]`];
      for (const key of new Set(data.keys())) {
        let v = data.getAll(key).map(x => x.trim()).filter(Boolean).join(', ');
        if (!v) continue;
        if (key === '날짜') { const d = new Date(v + 'T00:00:00'); v = `${d.getMonth() + 1}월 ${d.getDate()}일 ${day[d.getDay()]}요일`; }
        if (key === '타실 시간') { const [h, m] = v.split(':').map(Number); v = `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${m ? ` ${m}분` : ''}`; }
        lines.push(`${key}: ${v}`);
      }
      pre.textContent = lines.join('\n');
      done.hidden = false;
      if (pc) {
        done.querySelector('.how2').textContent = `컴퓨터에서는 문자를 바로 보낼 수 없습니다. 아래 글을 복사해 ${SMS_TO}으로 보내 주세요.`;
        done.scrollIntoView({ block: 'center' });
      } else {
        done.querySelector('.how2').textContent = `문자 창에서 보내기를 눌러야 전해집니다. 문자 창이 열리지 않으면 아래 글을 복사해 ${SMS_TO}으로 보내 주세요.`;
        location.href = `sms:${SMS_TO.replace(/\D/g, '')}?&body=${encodeURIComponent(pre.textContent)}`;
      }
    });
    done.querySelector('button').onclick = () => copy(pre.textContent, `복사했습니다. ${SMS_TO}으로 보내 주세요.`);
  }

  // 컴퓨터에서는 전화를 걸 수 없으므로 번호를 크게 알려 준다
  if (pc)
    for (const a of document.querySelectorAll('a[href^="tel:"]'))
      a.addEventListener('click', e => { e.preventDefault(); copy('061-362-4320', '교회 전화 061-362-4320 (번호를 복사했습니다)'); });

  if ($('copy')) $('copy').onclick = () => copy('전남 곡성군 오산면 오산로 825-5', '주소를 복사했습니다. 내비게이션에 붙여 넣으세요.');

  for (const a of document.querySelectorAll('.menu a')) a.addEventListener('click', () => a.closest('details').open = false);
}
