import { expect, test } from '@playwright/test'

import ar from '../../messages/ar.json'
import en from '../../messages/en.json'
import fr from '../../messages/fr.json'

test('home page renders its title', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle(/Moubine Institut/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Home.title)
})

// The home page tests expect the starter content of `pnpm seed`: courses, packages, questions.
test.describe('home page', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('shows every section, in order', async ({ page }) => {
      await page.goto('/')
      const sections = ['start', 'lesson', 'whatsapp', 'courses', 'teacher', 'progress', 'pricing']
      const expected = [...sections.map((key) => fr.Home[key as 'start'].title), fr.Home.faq.title]
      const found = await page.getByRole('heading', { level: 2 }).allTextContents()
      expect(found.filter((title) => expected.includes(title))).toEqual(expected)
    })

    test('has every FAQ answer in the HTML, the first one open', async ({ page }) => {
      await page.goto('/ar')
      const questions = page.locator('details')
      expect(await questions.count()).toBeGreaterThan(0)
      for (const question of await questions.all()) {
        await expect(question.getByRole('heading', { level: 3 })).not.toBeEmpty()
        expect((await question.locator(':scope > div').textContent())?.trim()).toBeTruthy()
      }
      await expect(questions.first()).toHaveAttribute('open', '')
    })
  })

  test.describe('on a small phone', () => {
    test.use({ viewport: { width: 360, height: 640 } })

    test('shows the booking button without scrolling', async ({ page }) => {
      for (const [path, messages] of [
        ['/', fr],
        ['/ar', ar],
      ] as const) {
        await page.goto(path)
        const book = page.getByRole('main').getByRole('link', { name: messages.Shell.book }).first()
        await expect(book).toBeInViewport({ ratio: 1 })
        await expect(book).toHaveAttribute('data-umami-event', 'book')
      }
    })
  })

  test('the subject cards lead to their course lists', async ({ page }) => {
    await page.goto('/')
    const cards = page
      .getByRole('main')
      .getByRole('link')
      .filter({ has: page.getByRole('heading', { level: 3 }) })
    await expect(cards.first()).toHaveAttribute('href', /^\/cours\/[a-z0-9-]+$/)
    await expect(cards.first()).toHaveAttribute('data-umami-event', 'subject')
  })
})

test.describe('languages', () => {
  test('each language has its own URL, lang and direction', async ({ page }) => {
    for (const [path, lang, dir, title] of [
      ['/', 'fr', 'ltr', fr.Home.title],
      ['/ar', 'ar', 'rtl', ar.Home.title],
      ['/en', 'en', 'ltr', en.Home.title],
    ] as const) {
      const response = await page.goto(path)
      expect(response?.status()).toBe(200)
      await expect(page.locator('html')).toHaveAttribute('lang', lang)
      await expect(page.locator('html')).toHaveAttribute('dir', dir)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    }
  })

  test('the header and footer move between the three versions of the page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('banner').getByRole('link', { name: 'العربية' }).click()
    await expect(page).toHaveURL(/\/ar$/)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

    await page
      .getByRole('contentinfo')
      .getByRole('navigation', { name: ar.Shell.footer.linksLabel })
      .getByRole('link', { name: 'English' })
      .click()
    await expect(page).toHaveURL(/\/en$/)

    await page
      .getByRole('contentinfo')
      .getByRole('navigation', { name: en.Shell.footer.linksLabel })
      .getByRole('link', { name: 'Français' })
      .click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  })

  test('declares every published language with hreflang and x-default on French', async ({
    page,
  }) => {
    await page.goto('/ar')
    const hreflangs = await page
      .locator('link[rel="alternate"][hreflang]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('hreflang')))
    expect(hreflangs.sort()).toEqual(['ar', 'en', 'fr', 'x-default'])
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ar$/)
  })

  test('an unknown path is a real 404 in every language', async ({ request }) => {
    for (const path of ['/page-inexistante', '/ar/page-inexistante', '/en/page-inexistante']) {
      const response = await request.get(path)
      expect(response.status(), path).toBe(404)
    }
  })

  test('/fr is not a second copy of the home page', async ({ request }) => {
    const response = await request.get('/fr', { maxRedirects: 0 })
    expect([307, 308]).toContain(response.status())
    expect(new URL(response.headers().location!, 'http://x').pathname).toBe('/')
  })
})

