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
  const dom = new JSDOM('<body><main><nav class="theme-novel-nav"><a rel="next" href="/novel/1/3">다음화</a><button data-theme-episode-bookmark aria-pressed="false">책갈피</button></nav><div class="theme-novel-content" data-theme-novel-content></div></main>', {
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
  reader.querySelector('nav button:last-child').click();
  assert.equal(host.parentElement,doc.querySelector('main'));
  assert.equal(doc.querySelector('#nv-reader'),null);
  assert.equal(w.history.state.tokiNovelOpen,false);
});
