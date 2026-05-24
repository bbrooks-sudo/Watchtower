import { NextRequest, NextResponse } from 'next/server'
import { requireSession } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { auditLog } from '@/lib/audit'

export async function POST(req: NextRequest) {
  try {
    const { user } = await requireSession()
    const supabase = await createAdminClient()

    const formData = await req.formData()
    const file = formData.get('file') as File
    const bucket = formData.get('bucket') as string || 'invoices'

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 })

    const MAX_SIZE = 10 * 1024 * 1024 // 10MB
    if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File too large (max 10MB)' }, { status: 400 })

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    if (!allowed.includes(file.type)) return NextResponse.json({ error: 'File type not allowed' }, { status: 400 })

    const ext = file.name.split('.').pop()
    const path = `${user.organization_id}/${user.id}/${Date.now()}.${ext}`

    const bytes = await file.arrayBuffer()
    const { data, error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: file.type, upsert: false })
    if (error) return NextResponse.json({ error: error.message }, { status: 400 })

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path)

    await auditLog({ organization_id: user.organization_id, user_id: user.id, action: 'UPLOADED', resource_type: 'file', resource_id: data.path, metadata: { bucket, fileName: file.name, fileSize: file.size } })

    return NextResponse.json({ url: urlData.publicUrl, path: data.path })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 400 })
  }
}
