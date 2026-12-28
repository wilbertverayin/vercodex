const { test, expect } = require('@playwright/test');

test.describe('Vercodex landing page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
  });

  test('page title and meta', async ({ page }) => {
    await expect(page).toHaveTitle(/Vercodex/i);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /small/i);
  });

  test('home shows the name and the app list', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('Small apps for exact problems.');
    const alalarm = page.locator('#apps li[data-app="alalarm"]');
    await expect(alalarm).toBeVisible();
    await expect(alalarm.locator('.app-status')).toHaveText(/testing/i);
    await expect(alalarm.locator('img')).toHaveAttribute('alt', 'Alalarm icon');
    const privacy = alalarm.locator('a', { hasText: 'Privacy' });
    await expect(privacy).toHaveAttribute('href', 'apps/alalarm/privacy/');
    await expect(alalarm.locator('a', { hasText: 'Support' })).toHaveAttribute('href', 'apps/alalarm/support/');
    for (const path of ['apps/alalarm/privacy/', 'apps/alalarm/support/']) {
      expect((await page.request.get(path)).ok()).toBe(true);
    }
  });

  test('alalarm support page has a contact, iPhone and battery help, and no stale purchase wording', async ({ page }) => {
    await page.goto('apps/alalarm/support/');
    await expect(page.locator('h1')).toHaveText('Alalarm Support');
    await expect(page.locator('main')).toContainText('vercodex.dev@gmail.com');
    await expect(page.locator('h3', { hasText: 'iPhone' })).toBeVisible();
    await expect(page.locator('summary', { hasText: 'Samsung' })).toBeVisible();
    await expect(page.locator('summary', { hasText: 'Xiaomi' })).toBeVisible();
    await page.goto('apps/alalarm/privacy/');
    await expect(page.locator('main')).not.toContainText(/one-time purchase|one day|one week/i);
  });

  test('alalarm terms page names both stores and commits to no price or pass length', async ({ page }) => {
    await page.goto('apps/alalarm/terms/');
    await expect(page.locator('h1')).toHaveText('Alalarm Terms of Use');
    await expect(page.locator('main')).toContainText('Google Play');
    await expect(page.locator('main')).toContainText('App Store');
    await expect(page.locator('main')).not.toContainText(/₱|PHP|\$|one-time|lifetime|forever|per day|per week|1 day|7 days|one week/i);
    await expect(page.locator('a[href="../privacy/"]').first()).toBeVisible();
    await expect(page.locator('a[href="mailto:vercodex.dev@gmail.com"]')).toBeVisible();
  });

  test('poofchat pages exist, link to each other and give a contact', async ({ page }) => {
    const home = page.locator('#apps li[data-app="poofchat"]');
    await expect(home.locator('a', { hasText: 'Privacy' })).toHaveAttribute('href', 'apps/poofchat/privacy/');
    await expect(home.locator('a', { hasText: 'Support' })).toHaveAttribute('href', 'apps/poofchat/support/');
    await expect(home.locator('a', { hasText: 'Delete account' })).toHaveAttribute('href', 'apps/poofchat/delete-account/');
    const expected = { privacy: 'Poofchat Privacy Policy', support: 'Poofchat Support', 'delete-account': 'Delete your Poofchat account' };
    for (const [slug, h1] of Object.entries(expected)) {
      await page.goto(`apps/poofchat/${slug}/`);
      await expect(page.locator('h1')).toHaveText(h1);
      await expect(page.locator('a[href^="mailto:"]').first()).toHaveAttribute('href', 'mailto:vercodex.dev@gmail.com');
      for (const href of await page.locator('main a[href^="../"]').evaluateAll(els => els.map(e => e.getAttribute('href')))) {
        expect((await page.request.get(new URL(href, page.url()).href)).ok()).toBe(true);
      }
    }
    await page.goto('apps/poofchat/privacy/');
    await expect(page.locator('main')).toContainText('18 and older');
    await expect(page.locator('main')).toContainText('no photo or file sharing');
    await page.goto('apps/poofchat/delete-account/');
    await expect(page.locator('main')).toContainText('Delete my PoofChat');
  });

  test('pricing shows day and week passes, all-apps coming soon', async ({ page }) => {
    const pricing = page.locator('#pricing');
    await expect(pricing.locator('.plan[data-plan="day"]')).toBeVisible();
    await expect(pricing.locator('.plan[data-plan="week"]')).toBeVisible();
    await expect(pricing.locator('.plan[data-plan="all-apps"] .plan-status')).toHaveText(/coming soon/i);
    await expect(pricing).not.toContainText(/forever|lifetime|one-time/i);
  });

  test('coming soon apps are listed', async ({ page }) => {
    for (const slug of ['nearalert', 'poofchat', 'travel-tools']) {
      await expect(page.locator(`#apps li[data-app="${slug}"] .app-status`)).toHaveText(/coming soon/i);
    }
  });

  test('next-app section lists ideas without exposing an email', async ({ page }) => {
    for (const idea of ['giftchecker', 'songvote']) {
      await expect(page.locator(`#vote-ideas li[data-idea="${idea}"]`)).toBeVisible();
    }
    await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
    expect(await page.content()).not.toContain('@gmail.com');
  });

  test('no horizontal overflow and nav links stay on one line on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    for (const a of await page.locator('nav[aria-label="Main"] a').all()) {
      const box = await a.boundingBox();
      expect(box.height).toBeLessThan(30);
    }
  });

  test('footer shows brand and country, and no dead links', async ({ page }) => {
    const footer = page.locator('footer');
    await expect(footer).toContainText('VERCODEX');
    await expect(footer).toContainText('Philippines');
    await expect(footer.locator('a', { hasText: 'Alalarm privacy' })).toHaveAttribute('href', 'apps/alalarm/privacy/');
    await expect(footer.locator('a', { hasText: 'Alalarm support' })).toHaveAttribute('href', 'apps/alalarm/support/');
    await expect(footer.locator('a', { hasText: 'Alalarm terms' })).toHaveAttribute('href', 'apps/alalarm/terms/');
    await expect(footer.locator('a', { hasText: 'Poofchat privacy' })).toHaveAttribute('href', 'apps/poofchat/privacy/');
    await expect(footer.locator('a', { hasText: 'Poofchat support' })).toHaveAttribute('href', 'apps/poofchat/support/');
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
  });

  test('labs lists headance as beta with play and privacy links', async ({ page }) => {
    const card = page.locator('#labs li[data-app="headance"]');
    await expect(card.locator('.app-status')).toHaveText('Beta');
    await expect(card.locator('a', { hasText: 'Play in browser' })).toHaveAttribute('href', 'https://headance-six.vercel.app/');
    await expect(page.locator('footer a', { hasText: 'Headance privacy' })).toHaveAttribute('href', 'apps/headance/privacy/');
    await card.locator('a', { hasText: 'Privacy' }).click();
    await expect(page).toHaveTitle('Headance Privacy Policy');
  });

  test('labs lists pickweigh as beta with open and privacy links', async ({ page }) => {
    const card = page.locator('#labs li[data-app="pickweigh"]');
    await expect(card.locator('.app-status')).toHaveText('Beta');
    await expect(card.locator('a', { hasText: 'Open in browser' })).toHaveAttribute('href', 'apps/pickweigh/');
    await expect(page.locator('footer a', { hasText: 'Pickweigh privacy' })).toHaveAttribute('href', 'apps/pickweigh/privacy/');
    await card.locator('a', { hasText: 'Privacy' }).click();
    await expect(page).toHaveTitle('Pickweigh Privacy Policy');
  });

  test('old pickwise privacy url forwards to pickweigh', async ({ page }) => {
    await page.goto('pickwise/privacy.html');
    await expect(page).toHaveURL(/apps\/pickweigh\/privacy\/$/);
  });

  test('services content is absent', async ({ page }) => {
    for (const id of ['#hero', '#hero-bg', '#offer', '#features', '#showcase', '#industries', '#integrations', '#faq', '#cta']) {
      await expect(page.locator(id)).toHaveCount(0);
    }
    await expect(page.locator('input[type="email"]')).toHaveCount(0);
    const body = await page.locator('body').innerText();
    for (const claim of [
      'Get updates', 'Notify me', "Move humanity's advancement", 'Operations you can see',
      '$2,500', 'A working MVP in 3 weeks', 'four moves', 'Tell us what you want to build',
      'MERIDIAN ENERGY', 'ATLAS CAPITAL', '99.99%', '2.84M',
      'move humanity forward', 'Careers', 'design system',
    ]) {
      expect(body).not.toContain(claim);
    }
  });

  test('no requests to Formspree', async ({ page }) => {
    const calls = [];
    page.on('request', r => { if (r.url().includes('formspree.io')) calls.push(r.url()); });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(calls).toEqual([]);
  });

  test('fonts load without 404s', async ({ page }) => {
    const failed = [];
    page.on('response', r => { if (r.url().includes('.woff2') && r.status() >= 400) failed.push(r.url()); });
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(failed).toEqual([]);
  });

  test('nav is sticky and visible', async ({ page }) => {
    const nav = page.locator('header.top');
    await expect(nav).toHaveCSS('position', 'sticky');
    await expect(nav).toBeVisible();
  });

  test('no broken images', async ({ page }) => {
    const images = page.locator('img');
    const count = await images.count();
    for (let i = 0; i < count; i++) {
      const naturalWidth = await images.nth(i).evaluate(el => el.naturalWidth);
      expect(naturalWidth).toBeGreaterThan(0);
    }
  });

  test('no horizontal scroll overflow', async ({ page }) => {
    const overflow = await page.evaluate(() => document.body.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });

  test('old .html legal urls forward to the /apps/ pages', async ({ page }) => {
    for (const [old, now] of [['alalarm/privacy.html', 'apps/alalarm/privacy/'], ['poofchat/delete-account.html', 'apps/poofchat/delete-account/'], ['headance/privacy.html', 'apps/headance/privacy/']]) {
      await page.goto(old);
      await expect(page).toHaveURL(new RegExp(now.replace(/\//g, '\\/') + '$'));
      await expect(page.locator('h1')).toBeVisible();
    }
  });

  test('alalarm and pickweigh web apps load under /apps/', async ({ page }) => {
    for (const [path, title] of [['apps/alalarm/', /alalarm/i], ['apps/pickweigh/', /pickweigh/i]]) {
      const res = await page.goto(path);
      expect(res.ok()).toBe(true);
      await expect(page.locator('#q-app')).not.toBeEmpty();
    }
  });
});