test.describe('an Arabic-speaking visitor on the French site', () => {
  test.use({ locale: 'ar-EG', extraHTTPHeaders: { 'Accept-Language': 'ar-EG,ar;q=0.9' } })

  test('is not redirected', async ({ request }) => {
    const response = await request.get('/', { maxRedirects: 0 })
    expect(response.status()).toBe(200)
  })

  test('sees a closable suggestion in Arabic, which stays closed', async ({ page }) => {
    await page.goto('/')
    const bar = page.getByRole('complementary', { name: 'هذه الصفحة متاحة بالعربية.' })
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: 'اقرأها بالعربية' })).toHaveAttribute('href', '/ar')

    await bar.getByRole('button', { name: 'إغلاق' }).click()
    await expect(bar).toBeHidden()
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(bar).toBeHidden()
  })

  test('sees no suggestion on the Arabic page', async ({ page }) => {
    await page.goto('/ar')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('complementary')).toHaveCount(0)
  })
})

test.describe('site frame', () => {
  test('the first Tab is the skip link, and it leads to the content', async ({ page }) => {
    await page.goto('/')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: fr.Shell.skip })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('main#main')).toBeFocused()
  })

  test('the header slides away going down, and comes back with a booking button', async ({
    page,
  }) => {
    await page.goto('/')
    const header = page.getByRole('banner')
    const book = header.getByRole('link', { name: fr.Shell.bookShort, exact: true })
    await expect(book).toBeHidden()

    // A scroll before hydration finds no listener yet, so keep nudging until the header reacts.
    await expect
      .poll(async () => {
        await page.mouse.wheel(0, 200)
        return page.evaluate(() => document.documentElement.hasAttribute('data-header-hidden'))
      })
      .toBe(true)
    await page.mouse.wheel(0, 1200)
    await expect
      .poll(() => header.evaluate((el) => el.getBoundingClientRect().bottom))
      .toBeLessThanOrEqual(0)
    await page.mouse.wheel(0, -300)
    await expect.poll(() => header.evaluate((el) => el.getBoundingClientRect().top)).toBe(0)
    await expect(book).toBeVisible()
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('the menu opens, keeps the focus, and closes with Escape', async ({ page }) => {
      await page.goto('/ar')
      const open = page.getByRole('button', { name: ar.Shell.menu.open })
      await open.click()
      const menu = page.getByRole('dialog', { name: ar.Shell.menu.title })
      await expect(menu.getByRole('link', { name: ar.Shell.nav.courses })).toBeVisible()
      await expect(menu.getByRole('link', { name: ar.Shell.book })).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
      await expect(open).toBeFocused()
    })

    test('the page never scrolls sideways', async ({ page }) => {
      for (const path of ['/', '/ar', '/en']) {
        await page.goto(path)
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(extra, path).toBeLessThanOrEqual(0)
      }
    })
  })

  test('the 404 page offers the courses and WhatsApp', async ({ page }) => {
    const response = await page.goto('/ar/page-inexistante')
    expect(response?.status()).toBe(404)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.NotFound.title)
    await expect(
      page.getByRole('main').getByRole('link', { name: ar.NotFound.courses }),
    ).toHaveAttribute('href', '/ar/courses')
    await expect(
      page.getByRole('main').getByRole('link', { name: ar.Shell.whatsapp }),
    ).toBeVisible()
  })
})

