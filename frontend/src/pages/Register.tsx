import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { BRANCHES, FEET, POSITIONS } from '../lib/labels'
import type { AcademicBranch, Position, PreferredFoot } from '../lib/types'
import { PositionPitch } from '../components/Pitch'
import { Alert, PasswordField, Segmented, SelectField, Spinner, TextField } from '../components/ui'
import { AuthLayout } from './AuthLayout'

interface FormState {
  name: string
  registrationNumber: string
  email: string
  phoneNumber: string
  dateOfBirth: string
  academicBranch: AcademicBranch | ''
  graduationYear: string
  password: string
  confirmPassword: string
  position: Position | null
  preferredFoot: PreferredFoot | null
  jerseyNumber: string
}

type Errors = Partial<Record<keyof FormState, string>>

const EMPTY: FormState = {
  name: '',
  registrationNumber: '',
  email: '',
  phoneNumber: '',
  dateOfBirth: '',
  academicBranch: '',
  graduationYear: '',
  password: '',
  confirmPassword: '',
  position: null,
  preferredFoot: null,
  jerseyNumber: '',
}

const STEPS = [
  { key: 'you', title: 'You', blurb: 'Who you are and how to reach you.' },
  { key: 'campus', title: 'Campus & account', blurb: 'Your branch, batch and a password.' },
  { key: 'pitch', title: 'On the pitch', blurb: 'Where you play and the number on your back.' },
] as const

const THIS_YEAR = new Date().getFullYear()
const today = new Date().toISOString().slice(0, 10)

function validateStep(step: number, f: FormState): Errors {
  const e: Errors = {}
  if (step === 0) {
    if (!f.name.trim()) e.name = 'Enter your full name.'
    if (f.registrationNumber.trim().length < 8) e.registrationNumber = 'Registration numbers are at least 8 characters.'
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Enter a valid email address.'
    if (!/^[+\d][\d\s-]{6,}$/.test(f.phoneNumber.trim())) e.phoneNumber = 'Enter a valid phone number.'
    if (!f.dateOfBirth) e.dateOfBirth = 'Enter your date of birth.'
    else if (f.dateOfBirth > today) e.dateOfBirth = "That date hasn't happened yet."
  }
  if (step === 1) {
    if (!f.academicBranch) e.academicBranch = 'Choose your branch.'
    const year = Number(f.graduationYear)
    if (!Number.isInteger(year) || year < 1961 || year > THIS_YEAR + 6) e.graduationYear = 'Enter a valid graduation year.'
    if (f.password.length < 8) e.password = 'Use at least 8 characters.'
    if (f.confirmPassword !== f.password) e.confirmPassword = "Passwords don't match."
  }
  if (step === 2) {
    if (!f.position) e.position = 'Pick your position on the pitch.'
    if (!f.preferredFoot) e.preferredFoot = 'Choose your stronger foot.'
    const n = Number(f.jerseyNumber)
    if (f.jerseyNumber === '' || !Number.isInteger(n) || n < 1 || n > 99) e.jerseyNumber = 'Pick a number from 1 to 99.'
  }
  return e
}

