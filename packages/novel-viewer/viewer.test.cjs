const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');
const bundle = readFileSync(__dirname + '/dist/novel-viewer.user.js', 'utf8');
const metadata = require('./userscript.json');

test('install file points to the repository release and carries its version', () => {
  for (const field of ['updateURL', 'downloadURL','version']) {
    assert.equal(bundle.match(new RegExp('@' + field + '\\s+(\\S+)'))[1], metadata[field]);
  }
});

test('delayed closed-shadow rendering, native bookmark, close and chapter handoff', async t => {
  const dom = new JSDOM('<body><main><h1 class="theme-novel-title">길게 표시되는 제목 12화</h1><nav class="theme-novel-nav"><a rel="next" href="/novel/1/3">다음화</a><button data-theme-episode-bookmark aria-pressed="false">책갈피</button></nav><div class="theme-novel-content" data-theme-novel-content></div></main>', {
    url:'https://newtoki1.org/novel/1/2', runScripts:'outside-only'
  });
  t.after(() => dom.window.close());
  const w = dom.window;
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.scrollTo = () => {};
  const doc = w.document;
  const host = doc.querySelector('.theme-novel-content');
  const native = doc.querySelector('[data-theme-episode-bookmark]');
  let calls = 0;
  native.onclick = () => { calls++; native.setAttribute('aria-pressed','true'); };
  host.attachShadow({mode:'closed'}).innerHTML = '<p>첫 문단</p>';
  w.sessionStorage.setItem('toki-novel:destination', JSON.stringify('/novel/1/2'));
  w.eval(bundle);
  assert.equal(doc.querySelector('#nv-launch').hidden,true);
  host.dataset.themeNovelRendered = '1';
  await Promise.resolve();
  const reader = doc.querySelector('#nv-reader');
  assert.equal(reader.querySelector('.theme-novel-content'),host);
  const bookmark = reader.querySelector('button[aria-pressed]');
  bookmark.click();
  await Promise.resolve();
  assert.equal(calls,1);
  assert.equal(bookmark.getAttribute('aria-pressed'),'true');
  native.setAttribute('aria-pressed','false');
  await Promise.resolve();
  assert.equal(bookmark.getAttribute('aria-pressed'),'false');
  assert.equal(w.localStorage.length,0);
  assert.equal(reader.querySelector('.nv-chapter-number').textContent, '12화');
  assert.equal(reader.querySelector('.nv-chapter-title').textContent, '길게 표시되는 제목');
  assert.equal(reader.querySelectorAll('nav button svg').length, 8);
  const toggleMenu = () => w.dispatchEvent(new w.KeyboardEvent('keydown', {key: 'm'}));
  toggleMenu();
  reader.querySelector('.nv-top-actions [aria-label="설정"]').click();
  assert.equal(reader.querySelector('#nv-settings').hidden, false);
  assert.ok(reader.querySelector('.nv-stepper [aria-label="폰트 크기 키우기"]'));
  reader.querySelector('.nv-top-actions [aria-label="메뉴 닫기"]').click();
  assert.equal(reader.querySelector('#nv-menu').hidden, true);
  assert.equal(reader.querySelector('#nv-settings').hidden, true);
  assert.equal(doc.activeElement, reader);
  toggleMenu();
  assert.equal(reader.querySelector('#nv-menu').hidden, false);
  const exit = bookmark.nextElementSibling;
  assert.equal(exit.getAttribute('aria-label'), '뷰어 나가기');
  exit.click();
  assert.equal(host.parentElement,doc.querySelector('main'));
  assert.equal(doc.querySelector('#nv-reader'),null);
  assert.equal(w.history.state.tokiNovelOpen,false);
});