// The course tests expect the starter content of `pnpm seed` (8 courses in two subjects).
test.describe('course pages', () => {
  const course = '/cours/coran/apprendre-a-lire-le-coran-depuis-zero'

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('a course page has its title, facts, outcomes and a booking link for that course', async ({
      page,
    }) => {
      const response = await page.goto(course)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      const titles = await page.getByRole('heading', { level: 2 }).allTextContents()
      expect(titles).toContain(fr.Courses.course.outcomesTitle)
      expect(titles).toContain(fr.Courses.course.syllabusTitle)
      const book = page.locator('a[data-main-action]')
      await expect(book).toHaveAttribute(
        'href',
        /^\/reserver\?course=apprendre-a-lire-le-coran-depuis-zero$/,
      )
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
        'href',
        new RegExp(`${course}$`),
      )
      await expect(page.locator('link[rel=alternate][hreflang=ar]')).toHaveAttribute(
        'href',
        /\/ar\/courses\/[a-z0-9-]+\/[a-z0-9-]+$/,
      )
    })

    test('the course list filters with plain links', async ({ page }) => {
      await page.goto('/cours')
      const cards = page.getByRole('main').getByRole('heading', { level: 2 })
      const all = await cards.count()
      const filters = page.getByRole('navigation', { name: fr.Courses.list.filters.label })
      const beginners = filters.getByRole('link', {
        name: fr.CourseLabels.levelTitle.beginner,
        exact: true,
      })
      await beginners.click()
      await expect(page).toHaveURL(/\/cours\?niveau=debutant$/)
      await expect(beginners).toHaveAttribute('aria-current', 'true')
      expect(await cards.count()).toBeLessThan(all)
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/cours$/)
    })

    test('a filter with no course shows the way out', async ({ page }) => {
      await page.goto('/cours?public=femmes')
      await expect(page.getByText(fr.Courses.list.empty.title)).toBeVisible()
      await expect(
        page.getByRole('main').getByRole('link', { name: fr.Courses.list.empty.reset }),
      ).toHaveAttribute('href', '/cours')
    })
  })

  test('a course under the wrong subject moves to its address, an unknown one is a 404', async ({
    request,
  }) => {
    const moved = await request.get('/cours/langue-arabe/apprendre-a-lire-le-coran-depuis-zero', {
      maxRedirects: 0,
    })
    expect(moved.status()).toBe(308)
    expect(moved.headers().location).toMatch(new RegExp(`${course}$`))
    expect((await request.get('/cours/coran/cours-inexistant')).status()).toBe(404)
    expect((await request.get('/cours/matiere-inexistante')).status()).toBe(404)
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('the sticky booking bar shows the price once the main button is gone', async ({
      page,
    }) => {
      await page.goto(course)
      const sticky = page.locator('.fixed.bottom-0')
      await expect(sticky).toBeHidden()
      await expect
        .poll(async () => {
          await page.mouse.wheel(0, 800)
          return sticky.isVisible()
        })
        .toBe(true)
      await expect(sticky.getByRole('link', { name: fr.Shell.book })).toHaveAttribute(
        'href',
        '/reserver?course=apprendre-a-lire-le-coran-depuis-zero',
      )
    })

    test('the course pages never scroll sideways', async ({ page }) => {
      for (const path of [course, '/cours', '/cours/coran', '/ar/courses']) {
        await page.goto(path)
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(extra, path).toBeLessThanOrEqual(0)
      }
    })
  })
})

