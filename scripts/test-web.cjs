/* Run against the local PHP router, or a protected staging URL. */
const assert = require('node:assert/strict');
const { chromium } = require(process.env.QUICKBIBLE_PLAYWRIGHT || 'playwright');
const url = process.env.QUICKBIBLE_TEST_URL || 'http://127.0.0.1:8766/';
async function openSettings(page) {
    const viewport = page.viewportSize();
    await page.mouse.move(viewport.width / 2, viewport.height / 2);
    await page.mouse.down();
    await page.locator('#menuBackground').waitFor({ state: 'visible' });
    await page.mouse.move(viewport.width / 2, viewport.height / 6);
    await page.mouse.up();
    await page.locator('#settings').waitFor({ state: 'visible' });
}
async function chooseTranslation(page, name) {
    await openSettings(page);
    await page.getByRole('button', { name: /^Translation:/ }).click();
    await page.getByRole('button', { name, exact: true }).click();
    await page.waitForFunction(name => currentTranslation === name && document.getElementById('settingsBackground').style.display === 'none', name);
}
(async () => {
    const browser = await chromium.launch({ headless: true, executablePath: process.env.QUICKBIBLE_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' });
    try {
        for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
            const context = await browser.newContext({ viewport });
            if (process.env.QUICKBIBLE_BLOCK_FIREBASE) {
                const pattern = process.env.QUICKBIBLE_BLOCK_FIREBASE === 'database' ? '**/firebase-database.js' : '**/firebasejs/**';
                await context.route(pattern, route => route.abort());
            }
            const page = await context.newPage(); const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.goto(url, { waitUntil: 'domcontentloaded' });
            await page.waitForSelector('#content .verse');
            await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 30000 });
            assert.match(await page.locator('#content .verse').first().innerText(), /God created the heavens and the earth/);
            await chooseTranslation(page, 'KJV');
            await page.waitForFunction(() => document.getElementById('content').textContent.includes('God created the heaven and the earth'));
            await chooseTranslation(page, 'WEB');
            await page.evaluate(() => goTo(45, 14, 26, true));
            await page.waitForFunction(() => currentBook === 45 && currentVerse === 26);
            assert.equal(await page.locator('#content .verse').count(), 26);
            await page.evaluate(() => database.ref('users/' + uid).update({ selectedVerses: ['15', '25'] }));
            await page.waitForFunction(() => document.querySelectorAll('.verse.selected').length === 2);
            await chooseTranslation(page, 'KJV');
            await page.waitForFunction(() => currentVerse === 23);
            assert.equal(await page.locator('#content .verse').count(), 23);
            assert.deepEqual(await page.evaluate(() => selectedVerses), ['15']);
            await context.setOffline(true);
            await page.reload();
            await page.waitForSelector('#content .verse');
            assert.equal(await page.evaluate(() => currentTranslation), 'KJV');
            assert.equal(await page.locator('#content .verse').count(), 23);
            await chooseTranslation(page, 'WEB');
            assert.equal(await page.locator('#content .verse').count(), 26);
            await page.evaluate(() => goTo(43, 3, 16, true));
            await page.waitForFunction(() => currentBook === 43 && document.getElementById('currentVerse').textContent.includes('For God so loved the world'));
            await chooseTranslation(page, 'KJV');
            assert.match(await page.locator('#currentVerse').innerText(), /only begotten Son/);
            await openSettings(page);
            await page.getByRole('button', { name: 'Font Family', exact: true }).click();
            await page.getByRole('button', { name: 'Lora', exact: true }).click();
            await page.waitForFunction(() => document.body.classList.contains('Lora-Regular'));
            assert.equal(await page.evaluate(() => currentTranslation), 'KJV');
            assert.deepEqual(errors, []);
            console.log(JSON.stringify({ viewport, blockedFirebase: process.env.QUICKBIBLE_BLOCK_FIREBASE || false, passed: ['WEB and KJV through Settings', 'translation verse counts', 'offline reload and navigation', 'offline translation switching', 'font independent of translation'], pageErrors: errors }));
            await context.close();
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
