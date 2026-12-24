import { useQuery } from '@tanstack/react-query'
import { type FormEvent, type InputHTMLAttributes, type ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../account/api'
import { saveProfile, signIn, signOut, signUp, type User, useAccount, verifyEmail } from '../account/useAccount'
import { Footer } from '../components/Layout'

export default function Account() {
  const user = useAccount((s) => s.user)
  return (
    <>
      <title>Account on RAVEN</title>
      <div className="mx-auto grid max-w-3xl gap-2 px-2 pt-10 sm:px-8">
        {user === undefined ? <p role="status">Checking your session</p> : user ? <Profile user={user} /> : <Entrance />}
      </div>
      <Footer />
    </>
  )
}

function Entrance() {
  const [isNew, setIsNew] = useState(false)
  return (
    <>
      <h1 className="px-2 pb-8 text-5xl">{isNew ? 'Create an account' : 'Sign in'}</h1>
      <div className="panel p-5 sm:p-8">
        {isNew ? (
          <Form action={signUp} submit="Create account">
            <Input name="fullName" label="Full name" autoComplete="name" required maxLength={40} />
            <Input name="email" label="Email" type="email" autoComplete="email" required />
            <Input name="password" label="Password, at least 8 characters" type="password" autoComplete="new-password" required minLength={8} />
            <Input name="invitation" label="Invitation code, if you have one" />
            <label className="flex items-center gap-2.5">
              <input name="terms" type="checkbox" value="yes" required className="size-4 accent-star" />
              I understand RAVEN is for practice and uses virtual money only.
            </label>
          </Form>
        ) : (
          <Form action={signIn} submit="Sign in">
            <Input name="email" label="Email" type="email" autoComplete="email" required />
            <Input name="password" label="Password" type="password" autoComplete="current-password" required />
          </Form>
        )}
      </div>
      <p className="px-2 pt-4">
        {isNew ? 'Already have an account?' : 'New here?'}{' '}
        <button onClick={() => setIsNew(!isNew)} className="font-semibold underline underline-offset-4">
          {isNew ? 'Sign in' : 'Create an account'}
        </button>
      </p>
    </>
  )
}

function Profile({ user }: { user: User }) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 px-2 pb-8">
        <h1 className="text-5xl">{user.fullName}</h1>
        <p className="flex gap-6 font-semibold">
          <Link to="/assistant" className="underline underline-offset-4">
            Ask the assistant
          </Link>
          <button onClick={() => void signOut().catch(() => {})} className="underline underline-offset-4">
            Sign out
          </button>
        </p>
      </div>
      <Section title="Profile">
        <Form action={saveProfile} submit="Save changes" done="Saved.">
          <Input name="fullName" label="Full name" autoComplete="name" required maxLength={40} defaultValue={user.fullName} />
          <Input name="email" label="Email" type="email" autoComplete="email" required defaultValue={user.email} />
        </Form>
      </Section>
      {!user.isEmailVerified && <Verification email={user.email} />}
      <Invitations />
    </>
  )
}

function Verification({ email }: { email: string }) {
  const [sent, setSent] = useState(false)
  return (
    <Section title="Verify your email">
      {sent ? (
        <Form action={({ code }) => verifyEmail(code)} submit="Verify">
          <Input name="code" label={`The six digits sent to ${email}`} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" required />
        </Form>
      ) : (
        <Form action={() => api('/auth/send-verification', undefined, 'POST').then(() => setSent(true))} submit="Send the code">
          <p className="text-mist">We’ll send a code to {email}. It works for two minutes.</p>
        </Form>
      )}
    </Section>
  )
}

function Invitations() {
  const { data } = useQuery({
    queryKey: ['invitations'],
    queryFn: () =>
      api<{ myInvitationCode: string; invitedUsers: { _id: string; fullName: string }[] }>('/auth/invitation-stats'),
  })
  if (!data) return null
  return (
    <Section title="Invitations">
      <p>
        Your code is <strong className="text-star">{data.myInvitationCode}</strong>.
      </p>
      <p className="mt-2 text-mist">
        {data.invitedUsers.length
          ? `Joined with it: ${data.invitedUsers.map((u) => u.fullName).join(', ')}.`
          : 'Nobody has joined with it yet.'}
      </p>
    </Section>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel p-5 sm:p-8">
      <h2 className="mb-5 text-2xl">{title}</h2>
      {children}
    </section>
  )
}

interface FormProps {
  action: (values: Record<string, string>) => Promise<unknown>
  submit: string
  done?: string
  children: ReactNode
}

function Form({ action, submit, done, children }: FormProps) {
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad: boolean }>()

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setNote(undefined)
    try {
      await action(Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>)
      if (done) setNote({ text: done, bad: false })
    } catch (e) {
      setNote({ text: (e as Error).message, bad: true })
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={send} className="grid gap-5">
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className="rounded-control bg-star px-5 py-3 font-semibold text-raven disabled:opacity-60">
          {submit}
        </button>
        <p role="status" className={note?.bad ? 'text-fall' : 'text-star'}>
          {note?.text}
        </p>
      </div>
    </form>
  )
}

function Input({ label, ...input }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="grid gap-1.5">
      <span className="text-sm text-mist">{label}</span>
      <input {...input} className="rounded-control bg-wing px-3 py-2.5 focus-visible:outline-star" />
    </label>
  )
}