// Expects the starter content of `pnpm seed`: one placeholder teacher.
test.describe('teacher and about pages', () => {
  test('with one teacher, the list address leads to their page with a temporary redirect', async ({
    request,
  }) => {
    const moved = await request.get('/enseignants', { maxRedirects: 0 })
    expect(moved.status()).toBe(307)
    expect(moved.headers().location).toMatch(/\/enseignants\/[a-z0-9-]+$/)
    expect((await request.get('/enseignants/inconnu')).status()).toBe(404)
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('a teacher page has one title, both buttons, and the same address in each language', async ({
      page,
    }) => {
      await page.goto('/enseignants')
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page.locator('a[data-main-action]')).toHaveAttribute('href', '/reserver')
      const ask = page.getByRole('link', { name: fr.Teachers.page.ask })
      await expect(ask).toHaveAttribute('href', /^https:\/\/wa\.me\/|^\/contact|wa\.me/)
      await expect(page.locator('link[rel=alternate][hreflang=ar]')).toHaveAttribute(
        'href',
        /\/ar\/teachers\/[a-z0-9-]+$/,
      )
    })

    test('the About page has its sections, the child protection one linkable, and a footer link', async ({
      page,
    }) => {
      await page.goto('/a-propos')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.About.title)
      const titles = await page.getByRole('heading', { level: 2 }).allTextContents()
      for (const title of [
        fr.About.story.title,
        fr.About.method.title,
        fr.About.forWhom.title,
        fr.About.notFor.title,
        fr.About.safeguarding.title,
      ]) {
        expect(titles).toContain(title)
      }
      await expect(page.locator('section#protection')).toBeVisible()
      await expect(
        page.getByRole('contentinfo').getByRole('link', { name: fr.Shell.footer.about }),
      ).toHaveAttribute('href', '/a-propos')
      await page.goto('/ar/about')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.About.title)
    })
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('they never scroll sideways', async ({ page }) => {
      for (const path of ['/enseignants/nom-de-lenseignant', '/a-propos', '/ar/about']) {
        await page.goto(path)
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(extra, path).toBeLessThanOrEqual(0)
      }
    })
  })
})

// Expects the starter packages of `pnpm seed` (4, 8 and 12 lessons, the 8 highlighted).
test.describe('pricing page', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('shows the trial lesson first, then each package with its facts as text', async ({
      page,
    }) => {
      await page.goto('/tarifs')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Pricing.title)
      const titles = await page.getByRole('heading', { level: 2 }).allTextContents()
      expect(titles.slice(0, 2)).toEqual([fr.Pricing.trial.title, fr.Pricing.plans.title])
      const plans = page.getByRole('heading', { level: 3 })
      await expect(plans.first()).toBeVisible()
      const main = page.getByRole('main')
      for (const label of [
        fr.Pricing.plan.lessons,
        fr.Pricing.plan.perLesson,
        fr.Pricing.plan.validity,
      ]) {
        await expect(main.getByText(label).first()).toBeVisible()
      }
      // Starter packages have no price yet: the placeholder says so, never a 0.
      await expect(main.locator('[data-placeholder]').first()).toBeVisible()
      await expect(main.getByText(/0,00\s*€/)).toHaveCount(0)
    })

    test('has the included lists, the rescheduling rule and the payment questions', async ({
      page,
    }) => {
      await page.goto('/ar/pricing')
      const titles = await page.getByRole('heading', { level: 2 }).allTextContents()
      for (const title of [
        ar.Pricing.included.title,
        ar.Pricing.notIncluded.title,
        ar.Pricing.policy.title,
        ar.Pricing.faq.title,
      ]) {
        expect(titles).toContain(title)
      }
      await expect(page.locator('details').first()).toHaveAttribute('open', '')
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/ar\/pricing$/)
    })
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('never scrolls sideways', async ({ page }) => {
      for (const path of ['/tarifs', '/ar/pricing', '/en/pricing']) {
        await page.goto(path)
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        expect(extra, path).toBeLessThanOrEqual(0)
      }
    })
  })
})

