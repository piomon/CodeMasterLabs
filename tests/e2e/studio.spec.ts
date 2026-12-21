import {test, expect, type Locator} from '@playwright/test'

async function verifyScreen(device: Locator, width: number, height: number) {
  const iframe = device.locator('iframe')
  await expect(iframe).toBeVisible()
  await expect.poll(() => iframe.evaluate((node: HTMLIFrameElement) => {
    const doc = node.contentDocument
    if (!doc?.body.firstElementChild || doc.readyState === 'loading') return null
    const frame = node.getBoundingClientRect()
    const shell = node.closest('.device-html')!.getBoundingClientRect()
    const viewport = node.closest('.device-viewport')!.getBoundingClientRect()
    const fits = (a: DOMRect, b: DOMRect) =>
      a.left >= b.left-1 && a.top >= b.top-1 && a.right <= b.right+1 && a.bottom <= b.bottom+1
    return {
      width: node.contentWindow?.innerWidth, height: node.contentWindow?.innerHeight,
      fits: fits(frame, shell) && fits(shell, viewport),
      overflow: doc.documentElement.scrollWidth > doc.documentElement.clientWidth+1,
    }
  })).toEqual({width, height, fits:true, overflow:false})
}

test('live sites stay inside both bezels after brand switches and rotation', async ({page}) => {
  test.setTimeout(80000)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:1024, height:820})
  await page.goto('/#product')
  const viewer = page.locator('.project-showcase')
  const desktop = viewer.locator('.device-html-desktop')
  const mobile = viewer.locator('.device-html-mobile')
  const brands = viewer.locator('.showcase-select button')
  await expect(brands).toHaveCount(6)
  for(const button of await brands.all()) {
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed','true')
    await verifyScreen(desktop,1440,840)
    await verifyScreen(mobile,390,761)
  }
  await desktop.locator('.project-frame-start').click()
  await expect(desktop.locator('iframe')).not.toHaveAttribute('inert','')
  await page.keyboard.press('Escape')
  await expect(desktop.locator('.project-frame-start')).toBeFocused()
  for (const width of [700,390,320]) {
    await page.setViewportSize({width,height:844})
    await viewer.locator('.showcase-screen-choice button').first().click()
    await verifyScreen(mobile,390,761)
    await viewer.locator('.showcase-screen-choice button').last().click()
    await verifyScreen(desktop,1440,840)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1)
  }
  await page.setViewportSize({width:701,height:760})
  await verifyScreen(desktop,1440,840)
  await verifyScreen(mobile,390,761)
  await expect(viewer.locator('.showcase-project-detail h3')).toContainText('AURA')
})

test('global pause reaches the animation and both nested sites', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('/')
  await expect(page.locator('.sculpture canvas')).toHaveAttribute('data-painted','true')
  await page.locator('.motion-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-paused','true')
  await page.locator('.device-viewport').scrollIntoViewIfNeeded()
  for (const device of ['.device-html-desktop','.device-html-mobile']) {
    await expect(page.frameLocator(device+' iframe').locator('html')).toHaveAttribute('data-motion','off')
  }
})

test('the rotating EMBER seal never extends the mobile page during its entrance', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setViewportSize({width:390,height:844})
  await page.goto('/showcase/pl/ember')
  await page.evaluate(()=>document.fonts.ready)
  const seal = page.locator('.em-seal')
  await expect(seal).toBeVisible()
  for (const width of [320,380,390,430,680]) {
    await page.setViewportSize({width,height:844})
    const worst = await seal.evaluate(node=>{
      const animations = node.getAnimations({subtree:true})
      let excess = 0
      for (let ms=0;ms<=1200;ms+=40) {
        for (const animation of animations) {
          animation.pause()
          animation.currentTime=ms
        }
        excess = Math.max(excess, document.documentElement.scrollWidth-innerWidth)
      }
      return excess
    })
    expect(worst).toBe(0)
  }
})
