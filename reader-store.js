/* Local reader state. Firebase is optional and never blocks reading. */
(function (root) {
    'use strict';
    const prefix = 'quickbible.reader.v1.';
    const defaults = { currentPage: 'bible', currentBook: 1, currentChapter: 1, currentVerse: 1,
        currentFontFamily: 'Poppins-Regular', currentFontSize: 18, currentTranslation: 'WEB',
        bottomNavigationMode: 'Verse', night: false, selectedVerses: ['x'], history: {}, highlights: {} };
    const clone = value => value === undefined ? null : JSON.parse(JSON.stringify(value));
    const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(prefix + key)) || fallback; } catch (_) { return fallback; } };
    const save = (key, value) => { try { localStorage.setItem(prefix + key, JSON.stringify(value)); } catch (_) { /* In-memory reading remains available. */ } };
    function create(cloud) {
        let uid = read('lastUser', 'guest');
        let state, pending, remote, remoteCallback, listeners = [], generation = 0, flushing = false;
        function load() {
            state = Object.assign(clone(defaults), read(uid, {}));
            pending = read(uid + '.pending', []);
        }
        load();
        function parts(path) { return path.split('/').filter(Boolean).slice(2); }
        function valueAt(path) { return path.reduce((value, key) => value == null ? null : value[key], state); }
        function put(path, value) {
            if (!path.length) { state = Object.assign(clone(defaults), clone(value) || {}); return; }
            let target = state;
            for (const key of path.slice(0, -1)) {
                if (!target[key] || typeof target[key] !== 'object') target[key] = {};
                target = target[key];
            }
            if (value === null) delete target[path[path.length - 1]];
            else target[path[path.length - 1]] = clone(value);
        }
        function apply(operation) {
            if (operation.remove) put(operation.path, null);
            else for (const key of Object.keys(operation.values)) put(operation.path.concat(key.split('/')), operation.values[key]);
        }
        function persist() { save(uid, state); save(uid + '.pending', pending); }
        function emit() {
            for (const listener of listeners) {
                const value = clone(valueAt(listener.path));
                const serialized = JSON.stringify(value);
                if (serialized !== listener.last) {
                    listener.last = serialized;
                    Promise.resolve().then(() => { if (listeners.includes(listener)) listener.callback({ val: () => clone(value) }); });
                }
            }
        }
        function flush() {
            if (!remote || flushing || !pending.length) return;
            const capturedRemote = remote, capturedGeneration = generation, operation = pending[0];
            flushing = true;
            const ref = operation.path.length ? capturedRemote.child(operation.path.join('/')) : capturedRemote;
            const result = operation.remove ? ref.remove() : ref.update(operation.values);
            Promise.resolve(result).then(() => {
                if (generation !== capturedGeneration) return;
                pending = pending.filter(item => item.id !== operation.id);
                persist(); flushing = false; flush();
            }).catch(error => { if (generation === capturedGeneration) flushing = false; console.warn('Quick Bible sync is waiting.', error.code || error.message); });
        }
        function mutate(operation) {
            const before = JSON.stringify(state);
            apply(operation);
            if (JSON.stringify(state) !== before) {
                if (uid !== 'guest') pending.push(Object.assign({ id: Date.now() + ':' + Math.random() }, clone(operation)));
                persist(); emit(); flush();
            }
            return Promise.resolve();
        }
        const api = {
            get uid() { return uid; },
            attachCloud(nextCloud) { cloud = nextCloud; },
            connect(userId) {
                if (remote && remoteCallback) remote.off('value', remoteCallback);
                generation++; flushing = false; remote = null;
                const nextUid = userId || 'guest';
                if (nextUid !== uid) { uid = nextUid; load(); }
                save('lastUser', uid);
                listeners = [];
                if (cloud && userId) {
                    const capturedGeneration = generation;
                    remote = cloud.ref('users/' + uid);
                    remoteCallback = snapshot => {
                        if (generation !== capturedGeneration) return;
                        state = Object.assign(clone(defaults), snapshot.val() || {});
                        for (const operation of pending) apply(operation);
                        persist(); emit(); flush();
                    };
                    remote.on('value', remoteCallback, error => console.warn('Quick Bible is using saved reader state.', error.code));
                    flush();
                }
            },
            ref(path) {
                const location = parts(path);
                return {
                    once() { const value = clone(valueAt(location)); return Promise.resolve({ val: () => clone(value) }); },
                    on(event, callback) { const listener = { path: location, callback }; listeners.push(listener); emit(); return callback; },
                    update(values) { return mutate({ path: location, values }); },
                    remove() { return mutate({ path: location, remove: true }); }
                };
            }
        };
        return api;
    }
    root.QuickBibleStore = { create };
})(typeof window === 'undefined' ? globalThis : window);