// Expects a WhatsApp number in the settings of the test database (the QR code needs it).
test.describe('contact page', () => {
  const messageOf = (href: string | null) =>
    decodeURIComponent(new URL(href ?? '').searchParams.get('text') ?? '')

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('has the WhatsApp button, the number, the hours and the form', async ({ page }) => {
      await page.goto('/contact')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Contact.title)
      const main = page.getByRole('main')
      const button = main.getByRole('link', { name: fr.Contact.whatsapp.button })
      expect(messageOf(await button.getAttribute('href'))).toBe(fr.Contact.whatsapp.message)
      await expect(main.getByText(fr.Contact.whatsapp.hoursLabel, { exact: true })).toBeVisible()
      await expect(main.getByText(fr.Contact.whatsapp.replyLabel, { exact: true })).toBeVisible()
      for (const name of ['name', 'email', 'message']) {
        await expect(main.locator(`[name=${name}]`)).toBeVisible()
      }
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/contact$/)
    })

    test('writes the Arabic message in Arabic, and shows the QR code on a computer', async ({
      page,
    }) => {
      await page.goto('/ar/contact')
      const link = page.getByRole('main').getByRole('link', { name: ar.Contact.whatsapp.button })
      expect(messageOf(await link.getAttribute('href'))).toBe(ar.Contact.whatsapp.message)
      await expect(page.getByRole('img', { name: ar.Contact.qr.alt })).toBeVisible()
    })
  })

  test('hides the QR code on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/contact')
    await expect(page.getByRole('img', { name: fr.Contact.qr.alt })).toBeHidden()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('adds the page the visitor came from to the WhatsApp message', async ({ page }) => {
    await page.goto('/contact?from=Cours%20de%20tajwid')
    const link = page.getByRole('main').getByRole('link', { name: fr.Contact.whatsapp.button })
    await expect
      .poll(async () => messageOf(await link.getAttribute('href')))
      .toBe(fr.Contact.whatsapp.messageFrom.replace('{page}', 'Cours de tajwid'))
  })

  test('shows each mistake under its field and keeps what was typed', async ({ page }) => {
    await page.goto('/contact')
    await page.getByLabel(fr.Contact.form.name).fill('Amina')
    await page.getByLabel(fr.Contact.form.email).fill('pas-un-email')
    await page.getByRole('button', { name: fr.Contact.form.submit }).click()
    await expect(page.getByText(fr.Contact.form.errors.email)).toBeVisible()
    await expect(page.getByText(fr.Contact.form.errors.message)).toBeVisible()
    await expect(page.getByLabel(fr.Contact.form.name)).toHaveValue('Amina')
    await expect(page.getByLabel(fr.Contact.form.email)).toHaveValue('pas-un-email')
  })

  test('confirms a sent message, then slows down a fourth one from the same address', async ({
    page,
  }) => {
    const email = `contact-${Date.now()}@example.com`
    const send = async (index: number) => {
      await page.goto('/contact')
      await page.getByLabel(fr.Contact.form.name).fill('Amina')
      await page.getByLabel(fr.Contact.form.email).fill(email)
      await page.getByLabel(fr.Contact.form.message).fill(`Bonjour, question numéro ${index}.`)
      await page.getByRole('button', { name: fr.Contact.form.submit }).click()
    }
    for (const index of [1, 2, 3]) {
      await send(index)
      await expect(page.getByText(fr.Contact.form.success.title)).toBeVisible()
    }
    await send(4)
    await expect(page.getByText(fr.Contact.form.errors.rate)).toBeVisible()
    await expect(page.getByLabel(fr.Contact.form.message)).toHaveValue(
      'Bonjour, question numéro 4.',
    )
  })
})

