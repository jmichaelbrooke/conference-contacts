import { useEffect, useState } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { backend } from './backend'
import { SignIn } from './SignIn'
import { Book } from './Book'

export function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    if (backend) return onAuthStateChanged(backend.auth, setUser)
  }, [])

  if (!backend) {
    return (
      <main className="gate">
        <h1>Almost ready</h1>
        <p>This app isn’t connected to its database yet. Add the Firebase settings to finish setup.</p>
      </main>
    )
  }
  if (user === undefined) return <main className="gate" aria-busy="true" />
  if (!user) return <SignIn auth={backend.auth} />
  return <Book key={user.uid} auth={backend.auth} db={backend.db} user={user} />
}
