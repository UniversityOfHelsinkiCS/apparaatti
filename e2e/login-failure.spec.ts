import { expect, test } from './fixtures'

test.describe('incomplete account data', () => {
  test('a missing sisu id blocks login and is reported as the missing claim', async ({ requestAs }) => {
    const context = await requestAs('no-sisuid')

    expect((await context.get('/api/user')).status()).toBe(401)
    expect(await (await context.get('/api/login/failure')).json()).toEqual({
      reason: 'incomplete',
      missing: ['sisuid'],
    })
  })

  test('a missing uid blocks login and is reported as the missing claim', async ({ requestAs }) => {
    const context = await requestAs('no-uid')

    expect((await context.get('/api/user')).status()).toBe(401)
    expect(await (await context.get('/api/login/failure')).json()).toEqual({
      reason: 'incomplete',
      missing: ['uid'],
    })
  })

  test('a missing first name does not block login', async ({ requestAs }) => {
    const context = await requestAs('no-first-name')

    expect((await context.get('/api/user')).status()).toBe(200)
    expect(await (await context.get('/api/login/failure')).json()).toBeNull()
  })

  test('a missing last name does not block login', async ({ requestAs }) => {
    const context = await requestAs('no-last-name')

    expect((await context.get('/api/user')).status()).toBe(200)
    expect(await (await context.get('/api/login/failure')).json()).toBeNull()
  })

  test('an anonymous visitor has no user and no failure to report', async ({ requestAs }) => {
    const context = await requestAs('anonymous')

    expect((await context.get('/api/user')).status()).toBe(401)
    expect(await (await context.get('/api/login/failure')).json()).toBeNull()
  })
})

test.describe('login failure page', () => {
  test('names the sisu identifier when that claim is missing', async ({ pageAs }) => {
    const page = await pageAs('no-sisuid')

    await page.goto('/')

    await expect(page.getByRole('heading', { name: 'Kirjautuminen ei onnistunut' })).toBeVisible()
    await expect(page.getByText('Tiedoistasi puuttuu:')).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Sisu-henkilötunniste' })).toBeVisible()
    await expect(page.getByText('Ota yhteyttä Helsingin yliopiston IT-Helpdeskiin')).toBeVisible()
  })

  test('names the username when that claim is missing', async ({ pageAs }) => {
    const page = await pageAs('no-uid')

    await page.goto('/')

    await expect(page.getByRole('listitem').filter({ hasText: 'Käyttäjätunnus' })).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Sisu-henkilötunniste' })).toBeHidden()
  })

  test('sends an anonymous visitor to the login endpoint instead of the failure page', async ({ pageAs }) => {
    const page = await pageAs('anonymous')

    await page.route('**/api/login', route => route.fulfill({ status: 204, body: '' }))
    const loginHit = page.waitForRequest('**/api/login')

    await page.goto('/')
    await loginHit

    await expect(page.getByRole('heading', { name: 'Kirjautuminen ei onnistunut' })).toBeHidden()
  })
})