test.describe('legal pages', () => {
  test.use({ javaScriptEnabled: false })

  const pages = [
    ['/mentions-legales', fr.Legal.legalNotice],
    ['/conditions-de-vente', fr.Legal.terms],
    ['/confidentialite', fr.Legal.privacy],
  ] as const

  for (const [path, content] of pages) {
    test(`${path} shows its title, version and every section as text`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.title)
      await expect(page.getByText('Version 1')).toBeVisible()
      const titles = await page
        .getByRole('main')
        .getByRole('heading', { level: 2 })
        .allTextContents()
      expect(titles).toEqual(content.sections.map((section) => section.title))
      await expect(page.getByRole('main').getByText('{hours}')).toHaveCount(0)
    })
  }

  test('marks what only the client knows in brackets, and uses the rescheduling notice', async ({
    page,
  }) => {
    await page.goto('/conditions-de-vente')
    await expect(page.getByText('[raison sociale]').first()).toBeVisible()
    await expect(page.getByText(/jusqu’à 24 heures avant/)).toBeVisible()
  })

  test('the Arabic and English pages have their own canonical and text', async ({ page }) => {
    await page.goto('/ar/privacy')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(ar.Legal.privacy.title)
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.goto('/en/terms')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(en.Legal.terms.title)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/en\/terms$/)
  })
})

// Expects the three starter articles of `pnpm seed`, in the three languages with their own slugs.
test.describe('blog', () => {
  const slug = 'comment-apprendre-a-lire-le-coran-quand-on-part-de-zero'

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })

    test('lists the articles as links, with topics and an RSS feed', async ({ page }) => {
      await page.goto('/blog')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Blog.title)
      const main = page.getByRole('main')
      await expect(main.getByRole('link', { name: /apprendre à lire le Coran/i })).toBeVisible()
      const filters = page.getByRole('navigation', { name: fr.Blog.filter.label })
      await expect(filters.getByRole('link')).toHaveCount(5)
      await expect(filters.getByRole('link', { name: fr.Blog.categories.method })).toHaveAttribute(
        'rel',
        /nofollow/,
      )
      await expect(page.locator('link[rel=alternate][type="application/rss+xml"]')).toHaveAttribute(
        'href',
        /\/blog\/rss\.xml$/,
      )
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/blog$/)
    })

    test('keeps a topic out of the canonical, and a later page in it', async ({ page }) => {
      await page.goto('/blog?categorie=method')
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/blog$/)
      await page.goto('/blog?page=2')
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/blog\?page=2$/)
      await expect(page.getByText(fr.Blog.empty.title)).toBeVisible()
    })

    test('shows an article: short answer first, a table of contents that works, the invitation', async ({
      page,
    }) => {
      await page.goto(`/blog/${slug}`)
      await expect(page.getByRole('heading', { level: 1 })).toContainText('lire le Coran')
      const main = page.getByRole('main')
      await expect(main.locator('#short-answer')).toBeVisible()
      const toc = page.getByRole('navigation', { name: fr.Blog.post.toc })
      const targets = await toc
        .getByRole('link')
        .evaluateAll((links) =>
          links.map((link) => (link as HTMLAnchorElement).getAttribute('href')!.slice(1)),
        )
      expect(targets.length).toBeGreaterThan(2)
      for (const id of targets) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1)
      await expect(main.getByRole('link', { name: fr.Shell.book }).first()).toBeVisible()
      await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
        'href',
        new RegExp(`/blog/${slug}$`),
      )
      await expect(main.getByRole('textbox', { name: fr.Newsletter.email })).toBeVisible()
    })
  })

  test("an article's address belongs to its language: another language's slug is a 404", async ({
    page,
  }) => {
    const english = 'how-to-learn-to-read-the-quran-from-scratch'
    for (const path of [`/ar/blog/${english}`, `/blog/${english}`, `/en/blog/${slug}`]) {
      const response = await page.goto(path)
      expect(response?.status(), path).toBe(404)
    }
    expect((await page.goto(`/en/blog/${english}`))?.status()).toBe(200)
  })

  test('has an RSS feed per language', async ({ request }) => {
    const french = await request.get('/blog/rss.xml')
    expect(french.headers()['content-type']).toContain('application/rss+xml')
    const text = await french.text()
    expect(text).toContain('<language>fr</language>')
    expect(text).toContain(`/blog/${slug}`)
    for (const locale of ['ar', 'en']) {
      const other = await request.get(`/${locale}/blog/rss.xml`)
      expect(other.status()).toBe(200)
      expect(await other.text()).toContain(`<language>${locale}</language>`)
    }
  })

  test('fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ['/blog', `/blog/${slug}`, '/ar/blog']) {
      await page.goto(path)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow, path).toBeLessThanOrEqual(0)
    }
  })
})

