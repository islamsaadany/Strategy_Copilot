import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '06',
  title: 'Core Capabilities',
  subtitle: 'Build Strategic Capacity',
  description: 'This phase identifies the internal organizational capabilities needed to execute strategy successfully. Users choose between two approaches: Core Capabilities (reactive enablers) or Internal Pillars (proactive transformation), optionally adding Cross-Cutting Enablers as a support layer.',
  color: 'cyan',
  icon: '💪',
}

export default function CapabilitiesKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['Approach Selection', 'Capabilities or Pillars', 'Key Measures', 'Key Tactics', 'Ownership Assignment'].map((output) => (
            <div key={output} className="text-center p-3 bg-cyan-50 rounded-lg">
              <span className="text-sm font-medium text-cyan-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Fundamental Distinction */}
      <div className="bg-gradient-to-r from-cyan-50 to-indigo-50 rounded-xl border border-cyan-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Fundamental Distinction: Reactive vs Proactive</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg p-5 border-2 border-cyan-300">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-cyan-100 text-cyan-700 text-xs font-bold px-2 py-1 rounded">Option 1</span>
              <h3 className="font-bold text-slate-800">Core Capabilities</h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-cyan-600 font-bold text-sm">Nature:</span>
                <span className="text-sm text-slate-600">REACTIVE - Gap-closing enablers</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-cyan-600 font-bold text-sm">Role:</span>
                <span className="text-sm text-slate-600">Support layer for strategy execution</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-cyan-600 font-bold text-sm">Question:</span>
                <span className="text-sm text-slate-600 italic">"What do we NEED to build to execute?"</span>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg p-5 border-2 border-indigo-300">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-indigo-100 text-indigo-700 text-xs font-bold px-2 py-1 rounded">Option 2</span>
              <h3 className="font-bold text-slate-800">Internal Pillars</h3>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-indigo-600 font-bold text-sm">Nature:</span>
                <span className="text-sm text-slate-600">PROACTIVE - Transformation initiatives</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-indigo-600 font-bold text-sm">Role:</span>
                <span className="text-sm text-slate-600">Part of the strategy itself</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-indigo-600 font-bold text-sm">Question:</span>
                <span className="text-sm text-slate-600 italic">"What transformation do we CHOOSE to prioritize?"</span>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 bg-white rounded-lg p-3 border border-slate-200">
          <p className="text-xs text-slate-600">
            <span className="font-bold text-slate-700">Key:</span> Core Capabilities are <strong>derived from</strong> strategy → Internal Pillars <strong>are part of</strong> strategy
          </p>
        </div>
      </div>

      {/* Shared Elements */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Shared Elements (Same for Both Options)</h2>

        {/* Input Sources */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">5 Input Sources</h3>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <div className="bg-red-50 rounded-lg p-3 border border-red-200">
              <span className="text-xs font-bold text-red-600">1. SWOT Weaknesses</span>
              <p className="text-xs text-slate-500 mt-1">Systemic internal weaknesses</p>
            </div>
            <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
              <span className="text-xs font-bold text-amber-600">2. Hindering Factors</span>
              <p className="text-xs text-slate-500 mt-1">Internal obstacles blocking execution</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200">
              <span className="text-xs font-bold text-purple-600">3. Competitive Discipline</span>
              <p className="text-xs text-slate-500 mt-1">BTC/BTS/BP requirements</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
              <span className="text-xs font-bold text-blue-600">4. Strategic Directions</span>
              <p className="text-xs text-slate-500 mt-1">Year 1 direction requirements</p>
            </div>
            <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200">
              <span className="text-xs font-bold text-emerald-600">5. Foundation Elements</span>
              <p className="text-xs text-slate-500 mt-1">Purpose, Values, Winning Aspiration</p>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">6 Unified Categories</h3>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
            <div className="bg-blue-50 rounded-lg p-3 border border-blue-200 text-center">
              <span className="text-xs font-bold text-blue-700">Technology & Digital</span>
            </div>
            <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200 text-center">
              <span className="text-xs font-bold text-emerald-700">People & Talent</span>
            </div>
            <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-center">
              <span className="text-xs font-bold text-amber-700">Operations & Process</span>
            </div>
            <div className="bg-purple-50 rounded-lg p-3 border border-purple-200 text-center">
              <span className="text-xs font-bold text-purple-700">Culture & Organization</span>
            </div>
            <div className="bg-rose-50 rounded-lg p-3 border border-rose-200 text-center">
              <span className="text-xs font-bold text-rose-700">Finance & Capital</span>
            </div>
            <div className="bg-cyan-50 rounded-lg p-3 border border-cyan-200 text-center">
              <span className="text-xs font-bold text-cyan-700">Market & Innovation</span>
            </div>
          </div>
        </div>

        {/* Structure */}
        <div className="mb-6">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">7-Element Structure</h3>
          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <div><span className="font-bold text-cyan-700">1. Name:</span> <span className="text-slate-600">3-5 words, descriptive</span></div>
              <div><span className="font-bold text-cyan-700">2. Description:</span> <span className="text-slate-600">What & why</span></div>
              <div><span className="font-bold text-cyan-700">3. Category:</span> <span className="text-slate-600">One of 6 categories</span></div>
              <div><span className="font-bold text-cyan-700">4. Key Measures:</span> <span className="text-slate-600">Year 1 success metrics</span></div>
              <div><span className="font-bold text-cyan-700">5. Key Tactics:</span> <span className="text-slate-600">Year 1 development actions</span></div>
              <div><span className="font-bold text-cyan-700">6. Owner:</span> <span className="text-slate-600">Accountable function</span></div>
              <div><span className="font-bold text-cyan-700">7. Rationale:</span> <span className="text-slate-600">Strategic link to inputs</span></div>
            </div>
          </div>
        </div>

        {/* Naming Guidelines */}
        <div>
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-3">Naming Guidelines (3-5 Words, Balanced)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-red-50 rounded-lg p-3 border border-red-200">
              <span className="text-xs font-bold text-red-600">❌ Too Generic</span>
              <ul className="text-xs text-slate-600 mt-2 space-y-1">
                <li>• Digital Transformation</li>
                <li>• People Development</li>
                <li>• Process Excellence</li>
              </ul>
            </div>
            <div className="bg-green-50 rounded-lg p-3 border border-green-200">
              <span className="text-xs font-bold text-green-600">✅ Balanced (3-5 Words)</span>
              <ul className="text-xs text-slate-600 mt-2 space-y-1">
                <li>• Digital Operations Excellence</li>
                <li>• Leadership Pipeline Capability</li>
                <li>• Customer Intelligence Framework</li>
              </ul>
            </div>
            <div className="bg-red-50 rounded-lg p-3 border border-red-200">
              <span className="text-xs font-bold text-red-600">❌ Too Specific</span>
              <ul className="text-xs text-slate-600 mt-2 space-y-1">
                <li>• End-to-End Supply Chain Digitization Platform with AI Analytics</li>
                <li>• Next-Generation Cross-Functional Leadership Development Program</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Option Details</h2>

      {/* OPTION 1: Core Capabilities */}
      <ComponentSection title="Option 1: Core Capabilities (Reactive Enablers)" icon="🎯" defaultOpen={true}>
        <div className="pt-4 space-y-6">
          <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
            <h4 className="font-bold text-cyan-800 mb-2">What Are Core Capabilities?</h4>
            <p className="text-sm text-slate-600">
              Core Capabilities are <strong>REACTIVE enablers</strong> - internal organizational competencies
              <strong> derived from</strong> strategy requirements and organizational gaps. They answer:
              <em> "What do we NEED to build to execute our strategy?"</em>
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">How Input Sources Inform Core Capabilities</h4>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <ul className="text-sm text-slate-600 space-y-2">
                <li><span className="font-bold text-red-600">SWOT Weaknesses:</span> Identify capability gaps to close</li>
                <li><span className="font-bold text-amber-600">Hindering Factors:</span> Internal obstacles blocking execution point to capability needs</li>
                <li><span className="font-bold text-purple-600">Competitive Discipline:</span> Capabilities required to execute the chosen discipline</li>
                <li><span className="font-bold text-blue-600">Strategic Directions:</span> Capabilities enabling Year 1 directions</li>
                <li><span className="font-bold text-emerald-600">Foundation Elements:</span> Alignment with organizational values and purpose</li>
              </ul>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Discipline-Specific Priority Capabilities</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">BTC (Operational Excellence)</h5>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>• Process Excellence - systematic efficiency</li>
                  <li>• Cost Management - disciplined optimization</li>
                  <li>• Supply Chain Excellence - end-to-end optimization</li>
                  <li>• Quality Management - consistent quality</li>
                  <li>• Automation - technology-enabled efficiency</li>
                </ul>
              </div>
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">BTS (Customer Intimacy)</h5>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>• Customer Intelligence - deep understanding</li>
                  <li>• Solution Design - customized offerings</li>
                  <li>• Relationship Management - long-term partnerships</li>
                  <li>• Service Excellence - exceptional experience</li>
                  <li>• Knowledge Management - capturing insights</li>
                </ul>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">BP (Product Leadership)</h5>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>• Innovation Management - systematic innovation</li>
                  <li>• R&D Excellence - strong research capability</li>
                  <li>• Technology Leadership - cutting-edge adoption</li>
                  <li>• Quality Leadership - premium standards</li>
                  <li>• Talent Excellence - attracting top talent</li>
                </ul>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Core Capability Example"
            context="Fictional: Manufacturing company pursuing BTC discipline"
            type="good"
            content={
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded">Operations & Process</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-cyan-600 uppercase">Name (3-5 words)</p>
                  <p className="font-bold text-slate-800 mt-1">Operational Efficiency Framework</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-cyan-600 uppercase">Description</p>
                  <p className="text-sm text-slate-600 mt-1">
                    Organization-wide commitment to continuous improvement, waste elimination, and efficiency
                    optimization embedded across all functions. Essential for executing our BTC discipline.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-bold text-cyan-600 uppercase">Key Measures (Year 1)</p>
                    <ul className="text-xs text-slate-600 mt-1 space-y-1">
                      <li>• Cost per unit reduced by 15%</li>
                      <li>• Process efficiency scores ≥ 80%</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-cyan-600 uppercase">Key Tactics (Year 1)</p>
                    <ul className="text-xs text-slate-600 mt-1 space-y-1">
                      <li>• Launch Lean Six Sigma program</li>
                      <li>• Establish efficiency dashboards</li>
                    </ul>
                  </div>
                </div>
                <div className="text-xs">
                  <span className="font-bold text-cyan-600">Owner:</span> <span className="text-slate-600">Operations</span>
                  <span className="mx-2">|</span>
                  <span className="font-bold text-cyan-600">Rationale:</span> <span className="text-slate-600">Addresses "outdated processes" weakness; Enables Cost Reduction direction</span>
                </div>
              </div>
            }
          />

          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h4 className="text-sm font-bold text-slate-700 mb-2">Number of Capabilities</h4>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <span className="text-2xl font-bold text-emerald-500">3-5</span>
                <p className="text-xs text-slate-500">Recommended: 4</p>
              </div>
              <p className="text-sm text-slate-600">
                Too few may miss critical gaps; too many dilutes focus. Consolidate related capabilities into broader themes.
              </p>
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* OPTION 2: Internal Pillars */}
      <ComponentSection title="Option 2: Internal Pillars (Proactive Transformation)" icon="🏛️">
        <div className="pt-4 space-y-6">
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
            <h4 className="font-bold text-indigo-800 mb-2">What Are Internal Pillars?</h4>
            <p className="text-sm text-slate-600">
              Internal Pillars are <strong>PROACTIVE transformation</strong> initiatives - strategic choices about internal
              transformation that <strong>are part of</strong> the strategy itself. They answer:
              <em> "What transformation do we CHOOSE to prioritize?"</em>
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">How Input Sources Inform Internal Pillars</h4>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <ul className="text-sm text-slate-600 space-y-2">
                <li><span className="font-bold text-red-600">SWOT Weaknesses:</span> Identify domains requiring major transformation</li>
                <li><span className="font-bold text-amber-600">Hindering Factors:</span> Obstacles significant enough for strategic transformation</li>
                <li><span className="font-bold text-purple-600">Competitive Discipline:</span> Transformation needed to truly embody the discipline</li>
                <li><span className="font-bold text-blue-600">Strategic Directions:</span> Internal changes enabling multiple directions</li>
                <li><span className="font-bold text-emerald-600">Foundation Elements:</span> Alignment with values, purpose, and winning aspiration</li>
              </ul>
            </div>
          </div>

          <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
            <p className="text-sm text-slate-700">
              <span className="font-bold">Key Difference:</span> Core Capabilities ask "What gap do we need to close?"
              while Internal Pillars ask "What major transformation do we want to drive?"
            </p>
          </div>

          <ExampleBox
            title="Internal Pillar Example"
            context="Fictional: Logistics company with digital transformation priority"
            type="good"
            content={
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded">Technology & Digital</span>
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-600 uppercase">Name (3-5 words)</p>
                  <p className="font-bold text-slate-800 mt-1">Digital Operations Transformation</p>
                </div>
                <div>
                  <p className="text-xs font-bold text-indigo-600 uppercase">Description</p>
                  <p className="text-sm text-slate-600 mt-1">
                    Strategic initiative to transform all operational systems to digital-first, enabling
                    real-time visibility and automated decision-making across the logistics chain.
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-bold text-indigo-600 uppercase">Key Measures (Year 1)</p>
                    <ul className="text-xs text-slate-600 mt-1 space-y-1">
                      <li>• Digital maturity score +40%</li>
                      <li>• 3 warehouses on new WMS</li>
                      <li>• 100% fleet visibility achieved</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-indigo-600 uppercase">Key Tactics (Year 1)</p>
                    <ul className="text-xs text-slate-600 mt-1 space-y-1">
                      <li>• Deploy WMS in pilot warehouses</li>
                      <li>• Launch customer tracking portal</li>
                      <li>• Integrate fleet GPS with central system</li>
                    </ul>
                  </div>
                </div>
                <div className="text-xs">
                  <span className="font-bold text-indigo-600">Owner:</span> <span className="text-slate-600">CTO / Technology</span>
                  <span className="mx-2">|</span>
                  <span className="font-bold text-indigo-600">Rationale:</span> <span className="text-slate-600">Transforms operations to embody BTC; Enables Market Expansion & Efficiency directions</span>
                </div>
              </div>
            }
          />

          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h4 className="text-sm font-bold text-slate-700 mb-2">Number of Pillars</h4>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <span className="text-2xl font-bold text-emerald-500">3-5</span>
                <p className="text-xs text-slate-500">Recommended: 4</p>
              </div>
              <p className="text-sm text-slate-600">
                Select from the 6 categories based on organizational needs. Not all categories need to be used.
              </p>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Use descriptive names (3-5 words) specific to your transformation',
              'Link pillars to strategic directions they enable',
              'Define concrete Year 1 measures and tactics',
              'Assign clear ownership and accountability',
            ]}
            donts={[
              'Use generic names like "Digital Transformation" - be specific',
              'Create pillars for all 6 categories if not needed',
              'Treat pillars as vague aspirations without concrete actions',
              'Forget to document the rationale linking to inputs',
            ]}
          />
        </div>
      </ComponentSection>

      {/* OPTION 3: Cross-Cutting Enablers */}
      <ComponentSection title="Option 3: Cross-Cutting Enablers (Support Layer)" icon="🔗">
        <div className="pt-4 space-y-6">
          <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
            <h4 className="font-bold text-emerald-800 mb-2">What Are Cross-Cutting Enablers?</h4>
            <p className="text-sm text-slate-600">
              Cross-Cutting Enablers are <strong>smaller capabilities that support multiple directions AND pillars</strong>.
              They are not large enough to be standalone capabilities or pillars but are essential supporting elements.
              This option is added as a <strong>second layer</strong> after choosing Option 1 or Option 2.
            </p>
          </div>

          <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
            <p className="text-sm text-slate-700">
              <span className="font-bold">Important:</span> Option 3 is always used <em>in addition to</em> Option 1 or Option 2, never alone.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Enabler Characteristics</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-emerald-800 mb-2">What Enablers ARE</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Support multiple directions or pillars</li>
                  <li>• Smaller in scope than capabilities/pillars</li>
                  <li>• Often skills, tools, or practices</li>
                  <li>• Quick to develop relative to pillars</li>
                  <li>• Cross-functional in application</li>
                </ul>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-red-800 mb-2">What Enablers ARE NOT</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Major transformation initiatives (use Pillars)</li>
                  <li>• Single-direction specific (embed in direction)</li>
                  <li>• Department-specific skills (handle in dept plans)</li>
                  <li>• Strategic choices (use Directions or Pillars)</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Enabler Structure (Simplified)</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                <div><span className="font-bold text-emerald-700">1. Name:</span> <span className="text-slate-600">2-4 words</span></div>
                <div><span className="font-bold text-emerald-700">2. Description:</span> <span className="text-slate-600">What it enables</span></div>
                <div><span className="font-bold text-emerald-700">3. Key Measures:</span> <span className="text-slate-600">Success metrics</span></div>
                <div><span className="font-bold text-emerald-700">4. Owner:</span> <span className="text-slate-600">Responsible function</span></div>
                <div><span className="font-bold text-emerald-700">5. Supports:</span> <span className="text-slate-600">Which initiatives</span></div>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Cross-Cutting Enabler Examples"
            context="Examples of enablers that support multiple initiatives"
            type="neutral"
            content={
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white rounded p-3 border border-slate-200">
                  <p className="font-bold text-slate-800">Change Management Capability</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Organizational ability to manage transitions effectively. Supports Digital Transformation pillar,
                    Market Expansion direction, and Culture pillar.
                  </p>
                  <p className="text-xs text-emerald-600 mt-2">Supports: 3 initiatives</p>
                </div>
                <div className="bg-white rounded p-3 border border-slate-200">
                  <p className="font-bold text-slate-800">Data Literacy Skills</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Cross-functional ability to understand, interpret, and use data in decision-making.
                  </p>
                  <p className="text-xs text-emerald-600 mt-2">Supports: 5 initiatives</p>
                </div>
                <div className="bg-white rounded p-3 border border-slate-200">
                  <p className="font-bold text-slate-800">Agile Ways of Working</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Organizational practices for iterative delivery and rapid adaptation to change.
                  </p>
                  <p className="text-xs text-emerald-600 mt-2">Supports: 4 initiatives</p>
                </div>
                <div className="bg-white rounded p-3 border border-slate-200">
                  <p className="font-bold text-slate-800">Project Management Maturity</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Standardized project management practices enabling consistent execution.
                  </p>
                  <p className="text-xs text-emerald-600 mt-2">Supports: All initiatives</p>
                </div>
              </div>
            }
          />

          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
            <h4 className="text-sm font-bold text-slate-700 mb-2">Number of Enablers</h4>
            <div className="flex items-center gap-4">
              <div className="text-center">
                <span className="text-2xl font-bold text-emerald-500">2-4</span>
                <p className="text-xs text-slate-500">Recommended: 3</p>
              </div>
              <p className="text-sm text-slate-600">
                Only include enablers that truly support multiple initiatives. If it only supports one direction,
                embed it in that direction's tactics instead.
              </p>
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Decision Guide */}
      <ComponentSection title="Decision Guide: Which Option to Choose?" icon="🧭">
        <div className="pt-4 space-y-6">
          <div className="space-y-4">
            <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
              <h4 className="font-bold text-cyan-800 mb-2">Choose Option 1 (Core Capabilities) when:</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Strategy is primarily external-facing</li>
                <li>• Need to close specific gaps to execute strategy</li>
                <li>• Focus on "building what we need"</li>
                <li>• Reactive to identified weaknesses and hindering factors</li>
              </ul>
            </div>

            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
              <h4 className="font-bold text-indigo-800 mb-2">Choose Option 2 (Internal Pillars) when:</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Internal transformation IS a strategic priority</li>
                <li>• Leadership wants to treat internal change as strategic investment</li>
                <li>• Focus on "driving transformation we choose"</li>
                <li>• Proactive organizational change agenda</li>
              </ul>
            </div>

            <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
              <h4 className="font-bold text-emerald-800 mb-2">Add Option 3 (Cross-Cutting Enablers) when:</h4>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• After choosing Option 1 or 2, you identify smaller supporting capabilities</li>
                <li>• Some capabilities support multiple directions/pillars but aren't large enough to be standalone</li>
                <li>• You need foundational skills or practices that enable everything else</li>
              </ul>
            </div>
          </div>

          <div className="bg-slate-100 rounded-lg p-4">
            <h4 className="text-sm font-bold text-slate-700 mb-3">Common Combinations</h4>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="bg-cyan-100 text-cyan-700 text-xs px-2 py-1 rounded">Option 1</span>
                <span className="text-slate-400">→</span>
                <span className="text-slate-600">Most common for execution-focused organizations</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded">Option 2</span>
                <span className="text-slate-400">→</span>
                <span className="text-slate-600">For transformation-focused organizations</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-cyan-100 text-cyan-700 text-xs px-2 py-1 rounded">Option 1</span>
                <span className="text-slate-400">+</span>
                <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded">Option 3</span>
                <span className="text-slate-400">→</span>
                <span className="text-slate-600">Capabilities with additional enablers</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded">Option 2</span>
                <span className="text-slate-400">+</span>
                <span className="bg-emerald-100 text-emerald-700 text-xs px-2 py-1 rounded">Option 3</span>
                <span className="text-slate-400">→</span>
                <span className="text-slate-600">Pillars with supporting enablers</span>
              </div>
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'Approach selected (Core Capabilities OR Internal Pillars)',
          '3-5 capabilities/pillars defined with all 7 structure elements',
          'Names are balanced (3-5 words, not too generic or specific)',
          'Each item has a category from the 6 unified categories',
          'Key Measures defined for Year 1',
          'Key Tactics defined for Year 1',
          'Rationale links to input sources (weaknesses, directions, etc.)',
          'If Option 3 added: 2-4 cross-cutting enablers identified',
          'If Option 3 added: Each enabler supports 2+ initiatives',
          'All items have clear ownership assigned',
          'Leadership team aligned on selected approach and priorities',
        ]}
        color="cyan"
      />
    </KnowledgeLayout>
  )
}
