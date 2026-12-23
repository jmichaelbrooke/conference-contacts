import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { CardFields } from './parse-card'
import { readCard } from './read-card'

const NAMES: Record<keyof CardFields, string> = {
  name: 'name',
  company: 'company',
  title: 'job title',
  phone: 'phone',
  email: 'email',
}

/** onRead returns the fields it filled in, leaving alone any that already had text. */
export function CardPhoto({ onRead }: { onRead: (card: CardFields) => (keyof CardFields)[] }) {
  const [photo, setPhoto] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo) }, [photo])

  async function read(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setPhoto(URL.createObjectURL(file))
    setBusy(true)
    setMessage('Reading the card…')
    try {
      const filled = onRead(await readCard(file))
      setMessage(
        filled.length
          ? `Filled in ${new Intl.ListFormat('en').format(filled.map((k) => NAMES[k]))}. Check against the card before saving.`
          : 'Nothing new could be read. Try a closer, straighter photo, or type the details in.',
      )
    } catch (error) {
      console.error(error)
      setMessage(
        navigator.onLine
          ? 'That photo couldn’t be read. Try another, or type the details in.'
          : 'The card reader hasn’t downloaded yet. Type the details in, or try again when you’re online.',
      )
    }
    setBusy(false)
  }

  return (
    <div className="card wide">
      <input ref={input} type="file" accept="image/*" hidden aria-label="Business card photo" onChange={read} />
      <button type="button" className="secondary" disabled={busy} onClick={() => input.current?.click()}>
        {photo ? 'Photograph again or the other side' : 'Photograph a business card'}
      </button>
      {!photo && <p className="none">Lay the card flat and fill the frame. The photo stays on this device and isn’t saved.</p>}
      {message && <p role="status">{message}</p>}
      {photo && <img src={photo} alt="Business card you photographed" />}
    </div>
  )
}