test.describe('resources and newsletter', () => {
  test('the resources page lists them or says there are none yet, without asking for an e-mail', async ({
    page,
  }) => {
    await page.goto('/ressources')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Resources.title)
    const main = page.getByRole('main')
    const items = main.getByRole('article')
    if ((await items.count()) === 0)
      await expect(main.getByText(fr.Resources.empty.title)).toBeVisible()
  })

  test('the sign-up asks for the box to be ticked, then asks to confirm by e-mail', async ({
    page,
  }) => {
    await page.goto('/blog')
    const email = page.getByLabel(fr.Newsletter.email)
    await email.fill(`lecteur-${Date.now()}@example.com`)
    await page.getByRole('button', { name: fr.Newsletter.submit }).click()
    await expect(page.getByText(fr.Newsletter.errors.consent)).toBeVisible()
    await expect(page.getByLabel(fr.Newsletter.consent)).not.toBeChecked()
    await page.getByLabel(fr.Newsletter.consent).check()
    await page.getByRole('button', { name: fr.Newsletter.submit }).click()
    await expect(page.getByText(fr.Newsletter.success.title)).toBeVisible()
  })

  test('a confirmation link that is not valid says so and is kept out of search engines', async ({
    page,
  }) => {
    await page.goto('/newsletter/confirm?token=nope')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Newsletter.invalid.title)
    await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
    await page.goto('/newsletter/unsubscribe')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(fr.Newsletter.invalid.title)
  })
})

test.describe('one address per page', () => {
  test('the French prefix and a trailing slash move for good to the clean address', async ({
    request,
  }) => {
    for (const [from, to] of [
      ['/fr/cours', '/cours'],
      ['/fr', '/'],
      ['/cours/', '/cours'],
      ['/ar/courses/', '/ar/courses'],
    ] as const) {
      const response = await request.get(from, { maxRedirects: 0 })
      expect([301, 308], from).toContain(response.status())
      expect(new URL(response.headers().location!, 'http://x').pathname).toBe(to)
    }
  })
})

test.describe('search engine files', () => {
  test('robots.txt blocks the panel and the API, names the search bots and points to the sitemap', async ({
    request,
  }) => {
    const text = await (await request.get('/robots.txt')).text()
    expect(text).toContain('Disallow: /admin')
    expect(text).toContain('Disallow: /api/')
    for (const bot of [
      'Googlebot',
      'Bingbot',
      'OAI-SearchBot',
      'PerplexityBot',
      'Claude-SearchBot',
    ]) {
      expect(text).toContain(`User-Agent: ${bot}`)
    }
    expect(text).toMatch(/Sitemap: .*\/sitemap\.xml/)
    // A page blocked here could never show its `noindex`.
    expect(text).not.toMatch(/Disallow: \/(compte|account|reserver|book)/)
  })

  // While starter content is published the whole site is `noindex`, and the sitemap is empty:
  // it lists only pages meant to be indexed. With the client's own content it lists them all.
  test('the sitemap lists only pages meant to be indexed, each once, each answering 200', async ({
    page,
    request,
  }) => {
    await page.goto('/')
    const noindex = (await page.locator('meta[name=robots][content*=noindex]').count()) > 0
    const xml = await (await request.get('/sitemap.xml')).text()
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!)
    if (noindex) {
      expect(urls).toEqual([])
      return
    }
    expect(urls.length).toBeGreaterThan(30)
    expect(new Set(urls).size).toBe(urls.length)
    for (const url of urls) {
      const { pathname, search } = new URL(url)
      expect(search).toBe('')
      expect(pathname).not.toMatch(/\/(compte|account|reserver|book|newsletter|design)(\/|$)/)
      expect(pathname === '/' || !pathname.endsWith('/')).toBe(true)
      const response = await request.get(pathname, { maxRedirects: 0 })
      expect(response.status(), pathname).toBe(200)
    }
    expect(xml).toContain('hreflang="x-default"')
  })

  test('every language of a page lists the others, and itself', async ({ page, request }) => {
    await page.goto('/')
    if ((await page.locator('meta[name=robots][content*=noindex]').count()) > 0) return
    const xml = await (await request.get('/sitemap.xml')).text()
    const block = xml.split('<url>').find((part) => part.includes('/tarifs</loc>'))!
    for (const lang of ['fr', 'ar', 'en', 'x-default'])
      expect(block).toContain(`hreflang="${lang}"`)
    expect(block).toMatch(/href="[^"]*\/tarifs"/)
    expect(block).toMatch(/href="[^"]*\/ar\/pricing"/)
  })
})

