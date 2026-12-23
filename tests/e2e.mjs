// Runs the built app against the Firebase emulators. Use: npm run test:e2e
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { preview } from 'vite'

const EMAIL = 'tester@example.com'
const PASSWORD = 'correct-horse-9'
const shots = process.env.SHOTS
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts'
const signUp = async (email) =>
  (await fetch(`${AUTH}:signUp?key=demo`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
  })).json()

const owner = await signUp(EMAIL)
const stranger = await signUp('stranger@example.com')

const server = await preview({ preview: { port: 4173, host: '127.0.0.1' } })
const url = 'http://127.0.0.1:4173/'
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined })
const problems = []

async function device(options) {
  const context = await browser.newContext(options)
  const page = await context.newPage()
  page.setDefaultTimeout(10000)
  page.on('pageerror', (e) => problems.push(e.message))
  await page.goto(url)
  return { context, page }
}
async function signIn(page, password = PASSWORD) {
  await page.getByLabel('Email').fill(EMAIL)
  await page.getByLabel('Password', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}
const shot = (page, name) => shots && page.screenshot({ path: `${shots}/${name}.png` })
const step = (name) => console.log('ok', name)

try {
  const { context: phoneContext, page: phone } = await device({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  const { page: mac } = await device({ viewport: { width: 1280, height: 800 } })

  await signIn(phone, 'wrong-password')
  await phone.getByText('don’t match').waitFor()
  step('wrong password is refused')
  await signIn(phone)
  await phone.getByText('No contacts yet').waitFor()
  await signIn(mac)
  await mac.getByText('No contacts yet').waitFor()
  step('sign in')

  await phone.getByRole('button', { name: 'Add contact' }).click()
  await phone.getByLabel('Name', { exact: true }).fill('Priya Raman')
  await phone.getByLabel('Company').fill('Northwind Labs')
  await phone.getByLabel('Job title').fill('Head of Partnerships')
  await phone.getByLabel('Phone').fill('(555) 010-4477')
  await phone.getByLabel('Email').fill('priya@example.com')
  await phone.getByLabel('Met at').fill('Winter Summit')
  await phone.getByRole('button', { name: 'Kids' }).click()
  await phone.getByLabel('Kids details').fill('Maya, 6, plays soccer')
  await shot(phone, 'phone-form')
  // Saved without pressing Add on the personal detail: it must not be lost.
  await phone.getByRole('button', { name: 'Save' }).click()
  await phone.getByText('Maya, 6, plays soccer').waitFor()
  await mac.getByRole('link', { name: /Priya Raman/ }).click()
  await mac.getByText('Maya, 6, plays soccer').waitFor()
  step('contact added on phone reaches the Mac')

  await mac.getByLabel('Spouse details').fill('Dev')
  await mac.getByLabel('Spouse details').press('Enter')
  await phone.getByText('Dev', { exact: true }).waitFor()
  await mac.getByRole('button', { name: 'Tomorrow' }).click()
  await phone.locator('.due').getByText('Tomorrow').waitFor()
  step('quick personal detail and follow-up reach the phone')
  await shot(phone, 'phone-view')

  // Edits to different fields on two devices both survive.
  await phone.getByRole('button', { name: 'Edit' }).click()
  await phone.getByLabel('Notes').fill('Wants a pilot in spring')
  await mac.getByRole('button', { name: 'Edit' }).click()
  await mac.getByLabel('Company').fill('Northwind Research')
  await mac.getByRole('button', { name: 'Save' }).click()
  await mac.locator('.role').getByText('Northwind Research').waitFor()
  await phone.getByRole('button', { name: 'Save' }).click()
  await mac.getByText('Wants a pilot in spring').waitFor()
  await phone.locator('.role').getByText('Northwind Research').waitFor()
  step('edits on two devices merge')

  await phone.getByRole('button', { name: 'Contacts' }).click()
  await phone.evaluate(() => navigator.serviceWorker.ready)
  await phone.reload()
  await phone.getByRole('link', { name: /Priya/ }).waitFor()
  // Wait for the background download of the card reader.
  const stored = () => phone.evaluate(async () => (await (await caches.open('card-reader')).keys()).length)
  for (let tries = 0; (await stored()) < 2; tries++) {
    assert.ok(tries < 60, 'card reader was not stored')
    await phone.waitForTimeout(500)
  }
  await phoneContext.setOffline(true)
  await phone.reload()
  await phone.getByRole('link', { name: /Priya/ }).waitFor()
  await phone.getByText('Offline.').waitFor()
  await phone.getByRole('button', { name: 'Add contact' }).click()
  await phone.getByRole('heading', { name: 'New contact' }).waitFor()
  assert.equal(await phone.locator('.form').getByLabel('Met at').inputValue(), 'Winter Summit')
  // The card reader works offline too, and leaves typed fields alone.
  await phone.getByLabel('Job title').fill('Typed first')
  await phone.getByLabel('Business card photo').setInputFiles('tests/card.jpg')
  await phone.getByText('Check against the card').waitFor({ timeout: 40000 })
  const read = (label) => phone.locator('.form').getByLabel(label, { exact: true }).inputValue()
  assert.equal(await read('Name'), "Ann O'Neil")
  assert.equal(await read('Email'), 'ann.oneil@bluebird.io')
  assert.equal(await read('Phone'), '555-010-7788')
  assert.equal(await read('Job title'), 'Typed first')
  await shot(phone, 'phone-card')
  step('reads a card photo offline')
  await phone.getByLabel('Name', { exact: true }).fill('Tomás Okafor')
  await phone.getByLabel('Company').fill('Fieldstone')
  await phone.getByRole('button', { name: 'Save' }).click()
  await phone.getByRole('heading', { name: 'Tomás Okafor' }).waitFor()
  await phone.getByRole('button', { name: 'Contacts' }).click()
  await phone.getByRole('button', { name: 'Account' }).click()
  await phone.getByRole('button', { name: 'Sign out' }).click()
  await phone.getByText('haven’t synced yet').waitFor()
  await phone.getByRole('button', { name: 'Dismiss' }).click()
  await shot(phone, 'phone-offline')
  await phone.reload()
  await phone.getByRole('link', { name: /Tomás/ }).waitFor()
  assert.equal(await mac.getByRole('link', { name: /Tomás/ }).count(), 0)
  await phoneContext.setOffline(false)
  await mac.getByRole('link', { name: /Tomás/ }).waitFor({ timeout: 60000 })
  step('opens and saves offline, then syncs')

  await mac.getByRole('searchbox').fill('soccer')
  await mac.getByRole('link', { name: /Tomás/ }).waitFor({ state: 'detached' })
  assert.equal(await mac.locator('.list li').count(), 1)
  await mac.getByRole('searchbox').fill('')
  await mac.getByRole('button', { name: /To follow up/ }).click()
  assert.equal(await mac.locator('.list li').count(), 1)
  await mac.getByRole('button', { name: 'Everyone' }).click()
  step('search and follow-up list')
  await shot(mac, 'mac')

  const docs = `http://127.0.0.1:8085/v1/projects/demo-contacts/databases/(default)/documents/users/${owner.localId}/contacts`
  const status = async (token) => (await fetch(docs, { headers: token ? { authorization: `Bearer ${token}` } : {} })).status
  assert.equal(await status(owner.idToken), 200)
  assert.equal(await status(stranger.idToken), 403)
  assert.equal(await status(), 403)
  step('other accounts and signed-out visitors cannot read contacts')

  // Rules pinned to a different account: say so, rather than blaming the connection.
  const rulesUrl = 'http://127.0.0.1:8085/emulator/v1/projects/demo-contacts:securityRules'
  const putRules = (content) => fetch(rulesUrl, { method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content }] } }) })
  const rules = await readFile('firestore.rules', 'utf8')
  await putRules(rules.replace('== uid;', '== uid && uid == "SOMEONE-ELSE";'))
  const { page: refused, context: refusedContext } = await device({ viewport: { width: 390, height: 844 } })
  await signIn(refused)
  await refused.getByText(owner.localId).waitFor()
  await shot(refused, 'phone-refused')
  await putRules(rules)
  await refused.getByRole('button', { name: 'Try again' }).click()
  await refused.getByRole('link', { name: /Tomás/ }).waitFor()
  await refusedContext.close()
  step('refused account is told which UID the rules need')

  await mac.reload()
  await mac.getByRole('link', { name: /Tomás/ }).click()
  await mac.getByRole('button', { name: 'Delete contact' }).click()
  await mac.getByRole('button', { name: 'Delete contact' }).click()
  await phone.getByRole('link', { name: /Tomás/ }).waitFor({ state: 'detached' })
  step('delete')
  await mac.getByRole('button', { name: 'Account' }).click()
  await mac.getByRole('button', { name: 'Sign out' }).click()
  await mac.getByRole('button', { name: 'Sign in' }).waitFor()
  step('sign out')

  assert.deepEqual(problems, [])
  console.log('All checks passed')
} catch (e) {
  console.error('PROBLEMS', problems)
  let i = 0
  if (shots) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${shots}/fail-${i++}.png` })
  throw e
} finally {
  await browser.close()
  await server.close()
}