export function Register() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }))
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e))
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const stepErrors = validateStep(step, form)
    setErrors(stepErrors)
    if (Object.values(stepErrors).some(Boolean)) return

    if (step < STEPS.length - 1) {
      setStep(step + 1)
      return
    }

    setBusy(true)
    setServerError(null)
    try {
      const result = await api.register({
        name: form.name.trim(),
        registrationNumber: form.registrationNumber.trim(),
        email: form.email.trim(),
        phoneNumber: form.phoneNumber.trim(),
        dateOfBirth: form.dateOfBirth,
        academicBranch: form.academicBranch as AcademicBranch,
        graduationYear: Number(form.graduationYear),
        password: form.password,
        position: form.position as Position,
        preferredFoot: form.preferredFoot as PreferredFoot,
        jerseyNumber: Number(form.jerseyNumber),
      })
      setDone(result.message)
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Something went wrong. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <AuthLayout>
        <div className="auth-card rise">
          <div className="done-mark" aria-hidden>
            <svg viewBox="0 0 48 48">
              <circle cx="24" cy="24" r="22" />
              <path d="M14 25l7 7 13-15" />
            </svg>
          </div>
          <header className="auth-card__head">
            <p className="eyebrow">Request sent</p>
            <h2 className="auth-card__title">You're on the list, {form.name.split(' ')[0]}.</h2>
            <p className="auth-card__lede">
              An admin will review your request. Once it's approved you can sign in with your email or registration number{' '}
              <span className="mono">{form.registrationNumber}</span>.
            </p>
          </header>
          <Link className="btn btn--primary btn--block btn--lg" to="/login?as=player">
            Back to sign in
          </Link>
        </div>
      </AuthLayout>
    )
  }

  const jersey = form.jerseyNumber

  return (
    <AuthLayout wide>
      <div className="auth-card auth-card--wide rise">
        <header className="auth-card__head">
          <p className="eyebrow">Join the club</p>
          <h2 className="auth-card__title">Request access</h2>
          <p className="auth-card__lede">An admin approves every new member. It takes about two minutes to fill in.</p>
        </header>

        <ol className="stepper" aria-label="Progress">
          {STEPS.map((s, i) => (
            <li
              key={s.key}
              className={`stepper__step${i === step ? ' is-current' : ''}${i < step ? ' is-done' : ''}`}
              aria-current={i === step ? 'step' : undefined}
            >
              <button type="button" disabled={i >= step} onClick={() => setStep(i)}>
                <span className="stepper__num">{i < step ? '✓' : i + 1}</span>
                <span className="stepper__title">{s.title}</span>
              </button>
            </li>
          ))}
        </ol>

        {serverError && (
          <Alert title="Couldn't send your request">{serverError}</Alert>
        )}

        <form className="form" onSubmit={onSubmit} noValidate>
          <p className="form__blurb">{STEPS[step].blurb}</p>

          {step === 0 && (
            <div className="form-grid step-in" key="s0">
              <TextField label="Full name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} error={errors.name} autoFocus className="span-2" />
              <TextField label="Registration number" value={form.registrationNumber} onChange={(e) => set('registrationNumber', e.target.value)} error={errors.registrationNumber} inputMode="numeric" hint="As on your institute ID." />
              <TextField label="Date of birth" type="date" max={today} value={form.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} error={errors.dateOfBirth} />
              <TextField label="Email" type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} error={errors.email} />
              <TextField label="Phone" type="tel" autoComplete="tel" value={form.phoneNumber} onChange={(e) => set('phoneNumber', e.target.value)} error={errors.phoneNumber} />
            </div>
          )}

          {step === 1 && (
            <div className="form-grid step-in" key="s1">
              <SelectField
                label="Branch"
                value={form.academicBranch}
                onChange={(e) => set('academicBranch', e.target.value as AcademicBranch)}
                options={Object.entries(BRANCHES).map(([value, label]) => ({ value, label }))}
                placeholder="Choose your branch"
                error={errors.academicBranch}
              />
              <TextField
                label="Graduation year"
                type="number"
                inputMode="numeric"
                placeholder={String(THIS_YEAR + 2)}
                value={form.graduationYear}
                onChange={(e) => set('graduationYear', e.target.value)}
                error={errors.graduationYear}
                hint="Already graduated? Use the year you did."
              />
              <PasswordField label="Password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} error={errors.password} hint="At least 8 characters." />
              <PasswordField label="Confirm password" autoComplete="new-password" value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} error={errors.confirmPassword} />
            </div>
          )}

          {step === 2 && (
            <div className="pitch-step step-in" key="s2">
              <div className={`pitch-step__pitch${errors.position ? ' has-error' : ''}`}>
                <PositionPitch value={form.position} onChange={(p) => set('position', p)} />
              </div>
              <div className="pitch-step__side">
                <div className="field">
                  <span className="field__label">Position</span>
                  <p className={`pitch-step__position${form.position ? '' : ' is-empty'}`}>
                    {form.position ? POSITIONS[form.position] : 'Tap a spot on the pitch'}
                  </p>
                  {errors.position && <span className="field__note field__note--error">{errors.position}</span>}
                </div>

                <Segmented
                  label="Stronger foot"
                  value={form.preferredFoot}
                  onChange={(v) => set('preferredFoot', v)}
                  options={(Object.keys(FEET) as PreferredFoot[]).map((value) => ({ value, label: FEET[value] }))}
                  error={errors.preferredFoot}
                />

                <div className={`field${errors.jerseyNumber ? ' field--error' : ''}`}>
                  <label className="field__label" htmlFor="jersey">
                    Shirt number
                  </label>
                  <div className="jersey">
                    <span className="jersey__shirt" aria-hidden>
                      <svg viewBox="0 0 120 110">
                        <path d="M38 6 L18 14 L2 36 L18 50 L26 42 L26 106 L94 106 L94 42 L102 50 L118 36 L102 14 L82 6 C78 16 70 20 60 20 C50 20 42 16 38 6 Z" />
                      </svg>
                      <span className="jersey__num">{jersey || '?'}</span>
                    </span>
                    <input
                      id="jersey"
                      className="input jersey__input"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={99}
                      placeholder="1–99"
                      value={jersey}
                      onChange={(e) => set('jerseyNumber', e.target.value.slice(0, 2))}
                      aria-invalid={!!errors.jerseyNumber || undefined}
                    />
                  </div>
                  {errors.jerseyNumber && <span className="field__note">{errors.jerseyNumber}</span>}
                </div>
              </div>
            </div>
          )}

          <div className="form__actions">
            {step > 0 ? (
              <button type="button" className="btn btn--ghost" onClick={() => setStep(step - 1)} disabled={busy}>
                Back
              </button>
            ) : (
              <span />
            )}
            <button type="submit" className="btn btn--primary btn--lg" disabled={busy}>
              {busy ? <Spinner label="Sending" /> : step < STEPS.length - 1 ? 'Continue' : 'Send request'}
            </button>
          </div>
        </form>

        <p className="auth-card__switch">
          Already approved? <Link to="/login?as=player">Player login</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