test.describe('structured data', () => {
  test.use({ javaScriptEnabled: false })

  /** Every JSON-LD block of a page, parsed. A block that is not valid JSON fails the test. */
  async function blocks(page: import('@playwright/test').Page, path: string) {
    expect((await page.goto(path))?.status()).toBe(200)
    const texts = await page.locator('script[type="application/ld+json"]').allTextContents()
    return texts.map((text) => JSON.parse(text) as Record<string, unknown>)
  }

  const types = (nodes: Record<string, unknown>[]) =>
    nodes.flatMap((node) =>
      node['@graph']
        ? (node['@graph'] as { '@type': string }[]).map((n) => n['@type'])
        : node['@type'],
    )

  test('every page names the institute and the site, in its language', async ({ page }) => {
    for (const [path, lang] of [
      ['/', 'fr'],
      ['/ar', 'ar'],
      ['/en', 'en'],
    ] as const) {
      const nodes = await blocks(page, path)
      expect(types(nodes)).toEqual(expect.arrayContaining(['EducationalOrganization', 'WebSite']))
      const graph = nodes[0]!['@graph'] as Record<string, unknown>[]
      expect(graph[1]!.inLanguage).toBe(lang)
      expect(JSON.stringify(nodes)).not.toContain('AggregateRating')
    }
  })

  test('a course has its Course node and a breadcrumb that ends without an address', async ({
    page,
  }) => {
    const nodes = await blocks(page, '/cours/coran/apprendre-a-lire-le-coran-depuis-zero')
    expect(types(nodes)).toEqual(expect.arrayContaining(['Course', 'BreadcrumbList']))
    const crumbs = nodes.find((node) => node['@type'] === 'BreadcrumbList')!
      .itemListElement as Record<string, unknown>[]
    expect(crumbs.map((crumb) => crumb.position)).toEqual([1, 2, 3, 4])
    expect(crumbs.at(-1)).not.toHaveProperty('item')
    expect(crumbs[1]!.item).toMatch(/\/cours$/)
    // The course name in the data is the h1 of the page.
    const course = nodes.find((node) => node['@type'] === 'Course')!
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(String(course.name))
  })

  test('an article carries its author, its dates and the language, and the course list its items', async ({
    page,
  }) => {
    const nodes = await blocks(
      page,
      '/blog/comment-apprendre-a-lire-le-coran-quand-on-part-de-zero',
    )
    const post = nodes.find((node) => node['@type'] === 'BlogPosting')!
    expect(post.inLanguage).toBe('fr')
    expect(post.datePublished).toBeTruthy()
    expect(post.dateModified).toBeTruthy()
    const list = (await blocks(page, '/cours')).find((node) => node['@type'] === 'ItemList')!
    expect((list.itemListElement as unknown[]).length).toBeGreaterThan(0)
    // A filtered list is the same list: no second one for it.
    const filtered = await blocks(page, '/cours?niveau=debutant')
    expect(types(filtered)).not.toContain('ItemList')
  })
})
