import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '05',
  title: 'Directional Strategy',
  subtitle: 'Chart Your Strategic Path',
  description: 'Directional Strategy identifies and prioritizes the major strategic initiatives the organization will pursue. Through systematic identification, case building, scoring, and multi-year mapping, this phase creates a clear roadmap of strategic directions that will move the organization toward its Winning Aspiration while aligned with the chosen Value Discipline.',
  color: 'rose',
  icon: '🧭',
}

export default function DirectionalStrategyKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Strategic Directions', 'Direction Cases', 'Priority Scores', 'Multi-Year Roadmap'].map((output) => (
            <div key={output} className="text-center p-3 bg-rose-50 rounded-lg">
              <span className="text-sm font-medium text-rose-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* Direction Identification */}
      <ComponentSection title="Direction Identification" icon="🔍" defaultOpen={true}>
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Direction Identification is the creative phase where potential strategic directions are
              brainstormed and captured. A strategic direction is a major initiative or transformation
              that will significantly advance the organization toward its strategic goals. Directions
              should be substantial enough to require multi-year effort and leadership attention.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">What Makes a Strategic Direction</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Good Strategic Directions</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Significant impact on competitive position</li>
                  <li>• Requires cross-functional effort</li>
                  <li>• Needs sustained investment over time</li>
                  <li>• Clearly linked to Winning Aspiration</li>
                  <li>• Aligns with chosen Value Discipline</li>
                </ul>
              </div>
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <h5 className="font-bold text-red-800 mb-2">Not Strategic Directions</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Routine operational improvements</li>
                  <li>• Single-department projects</li>
                  <li>• Quick fixes or tactical adjustments</li>
                  <li>• "Business as usual" activities</li>
                  <li>• Compliance/regulatory requirements (unless transformative)</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 12 Strategy Categories</h4>
            <p className="text-sm text-slate-600 mb-3">
              Each direction must be assigned to one of these 12 strategy categories:
            </p>
            <div className="space-y-4">
              {/* Integration Strategies */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">Integration Strategies</h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-blue-700">Forward Integration</span>
                    <p className="text-slate-600 mt-1">Gaining control over distributors or retailers</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-blue-700">Backward Integration</span>
                    <p className="text-slate-600 mt-1">Gaining control over suppliers</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-blue-700">Horizontal Integration</span>
                    <p className="text-slate-600 mt-1">Gaining control over competitors</p>
                  </div>
                </div>
              </div>
              {/* Growth Strategies */}
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Growth Strategies</h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Market Penetration</span>
                    <p className="text-slate-600 mt-1">Increase share in current markets with current products</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Market Expansion</span>
                    <p className="text-slate-600 mt-1">Current products to new geographic areas</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Market Development</span>
                    <p className="text-slate-600 mt-1">Current products to new customer segments</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Product Development</span>
                    <p className="text-slate-600 mt-1">New/improved products for current markets</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Related Diversification</span>
                    <p className="text-slate-600 mt-1">New products in related industries</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Unrelated Diversification</span>
                    <p className="text-slate-600 mt-1">New products in unrelated industries</p>
                  </div>
                </div>
              </div>
              {/* Defensive Strategies */}
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">Defensive Strategies</h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-amber-700">Retrenchment</span>
                    <p className="text-slate-600 mt-1">Cost and asset reduction to reverse decline</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-amber-700">Divestiture</span>
                    <p className="text-slate-600 mt-1">Selling a division or part of organization</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-amber-700">Liquidation</span>
                    <p className="text-slate-600 mt-1">Selling all assets for tangible worth</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Direction Structure</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Each direction should be captured with:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span><strong>Name:</strong> A clear, action-oriented label (e.g., "Launch Digital Freight Management Platform")</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span><strong>Description:</strong> What this direction entails and what it will achieve</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span><strong>Category:</strong> One of the 12 strategy categories above</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-rose-500 font-bold">•</span>
                  <span><strong>Evidence:</strong> References to SWOT items, corporate zone, or competitive strategy</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Strategic Direction Examples"
            context="Fictional: MidMarket Manufacturing Company"
            type="good"
            content={
              <div className="space-y-3">
                <div className="bg-white rounded p-3">
                  <p className="font-bold text-slate-800">1. Supply Chain Digitization</p>
                  <p className="text-sm text-slate-600 mt-1">Transform end-to-end supply chain with real-time visibility, predictive analytics, and automated procurement to reduce costs by 20% and lead times by 30%.</p>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="font-bold text-slate-800">2. Adjacent Market Expansion (Healthcare Sector)</p>
                  <p className="text-sm text-slate-600 mt-1">Leverage manufacturing expertise to enter healthcare equipment market, targeting $50M revenue within 3 years.</p>
                </div>
                <div className="bg-white rounded p-3">
                  <p className="font-bold text-slate-800">3. Workforce Capability Upgrade</p>
                  <p className="text-sm text-slate-600 mt-1">Comprehensive reskilling program to develop digital and analytical capabilities across workforce, preparing for Industry 4.0.</p>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Start with Winning Aspiration - what directions help achieve it?',
              'Consider competitive discipline - what directions support it?',
              'Look at SWOT - what directions leverage strengths or address weaknesses?',
              'Think big - strategic directions should be transformative',
              'Aim for 7-10 potential directions before prioritization',
            ]}
            donts={[
              'Confuse operational projects with strategic directions',
              'Limit thinking to what seems immediately feasible',
              'Generate too many small directions instead of a few significant ones',
              'Ignore directions that seem difficult but are strategically important',
              'Let politics influence what directions are identified',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Case Building */}
      <ComponentSection title="Direction Case Building" icon="📋">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Case Building develops a comprehensive business case for each strategic direction. This
              structured analysis ensures directions are evaluated on consistent criteria and provides
              the information needed for informed prioritization and resource allocation decisions.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Case Components</h4>
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h5 className="font-bold text-blue-800 mb-2">Strategic Drivers</h5>
                <p className="text-sm text-slate-600 mb-2">
                  Why is this direction necessary? What strategic factors make it important?
                </p>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Market trends or competitive pressures requiring response</li>
                  <li>• Opportunities identified in SWOT analysis</li>
                  <li>• Threats that must be addressed</li>
                  <li>• Gap between current state and strategic aspiration</li>
                </ul>
              </div>

              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Expected Benefits</h5>
                <p className="text-sm text-slate-600 mb-2">
                  What value will this direction create if successfully executed?
                </p>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Financial benefits (revenue, cost reduction, margin improvement)</li>
                  <li>• Competitive benefits (market share, differentiation, positioning)</li>
                  <li>• Capability benefits (new skills, assets, or capacities)</li>
                  <li>• Risk reduction (diversification, resilience)</li>
                </ul>
              </div>

              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">Hindering Factors</h5>
                <p className="text-sm text-slate-600 mb-2">
                  What obstacles, risks, or challenges could impede success?
                </p>
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <div className="bg-white rounded p-2">
                    <span className="text-xs font-bold text-amber-700 uppercase">External Factors</span>
                    <p className="text-xs text-slate-600 mt-1">Market conditions, competition, regulations, economic factors</p>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="text-xs font-bold text-amber-700 uppercase">Internal Factors</span>
                    <p className="text-xs text-slate-600 mt-1">Resource constraints, capability gaps, culture, competing priorities</p>
                  </div>
                </div>
              </div>

              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <h5 className="font-bold text-purple-800 mb-2">Key Performance Indicators (KPIs)</h5>
                <p className="text-sm text-slate-600 mb-2">
                  How will success be measured? What metrics will track progress?
                </p>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Lead indicators (early signals of progress)</li>
                  <li>• Lag indicators (outcome measures)</li>
                  <li>• Milestones (key achievement points)</li>
                  <li>• Target values and timeframes</li>
                </ul>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Direction Case Example"
            context="Fictional: Supply Chain Digitization at MidMarket Manufacturing"
            type="neutral"
            content={
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-bold text-blue-600 uppercase">Strategic Drivers</p>
                  <ul className="text-sm text-slate-600 mt-1 space-y-1">
                    <li>• Competitors reducing lead times by 40% through digital supply chains</li>
                    <li>• Customer demands for real-time order visibility increasing</li>
                    <li>• Current manual processes causing 5% order errors</li>
                  </ul>
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-600 uppercase">Expected Benefits</p>
                  <ul className="text-sm text-slate-600 mt-1 space-y-1">
                    <li>• 20% cost reduction in supply chain operations ($8M annually)</li>
                    <li>• 30% reduction in order-to-delivery lead time</li>
                    <li>• 95%+ inventory visibility enabling better planning</li>
                  </ul>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-bold text-amber-600 uppercase">External Hindering</p>
                    <ul className="text-sm text-slate-600 mt-1 space-y-1">
                      <li>• Supplier readiness for digital integration varies</li>
                      <li>• Technology vendor landscape is fragmented</li>
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-600 uppercase">Internal Hindering</p>
                    <ul className="text-sm text-slate-600 mt-1 space-y-1">
                      <li>• Limited IT capacity for implementation</li>
                      <li>• Workforce digital skills gap</li>
                    </ul>
                  </div>
                </div>
                <div>
                  <p className="text-xs font-bold text-purple-600 uppercase">KPIs</p>
                  <ul className="text-sm text-slate-600 mt-1 space-y-1">
                    <li>• Order-to-delivery cycle time (days)</li>
                    <li>• Inventory visibility percentage</li>
                    <li>• Supply chain cost as % of revenue</li>
                  </ul>
                </div>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Be specific with benefits - quantify where possible',
              'Honestly assess hindering factors - understanding obstacles helps planning',
              'Choose KPIs that are measurable and meaningful',
              'Ensure drivers connect back to strategic foundations',
            ]}
            donts={[
              'Create optimistic cases that ignore real challenges',
              'Use vague benefits like "improve efficiency"',
              'List only financial KPIs - include operational metrics too',
              'Copy-paste generic drivers for all directions',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Direction Scoring */}
      <ComponentSection title="Direction Scoring & Prioritization" icon="📊">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Direction Scoring provides an objective framework for prioritizing strategic directions.
              By evaluating each direction against consistent criteria, leadership can make informed
              decisions about which directions to pursue and in what sequence.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Scoring Formula</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200 mb-4">
              <p className="text-sm text-slate-700 mb-2">
                <strong>Final Score = Urgency × Importance × Ease</strong>
              </p>
              <p className="text-xs text-slate-500">
                Each factor is scored 1-5, creating a MidWay Score (Urgency × Importance) then multiplied by Ease for prioritization.
              </p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Urgency Sub-Factors (5)</h4>
            <p className="text-sm text-slate-600 mb-2">How time-sensitive is this direction?</p>
            <div className="bg-red-50 rounded-lg p-4 border border-red-200">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-red-700">Competitive Pressure</span>
                  <p className="text-slate-600 mt-1">Are competitors moving in this direction?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-red-700">Window of Opportunity</span>
                  <p className="text-slate-600 mt-1">Is there a time-limited market window?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-red-700">Cost of Delay</span>
                  <p className="text-slate-600 mt-1">What do we lose by waiting?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-red-700">Stakeholder Demand</span>
                  <p className="text-slate-600 mt-1">Is there pressure from key stakeholders?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-red-700">Enabling Dependency</span>
                  <p className="text-slate-600 mt-1">Do other directions depend on this one?</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Importance Sub-Factors (5)</h4>
            <p className="text-sm text-slate-600 mb-2">How significant is this direction strategically?</p>
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-blue-700">Strategic Alignment</span>
                  <p className="text-slate-600 mt-1">How well does it align with purpose & aspiration?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-blue-700">Value Creation Potential</span>
                  <p className="text-slate-600 mt-1">What's the upside (revenue, growth)?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-blue-700">Competitive Differentiation</span>
                  <p className="text-slate-600 mt-1">Will it set us apart from competitors?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-blue-700">Synergy with Other Directions</span>
                  <p className="text-slate-600 mt-1">Does it amplify other strategic initiatives?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-blue-700">Risk Mitigation</span>
                  <p className="text-slate-600 mt-1">Does it protect against threats?</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Ease Sub-Factors (5)</h4>
            <p className="text-sm text-slate-600 mb-2">How feasible is this direction to execute?</p>
            <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-emerald-700">Capability Readiness</span>
                  <p className="text-slate-600 mt-1">Do we have the required skills & knowledge?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-emerald-700">Resource Availability</span>
                  <p className="text-slate-600 mt-1">Are people, budget, tools available?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-emerald-700">Organizational Readiness</span>
                  <p className="text-slate-600 mt-1">Is the culture & structure supportive?</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-emerald-700">Execution Complexity</span>
                  <p className="text-slate-600 mt-1">How many moving parts? (Inverse)</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-emerald-700">External Dependencies</span>
                  <p className="text-slate-600 mt-1">Reliance on partners, vendors, regulators? (Inverse)</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Priority Matrix</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-700 mb-3">
                Based on combined scores, directions fall into priority categories:
              </p>
              <div className="grid grid-cols-3 gap-3 text-center text-sm">
                <div className="bg-emerald-100 rounded p-3 text-emerald-800 font-medium">
                  <div className="text-lg mb-1">🚀</div>
                  High Priority<br /><span className="text-xs font-normal">High impact, feasible</span>
                </div>
                <div className="bg-amber-100 rounded p-3 text-amber-800 font-medium">
                  <div className="text-lg mb-1">⏰</div>
                  Medium Priority<br /><span className="text-xs font-normal">Valuable but constrained</span>
                </div>
                <div className="bg-slate-200 rounded p-3 text-slate-700 font-medium">
                  <div className="text-lg mb-1">📋</div>
                  Future Consideration<br /><span className="text-xs font-normal">Lower priority now</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Score Interpretation Guide</h4>
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="px-4 py-2 text-left font-bold text-slate-700">Total Score</th>
                    <th className="px-4 py-2 text-left font-bold text-slate-700">Priority Level</th>
                    <th className="px-4 py-2 text-left font-bold text-slate-700">Recommended Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr className="bg-emerald-50">
                    <td className="px-4 py-2 font-bold text-emerald-700">100+</td>
                    <td className="px-4 py-2 text-emerald-700">Highest Priority</td>
                    <td className="px-4 py-2 text-slate-600">Definite Year 1 - Start immediately</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-bold text-blue-700">60-99</td>
                    <td className="px-4 py-2 text-blue-700">High Priority</td>
                    <td className="px-4 py-2 text-slate-600">Likely Year 1 - Strong candidate</td>
                  </tr>
                  <tr className="bg-amber-50">
                    <td className="px-4 py-2 font-bold text-amber-700">30-59</td>
                    <td className="px-4 py-2 text-amber-700">Medium Priority</td>
                    <td className="px-4 py-2 text-slate-600">Year 1 or 2 - Depends on capacity</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2 font-bold text-slate-500">15-29</td>
                    <td className="px-4 py-2 text-slate-500">Lower Priority</td>
                    <td className="px-4 py-2 text-slate-600">Year 2 or 3 - Defer for now</td>
                  </tr>
                  <tr className="bg-red-50">
                    <td className="px-4 py-2 font-bold text-red-600">Below 15</td>
                    <td className="px-4 py-2 text-red-600">Reconsider</td>
                    <td className="px-4 py-2 text-slate-600">May not be strategically viable</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Note: Score range is 1-125 (5×5×5). Scores above 100 indicate strong performance across all dimensions.
            </p>
          </div>

          <DosAndDonts
            dos={[
              'Score each dimension independently before calculating totals',
              'Have multiple stakeholders score for objectivity',
              'Discuss and align on significant scoring differences',
              'Consider interdependencies between directions',
            ]}
            donts={[
              'Let a single strong dimension override low scores in others',
              'Score high on everything to avoid difficult choices',
              'Ignore feasibility - ambition without realism wastes resources',
              'Let organizational politics influence scoring',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Direction Themes */}
      <ComponentSection title="Direction Themes" icon="🎨">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Each strategic direction is assigned a theme that reflects its nature and maturity stage.
              The theme guides how tactics and targets are formulated for that specific direction.
              AI suggests a theme based on direction nature; users can manually adjust.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 5 Direction Themes</h4>
            <div className="space-y-3">
              {/* Exploration */}
              <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-purple-200 text-purple-800 text-xs font-bold px-2 py-1 rounded">1</span>
                  <h5 className="font-bold text-purple-800">Exploration</h5>
                </div>
                <p className="text-sm text-slate-600 mb-2">Research, feasibility, pilot programs, proof of concept</p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-purple-700">When to Use:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Direction involves entering a new market</li>
                      <li>• Direction requires feasibility validation</li>
                      <li>• Direction is based on unproven opportunity</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-purple-700">Tactics & Targets:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Tactics: Exploratory, experimental, learning-focused</li>
                      <li>• Targets: Learning milestones, validation metrics, go/no-go decisions</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Foundation */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-blue-200 text-blue-800 text-xs font-bold px-2 py-1 rounded">2</span>
                  <h5 className="font-bold text-blue-800">Foundation</h5>
                </div>
                <p className="text-sm text-slate-600 mb-2">Establish core capabilities, initial implementation, early wins</p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-blue-700">When to Use:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Direction involves building new capabilities</li>
                      <li>• Direction is about implementing core systems</li>
                      <li>• Direction addresses a critical SWOT weakness</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-blue-700">Tactics & Targets:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Tactics: Implementation-focused, capability-building</li>
                      <li>• Targets: Implementation milestones, adoption metrics</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Growth */}
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-emerald-200 text-emerald-800 text-xs font-bold px-2 py-1 rounded">3</span>
                  <h5 className="font-bold text-emerald-800">Growth</h5>
                </div>
                <p className="text-sm text-slate-600 mb-2">Scale operations, expand reach, increase capacity</p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">When to Use:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Direction involves scaling existing operations</li>
                      <li>• Direction is market penetration or expansion</li>
                      <li>• Direction leverages proven SWOT strengths</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-emerald-700">Tactics & Targets:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Tactics: Scaling-focused, expansion-oriented</li>
                      <li>• Targets: Growth metrics, market share, revenue</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Consolidation */}
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-amber-200 text-amber-800 text-xs font-bold px-2 py-1 rounded">4</span>
                  <h5 className="font-bold text-amber-800">Consolidation</h5>
                </div>
                <p className="text-sm text-slate-600 mb-2">Solidify gains, optimize efficiency, ensure sustainability</p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-amber-700">When to Use:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Direction involves defensive strategies</li>
                      <li>• Direction addresses SWOT threats</li>
                      <li>• Direction is about protecting market position</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-amber-700">Tactics & Targets:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Tactics: Efficiency-focused, defensive</li>
                      <li>• Targets: Efficiency metrics, retention rates</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Optimization */}
              <div className="bg-rose-50 rounded-lg p-4 border border-rose-200">
                <div className="flex items-center gap-3 mb-2">
                  <span className="bg-rose-200 text-rose-800 text-xs font-bold px-2 py-1 rounded">5</span>
                  <h5 className="font-bold text-rose-800">Optimization</h5>
                </div>
                <p className="text-sm text-slate-600 mb-2">Fine-tune performance, continuous improvement, maintain leadership</p>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-rose-700">When to Use:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Direction involves improving existing processes</li>
                      <li>• Direction maintains competitive advantage</li>
                      <li>• Direction focuses on operational excellence</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-2">
                    <span className="font-bold text-rose-700">Tactics & Targets:</span>
                    <ul className="text-slate-600 mt-1 space-y-1">
                      <li>• Tactics: Refinement-focused, excellence-driven</li>
                      <li>• Targets: Performance benchmarks, quality scores</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Theme Selection Guidelines</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="font-bold text-slate-700 mb-2">By Direction Category:</p>
                  <ul className="text-slate-600 space-y-1 text-xs">
                    <li>• Market expansion (new markets) → Exploration or Growth</li>
                    <li>• Product development → Foundation</li>
                    <li>• Market penetration → Growth</li>
                    <li>• Retrenchment/divestiture → Consolidation</li>
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-slate-700 mb-2">By SWOT Connection:</p>
                  <ul className="text-slate-600 space-y-1 text-xs">
                    <li>• Based on unvalidated Opportunity → Exploration</li>
                    <li>• Addressing critical Weakness → Foundation</li>
                    <li>• Leveraging proven Strength → Growth</li>
                    <li>• Mitigating Threat → Consolidation</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Match theme to direction nature, not just preference',
              'Consider SWOT evidence when selecting themes',
              'Allow users to override AI suggestions with justification',
              'Ensure theme guides tactics and targets consistently',
            ]}
            donts={[
              'Assign Growth theme to unvalidated market entries',
              'Use Exploration for directions requiring immediate execution',
              'Ignore the relationship between theme and tactics/targets',
              'Apply the same theme to all directions',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Year Mapping */}
      <ComponentSection title="Multi-Year Direction Mapping" icon="🗓️">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Year Mapping sequences prioritized directions across a multi-year strategic horizon
              (typically 2-3 years). This creates a realistic roadmap that accounts for resource
              constraints, dependencies, and strategic sequencing. Not all directions can start
              immediately - thoughtful phasing ensures successful execution.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Year Custom Titles</h4>
            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200 mb-4">
              <p className="text-sm text-slate-600 mb-3">
                After directions are distributed to years, each year receives a custom descriptive title
                that summarizes the collective focus of all directions in that year. This helps stakeholders
                understand the strategic focus at a glance.
              </p>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-indigo-700">Example:</span>
                  <p className="text-slate-600 mt-1">Directions: Launch Digital Platform, Build Sales Team</p>
                  <p className="text-indigo-600 font-medium mt-1">→ "Building the Digital Foundation"</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-indigo-700">Example:</span>
                  <p className="text-slate-600 mt-1">Directions: Expand to UAE, Enter B2B Segment</p>
                  <p className="text-indigo-600 font-medium mt-1">→ "Market Expansion Year"</p>
                </div>
                <div className="bg-white rounded p-2">
                  <span className="font-bold text-indigo-700">Example:</span>
                  <p className="text-slate-600 mt-1">Directions: Optimize Operations, Reduce Costs</p>
                  <p className="text-indigo-600 font-medium mt-1">→ "Strengthening the Core"</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Mapping Considerations</h4>
            <div className="space-y-3">
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-slate-800 mb-2">Strategic Sequencing</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Foundation-building directions may need to precede dependent ones</li>
                  <li>• Quick wins in Year 1 can build momentum and credibility</li>
                  <li>• Complex transformations may span multiple years</li>
                </ul>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-slate-800 mb-2">Resource Capacity</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Consider leadership attention span - too many directions dilute focus</li>
                  <li>• Balance capital-intensive vs. operating directions</li>
                  <li>• Account for organizational change capacity</li>
                </ul>
              </div>
              <div className="bg-white rounded-lg p-4 border border-slate-200">
                <h5 className="font-bold text-slate-800 mb-2">External Timing</h5>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Market windows that require specific timing</li>
                  <li>• Regulatory deadlines or changes</li>
                  <li>• Competitive dynamics</li>
                </ul>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Typical Year Distribution</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="bg-rose-100 rounded-lg p-3 mb-2">
                    <span className="text-lg font-bold text-rose-700">Year 1</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    2-3 high-priority directions. Focus on urgent needs and quick wins.
                    Build execution momentum.
                  </p>
                </div>
                <div>
                  <div className="bg-rose-100 rounded-lg p-3 mb-2">
                    <span className="text-lg font-bold text-rose-700">Year 2</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Continue Year 1 initiatives. Add 1-2 medium-priority directions.
                    Leverage early learnings.
                  </p>
                </div>
                <div>
                  <div className="bg-rose-100 rounded-lg p-3 mb-2">
                    <span className="text-lg font-bold text-rose-700">Year 3+</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Longer-term transformations. Directions requiring foundation work.
                    Re-evaluate annually.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Multi-Year Mapping Example"
            context="Fictional: MidMarket Manufacturing 3-Year Roadmap"
            type="good"
            content={
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <span className="bg-rose-600 text-white text-xs font-bold px-2 py-1 rounded">Y1</span>
                  <div>
                    <p className="font-medium text-slate-800">Supply Chain Digitization (Phase 1)</p>
                    <p className="text-xs text-slate-500">High urgency, clear ROI, builds foundation for other directions</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="bg-rose-600 text-white text-xs font-bold px-2 py-1 rounded">Y1</span>
                  <div>
                    <p className="font-medium text-slate-800">Workforce Capability Upgrade</p>
                    <p className="text-xs text-slate-500">Enables other initiatives, addresses immediate skills gap</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="bg-rose-400 text-white text-xs font-bold px-2 py-1 rounded">Y2</span>
                  <div>
                    <p className="font-medium text-slate-800">Supply Chain Digitization (Phase 2) + Healthcare Market Entry</p>
                    <p className="text-xs text-slate-500">Build on Y1 foundation, new market requires preparation</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="bg-rose-300 text-white text-xs font-bold px-2 py-1 rounded">Y3</span>
                  <div>
                    <p className="font-medium text-slate-800">International Expansion</p>
                    <p className="text-xs text-slate-500">Requires domestic strength first, lower urgency</p>
                  </div>
                </div>
              </div>
            }
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Direction Case Template" format="Excel" />
              <DownloadButton label="Scoring Worksheet" format="Excel" />
              <DownloadButton label="Multi-Year Roadmap Template" format="PDF" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          '7-10 potential strategic directions identified',
          'Each direction has clear name and description',
          'Direction cases built with drivers, benefits, hindering factors, KPIs',
          'All directions scored using consistent criteria',
          'Each direction assigned a theme (Exploration, Foundation, Growth, Consolidation, Optimization)',
          'Leadership aligned on priority ranking',
          'High-priority directions assigned to Year 1',
          'Multi-year roadmap created with realistic sequencing',
          'Each year has a custom descriptive title',
          'Dependencies between directions identified',
          'Resource implications understood for each year',
          'Directions clearly linked to Winning Aspiration and Value Discipline',
        ]}
        color="rose"
      />
    </KnowledgeLayout>
  )
}
