import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '04',
  title: 'Competitive Strategy',
  subtitle: 'Choose Your Value Discipline',
  description: 'Competitive Strategy determines how your organization will compete in the market by selecting a primary Value Discipline. Based on Treacy & Wiersema\'s framework, you choose between Operational Excellence (Best Total Cost), Customer Intimacy (Best Total Solution), or Product Leadership (Best Product). This choice shapes resource allocation, capabilities development, and competitive positioning.',
  color: 'purple',
  icon: '🏆',
}

export default function CompetitiveStrategyKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Primary Value Discipline', 'External Assessment', 'Internal Assessment', 'Strategic Gap Analysis'].map((output) => (
            <div key={output} className="text-center p-3 bg-purple-50 rounded-lg">
              <span className="text-sm font-medium text-purple-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* Value Disciplines */}
      <ComponentSection title="Value Disciplines Framework" icon="🎯" defaultOpen={true}>
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              The Value Disciplines framework, developed by Treacy & Wiersema, posits that market leaders
              excel in one of three value propositions while meeting industry standards in the other two.
              Trying to be best at everything leads to mediocrity. Strategic focus creates competitive advantage.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Three Disciplines</h4>
            <div className="space-y-4">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-lg">💰</span>
                  </div>
                  <div>
                    <h5 className="font-bold text-blue-800">Best Total Cost (BTC) - Operational Excellence</h5>
                    <p className="text-sm text-slate-600 mt-1">
                      Compete by offering the lowest total cost of ownership through operational efficiency,
                      standardization, and supply chain optimization. Think Walmart, IKEA, Southwest Airlines.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-blue-700">Key Capabilities:</span>
                        <p className="text-slate-600">Process efficiency, scale, automation, lean operations</p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-blue-700">Customer Promise:</span>
                        <p className="text-slate-600">Reliable quality at the lowest price, hassle-free</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-lg">🤝</span>
                  </div>
                  <div>
                    <h5 className="font-bold text-emerald-800">Best Total Solution (BTS) - Customer Intimacy</h5>
                    <p className="text-sm text-slate-600 mt-1">
                      Compete by deeply understanding customer needs and providing tailored solutions.
                      Build long-term relationships and lifetime value. Think Nordstrom, IBM Services, private banking.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-emerald-700">Key Capabilities:</span>
                        <p className="text-slate-600">Customer knowledge, flexibility, solution design, relationships</p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-emerald-700">Customer Promise:</span>
                        <p className="text-slate-600">We understand you and will provide exactly what you need</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <span className="text-lg">🚀</span>
                  </div>
                  <div>
                    <h5 className="font-bold text-amber-800">Best Product (BP) - Product Leadership</h5>
                    <p className="text-sm text-slate-600 mt-1">
                      Compete by offering the best, most innovative products or services in the market.
                      Push boundaries and stay ahead of competition. Think Apple, Tesla, 3M, Nike.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-amber-700">Key Capabilities:</span>
                        <p className="text-slate-600">R&D, innovation culture, speed to market, talent</p>
                      </div>
                      <div className="bg-white rounded p-2">
                        <span className="font-bold text-amber-700">Customer Promise:</span>
                        <p className="text-slate-600">The best product that makes others obsolete</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Key Principle: Focus, Not Balance</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-700 mb-3">
                <strong>The "1 + 2" Rule:</strong> Excel in ONE discipline, meet industry standards in the other two.
              </p>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• You cannot be best at everything - resources are finite</li>
                <li>• Each discipline requires different operating models, cultures, and investments</li>
                <li>• "Stuck in the middle" companies underperform focused competitors</li>
                <li>• The chosen discipline should align with market reality and organizational DNA</li>
              </ul>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Choose based on market needs AND organizational capabilities',
              'Commit fully to developing the chosen discipline',
              'Ensure leadership alignment on the strategic choice',
              'Translate the choice into operational priorities',
            ]}
            donts={[
              'Try to be excellent at all three disciplines simultaneously',
              'Choose based on aspiration alone without realistic assessment',
              'Ignore what customers actually value most',
              'Underinvest in meeting threshold standards for non-primary disciplines',
            ]}
          />
        </div>
      </ComponentSection>

      {/* External Assessment */}
      <ComponentSection title="External Direction Assessment" icon="🔭">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              External assessment evaluates what the market demands and rewards. It analyzes customer
              preferences, competitive landscape, and industry dynamics to determine which value discipline
              offers the best opportunity for differentiation and success.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 10 External Factors</h4>
            <p className="text-sm text-slate-600 mb-3">
              For each factor, rank the three disciplines (1st, 2nd, 3rd) based on what the market demands and rewards:
            </p>
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-2 font-bold text-slate-700 w-1/4">Factor</th>
                    <th className="p-2 font-bold text-blue-700">BTC</th>
                    <th className="p-2 font-bold text-emerald-700">BTS</th>
                    <th className="p-2 font-bold text-amber-700">BP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="p-2 font-medium text-slate-700">1. Market Growth Rate</td><td className="p-2 text-slate-600">Slow or stable</td><td className="p-2 text-slate-600">Moderate with diverse needs</td><td className="p-2 text-slate-600">Rapid and innovation-driven</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">2. Competition Dynamics</td><td className="p-2 text-slate-600">Price Driven</td><td className="p-2 text-slate-600">Relationship Driven</td><td className="p-2 text-slate-600">Innovation Driven</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">3. Customer Behavior</td><td className="p-2 text-slate-600">Price-conscious</td><td className="p-2 text-slate-600">Personalized service</td><td className="p-2 text-slate-600">Seek latest innovations</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">4. Technological Change</td><td className="p-2 text-slate-600">Incremental</td><td className="p-2 text-slate-600">Moderate evolution</td><td className="p-2 text-slate-600">Disruptive and rapid</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">5. Regulatory Environment</td><td className="p-2 text-slate-600">Stable, low regulation</td><td className="p-2 text-slate-600">Compliance focus</td><td className="p-2 text-slate-600">Driving innovation</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">6. Supply Chain Complexity</td><td className="p-2 text-slate-600">Simplified & efficient</td><td className="p-2 text-slate-600">Flexible & tailored</td><td className="p-2 text-slate-600">Adaptive to innovation</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">7. Industry Product Lifecycle</td><td className="p-2 text-slate-600">Mature Products</td><td className="p-2 text-slate-600">Growing with differentiation</td><td className="p-2 text-slate-600">Emerging, high potential</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">8. Customer Need</td><td className="p-2 text-slate-600">Mature Products</td><td className="p-2 text-slate-600">Personalized Experience</td><td className="p-2 text-slate-600">Top Notch Quality</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">9. Market Product Mix</td><td className="p-2 text-slate-600">Standardized & Specific</td><td className="p-2 text-slate-600">One Stop Shop</td><td className="p-2 text-slate-600">High End & Integrated</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">10. Switching Costs</td><td className="p-2 text-slate-600">Low — price switch</td><td className="p-2 text-slate-600">Moderate — relationship</td><td className="p-2 text-slate-600">High — technology lock-in</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <ExampleBox
            title="External Assessment Example"
            context="Fictional: RegionalBank analyzing competitive strategy"
            type="neutral"
            content={
              <div>
                <p className="text-slate-700 mb-3">After analyzing the market, RegionalBank concluded:</p>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>BTC Direction:</strong> Large national banks dominate on cost/convenience; difficult to compete</li>
                  <li><strong>BTS Direction:</strong> High-value customers underserved by impersonal big banks; opportunity exists</li>
                  <li><strong>BP Direction:</strong> Fintech startups innovating rapidly; difficult for traditional bank to lead</li>
                </ul>
                <p className="text-sm text-slate-700 mt-3 font-medium">External signal points toward BTS - Customer Intimacy</p>
              </div>
            }
          />
        </div>
      </ComponentSection>

      {/* Internal Assessment */}
      <ComponentSection title="Internal Direction Assessment" icon="🔬">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Internal assessment evaluates current organizational capabilities and culture to determine
              which value discipline aligns with existing strengths and realistic development potential.
              The best strategy builds on what you already do well.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 10 Internal Factors</h4>
            <p className="text-sm text-slate-600 mb-3">
              For each factor, rank the three disciplines (1st, 2nd, 3rd) based on your organization's actual capabilities:
            </p>
            <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="text-left p-2 font-bold text-slate-700 w-1/4">Factor</th>
                    <th className="p-2 font-bold text-blue-700">BTC</th>
                    <th className="p-2 font-bold text-emerald-700">BTS</th>
                    <th className="p-2 font-bold text-amber-700">BP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr><td className="p-2 font-medium text-slate-700">1. Operational Efficiency</td><td className="p-2 text-slate-600">Cost-effective processes</td><td className="p-2 text-slate-600">Customizable processes</td><td className="p-2 text-slate-600">R&D capabilities</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">2. Innovation Capacity</td><td className="p-2 text-slate-600">Process innovation</td><td className="p-2 text-slate-600">Tailored solutions</td><td className="p-2 text-slate-600">Product/service innovation</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">3. Product/Service Offerings</td><td className="p-2 text-slate-600">Standardized offerings</td><td className="p-2 text-slate-600">Customized, flexible</td><td className="p-2 text-slate-600">Cutting-edge</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">4. Workforce Skill Area</td><td className="p-2 text-slate-600">Efficiency & cost mgmt</td><td className="p-2 text-slate-600">Customer service & CRM</td><td className="p-2 text-slate-600">Innovation & technical</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">5. Brand Positioning</td><td className="p-2 text-slate-600">Reliability & efficiency</td><td className="p-2 text-slate-600">Trust & personalization</td><td className="p-2 text-slate-600">Innovation & premium</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">6. Approach to Risk</td><td className="p-2 text-slate-600">Low, process control</td><td className="p-2 text-slate-600">Moderate, customer focus</td><td className="p-2 text-slate-600">High, disruption focus</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">7. Culture Driver</td><td className="p-2 text-slate-600">Process & Discipline</td><td className="p-2 text-slate-600">Customer & Field Driven</td><td className="p-2 text-slate-600">Innovation & Future</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">8. Core Processes</td><td className="p-2 text-slate-600">Efficiency & Optimization</td><td className="p-2 text-slate-600">Customer acquisition</td><td className="p-2 text-slate-600">Invention & Go to market</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">9. Organization Structure</td><td className="p-2 text-slate-600">Centralized functions</td><td className="p-2 text-slate-600">Customer Based</td><td className="p-2 text-slate-600">Cellular on product level</td></tr>
                  <tr><td className="p-2 font-medium text-slate-700">10. Management Systems</td><td className="p-2 text-slate-600">Command & Control</td><td className="p-2 text-slate-600">Client based rewarding</td><td className="p-2 text-slate-600">Risk Oriented</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Be honest about current capability levels',
              'Consider both hard capabilities (systems, processes) and soft (culture, skills)',
              'Look for patterns in what the organization naturally does well',
              'Involve people from different functions for balanced perspective',
            ]}
            donts={[
              'Overestimate capabilities based on intentions vs. reality',
              'Ignore cultural factors that may conflict with a discipline',
              'Assume capabilities can be quickly built from scratch',
              'Let past investments bias assessment of current effectiveness',
            ]}
          />
        </div>
      </ComponentSection>

      {/* Gap Analysis */}
      <ComponentSection title="Strategic Gap Analysis" icon="📏">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Gap Analysis compares external direction (market opportunity) with internal direction
              (organizational readiness) to identify the strategic gap that must be closed. This gap
              informs capability development priorities and investment decisions.
            </p>
          </div>

          {/* Important Note */}
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <div className="flex items-start gap-2">
              <span className="text-amber-500 text-lg">⚠️</span>
              <div>
                <h4 className="text-sm font-bold text-amber-800 mb-1">External May Not Match Internal</h4>
                <p className="text-sm text-amber-700">
                  The external direction (what the market rewards) and internal direction (what you're built for)
                  often differ. <strong>This gap is the diagnostic</strong> - it reveals the strategic challenge
                  and informs whether you need to transform capabilities, reposition, or accept the mismatch.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Gap Zones</h4>
            <p className="text-sm text-slate-600 mb-3">
              The gap is calculated as the difference between 1st and 2nd place percentages:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Clear Direction</h5>
                <p className="text-xs text-slate-500 mb-2">Gap &gt; 25%</p>
                <p className="text-sm text-slate-600">
                  Strong, unambiguous signal toward one discipline. High confidence in strategic direction.
                </p>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">Leaning Direction</h5>
                <p className="text-xs text-slate-500 mb-2">Gap 10-25%</p>
                <p className="text-sm text-slate-600">
                  Primary direction emerges but alternatives remain relevant. Some flexibility in strategic positioning.
                </p>
              </div>
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <h5 className="font-bold text-red-800 mb-2">No Clear Signal</h5>
                <p className="text-xs text-slate-500 mb-2">Gap &lt; 10%</p>
                <p className="text-sm text-slate-600">
                  No dominant direction. May indicate fragmented market, transition period, or lack of strategic focus.
                </p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Alignment Scenarios</h4>
            <div className="space-y-4">
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-2">Aligned: External = Internal</h5>
                <p className="text-sm text-slate-600 mb-2">
                  Market opportunity aligns with organizational strengths. This is the ideal scenario.
                </p>
                <p className="text-sm text-slate-700">
                  <strong>Action:</strong> Accelerate investment in the shared discipline. Focus on building
                  sustainable competitive advantage before competitors catch up.
                </p>
              </div>
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-2">Misaligned: External ≠ Internal</h5>
                <p className="text-sm text-slate-600 mb-2">
                  Market signals one discipline, but internal capabilities favor another.
                </p>
                <p className="text-sm text-slate-700">
                  <strong>Action:</strong> Strategic choice required. Either (a) develop capabilities to pursue
                  market opportunity, (b) find market segments where current strengths are valued, or (c) bridge
                  the gap through partnerships or acquisitions.
                </p>
              </div>
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <h5 className="font-bold text-red-800 mb-2">Unclear: No Strong Signal Either Side</h5>
                <p className="text-sm text-slate-600 mb-2">
                  Neither external nor internal provides a clear direction. "Stuck in the middle" risk.
                </p>
                <p className="text-sm text-slate-700">
                  <strong>Action:</strong> Urgent need to choose and commit. Deeper analysis required to identify
                  the most viable path forward.
                </p>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Gap Analysis Example"
            context="Fictional: RegionalBank completing competitive strategy"
            type="good"
            content={
              <div>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div className="bg-white rounded p-3">
                    <p className="text-xs font-bold text-purple-600 uppercase">External Direction</p>
                    <p className="text-sm text-slate-700 mt-1">BTS (Customer Intimacy) - Market opportunity with underserved high-value customers</p>
                  </div>
                  <div className="bg-white rounded p-3">
                    <p className="text-xs font-bold text-purple-600 uppercase">Internal Direction</p>
                    <p className="text-sm text-slate-700 mt-1">BTS (Customer Intimacy) - Strong relationship culture, experienced advisors, flexible processes</p>
                  </div>
                </div>
                <p className="text-sm text-slate-700"><strong>Gap Assessment:</strong> Aligned. Both external and internal analysis point to Customer Intimacy.</p>
                <p className="text-sm text-slate-600 mt-2"><strong>Strategic Implication:</strong> Invest heavily in deepening customer relationships, CRM systems, advisor training, and personalized service capabilities.</p>
              </div>
            }
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Value Discipline Assessment" format="Excel" />
              <DownloadButton label="Gap Analysis Worksheet" format="PDF" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'All three value disciplines have been thoroughly analyzed',
          'External direction assessment completed with market evidence',
          'Internal direction assessment completed with honest capability evaluation',
          'Primary value discipline has been selected',
          'Gap between external opportunity and internal readiness identified',
          'Leadership team aligned on the competitive strategy choice',
          'Implications for capability development understood',
          'Threshold requirements for non-primary disciplines defined',
        ]}
        color="purple"
      />
    </KnowledgeLayout>
  )
}
