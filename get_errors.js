import { chromium } from 'playwright';

(async () => {
    const browser = await chromium.launch();
    const page = await browser.newPage();

    page.on('console', msg => {
        if (msg.type() === 'error') {
            console.log(`PAGE ERROR: "${msg.text()}"`);
        }
    });

    page.on('pageerror', exception => {
        console.log(`UNCAUGHT EXCEPTION: "${exception}"`);
    });

    try {
        await page.goto('http://localhost:8081', { waitUntil: 'networkidle' });
        console.log("Page loaded successfully.");
    } catch (e) {
        console.log("Failed to load page:", e);
    }

    await browser.close();
})();
