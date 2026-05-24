import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatShortDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function getInitials(name: string): string {
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
}

export function getCurrentWeekRange(): { start: Date; end: Date; label: string } {
  const now = new Date()
  const day = now.getDay()
  const diff = now.getDate() - day + (day === 0 ? -6 : 1)
  const start = new Date(now.setDate(diff))
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  return { start, end, label: `${fmt(start)} – ${fmt(end)}` }
}

export function riskColor(level: string): string {
  const map: Record<string, string> = {
    LOW: '#27AE60',
    MEDIUM: '#E8A020',
    HIGH: '#C0392B',
    CRITICAL: '#7B0000',
  }
  return map[level] || '#7A8FA6'
}

export function riskBg(level: string): string {
  const map: Record<string, string> = {
    LOW: '#D4EDDA',
    MEDIUM: '#FEF3CD',
    HIGH: '#FDECEA',
    CRITICAL: '#FDECEA',
  }
  return map[level] || '#E8F0F8'
}

export function statusColor(status: string): { bg: string; color: string } {
  const map: Record<string, { bg: string; color: string }> = {
    ACTIVE: { bg: '#D4EDDA', color: '#155724' },
    APPROVED: { bg: '#D4EDDA', color: '#155724' },
    PAID: { bg: '#D4EDDA', color: '#155724' },
    ONBOARDING: { bg: '#E8F0F8', color: '#0F3460' },
    SUBMITTED: { bg: '#E8F0F8', color: '#0F3460' },
    UNDER_REVIEW: { bg: '#FEF3CD', color: '#8A5A00' },
    FLAGGED: { bg: '#FEF3CD', color: '#8A5A00' },
    PROCESSING: { bg: '#FEF3CD', color: '#8A5A00' },
    REJECTED: { bg: '#FDECEA', color: '#C0392B' },
    INACTIVE: { bg: '#FDECEA', color: '#C0392B' },
    TERMINATED: { bg: '#FDECEA', color: '#C0392B' },
    REVISION_REQUESTED: { bg: '#FDECEA', color: '#C0392B' },
    EXPORTED: { bg: '#E8F0F8', color: '#0F3460' },
  }
  return map[status] || { bg: '#E8F0F8', color: '#7A8FA6' }
}

export function sleep(ms: number) {
  return new Promise(r => setTimeout(r, ms))
}

export function truncate(str: string, n: number): string {
  return str.length > n ? str.slice(0, n) + '...' : str
}
