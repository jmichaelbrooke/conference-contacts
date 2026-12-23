export interface CardLine {
  text: string
  /** Text height in pixels: names are usually among the largest text on a card. */
  height: number
}

export interface CardFields {
  name: string
  company: string
  title: string
  phone: string
  email: string
}

const TITLE =
  /\b(manager|director|president|vp|svp|evp|vice|chief|c[eoftm]o|cio|officer|head|lead|leader|engineer|developer|designer|analyst|consultant|coordinator|specialist|associate|assistant|partner|founder|co-?founder|owner|principal|representative|rep|executive|sales|marketing|advisor|adviser|administrator|recruiter|scientist|researcher|professor|attorney|counsel|producer|editor|planner|strategist|supervisor|buyer|agent|realtor|architect|accountant|controller|treasurer|secretary|trainer|coach|technician)\b/i
const COMPANY =
  /\b(inc|llc|llp|ltd|limited|corp|corporation|company|co|gmbh|plc|group|labs?|laboratories|technologies|technology|tech|solutions|systems|partners|associates|consulting|services|industries|international|holdings|ventures|capital|bank|university|college|institute|foundation|association|agency|studios?|media|networks?|software|health|healthcare|hospital|clinic|pharma|insurance|logistics|events?)\b\.?/i
const ADDRESS =
  /\b(street|st|avenue|ave|road|rd|suite|ste|floor|blvd|boulevard|drive|dr|lane|ln|way|parkway|pkwy|highway|hwy|box)\b\.?|\b[A-Z]{2}\s+\d{5}\b/i
const PHONE = /(?:\+\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d)[\d\s().\-–]{6,}\d(?:\s*(?:x|ext\.?)\s*\d+)?/i
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/
const SITE = /\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+)\.(?:com|net|org|io|co|ai|us|edu|gov|biz|dev|app)\b/i
const SHARED_MAIL = /^(gmail|yahoo|hotmail|outlook|icloud|aol|me|msn|live|proton|protonmail)$/

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, '')
const titleCase = (s: string) =>
  s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s'’-])\p{L}/gu, (m) => m.toUpperCase()) : s

function tidy(text: string) {
  return text.replace(/^[^\p{L}\p{N}+(@]+|[^\p{L}\p{N}).]+$/gu, '').replace(/\s+/g, ' ').trim()
}

function findEmail(texts: string[]) {
  for (const text of texts) {
    // Recognition often adds spaces around the @ and dots.
    const match = text.replace(/\s*@\s*/g, '@').replace(/(@\S*)\s*\.\s*(?=[a-z]{2,}\b)/gi, '$1.').match(EMAIL)
    if (match) return match[0].toLowerCase()
  }
  return ''
}

function findPhone(texts: string[]) {
  const found = texts.flatMap((text) => {
    if (/@/.test(text)) return []
    // A line can hold several numbers, such as "T 555 010 1111 | F 555 010 2222".
    return text.split(/[|•·/]|\s(?=(?:fax|f|mobile|cell|m|c|tel|t|office|o|direct|d)\b[.:]?\s*[+(\d])/i).flatMap((part) => {
      const number = part.match(PHONE)?.[0].trim()
      const digits = number?.replace(/\D/g, '').length ?? 0
      if (!number || digits < 10 || digits > 17) return []
      const label = part.slice(0, part.indexOf(number)).toLowerCase()
      if (/\bf(ax)?\b/.test(label)) return []
      return [{ number, rank: /\b(m|c|mobile|cell)\b/.test(label) ? 0 : /\b(d|direct)\b/.test(label) ? 1 : 2 }]
    })
  })
  return found.sort((a, b) => a.rank - b.rank)[0]?.number ?? ''
}

export function parseCard(lines: CardLine[]): CardFields {
  const clean = lines.map((l) => ({ ...l, text: tidy(l.text) })).filter((l) => letters(l.text).length > 1 || /\d{3}/.test(l.text))
  const texts = clean.map((l) => l.text)
  const email = findEmail(texts)
  const phone = findPhone(texts)

  const mailDomain = email.split('@')[1]?.split('.')[0] ?? ''
  const site = texts.filter((t) => !t.includes('@')).map((t) => t.match(SITE)?.[1]).find(Boolean) ?? ''
  const domain = letters(SHARED_MAIL.test(mailDomain) ? site : mailDomain || site)
  const mailbox = letters(email.split('@')[0])

  const wordy = clean.filter((l) => !/@|\d{3}/.test(l.text) && !SITE.test(l.text) && !ADDRESS.test(l.text))
  const title = wordy.find((l) => TITLE.test(l.text))

  const looksLikeName = (text: string) => {
    const words = text.replace(/,.*$/, '').split(' ')
    return words.length >= 2 && words.length <= 4 && words.every((w) => /^\p{Lu}[\p{L}.'’-]*$/u.test(w))
  }
  const matchesMailbox = (text: string) =>
    mailbox.length > 2 && text.split(' ').some((w) => letters(w).length > 2 && mailbox.includes(letters(w)))
  const matchesDomain = (text: string) =>
    domain.length > 2 && letters(text).length > 2 && (domain.includes(letters(text)) || letters(text).includes(domain))

  const others = wordy.filter((l) => l !== title)
  const name = others
    .filter((l) => looksLikeName(l.text))
    .map((l) => ({
      l,
      score: (matchesMailbox(l.text) ? 1000 : 0) - (COMPANY.test(l.text) || matchesDomain(l.text) ? 500 : 0) + l.height,
    }))
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score)[0]?.l

  const rest = others.filter((l) => l !== name)
  const company = rest.find((l) => matchesDomain(l.text)) ?? rest.find((l) => COMPANY.test(l.text) && l.text.split(' ').length <= 6)

  return {
    name: titleCase(name?.text ?? ''),
    // Logos often can't be read, but the web or email address usually names the company.
    company: company?.text ?? titleCase(domain.toUpperCase()),
    title: titleCase(title?.text ?? ''),
    phone,
    email,
  }
}
