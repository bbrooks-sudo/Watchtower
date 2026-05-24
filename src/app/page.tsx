import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'

export default async function Home() {
  const session = await getSession()
  if (session) {
    if (session.user.role === 'CONTRACTOR') redirect('/contractor/report')
    redirect('/dashboard')
  }
  redirect('/login')
}
