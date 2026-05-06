import { NextRequest, NextResponse } from 'next/server'
import { put, del } from '@vercel/blob'
import prisma from '@/lib/db/client'
import { auth } from '@/lib/auth/auth'

const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

/**
 * POST /api/user/upload-image
 * Upload profile picture to Vercel Blob
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Allowed: JPG, PNG, GIF, WebP' },
        { status: 400 }
      )
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 5MB' },
        { status: 400 }
      )
    }

    // Get current user to check for existing image
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { image: true },
    })

    // Delete old image from blob storage if it exists and is from our blob storage
    if (currentUser?.image && currentUser.image.includes('blob.vercel-storage.com')) {
      try {
        await del(currentUser.image)
      } catch (deleteError) {
        // Ignore deletion errors - the old blob may not exist
        console.error('Failed to delete old profile image:', deleteError)
      }
    }

    // Generate unique filename
    const ext = file.name.split('.').pop() || 'jpg'
    const filename = `profile-${session.user.id}-${Date.now()}.${ext}`

    // Upload to Vercel Blob
    const blob = await put(filename, file, {
      access: 'public',
      addRandomSuffix: false,
    })

    // Update user's image URL in database
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: { image: blob.url },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: {
        imageUrl: blob.url,
        user: updatedUser,
      },
    })
  } catch (error) {
    console.error('Failed to upload profile image:', error)
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/user/upload-image
 * Remove profile picture
 */
export async function DELETE() {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { image: true },
    })

    // Delete from blob storage if it's our blob
    if (currentUser?.image && currentUser.image.includes('blob.vercel-storage.com')) {
      try {
        await del(currentUser.image)
      } catch (deleteError) {
        console.error('Failed to delete profile image:', deleteError)
      }
    }

    // Clear image URL in database
    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: { image: null },
      select: {
        id: true,
        email: true,
        name: true,
        image: true,
      },
    })

    return NextResponse.json({
      success: true,
      data: { user: updatedUser },
    })
  } catch (error) {
    console.error('Failed to delete profile image:', error)
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500 }
    )
  }
}
