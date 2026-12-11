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
    await expect(privacy).toHaveAttribute('href', 'alalarm/privacy.html');
    await expect(alalarm.locator('a', { hasText: 'Support' })).toHaveAttribute('href', 'alalarm/support.html');
    for (const path of ['alalarm/privacy.html', 'alalarm/support.html']) {
      expect((await page.request.get(path)).ok()).toBe(true);
    }
  });

  test('alalarm support page has contact placeholder, battery help and no stale purchase wording', async ({ page }) => {
    await page.goto('alalarm/support.html');
    await expect(page.locator('h1')).toHaveText('Alalarm Support');
    await expect(page.locator('main')).toContainText('support email coming soon');
    await expect(page.locator('summary', { hasText: 'Samsung' })).toBeVisible();
    await expect(page.locator('summary', { hasText: 'Xiaomi' })).toBeVisible();
    await page.goto('alalarm/privacy.html');
    await expect(page.locator('main')).not.toContainText(/one-time purchase|App Store/i);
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
    await expect(footer.locator('a', { hasText: 'Alalarm privacy' })).toHaveAttribute('href', 'alalarm/privacy.html');
    await expect(footer.locator('a', { hasText: 'Alalarm support' })).toHaveAttribute('href', 'alalarm/support.html');
    await expect(page.locator('a[href="#"]')).toHaveCount(0);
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
    const nav = page.locator('div[style*="position:sticky"]').first();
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
});
