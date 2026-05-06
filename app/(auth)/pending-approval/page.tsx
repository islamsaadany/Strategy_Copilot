'use client'

export default function PendingApprovalPage() {
  return (
    <div className="bg-white rounded-xl shadow-lg p-8 text-center">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>

      <h2 className="text-xl font-bold text-slate-900 mb-2">You're Almost There!</h2>

      <p className="text-slate-600 mb-4">
        Your email has been verified successfully.
      </p>

      <p className="text-slate-600 text-sm mb-6">
        Your profile is now under review by our team. You'll receive an email once approved - this usually takes 1 business day.
      </p>

      <div className="bg-slate-50 rounded-lg p-4 mb-6">
        <h3 className="font-medium text-slate-900 mb-2">What happens next?</h3>
        <ol className="text-sm text-slate-600 text-left space-y-2">
          <li className="flex items-start gap-2">
            <span className="bg-green-100 text-green-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-medium shrink-0 mt-0.5">1</span>
            <span>Our team will review your profile</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="bg-green-100 text-green-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-medium shrink-0 mt-0.5">2</span>
            <span>You'll receive an email notification once approved</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="bg-green-100 text-green-700 rounded-full w-5 h-5 flex items-center justify-center text-xs font-medium shrink-0 mt-0.5">3</span>
            <span>You can then sign in and start using the platform</span>
          </li>
        </ol>
      </div>

      <p className="text-slate-500 text-sm">
        You can close this page now.
      </p>
    </div>
  )
}
