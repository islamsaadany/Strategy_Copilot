import { describe, it, expect, vi } from 'vitest'
import { successResponse, errorResponse, handleApiError } from '@/lib/utils/api'

describe('API Utilities', () => {
  describe('successResponse', () => {
    it('should create a success response with data', async () => {
      const data = { id: 1, name: 'Test' }
      const response = successResponse(data)

      const json = await response.json()
      expect(json).toEqual({ success: true, data })
      expect(response.status).toBe(200)
    })

    it('should allow custom status code', async () => {
      const data = { created: true }
      const response = successResponse(data, 201)

      const json = await response.json()
      expect(json).toEqual({ success: true, data })
      expect(response.status).toBe(201)
    })

    it('should handle null data', async () => {
      const response = successResponse(null)

      const json = await response.json()
      expect(json).toEqual({ success: true, data: null })
    })

    it('should handle array data', async () => {
      const data = [1, 2, 3]
      const response = successResponse(data)

      const json = await response.json()
      expect(json).toEqual({ success: true, data: [1, 2, 3] })
    })
  })

  describe('errorResponse', () => {
    it('should create an error response with message', async () => {
      const response = errorResponse('Something went wrong')

      const json = await response.json()
      expect(json).toEqual({ success: false, error: 'Something went wrong' })
      expect(response.status).toBe(400)
    })

    it('should allow custom status code', async () => {
      const response = errorResponse('Not found', 404)

      const json = await response.json()
      expect(json).toEqual({ success: false, error: 'Not found' })
      expect(response.status).toBe(404)
    })

    it('should handle empty message', async () => {
      const response = errorResponse('')

      const json = await response.json()
      expect(json).toEqual({ success: false, error: '' })
    })
  })

  describe('handleApiError', () => {
    it('should handle Error instance', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const error = new Error('Test error message')
      const response = handleApiError(error)

      const json = await response.json()
      expect(json).toEqual({ success: false, error: 'Test error message' })
      expect(response.status).toBe(500)

      consoleSpy.mockRestore()
    })

    it('should handle non-Error objects', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const response = handleApiError('string error')

      const json = await response.json()
      expect(json).toEqual({ success: false, error: 'An unexpected error occurred' })
      expect(response.status).toBe(500)

      consoleSpy.mockRestore()
    })

    it('should handle null/undefined errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const response = handleApiError(null)

      const json = await response.json()
      expect(json).toEqual({ success: false, error: 'An unexpected error occurred' })

      consoleSpy.mockRestore()
    })
  })
})
