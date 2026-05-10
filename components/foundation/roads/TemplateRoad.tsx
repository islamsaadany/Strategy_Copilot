'use client'

import { FileDown } from 'lucide-react'
import { UploadRawRoad } from './UploadRawRoad'
import type { RoadProps } from './types'

/**
 * Template road — download the Excel interview template, fill offline,
 * upload it back. Consultant-only per the locked tier matrix.
 *
 * Mechanically this routes through the same parse + synthesize pipeline
 * as UploadRawRoad (the existing ExpertModeUpload component already
 * provides the download-template button and the upload dropzone in one
 * UI). The chat shell announces this road differently in its road-pick
 * message; the underlying UI is shared to avoid duplication.
 *
 * If we later want to distinguish the visual experience further, this
 * component is the seam to do so without touching UploadRawRoad.
 */
export function TemplateRoad(props: RoadProps) {
  return (
    <div className="space-y-2">
      <div className="flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
        <FileDown className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
        <span>
          Download the Excel template below, fill it offline (or share it with
          your team), then drop it back here when you're ready.
        </span>
      </div>
      <UploadRawRoad {...props} />
    </div>
  )
}
