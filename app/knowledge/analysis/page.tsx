import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '02',
  title: 'Situational Analysis',
  subtitle: 'Understand Your Position',
  description: 'The Situational Analysis phase provides a comprehensive assessment of your organization\'s current position. Through SWOT analysis at both organization and department levels, you identify the internal strengths and weaknesses that define your capabilities, and the external opportunities and threats that shape your competitive environment. This analysis becomes the foundation for all strategic decisions.',
  color: 'emerald',
  icon: '🔍',
}

const sections = [
  { id: 'general-swot', label: 'General SWOT Analysis', icon: '📊' },
  { id: 'department-swot', label: 'Department-Level SWOT', icon: '🏬' },
  { id: 'document-analysis', label: 'Document Analysis', icon: '📄' },
  { id: 'micro-analysis', label: 'Micro Analysis (Porter\'s 5 Forces)', icon: '🔬' },
  { id: 'macro-analysis', label: 'Macro Analysis (DESTEP)', icon: '🌍' },
]

export default function AnalysisKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo} sections={sections}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {['General SWOT Analysis', 'Department-Level SWOT', 'Micro Analysis', 'Macro Analysis', 'Strategic Position Assessment'].map((output) => (
            <div key={output} className="text-center p-3 bg-emerald-50 rounded-lg">
              <span className="text-sm font-medium text-emerald-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* General SWOT */}
      <ComponentSection id="general-swot" title="General SWOT Analysis" icon="📊">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              General SWOT provides an organization-wide view of internal capabilities (Strengths & Weaknesses)
              and external environment (Opportunities & Threats). It creates a shared understanding of where
              the organization stands and what factors will influence strategic success.
            </p>
          </div>

          {/* Critical Requirements */}
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <div className="flex items-start gap-2">
              <span className="text-amber-500 text-lg">⚠️</span>
              <div>
                <h4 className="text-sm font-bold text-amber-800 mb-2">Critical Requirements</h4>
                <ul className="text-sm text-amber-700 space-y-2">
                  <li><strong>• 5-7 items per category:</strong> Each SWOT quadrant must have between 5 and 7 items - no more, no less.</li>
                  <li><strong>• Evidence from documents only:</strong> All SWOT items must cite evidence from uploaded documents (reports, surveys, analyses). Do NOT use the Foundation content as evidence - it provides context only.</li>
                  <li><strong>• No assumptions:</strong> Every item must be grounded in documented facts, not team opinions or intuition.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Foundation vs Evidence Note */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="text-sm font-bold text-blue-800 mb-2">Foundation Provides Context, Not Evidence</h4>
            <p className="text-sm text-blue-700">
              The Foundation elements (Who We Are, Purpose, etc.) help the AI understand your organization's identity and goals.
              However, they should <strong>NOT</strong> be used as evidence for SWOT items. Evidence must come from
              uploaded documents like financial reports, market research, customer surveys, and operational assessments.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">Internal Factors</h5>
                <div className="space-y-3">
                  <div className="bg-white rounded p-3">
                    <span className="text-xs font-bold text-emerald-600 uppercase">Strengths</span>
                    <p className="text-sm text-slate-600 mt-1">Internal attributes that give advantage</p>
                  </div>
                  <div className="bg-white rounded p-3">
                    <span className="text-xs font-bold text-red-600 uppercase">Weaknesses</span>
                    <p className="text-sm text-slate-600 mt-1">Internal attributes that create disadvantage</p>
                  </div>
                </div>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">External Factors</h5>
                <div className="space-y-3">
                  <div className="bg-white rounded p-3">
                    <span className="text-xs font-bold text-blue-600 uppercase">Opportunities</span>
                    <p className="text-sm text-slate-600 mt-1">External conditions that could be exploited</p>
                  </div>
                  <div className="bg-white rounded p-3">
                    <span className="text-xs font-bold text-purple-600 uppercase">Threats</span>
                    <p className="text-sm text-slate-600 mt-1">External conditions that could cause harm</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Item Structure</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Each SWOT item should include:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Title:</strong> A concise label for the item (e.g., "Strong Brand Recognition")</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Description:</strong> Detailed explanation of what this means and its implications</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Evidence:</strong> Supporting data, examples, or observations that validate this item</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Strong Strength Example"
            context="Fictional: GlobalRetail Corp"
            type="good"
            content={
              <div>
                <p className="font-bold text-slate-800">Title: Proprietary Supply Chain Technology</p>
                <p className="text-slate-600 mt-2"><strong>Description:</strong> Our in-house developed inventory management system provides real-time visibility across 500+ stores and 12 distribution centers, enabling same-day restocking decisions and 40% lower carrying costs than industry average.</p>
                <p className="text-slate-600 mt-2"><strong>Evidence:</strong> Q3 inventory turnover of 12x vs. industry avg of 7x; Stock-out rate of 2.1% vs. competitor avg of 5.8%; $45M annual savings documented in 2024 audit.</p>
              </div>
            }
          />

          <ExampleBox
            title="Weak Example"
            context="Too vague, no evidence"
            type="bad"
            content={
              <div>
                <p className="font-bold text-slate-800">Title: Good Technology</p>
                <p className="text-slate-600 mt-2"><strong>Description:</strong> We have good technology systems that help us operate efficiently.</p>
                <p className="text-slate-600 mt-2"><strong>Evidence:</strong> N/A</p>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Be specific and use concrete examples',
              'Support each item with evidence or data',
              'Ensure internal factors are truly within your control',
              'Validate external factors with market research',
              'Aim for 5-7 items per category - quality over quantity',
            ]}
            donts={[
              'Use vague descriptions without specifics',
              'Confuse internal and external factors',
              'Include items without evidence to support them',
              'List aspirations as strengths (be honest about current state)',
              'Ignore uncomfortable truths about weaknesses',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Common Pitfalls</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Wishful Thinking:</strong> Listing aspirational capabilities as current strengths.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Internal/External Confusion:</strong> Listing competitor actions as weaknesses (they're threats).</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Surface-Level Analysis:</strong> Not digging deep enough to understand root causes.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Bias Towards Positives:</strong> Many more strengths than weaknesses indicates lack of honest assessment.</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="SWOT Analysis Worksheet" format="PDF" />
              <DownloadButton label="SWOT Collection Template" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Department SWOT */}
      <ComponentSection id="department-swot" title="Department-Level SWOT" icon="🏬">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Department-Level SWOT drills down into each functional area to identify specific strengths and
              weaknesses at the operational level. This provides granular insight for capability building and
              helps identify which departments need the most strategic attention. Note: Department SWOT focuses
              only on Strengths and Weaknesses (internal factors) since Opportunities and Threats are external
              and typically apply organization-wide.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">For each department, assess:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">S</span>
                  <span><strong>Strengths:</strong> What this department does exceptionally well</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-red-500 font-bold">W</span>
                  <span><strong>Weaknesses:</strong> Gaps, limitations, or areas needing improvement</span>
                </li>
              </ul>
              <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                <p className="text-sm text-blue-700">
                  <strong>Key Connection:</strong> Department weaknesses often become inputs for Core Capabilities
                  identification in the Strategy phase.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Typical Departments</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                'Operations', 'Finance', 'HR/People', 'Marketing',
                'Sales', 'IT/Technology', 'R&D/Product', 'Customer Service',
                'Legal', 'Supply Chain', 'Quality', 'Strategy'
              ].map((dept) => (
                <div key={dept} className="bg-white px-3 py-2 rounded border border-slate-200 text-sm text-center text-slate-600">
                  {dept}
                </div>
              ))}
            </div>
          </div>

          <ExampleBox
            title="Department SWOT Example"
            context="Fictional: HR Department at TechCorp"
            type="neutral"
            content={
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="font-bold text-emerald-700 mb-2">Strengths</p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• Strong employer brand in tech community</li>
                    <li>• Competitive compensation benchmarking process</li>
                    <li>• 92% new hire satisfaction at 90 days</li>
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-red-700 mb-2">Weaknesses</p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li>• No formal succession planning for key roles</li>
                    <li>• Learning & development budget 40% below benchmark</li>
                    <li>• Manual, paper-based performance review process</li>
                  </ul>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Get input from department leaders and team members',
              'Be consistent in how you assess each department',
              'Look for patterns across departments (systemic issues)',
              'Connect department weaknesses to strategic implications',
            ]}
            donts={[
              'Let departments self-assess without validation',
              'Compare departments to each other (compare to best practice)',
              'Ignore "soft" factors like culture and morale',
              'Skip departments just because they seem to be "fine"',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Department SWOT Template" format="Excel" />
              <DownloadButton label="Functional Assessment Guide" format="PDF" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Document Analysis */}
      <ComponentSection id="document-analysis" title="Document Analysis" icon="📄">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Document Analysis leverages existing organizational documents to inform and validate the SWOT
              analysis. By analyzing financial reports, market research, customer feedback, competitor analyses,
              and internal assessments, AI can extract relevant insights and suggest SWOT items with supporting
              evidence.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Recommended Documents</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-slate-800 mb-2">Internal Documents</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Annual reports and financial statements</li>
                  <li>• Employee engagement surveys</li>
                  <li>• Operational performance reports</li>
                  <li>• Previous strategic plans</li>
                  <li>• Internal audit findings</li>
                </ul>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-slate-800 mb-2">External Documents</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Market research reports</li>
                  <li>• Competitor analyses</li>
                  <li>• Industry trend reports</li>
                  <li>• Customer satisfaction surveys</li>
                  <li>• Regulatory/compliance updates</li>
                </ul>
              </div>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Upload recent documents (within last 12-18 months)',
              'Include diverse document types for balanced perspective',
              'Review AI-extracted insights before accepting',
              'Use documents to validate human-identified SWOT items',
            ]}
            donts={[
              'Rely solely on documents without human judgment',
              'Upload outdated documents that no longer reflect reality',
              'Ignore contradictions between documents and team input',
              'Upload confidential documents without proper authorization',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Document Inventory Checklist" format="PDF" />
              <DownloadButton label="Source Document Tracker" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Micro Analysis (Porter's 5 Forces) */}
      <ComponentSection id="micro-analysis" title="Micro Analysis (Porter's 5 Forces)" icon="🔬">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Micro Analysis examines the competitive microenvironment using Porter's 5 Forces framework.
              This analysis helps understand the intensity of competition and the profit potential in your industry.
              It identifies specific factors that affect competitive dynamics and informs strategic positioning decisions.
            </p>
          </div>

          {/* The Framework */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 5 Forces Framework</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <h5 className="font-bold text-red-800 mb-2">1. Competitive Rivalry</h5>
                <p className="text-sm text-red-700 mb-2">Intensity of competition among existing firms</p>
                <ul className="text-xs text-red-600 space-y-1">
                  <li>• Number and concentration of competitors</li>
                  <li>• Industry growth rate</li>
                  <li>• Product differentiation levels</li>
                  <li>• Exit barriers</li>
                </ul>
              </div>
              <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                <h5 className="font-bold text-orange-800 mb-2">2. Threat of New Entrants</h5>
                <p className="text-sm text-orange-700 mb-2">Ease of new competitors entering the market</p>
                <ul className="text-xs text-orange-600 space-y-1">
                  <li>• Capital requirements</li>
                  <li>• Economies of scale</li>
                  <li>• Brand loyalty barriers</li>
                  <li>• Regulatory barriers</li>
                </ul>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4 border border-yellow-200">
                <h5 className="font-bold text-yellow-800 mb-2">3. Threat of Substitutes</h5>
                <p className="text-sm text-yellow-700 mb-2">Availability of alternative products/services</p>
                <ul className="text-xs text-yellow-600 space-y-1">
                  <li>• Availability of close substitutes</li>
                  <li>• Price-performance tradeoff</li>
                  <li>• Switching costs</li>
                  <li>• Customer propensity to substitute</li>
                </ul>
              </div>
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">4. Supplier Power</h5>
                <p className="text-sm text-blue-700 mb-2">Bargaining power of suppliers</p>
                <ul className="text-xs text-blue-600 space-y-1">
                  <li>• Number of suppliers</li>
                  <li>• Uniqueness of inputs</li>
                  <li>• Switching costs</li>
                  <li>• Forward integration threat</li>
                </ul>
              </div>
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <h5 className="font-bold text-purple-800 mb-2">5. Buyer Power</h5>
                <p className="text-sm text-purple-700 mb-2">Bargaining power of customers</p>
                <ul className="text-xs text-purple-600 space-y-1">
                  <li>• Buyer concentration</li>
                  <li>• Switching costs for buyers</li>
                  <li>• Price sensitivity</li>
                  <li>• Backward integration threat</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Impact Levels */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Impact Level Guidelines</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="font-bold text-red-600">HIGH:</span>
                  <p className="text-slate-600 mt-1">Significantly affects pricing and margins. Requires strategic response.</p>
                </div>
                <div>
                  <span className="font-bold text-yellow-600">MEDIUM:</span>
                  <p className="text-slate-600 mt-1">Moderate impact with some differentiation possible. Monitor closely.</p>
                </div>
                <div>
                  <span className="font-bold text-green-600">LOW:</span>
                  <p className="text-slate-600 mt-1">Limited competitive pressure. Current position is favorable.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Factor Structure */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Factor Structure</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Each factor should include:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Title:</strong> A concise label (e.g., "High Market Fragmentation")</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Description:</strong> Detailed explanation of the competitive factor</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Impact Level:</strong> High, Medium, or Low based on business significance</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Evidence:</strong> Supporting data from conversation or research</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Competitive Rivalry Factor Example"
            context="Fictional: Regional Bank"
            type="good"
            content={
              <div>
                <p className="font-bold text-slate-800">Title: Intense Price Competition from Digital Banks</p>
                <p className="text-slate-600 mt-2"><strong>Description:</strong> Three new digital-only banks entered our market in the last 18 months, offering higher savings rates (0.5-1% above market) and zero-fee checking accounts. This has triggered a rate war among traditional banks.</p>
                <p className="text-slate-600 mt-2"><strong>Impact Level:</strong> HIGH</p>
                <p className="text-slate-600 mt-2"><strong>Evidence:</strong> Lost 12% of deposits in the 25-40 age segment to digital banks; NIM compressed by 15 basis points in Q2-Q3.</p>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Base analysis on actual competitive data and customer insights',
              'Assess each force independently, then consider interactions',
              'Be specific about factors - avoid generic observations',
              'Include 2-4 specific factors per force',
              'Consider industry-specific dynamics',
            ]}
            donts={[
              'Use generic factors that apply to any industry',
              'Ignore forces that seem "obvious" or "stable"',
              'Conflate different forces (e.g., buyers and competitors)',
              'Skip the overall assessment synthesis',
              'Overlook potential force changes over time',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Macro Analysis (DESTEP) */}
      <ComponentSection id="macro-analysis" title="Macro Analysis (DESTEP)" icon="🌍">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Macro Analysis examines the broad external environment using the DESTEP framework. This analysis helps
              organizations understand the macro-level factors that influence their strategic context - factors that
              are largely outside their control but must be anticipated and addressed in strategy formulation.
            </p>
          </div>

          {/* The Framework */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The DESTEP Framework</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bg-pink-50 rounded-lg p-4 border border-pink-200">
                <h5 className="font-bold text-pink-800 mb-2">D - Demographic</h5>
                <p className="text-sm text-pink-700 mb-2">Population-related factors affecting markets</p>
                <ul className="text-xs text-pink-600 space-y-1">
                  <li>• Population growth/decline</li>
                  <li>• Age distribution shifts</li>
                  <li>• Migration patterns</li>
                  <li>• Education levels</li>
                  <li>• Income distribution</li>
                </ul>
              </div>
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <h5 className="font-bold text-green-800 mb-2">E - Economic</h5>
                <p className="text-sm text-green-700 mb-2">Economic conditions affecting business</p>
                <ul className="text-xs text-green-600 space-y-1">
                  <li>• GDP growth and cycles</li>
                  <li>• Inflation rates</li>
                  <li>• Interest rates</li>
                  <li>• Employment levels</li>
                  <li>• Consumer spending</li>
                </ul>
              </div>
              <div className="bg-violet-50 rounded-lg p-4 border border-violet-200">
                <h5 className="font-bold text-violet-800 mb-2">S - Social</h5>
                <p className="text-sm text-violet-700 mb-2">Social and cultural influences</p>
                <ul className="text-xs text-violet-600 space-y-1">
                  <li>• Lifestyle changes</li>
                  <li>• Health consciousness</li>
                  <li>• Cultural values</li>
                  <li>• Work-life balance</li>
                  <li>• Social media behavior</li>
                </ul>
              </div>
              <div className="bg-cyan-50 rounded-lg p-4 border border-cyan-200">
                <h5 className="font-bold text-cyan-800 mb-2">T - Technological</h5>
                <p className="text-sm text-cyan-700 mb-2">Technology developments and disruption</p>
                <ul className="text-xs text-cyan-600 space-y-1">
                  <li>• Digital transformation</li>
                  <li>• AI and automation</li>
                  <li>• Industry tech advances</li>
                  <li>• Cybersecurity trends</li>
                  <li>• R&D investment levels</li>
                </ul>
              </div>
              <div className="bg-lime-50 rounded-lg p-4 border border-lime-200">
                <h5 className="font-bold text-lime-800 mb-2">E - Environmental</h5>
                <p className="text-sm text-lime-700 mb-2">Ecological and sustainability factors</p>
                <ul className="text-xs text-lime-600 space-y-1">
                  <li>• Climate change impacts</li>
                  <li>• Sustainability regulations</li>
                  <li>• Resource scarcity</li>
                  <li>• Carbon requirements</li>
                  <li>• Circular economy trends</li>
                </ul>
              </div>
              <div className="bg-slate-100 rounded-lg p-4 border border-slate-300">
                <h5 className="font-bold text-slate-800 mb-2">P - Political</h5>
                <p className="text-sm text-slate-700 mb-2">Government and regulatory environment</p>
                <ul className="text-xs text-slate-600 space-y-1">
                  <li>• Government stability</li>
                  <li>• Regulatory changes</li>
                  <li>• Trade policies</li>
                  <li>• Tax policies</li>
                  <li>• Labor laws</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Trend and Timeframe */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Trend Directions</h4>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="text-green-600 text-lg">↑</span>
                    <div>
                      <span className="font-bold text-green-700">Increasing:</span>
                      <span className="text-slate-600 ml-2">Factor is growing or intensifying</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-yellow-600 text-lg">→</span>
                    <div>
                      <span className="font-bold text-yellow-700">Stable:</span>
                      <span className="text-slate-600 ml-2">Factor remains relatively constant</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-red-600 text-lg">↓</span>
                    <div>
                      <span className="font-bold text-red-700">Decreasing:</span>
                      <span className="text-slate-600 ml-2">Factor is declining or diminishing</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Timeframes</h4>
              <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="w-16 text-center px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">1-2 yrs</span>
                    <span className="text-slate-600">Short-term - immediate strategic relevance</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-16 text-center px-2 py-1 bg-purple-100 text-purple-700 rounded text-xs font-bold">3-5 yrs</span>
                    <span className="text-slate-600">Medium-term - plan and prepare</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="w-16 text-center px-2 py-1 bg-slate-200 text-slate-700 rounded text-xs font-bold">5+ yrs</span>
                    <span className="text-slate-600">Long-term - monitor and anticipate</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Factor Structure */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Factor Structure</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Each DESTEP factor should include:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Title:</strong> A concise label (e.g., "Rising Interest Rates")</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Description:</strong> Detailed explanation of the macro factor</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Trend:</strong> Increasing, Stable, or Decreasing</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Timeframe:</strong> Short-term, Medium-term, or Long-term</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500 font-bold">•</span>
                  <span><strong>Evidence:</strong> Supporting data from conversation or research</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Technological Factor Example"
            context="Fictional: Retail Chain"
            type="good"
            content={
              <div>
                <p className="font-bold text-slate-800">Title: AI-Driven Personalization Becoming Table Stakes</p>
                <p className="text-slate-600 mt-2"><strong>Description:</strong> Major competitors are deploying AI-powered recommendation engines that personalize the shopping experience in real-time. Consumer expectations are shifting - 73% now expect personalized experiences as standard, not premium.</p>
                <p className="text-slate-600 mt-2"><strong>Trend:</strong> Increasing</p>
                <p className="text-slate-600 mt-2"><strong>Timeframe:</strong> Short-term (1-2 years)</p>
                <p className="text-slate-600 mt-2"><strong>Evidence:</strong> Industry report shows 65% of retailers will have AI personalization by 2027; our top 3 competitors launched AI features in 2025.</p>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Research each DESTEP category with industry-specific data',
              'Identify 2-4 factors per category based on relevance',
              'Include both opportunities and threats in each category',
              'Consider interactions between categories (e.g., political + economic)',
              'Prioritize factors by timeframe and impact on strategy',
            ]}
            donts={[
              'List every possible factor - focus on strategically relevant ones',
              'Ignore long-term trends because they seem distant',
              'Treat all factors equally - some matter more than others',
              'Skip the overall assessment synthesis',
              'Forget to update analysis as conditions change',
            ]}
          />

          {/* Connection to Strategy */}
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <h4 className="text-sm font-bold text-blue-800 mb-2">Connection to Strategy</h4>
            <p className="text-sm text-blue-700">
              Macro factors from DESTEP analysis often become inputs for the <strong>Opportunities</strong> and
              <strong> Threats</strong> quadrants of your SWOT analysis. They also inform strategic directions
              in Phase 3, as strategies must account for the external environment in which they will be executed.
            </p>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'General SWOT has 5-7 items per category with evidence',
          'All items include title, description, and supporting evidence',
          'Internal factors (S/W) are truly within organizational control',
          'External factors (O/T) are validated with market data',
          'Department-level SWOT completed for all key functions',
          'Cross-department patterns and themes identified',
          'Micro Analysis covers all 5 Porter forces with 2-4 factors each',
          'Macro Analysis covers all 6 DESTEP categories with trends',
          'Key stakeholders have reviewed and validated findings',
          'SWOT items are specific enough to act upon',
        ]}
        color="emerald"
      />
    </KnowledgeLayout>
  )
}
