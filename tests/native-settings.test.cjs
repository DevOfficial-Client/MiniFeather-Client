const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../src/UI/NativeSettingsBridge.js'), 'utf8');
const fixture = '<div role="dialog"><nav><button class="chakra-stack"><p>Graphics</p></button></nav><div class="css-7dwm6c" style="display:flex"></div></div>';

test('MF settings preserve native content, switch focus and server acknowledgements', async t => {
  const { window } = new JSDOM(fixture, { runScripts: 'outside-only' });
  t.after(() => window.close());
  const doc = window.document;
  window.eval(source);
  await new Promise(resolve => window.addEventListener('load', resolve));
  const native = doc.querySelector('.css-7dwm6c');
  const hud = doc.querySelector('[data-mf-tab-id="mf-hud"]');
  hud.click();
  assert.equal(window.getComputedStyle(native).display, 'none');
  const btn = doc.querySelector('[data-mf-key="fpsCounter"] button');
  btn.focus();
  doc.addEventListener('minifeather:nsb-toggle', e => {
    assert.deepEqual(JSON.parse(e.detail), { key: 'fpsCounter', enabled: true });
    doc.dispatchEvent(new window.CustomEvent('minifeather:nsb-state-data', {
      detail: JSON.stringify({ settings: { fpsCounter: false } })
    }));
  }, { once: true });
  btn.click();
  assert.equal(doc.activeElement, btn);
  assert.equal(btn.getAttribute('aria-checked'), 'false');
  doc.querySelector('nav button').click();
  assert.equal(window.getComputedStyle(native).display, 'flex');
  assert.equal(doc.querySelector('#mf-native-settings-panel').style.display, 'none');
  hud.click();
  window.__MINIFEATHER_NATIVE_SETTINGS_BRIDGE__.destroy();
  assert.equal(native.hasAttribute('data-mf-nsb-hidden'), false);
  assert.equal(doc.querySelector('[data-mf-native-tab]'), null);
});

test('reuses native switch classes and translated labels for both states', async t => {
  const controls = [true, false].map(on =>
    `<div class="row"><div><p>Graphics</p></div><div><button role="switch" aria-checked="${on}" class="state-${on}"><p class="caption">${on ? 'Activado' : 'Desactivado'}</p><div class="knob-${on}"></div></button></div></div>`
  ).join('');
  const { window } = new JSDOM(fixture.replace('style="display:flex">', 'style="display:flex"><div>' + controls + '</div>'), { runScripts: 'outside-only' });
  t.after(() => window.close());
  window.eval(source);
  await new Promise(resolve => window.addEventListener('load', resolve));
  const doc = window.document;
  doc.querySelector('[data-mf-tab-id="mf-hud"]').click();
  const btn = doc.querySelector('[data-mf-key="fpsCounter"] button');
  assert.equal(btn.className, 'state-false');
  assert.equal(btn.lastElementChild.className, 'knob-false');
  assert.equal(btn.textContent, 'Desactivado');
  btn.click();
  assert.equal(btn.className, 'state-true');
  assert.equal(btn.lastElementChild.className, 'knob-true');
  assert.equal(btn.textContent, 'Activado');
});
