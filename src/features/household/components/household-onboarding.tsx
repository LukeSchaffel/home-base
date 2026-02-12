import { useState } from 'react'
import { Home, UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useHousehold } from '@/features/household/household.context'
import { useAuth } from '@/contexts/auth'

type Step = 'choose' | 'create' | 'join'

export function HouseholdOnboarding() {
  const [step, setStep] = useState<Step>('choose')

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      {step === 'choose' && <ChooseStep onChoose={setStep} />}
      {step === 'create' && <CreateStep onBack={() => setStep('choose')} />}
      {step === 'join' && <JoinStep onBack={() => setStep('choose')} />}
    </div>
  )
}

function ChooseStep({ onChoose }: { onChoose: (step: Step) => void }) {
  const { signOut } = useAuth()

  return (
    <div className="w-full max-w-lg space-y-6">
      <div className="text-center space-y-2">
        <Home className="h-10 w-10 text-primary mx-auto" />
        <h1 className="text-2xl font-bold tracking-tight">Welcome to HomeBase</h1>
        <p className="text-muted-foreground">
          Get started by creating a new household or joining an existing one.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card
          className="cursor-pointer transition-all hover:border-primary hover:shadow-md"
          onClick={() => onChoose('create')}
        >
          <CardHeader className="text-center pb-2">
            <div className="mx-auto rounded-full bg-primary/10 p-3 w-fit">
              <Home className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-lg">Create a Household</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-center">
              Start a new household and invite your family members to join.
            </CardDescription>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-primary hover:shadow-md"
          onClick={() => onChoose('join')}
        >
          <CardHeader className="text-center pb-2">
            <div className="mx-auto rounded-full bg-primary/10 p-3 w-fit">
              <UserPlus className="h-6 w-6 text-primary" />
            </div>
            <CardTitle className="text-lg">Join a Household</CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-center">
              Enter an invite code from a family member to join their household.
            </CardDescription>
          </CardContent>
        </Card>
      </div>

      <div className="text-center">
        <Button variant="ghost" size="sm" onClick={() => signOut()}>
          Sign out
        </Button>
      </div>
    </div>
  )
}

function CreateStep({ onBack }: { onBack: () => void }) {
  const { createHousehold } = useHousehold()
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return

    setLoading(true)
    setError(null)
    try {
      await createHousehold(name.trim())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Create a Household</CardTitle>
        <CardDescription>
          Give your household a name. You can always change it later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="household-name">Household name</Label>
            <Input
              id="household-name"
              placeholder="e.g. The Smiths"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onBack} className="flex-1">
              Back
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

function JoinStep({ onBack }: { onBack: () => void }) {
  const { joinHousehold } = useHousehold()
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = token.trim()
    if (!trimmed) return

    setLoading(true)
    setError(null)
    try {
      await joinHousehold(trimmed)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired invite code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Join a Household</CardTitle>
        <CardDescription>
          Enter the invite code you received from a family member.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="invite-token">Invite code</Label>
            <Input
              id="invite-token"
              placeholder="Paste invite code here"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
              autoFocus
              className="font-mono text-sm"
            />
          </div>
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onBack} className="flex-1">
              Back
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Joining...' : 'Join'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
