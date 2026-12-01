const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../reader-store.js'), 'utf8');
const tick = () => new Promise(resolve => setImmediate(resolve));
function environment(storage = new Map()) {
    const sandbox = { console, localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) } };
    vm.createContext(sandbox); vm.runInContext(source, sandbox);
    return { create: sandbox.QuickBibleStore.create, storage };
}
async function value(store, path = '') { return (await store.ref('users/' + store.uid + '/' + path).once('value')).val(); }
test('translation, position and font survive an offline reload', async () => {
    const env = environment(); const store = env.create(null);
    await store.ref('users/guest').update({ currentTranslation: 'KJV', currentBook: 43, currentChapter: 3, currentVerse: 16, currentFontFamily: 'Lora-Regular' });
    const reloaded = environment(env.storage).create(null), state = await value(reloaded);
    assert.equal(state.currentTranslation, 'KJV'); assert.equal(state.currentVerse, 16); assert.equal(state.currentFontFamily, 'Lora-Regular');
});
test('read-only rerenders and unchanged values do not create notification loops', async () => {
    const store = environment().create(null); let calls = 0;
    store.ref('users/guest').on('value', () => { calls++; store.ref('users/guest').update({ selectedVerses: ['x'] }); });
    await tick(); await tick(); assert.equal(calls, 1);
});
test('offline changes survive remote snapshots and flush when the account reconnects', async () => {
    const env = environment(); const store = env.create(null); store.connect('reader-a');
    await store.ref('users/reader-a').update({ currentTranslation: 'KJV', currentBook: 43 });
    const writes = []; let receive;
    const cloud = { ref: path => ({ on: (event, callback) => { receive = callback; }, off() {}, update: values => { writes.push({ path, values }); return Promise.resolve(); } }) };
    const reopened = environment(env.storage).create(cloud); reopened.connect('reader-a');
    receive({ val: () => ({ currentTranslation: 'WEB', currentBook: 1 }) });
    assert.equal((await value(reopened)).currentTranslation, 'KJV');
    await tick(); assert.equal(writes.length, 1); assert.equal(writes[0].values.currentBook, 43);
    receive({ val: () => ({ currentTranslation: 'KJV', currentBook: 43 }) });
    assert.equal((await value(reopened)).currentBook, 43);
});
test('switching accounts and signing out do not expose another account’s highlights', async () => {
    const store = environment().create(null); store.connect('reader-a');
    await store.ref('users/reader-a/highlights/43').update({ 3: '16' });
    store.connect('reader-b'); assert.equal(await value(store, 'highlights/43/3'), null);
    store.connect('reader-a'); assert.equal(await value(store, 'highlights/43/3'), '16');
    store.connect(null); assert.equal(await value(store, 'highlights/43/3'), null);
});