test('forward input opens the next episode only after reaching the last page', t => {
  const dom = new JSDOM('<main><nav class="theme-novel-nav"><a rel="next" href="#next">다음화</a></nav><div data-theme-novel-content data-theme-novel-rendered="1"></div></main>', {
    url: 'https://newtoki1.org/novel/1/2', runScripts: 'outside-only'
  });
  const w = dom.window;
  t.after(() => w.close());
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.eval(bundle);
  const doc = w.document;
  const host = doc.querySelector('[data-theme-novel-content]');
  Object.defineProperty(host, 'offsetHeight', {value: 173});
  Object.defineProperties(w.HTMLElement.prototype, {
    clientHeight: {get() { return this.id === 'nv-scroll' ? 100 : 0; }},
    scrollHeight: {get() { return host.offsetHeight + (parseFloat(this.style.getPropertyValue('--nv-tail')) || 0); }}
  });
  doc.querySelector('#nv-launch').click();
  const viewport = doc.querySelector('#nv-scroll');
  assert.equal(viewport.scrollHeight, 228);
  const forward = () => w.dispatchEvent(new w.KeyboardEvent('keydown', {key: 'PageDown'}));
  assert.equal(doc.querySelector('#nv-end').hidden, true);
  forward();
  assert.equal(viewport.scrollTop, 64);
  forward();
  assert.equal(viewport.scrollTop, 128);
  assert.equal(w.location.hash, '');
  forward();
  assert.equal(w.location.hash, '#next');
  assert.equal(doc.querySelector('#nv-menu').hidden, true);
});

test('previous episode uses the native 이전화 link without rel and stays disabled on the first episode', async t => {
  const dom = new JSDOM('<main><nav class="theme-novel-nav"><button disabled>이전화</button><a href="/novel/1">목록</a></nav><div data-theme-novel-content data-theme-novel-rendered="1"></div></main>', {
    url: 'https://newtoki1.org/novel/1/2', runScripts: 'outside-only'
  });
  const w = dom.window;
  t.after(() => w.close());
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.eval(bundle);
  const doc = w.document;
  doc.querySelector('#nv-launch').click();
  const previous = doc.querySelector('#nv-reader button[title="이전화"]');
  assert.equal(previous.disabled, true);
  const native = doc.createElement('a');
  native.href = '#previous';
  native.textContent = '이전화';
  doc.querySelector('.theme-novel-nav button').replaceWith(native);
  await Promise.resolve();
  assert.equal(previous.disabled, false);
  previous.click();
  assert.equal(w.location.hash, '#previous');
});

test('vertical tap directions use the reader height and keep the middle band for the menu', t => {
  const dom = new JSDOM('<main><div data-theme-novel-content data-theme-novel-rendered="1"></div></main>', {
    url: 'https://newtoki1.org/novel/1/2', runScripts: 'outside-only'
  });
  const w = dom.window;
  t.after(() => w.close());
  w.ResizeObserver = class { observe() {} disconnect() {} };
  w.eval(bundle);
  const doc = w.document;
  doc.querySelector('#nv-launch').click();
  const viewport = doc.querySelector('#nv-scroll');
  Object.defineProperties(viewport, {clientHeight: {value: 500}, scrollHeight: {value: 2000}});
  for (const edge of doc.querySelectorAll('#nv-reader > span')) {
    edge.getBoundingClientRect = () => ({
      x: edge.style.right ? 300 : parseFloat(edge.style.left) * 3,
      y: edge.style.bottom ? 500 : parseFloat(edge.style.top) * 5
    });
  }
  const select = doc.querySelector('option[value="bottom"]').parentElement;
  const menu = doc.querySelector('#nv-menu');
  for (const direction of ['bottom', 'top']) {
    select.value = direction;
    select.dispatchEvent(new w.Event('change'));
    assert.equal(JSON.parse(w.localStorage.getItem('toki-novel:settings')).nextTap, direction);
    function tap(y) {
      for (const type of ['pointerdown', 'pointerup']) {
        const event = new w.MouseEvent(type, {clientX: 150, clientY: y});
        Object.defineProperties(event, {isPrimary: {value: true}, pointerId: {value: 1}});
        viewport.dispatchEvent(event);
      }
    }
    tap(direction === 'bottom' ? 450 : 50);
    assert.ok(viewport.scrollTop > 0);
    tap(direction === 'bottom' ? 50 : 450);
    assert.equal(viewport.scrollTop, 0);
    tap(200);
    assert.equal(menu.hidden, false);
    tap(300);
    assert.equal(menu.hidden, true);
  }
});
