'use client'

import { useState } from 'react'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Wallet, Chrome, Mail, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function LoginForm() {
  const supabase = createSupabaseBrowserClient()
  const [loading, setLoading] = useState(false)
  const [magicLinkSent, setMagicLinkSent] = useState(false)
  const [email, setEmail] = useState('')

  const handleGoogleLogin = async () => {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/callback`,
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    })
    if (error) {
      toast.error(error.message)
      setLoading(false)
    }
  }

  const handleDummyLogin = async () => {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({
      email: 'demo@expensetracker.dev',
      password: 'Demo@1234!',
    })
    if (error) {
      toast.error('Demo login failed: ' + error.message)
    }
    setLoading(false)
  }

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) return
    setLoading(true)
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/callback` },
    })
    if (error) {
      toast.error(error.message)
    } else {
      setMagicLinkSent(true)
      toast.success('Magic link sent! Check your email.')
    }
    setLoading(false)
  }

  return (
    <Card className="w-full max-w-md shadow-xl">
      <CardHeader className="text-center space-y-2">
        <div className="flex justify-center">
          <div className="p-3 bg-blue-600 rounded-2xl">
            <Wallet className="h-8 w-8 text-white" />
          </div>
        </div>
        <CardTitle className="text-2xl font-bold">Expense Tracker</CardTitle>
        <CardDescription>Smart tracking with AI-powered categorization</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Google OAuth */}
        <Button
          onClick={handleGoogleLogin}
          disabled={loading}
          variant="outline"
          className="w-full h-11 text-sm font-medium"
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Chrome className="mr-2 h-4 w-4" />
          )}
          Continue with Google
        </Button>

        {/* Demo account */}
        <Button
          onClick={handleDummyLogin}
          disabled={loading}
          variant="secondary"
          className="w-full h-11 text-sm font-medium"
        >
          {loading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <span className="mr-2 text-base">🧪</span>
          )}
          Try Demo Account
        </Button>

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">or</span>
          <Separator className="flex-1" />
        </div>

        {/* Magic link */}
        {magicLinkSent ? (
          <div className="text-center py-4">
            <Mail className="h-10 w-10 text-blue-500 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              Check <strong>{email}</strong> for your magic link.
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setMagicLinkSent(false)}
            >
              Use different email
            </Button>
          </div>
        ) : (
          <form onSubmit={handleMagicLink} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="email" className="text-sm">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11">
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Mail className="mr-2 h-4 w-4" />
              )}
              Send Magic Link
            </Button>
          </form>
        )}

        <p className="text-xs text-center text-muted-foreground pt-2">
          Demo credentials: demo@expensetracker.dev
        </p>
      </CardContent>
    </Card>
  )
}
