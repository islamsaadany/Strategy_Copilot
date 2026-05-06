import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '07',
  title: 'Strategic Plans',
  subtitle: 'Execute With Precision',
  description: 'Strategic Plans translates strategy into actionable execution. This phase creates Corporate Objectives that cascade from strategic directions, and Tactical Plans that break objectives into specific initiatives with owners, timelines, and success metrics. This is where strategy becomes reality through disciplined execution planning.',
  color: 'orange',
  icon: '📋',
}

export default function PlansKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['Corporate Objectives', 'Functional Objectives', 'Year 1 Initiatives', 'Tactical Plans', 'Execution Timeline'].map((output) => (
            <div key={output} className="text-center p-3 bg-orange-50 rounded-lg">
              <span className="text-sm font-medium text-orange-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* Corporate Objectives */}
      <ComponentSection title="Corporate Objectives" icon="🎯">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Corporate Objectives are high-level annual goals that directly support strategic directions.
              They represent what the organization commits to achieving in the planning year, providing
              clear targets that align departmental efforts with strategic intent. Well-crafted objectives
              create accountability and enable progress tracking.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Strategic Traceability</h4>
            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
              <p className="text-sm text-slate-700 mb-3">
                <strong>Every objective should trace back to at least one strategic element.</strong> Objectives are derived from consolidating all previous strategy phases:
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">Foundation</span>
                  <p className="text-slate-600 mt-1">Purpose, Winning Aspiration, and North Star inform objective ambition and direction</p>
                </div>
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">SWOT Analysis</span>
                  <p className="text-slate-600 mt-1">Strengths to leverage, weaknesses to address, opportunities to capture, threats to mitigate</p>
                </div>
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">Portfolio Strategy</span>
                  <p className="text-slate-600 mt-1">IE Matrix zone (Grow/Hold/Harvest) influences objective aggressiveness</p>
                </div>
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">Competitive Strategy</span>
                  <p className="text-slate-600 mt-1">Value discipline (BTC/BTS/BP) determines focus areas</p>
                </div>
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">Directional Strategy</span>
                  <p className="text-slate-600 mt-1">Year 1 directions become primary objective areas</p>
                </div>
                <div className="bg-white rounded p-3 border border-indigo-200">
                  <span className="font-bold text-indigo-700">Core Capabilities</span>
                  <p className="text-slate-600 mt-1">Capability building goals become learning/people objectives</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Objective Hierarchy</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between text-center">
                <div className="flex-1">
                  <div className="bg-rose-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-rose-700">Strategic Directions</span>
                  </div>
                  <p className="text-xs text-slate-500">Multi-year transformations</p>
                </div>
                <div className="px-4 text-slate-400">→</div>
                <div className="flex-1">
                  <div className="bg-orange-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-orange-700">Corporate Objectives</span>
                  </div>
                  <p className="text-xs text-slate-500">Annual goals</p>
                </div>
                <div className="px-4 text-slate-400">→</div>
                <div className="flex-1">
                  <div className="bg-amber-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-amber-700">Tactical Plans</span>
                  </div>
                  <p className="text-xs text-slate-500">Quarterly initiatives</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Available Objective Frameworks</h4>
            <p className="text-slate-600 mb-4">
              The platform supports three objective-setting frameworks. Choose the one that best fits your organization's culture and management practices.
            </p>

            {/* SMART Framework */}
            <div className="mb-6">
              <h5 className="text-sm font-bold text-orange-700 mb-3">1. SMART Objectives Framework</h5>
              <p className="text-sm text-slate-600 mb-3">Best for organizations that prefer simple, straightforward objective statements with clear success criteria.</p>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                  <div className="text-2xl font-bold text-orange-600">S</div>
                  <div className="text-xs font-medium text-orange-700 uppercase mt-1">Specific</div>
                  <p className="text-xs text-slate-500 mt-1">Clear what will be achieved</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                  <div className="text-2xl font-bold text-orange-600">M</div>
                  <div className="text-xs font-medium text-orange-700 uppercase mt-1">Measurable</div>
                  <p className="text-xs text-slate-500 mt-1">Quantifiable success criteria</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                  <div className="text-2xl font-bold text-orange-600">A</div>
                  <div className="text-xs font-medium text-orange-700 uppercase mt-1">Achievable</div>
                  <p className="text-xs text-slate-500 mt-1">Realistic with effort</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                  <div className="text-2xl font-bold text-orange-600">R</div>
                  <div className="text-xs font-medium text-orange-700 uppercase mt-1">Relevant</div>
                  <p className="text-xs text-slate-500 mt-1">Aligned to strategy</p>
                </div>
                <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                  <div className="text-2xl font-bold text-orange-600">T</div>
                  <div className="text-xs font-medium text-orange-700 uppercase mt-1">Time-bound</div>
                  <p className="text-xs text-slate-500 mt-1">Clear deadline</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 mt-2">Recommended: 8-12 objectives covering strategic priorities</p>
            </div>

            {/* BSC Framework */}
            <div className="mb-6">
              <h5 className="text-sm font-bold text-blue-700 mb-3">2. Balanced Scorecard (BSC) Framework</h5>
              <p className="text-sm text-slate-600 mb-3">Best for organizations wanting balanced performance across financial, customer, process, and learning dimensions.</p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                  <div className="text-lg font-bold text-blue-600">💰</div>
                  <div className="text-xs font-medium text-blue-700 uppercase mt-1">Financial</div>
                  <p className="text-xs text-slate-500 mt-1">How do we look to shareholders? Revenue, profitability, ROI</p>
                </div>
                <div className="bg-green-50 rounded-lg p-3 border border-green-200">
                  <div className="text-lg font-bold text-green-600">👥</div>
                  <div className="text-xs font-medium text-green-700 uppercase mt-1">Customer</div>
                  <p className="text-xs text-slate-500 mt-1">How do customers see us? Satisfaction, retention, market share</p>
                </div>
                <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
                  <div className="text-lg font-bold text-purple-600">⚙️</div>
                  <div className="text-xs font-medium text-purple-700 uppercase mt-1">Internal Process</div>
                  <p className="text-xs text-slate-500 mt-1">What must we excel at? Efficiency, quality, innovation</p>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                  <div className="text-lg font-bold text-amber-600">📚</div>
                  <div className="text-xs font-medium text-amber-700 uppercase mt-1">Learning & Growth</div>
                  <p className="text-xs text-slate-500 mt-1">How do we improve? Skills, culture, technology</p>
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 mt-3 border border-slate-200">
                <p className="text-xs text-slate-600"><strong>Strategy Map Logic:</strong> Learning & Growth enables Internal Process, which enables Customer success, which drives Financial results.</p>
              </div>
              <p className="text-xs text-slate-500 mt-2">Recommended: 8-16 objectives total (2-4 per perspective)</p>
            </div>

            {/* OKR Framework */}
            <div className="mb-6">
              <h5 className="text-sm font-bold text-rose-700 mb-3">3. OKRs (Objectives and Key Results) Framework</h5>
              <p className="text-sm text-slate-600 mb-3">Best for organizations that want ambitious, inspirational goals with measurable outcomes. Popular with tech companies.</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-rose-50 rounded-lg p-4 border border-rose-200">
                  <div className="text-lg font-bold text-rose-600 mb-2">Objectives (O)</div>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• <strong>Qualitative</strong> - Inspirational, not a metric</li>
                    <li>• <strong>Ambitious</strong> - Stretch goals that motivate</li>
                    <li>• <strong>Time-bound</strong> - Typically quarterly</li>
                    <li>• Example: "Become the market leader in customer satisfaction"</li>
                  </ul>
                </div>
                <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
                  <div className="text-lg font-bold text-indigo-600 mb-2">Key Results (KR)</div>
                  <ul className="text-xs text-slate-600 space-y-1">
                    <li>• <strong>Quantitative</strong> - Specific metrics with targets</li>
                    <li>• <strong>Outcomes</strong> - Not activities or tasks</li>
                    <li>• <strong>3-5 per Objective</strong> - Focused measurement</li>
                    <li>• Example: "Increase NPS from 35 to 50"</li>
                  </ul>
                </div>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 mt-3 border border-slate-200">
                <p className="text-xs text-slate-600"><strong>Scoring:</strong> OKRs are scored 0.0 to 1.0. A score of 0.7 is considered success. If you consistently score 1.0, your objectives aren't ambitious enough.</p>
              </div>
              <p className="text-xs text-slate-500 mt-2">Recommended: 3-5 objectives with 3-5 key results each</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Objective Structure</h4>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Linked Direction:</strong> Which strategic direction does this objective support?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Objective Statement:</strong> Clear description of what will be achieved</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Success Metric:</strong> Quantifiable measure of achievement</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Target Value:</strong> Specific number or threshold to achieve</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Owner:</strong> Executive accountable for achievement</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-orange-500 font-bold">•</span>
                  <span><strong>Timeline:</strong> Target completion date (typically year-end)</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Corporate Objective Examples"
            context="Fictional: Supporting 'Supply Chain Digitization' direction"
            type="good"
            content={
              <div className="space-y-4">
                <div className="bg-white rounded p-3">
                  <p className="text-xs font-bold text-orange-600 uppercase">Objective 1</p>
                  <p className="font-medium text-slate-800 mt-1">Implement end-to-end supply chain visibility platform</p>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                    <div><span className="text-slate-500">Metric:</span> % of supply chain with real-time visibility</div>
                    <div><span className="text-slate-500">Target:</span> 85% coverage</div>
                    <div><span className="text-slate-500">Owner:</span> COO</div>
                  </div>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="text-xs font-bold text-orange-600 uppercase">Objective 2</p>
                  <p className="font-medium text-slate-800 mt-1">Reduce supply chain operating costs through automation</p>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                    <div><span className="text-slate-500">Metric:</span> Supply chain cost as % of revenue</div>
                    <div><span className="text-slate-500">Target:</span> Reduce from 12% to 10%</div>
                    <div><span className="text-slate-500">Owner:</span> COO</div>
                  </div>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="text-xs font-bold text-orange-600 uppercase">Objective 3</p>
                  <p className="font-medium text-slate-800 mt-1">Onboard strategic suppliers to digital integration platform</p>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                    <div><span className="text-slate-500">Metric:</span> # of suppliers integrated</div>
                    <div><span className="text-slate-500">Target:</span> Top 50 suppliers (80% of spend)</div>
                    <div><span className="text-slate-500">Owner:</span> CPO</div>
                  </div>
                </div>
              </div>
            }
          />

          <ExampleBox
            title="Poor Objective Examples"
            context="Common mistakes to avoid"
            type="bad"
            content={
              <div className="space-y-3">
                <div className="bg-white rounded p-3">
                  <p className="font-medium text-slate-800">"Improve supply chain efficiency"</p>
                  <p className="text-sm text-red-600 mt-1">Problem: Not specific or measurable. What does "improve" mean?</p>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="font-medium text-slate-800">"Become the best supply chain in the industry"</p>
                  <p className="text-sm text-red-600 mt-1">Problem: Not measurable, not achievable in one year, no clear metric</p>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="font-medium text-slate-800">"Investigate potential supply chain technologies"</p>
                  <p className="text-sm text-red-600 mt-1">Problem: Activity-focused, not outcome-focused. What's the result?</p>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Derive objectives directly from strategic directions',
              'Include both financial and operational objectives',
              'Ensure metrics are within the owner\'s influence',
              'Set stretch targets that require effort but are achievable',
              'Limit to 3-5 corporate objectives per direction',
            ]}
            donts={[
              'Set objectives disconnected from strategy',
              'Create vague objectives without clear metrics',
              'Assign objectives without clear ownership',
              'Set too many objectives (dilutes focus)',
              'Confuse activities with outcomes',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Functional Objectives */}
      <ComponentSection title="Functional Objectives" icon="🏗️">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Functional Objectives translate company-level objectives into department-specific goals.
              Each department receives objectives tailored to its role in executing the strategy, along with
              Year 1 Initiatives - concrete projects the department will focus on. This ensures every
              function is aligned with and contributing to corporate strategic goals.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Cascading from Corporate to Functional</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="flex items-center justify-between text-center">
                <div className="flex-1">
                  <div className="bg-orange-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-orange-700">Corporate Objectives</span>
                  </div>
                  <p className="text-xs text-slate-500">Company-wide goals</p>
                </div>
                <div className="px-4 text-slate-400">→</div>
                <div className="flex-1">
                  <div className="bg-teal-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-teal-700">Functional Objectives</span>
                  </div>
                  <p className="text-xs text-slate-500">Department-level goals</p>
                </div>
                <div className="px-4 text-slate-400">→</div>
                <div className="flex-1">
                  <div className="bg-indigo-100 rounded-lg p-3 mb-2">
                    <span className="text-sm font-bold text-indigo-700">Year 1 Initiatives</span>
                  </div>
                  <p className="text-xs text-slate-500">Concrete projects</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Sources for Functional Objectives</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                <h5 className="font-bold text-orange-800 mb-2">1. Company Objectives</h5>
                <p className="text-sm text-slate-600">
                  Break down company-level objectives into department-specific contributions.
                  Each corporate objective may cascade to multiple departments.
                </p>
              </div>
              <div className="bg-teal-50 rounded-lg p-4 border border-teal-200">
                <h5 className="font-bold text-teal-800 mb-2">2. Department S&W</h5>
                <p className="text-sm text-slate-600">
                  Leverage departmental strengths and address critical weaknesses identified
                  in the departmental SWOT analysis.
                </p>
              </div>
              <div className="bg-rose-50 rounded-lg p-4 border border-rose-200">
                <h5 className="font-bold text-rose-800 mb-2">3. Direction Tactics</h5>
                <p className="text-sm text-slate-600">
                  Incorporate relevant tactics and targets from strategic directions that
                  require this department's involvement.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Year 1 Initiatives</h4>
            <p className="text-sm text-slate-600 mb-3">
              Each department should have 3-5 Year 1 Initiatives - concrete projects derived from multiple sources.
              Each initiative tracks its source for transparency and strategic alignment.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-lg mb-1">🎯</div>
                <span className="text-xs font-medium text-slate-700">Direction Tactics</span>
                <p className="text-xs text-slate-500 mt-1">Tactics relevant to this department</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-lg mb-1">💪</div>
                <span className="text-xs font-medium text-slate-700">Dept Strengths</span>
                <p className="text-xs text-slate-500 mt-1">Initiatives leveraging strengths</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-lg mb-1">⚠️</div>
                <span className="text-xs font-medium text-slate-700">Dept Weaknesses</span>
                <p className="text-xs text-slate-500 mt-1">Initiatives addressing weaknesses</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-lg mb-1">🏆</div>
                <span className="text-xs font-medium text-slate-700">Competitive Strategy</span>
                <p className="text-xs text-slate-500 mt-1">Supporting value discipline</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Initiative Structure</h4>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Name:</strong> Clear, action-oriented project name</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Description:</strong> What the initiative will accomplish</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Source:</strong> Where this initiative comes from (with type and reference)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Priority:</strong> High/Medium/Low based on strategic importance</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Timeline:</strong> When in Year 1 (Q1, Q1-Q2, H1, etc.)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-teal-500 font-bold">•</span>
                  <span><strong>Owner:</strong> Responsible person/role within the department</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Functional Objectives Example"
            context="Fictional: Sales Department supporting 'Supply Chain Digitization' direction"
            type="good"
            content={
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-teal-600 uppercase">Department Objective</p>
                  <p className="font-medium text-slate-800 mt-1">Drive customer adoption of digital ordering platform</p>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-xs">
                    <div><span className="text-slate-500">Metric:</span> % customers using digital platform</div>
                    <div><span className="text-slate-500">Target:</span> 60% by year-end</div>
                    <div><span className="text-slate-500">Owner:</span> Sales Director</div>
                  </div>
                </div>
                <div className="border-t pt-3">
                  <p className="text-xs font-bold text-indigo-600 uppercase mb-2">Year 1 Initiatives</p>
                  <div className="space-y-2">
                    <div className="bg-slate-50 rounded p-2 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium">Customer Digital Onboarding Program</span>
                        <span className="text-orange-600">Source: Direction Tactic</span>
                      </div>
                      <p className="text-slate-500 mt-1">Priority: High | Timeline: Q1-Q2</p>
                    </div>
                    <div className="bg-slate-50 rounded p-2 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium">Sales Team Digital Skills Training</span>
                        <span className="text-amber-600">Source: Dept Weakness</span>
                      </div>
                      <p className="text-slate-500 mt-1">Priority: High | Timeline: Q1</p>
                    </div>
                  </div>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Derive objectives from corporate objectives with clear linkage',
              'Include 3-5 Year 1 initiatives per department',
              'Track the source of each initiative for transparency',
              'Ensure initiatives are concrete, actionable projects',
              'Use the same objective framework (SMART/BSC/OKR) as corporate',
            ]}
            donts={[
              'Create departmental objectives unconnected to corporate strategy',
              'Overload departments with too many initiatives',
              'Lose track of where initiatives originated',
              'Make initiatives too vague or too granular',
              'Ignore departmental strengths and weaknesses',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Tactical Plans */}
      <ComponentSection title="Tactical Plans" icon="📊">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Tactical Plans break corporate objectives into specific, executable initiatives. Each
              tactical plan details what will be done, by whom, when, and with what resources. This
              level of detail ensures that high-level objectives translate into concrete action and
              enables effective project management and progress tracking.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Tactical Plan Components</h4>
            <div className="space-y-4">
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">Initiative Definition</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• <strong>Name:</strong> Clear, action-oriented title</li>
                  <li>• <strong>Description:</strong> What will be done and expected outcome</li>
                  <li>• <strong>Linked Objective:</strong> Which corporate objective this supports</li>
                  <li>• <strong>Scope:</strong> Boundaries of what's included/excluded</li>
                </ul>
              </div>

              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">Ownership & Accountability</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• <strong>Initiative Owner:</strong> Single person accountable for delivery</li>
                  <li>• <strong>Supporting Functions:</strong> Departments that must contribute</li>
                  <li>• <strong>Sponsor:</strong> Executive providing oversight and removing blockers</li>
                </ul>
              </div>

              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Timeline & Milestones</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• <strong>Start Date:</strong> When work begins</li>
                  <li>• <strong>End Date:</strong> Target completion</li>
                  <li>• <strong>Key Milestones:</strong> Major checkpoints with dates</li>
                  <li>• <strong>Review Cadence:</strong> How often progress is reviewed</li>
                </ul>
              </div>

              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <h5 className="font-bold text-purple-800 mb-2">Resources & Dependencies</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• <strong>Budget:</strong> Financial investment required</li>
                  <li>• <strong>People:</strong> FTEs or hours needed</li>
                  <li>• <strong>Technology:</strong> Systems or tools required</li>
                  <li>• <strong>Dependencies:</strong> What must happen first or in parallel</li>
                </ul>
              </div>

              <div className="bg-rose-50 rounded-lg p-4 border border-rose-200">
                <h5 className="font-bold text-rose-800 mb-2">Success Metrics</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• <strong>KPIs:</strong> How initiative success is measured</li>
                  <li>• <strong>Targets:</strong> Specific values to achieve</li>
                  <li>• <strong>Tracking Method:</strong> How and when metrics are collected</li>
                </ul>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Tactical Plan Example"
            context="Fictional: Supporting 'Implement supply chain visibility platform' objective"
            type="neutral"
            content={
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-amber-600 uppercase">Initiative</p>
                    <p className="font-medium text-slate-800 mt-1">Phase 1: Core Platform Implementation</p>
                    <p className="text-sm text-slate-600 mt-1">Deploy and configure supply chain visibility platform for distribution centers and top 20 suppliers.</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-blue-600 uppercase">Ownership</p>
                    <p className="text-sm text-slate-600 mt-1">
                      <strong>Owner:</strong> Director of Supply Chain Systems<br />
                      <strong>Sponsor:</strong> COO<br />
                      <strong>Support:</strong> IT, Procurement, Operations
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-bold text-emerald-600 uppercase">Timeline</p>
                    <ul className="text-sm text-slate-600 mt-1 space-y-1">
                      <li>• Start: Q1 Week 1</li>
                      <li>• Vendor selection complete: Q1 Week 8</li>
                      <li>• Pilot go-live: Q2 Week 6</li>
                      <li>• Full deployment: Q3 Week 12</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-purple-600 uppercase">Resources</p>
                    <ul className="text-sm text-slate-600 mt-1 space-y-1">
                      <li>• Budget: $1.2M (platform + implementation)</li>
                      <li>• People: 3 FTE internal + vendor team</li>
                      <li>• Dependencies: IT infrastructure upgrade (Q1)</li>
                    </ul>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-rose-600 uppercase">Success Metrics</p>
                  <div className="grid grid-cols-3 gap-2 text-sm text-slate-600 mt-1">
                    <div>• Platform uptime: &gt;99.5%</div>
                    <div>• Supplier adoption: 20 suppliers</div>
                    <div>• Data accuracy: &gt;98%</div>
                  </div>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Break large initiatives into manageable phases',
              'Assign single owners (not committees) for accountability',
              'Include realistic timelines with buffer for unknowns',
              'Identify dependencies early to avoid surprises',
              'Define clear milestones for progress tracking',
            ]}
            donts={[
              'Create plans without consulting people who will execute',
              'Underestimate resource requirements',
              'Set deadlines without understanding dependencies',
              'Skip the scope definition (leads to scope creep)',
              'Forget to include ongoing operational needs during transitions',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Execution Governance */}
      <ComponentSection title="Execution Governance" icon="⚙️">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Even the best plans fail without proper governance. Execution governance establishes
              the rhythms, reviews, and escalation paths that keep strategic initiatives on track.
              This includes regular reviews, clear escalation criteria, and mechanisms to adapt
              when circumstances change.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Governance Cadence</h4>
            <div className="space-y-3">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-700 font-bold">W</div>
                  <div>
                    <h5 className="font-bold text-slate-800">Weekly: Initiative Stand-ups</h5>
                    <p className="text-sm text-slate-600">Initiative owners review progress, blockers, and near-term actions</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-700 font-bold">M</div>
                  <div>
                    <h5 className="font-bold text-slate-800">Monthly: Objective Reviews</h5>
                    <p className="text-sm text-slate-600">Review progress against corporate objectives, adjust tactics if needed</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-700 font-bold">Q</div>
                  <div>
                    <h5 className="font-bold text-slate-800">Quarterly: Strategic Reviews</h5>
                    <p className="text-sm text-slate-600">Leadership reviews strategic progress, resource allocation, and priorities</p>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-700 font-bold">A</div>
                  <div>
                    <h5 className="font-bold text-slate-800">Annual: Strategy Refresh</h5>
                    <p className="text-sm text-slate-600">Full strategic review, update directions, set next year objectives</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Status Indicators</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="bg-emerald-100 rounded-lg p-3">
                  <div className="text-2xl mb-1">🟢</div>
                  <span className="text-sm font-bold text-emerald-700">On Track</span>
                  <p className="text-xs text-slate-500 mt-1">Progressing as planned, no intervention needed</p>
                </div>
                <div className="bg-amber-100 rounded-lg p-3">
                  <div className="text-2xl mb-1">🟡</div>
                  <span className="text-sm font-bold text-amber-700">At Risk</span>
                  <p className="text-xs text-slate-500 mt-1">Issues identified, recovery actions in progress</p>
                </div>
                <div className="bg-red-100 rounded-lg p-3">
                  <div className="text-2xl mb-1">🔴</div>
                  <span className="text-sm font-bold text-red-700">Off Track</span>
                  <p className="text-xs text-slate-500 mt-1">Significant issues, executive intervention required</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Corporate Objectives Template" format="Excel" />
              <DownloadButton label="Tactical Plan Template" format="Excel" />
              <DownloadButton label="Status Report Template" format="PDF" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'Corporate objectives defined for each Year 1 strategic direction',
          'Objective framework selected (SMART, BSC, or OKR)',
          'All objectives follow the chosen framework criteria',
          'Clear owners assigned for each objective',
          'Success metrics and targets specified',
          'Functional objectives cascaded to each department',
          'Year 1 initiatives defined for each department (3-5 per dept)',
          'Initiative sources tracked (direction tactics, dept S&W, competitive strategy)',
          'Tactical plans created for each objective',
          'Initiatives have defined scope, timelines, and milestones',
          'Resource requirements identified (budget, people, technology)',
          'Dependencies mapped between initiatives',
          'Governance cadence established (weekly, monthly, quarterly)',
          'Status reporting mechanism defined',
          'Escalation paths clear for at-risk initiatives',
          'Leadership team committed to execution governance',
        ]}
        color="orange"
      />
    </KnowledgeLayout>
  )
}
