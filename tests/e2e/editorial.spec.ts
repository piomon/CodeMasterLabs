import {expect, test} from '@playwright/test'

test('service tabs keep an explicit selection on hover, reload and mobile', async ({page}) => {
  await page.setViewportSize({width: 1280, height: 900})
  await page.goto('/uslugi')
  await expect(page.locator('html')).toHaveAttribute('data-motion', /on|off/)
  const tabs = page.locator('.ed-tab-list button')
  await tabs.nth(2).click()
  await tabs.nth(3).hover()
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')
  await expect(page.locator('#service-panel .ed-action')).toHaveAttribute('href', '/demos/approval')
  await expect(page).toHaveURL(/[?&]service=/)
  await page.setViewportSize({width: 375, height: 812})
  await page.reload()
  const picker = page.locator('.ed-service-picker select')
  await expect(picker).toHaveValue('2')
  await picker.selectOption('4')
  await expect(page.locator('#service-panel .ed-action')).toHaveAttribute('href', '/demos/commerce')
  await page.getByRole('button', {name:'Dodaj sztukę'}).click()
  await expect(page.locator('.lab-checkout strong')).toHaveText('158 zł')
  await page.locator('.ed-stages summary').nth(1).click()
  await expect(page.locator('.ed-stages details[open]')).toHaveCount(1)
  await expect(page.locator('.ed-stages details').nth(1).locator('p')).toBeVisible()
})

test('English studies link to the right demo and highlight the selected chapter', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/en/projects/commerce-mobile-first')
  await expect(page.locator('.ed-feature .ed-action')).toHaveAttribute('href', '/en/demos/commerce')
  const chapter = page.locator('.ed-outline a[href="#chapter-6"]')
  await chapter.click()
  await expect(chapter).toHaveAttribute('aria-current', 'location')
  await expect(page.locator('#chapter-6 h2')).toContainText('Repeated clicks')
  await expect(page.locator('#chapter-6 h2')).toBeInViewport()
})

test('editorial routes fit narrow screens in both languages', async ({page}) => {
  await page.setViewportSize({width:320,height:710})
  await page.emulateMedia({reducedMotion:'reduce'})
  for (const route of ['/realizacje', '/en/blog', '/en/blog/agent-ai-i-human-approval', '/cookies', '/en/services']) {
    await page.goto(route)
    await expect(page.locator('main h1')).toHaveCount(1)
    await page.evaluate(() => document.fonts.ready)
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(320)
    expect(await page.locator('main').evaluate(el => el.getBoundingClientRect().top), route).toBe(0)
  }
})
