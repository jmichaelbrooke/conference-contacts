import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseCard } from '../src/parse-card.ts'

const card = (...rows) => parseCard(rows.map((r) => (Array.isArray(r) ? { text: r[0], height: r[1] } : { text: r, height: 20 })))

test('typical card', () => {
  assert.deepEqual(
    card(['Northwind Labs', 50], ['Priya Raman', 40], 'Head of Partnerships', 'T (555) 010-4400 | M (555) 010-4477', 'priya@northwindlabs.com', '12 Main Street, Suite 400', 'Boston, MA 02110'),
    { name: 'Priya Raman', company: 'Northwind Labs', title: 'Head of Partnerships', phone: '(555) 010-4477', email: 'priya@northwindlabs.com' },
  )
})
test('capitals, stray spaces in the email, fax ignored', () => {
  assert.deepEqual(
    card(['TOMÁS OKAFOR', 40], 'SALES DIRECTOR', 'Fieldstone Group, LLC', 'Fax: 555.010.9999', 'Office: 555.010.1234', 'tokafor @ fieldstone . com'),
    { name: 'Tomás Okafor', company: 'Fieldstone Group, LLC', title: 'Sales Director', phone: '555.010.1234', email: 'tokafor@fieldstone.com' },
  )
})
test('personal email, company from the website', () => {
  const c = card(['Bluebird', 60], ["Ann O'Neil", 30], 'Owner', 'annoneil@gmail.com', 'www.bluebird.com', '+1 555 010 7788')
  assert.equal(c.company, 'Bluebird')
  assert.equal(c.name, "Ann O'Neil")
  assert.equal(c.phone, '+1 555 010 7788')
})
test('company falls back to the email domain, never to a shared mail service', () => {
  assert.equal(card('Marcus Bell', 'marcus@copperline.co').company, 'Copperline')
  assert.equal(card('Marcus Bell', 'marcus@gmail.com').company, '')
})
test('unreadable card gives blanks', () => {
  assert.deepEqual(card('~~', '|'), { name: '', company: '', title: '', phone: '', email: '' })
})
