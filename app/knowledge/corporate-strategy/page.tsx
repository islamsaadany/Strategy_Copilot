import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '03',
  title: 'Portfolio Strategy',
  subtitle: 'Determine Strategic Posture',
  description: 'Portfolio Strategy uses the Internal-External (IE) Matrix to determine your organization\'s strategic posture. By scoring SWOT items and calculating IFE (Internal Factor Evaluation) and EFE (External Factor Evaluation) scores, you identify whether the organization should pursue growth, stability, or retrenchment strategies. This creates the strategic context for all subsequent decisions.',
  color: 'blue',
  icon: '🎯',
}

export default function CorporateStrategyKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['IFE Score', 'EFE Score', 'IE Matrix Position', 'Strategic Mindset'].map((output) => (
            <div key={output} className="text-center p-3 bg-blue-50 rounded-lg">
              <span className="text-sm font-medium text-blue-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* IFE Scoring */}
      <ComponentSection title="IFE (Internal Factor Evaluation)" icon="📈">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              IFE Scoring evaluates how significant each internal factor (Strength or Weakness) is to
              strategic success. Each SWOT item is scored from 1-4 based on its importance and impact.
              The weighted average creates a single score that indicates overall internal position.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Strengths Scoring Scale</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200 text-center">
                <div className="text-2xl font-bold text-emerald-600">4</div>
                <div className="text-xs font-medium text-emerald-700 uppercase mt-1">Critical Strength</div>
                <p className="text-xs text-slate-500 mt-1">Essential competitive advantage, fundamental to success</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-200 text-center">
                <div className="text-2xl font-bold text-blue-600">3</div>
                <div className="text-xs font-medium text-blue-700 uppercase mt-1">Strong Strength</div>
                <p className="text-xs text-slate-500 mt-1">Significant advantage that differentiates from competitors</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-center">
                <div className="text-2xl font-bold text-amber-600">2</div>
                <div className="text-xs font-medium text-amber-700 uppercase mt-1">Relevant Strength</div>
                <p className="text-xs text-slate-500 mt-1">Useful capability that provides some advantage</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-2xl font-bold text-slate-600">1</div>
                <div className="text-xs font-medium text-slate-700 uppercase mt-1">Moderate Strength</div>
                <p className="text-xs text-slate-500 mt-1">Minimal advantage, barely above baseline</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Weaknesses Scoring Scale</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-red-50 rounded-lg p-3 border border-red-200 text-center">
                <div className="text-2xl font-bold text-red-600">4</div>
                <div className="text-xs font-medium text-red-700 uppercase mt-1">Critical Weakness</div>
                <p className="text-xs text-slate-500 mt-1">Severe gap threatening viability or competitiveness</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                <div className="text-2xl font-bold text-orange-600">3</div>
                <div className="text-xs font-medium text-orange-700 uppercase mt-1">Significant Weakness</div>
                <p className="text-xs text-slate-500 mt-1">Major gap that puts organization at clear disadvantage</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-center">
                <div className="text-2xl font-bold text-amber-600">2</div>
                <div className="text-xs font-medium text-amber-700 uppercase mt-1">Manageable Weakness</div>
                <p className="text-xs text-slate-500 mt-1">Notable gap that can be addressed with effort</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-2xl font-bold text-slate-600">1</div>
                <div className="text-xs font-medium text-slate-700 uppercase mt-1">Moderate Weakness</div>
                <p className="text-xs text-slate-500 mt-1">Minor gap with limited strategic impact</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Scoring Guidance</h4>
            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
              <p className="text-sm text-slate-700 mb-3">Use these questions to guide your scoring:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white rounded p-3">
                  <span className="font-bold text-emerald-700">For Strengths, ask:</span>
                  <ul className="text-slate-600 mt-1 space-y-1">
                    <li>• Is this essential to our competitive position?</li>
                    <li>• Would strategy execution fail without this?</li>
                    <li>• Can competitors easily replicate this?</li>
                    <li>• Does this directly enable our value discipline?</li>
                  </ul>
                </div>
                <div className="bg-white rounded p-3">
                  <span className="font-bold text-red-700">For Weaknesses, ask:</span>
                  <ul className="text-slate-600 mt-1 space-y-1">
                    <li>• Does this severely impair our competitiveness?</li>
                    <li>• Is urgent investment required to address this?</li>
                    <li>• Does this create ongoing operational challenges?</li>
                    <li>• Can we work around this, or is it blocking?</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">IFE Score Calculation</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-700 mb-3">
                <strong>IFE = 1 + 3 × ((Strengths Avg - Weaknesses Avg + 3) / 6)</strong>
              </p>
              <p className="text-xs text-slate-500 mb-3">
                This formula normalizes the difference between strengths and weaknesses to a 1-4 scale.
              </p>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Score range: 1.0 to 4.0</li>
                <li>• Score of 2.5 = Average internal position</li>
                <li>• Score above 2.5 = Strong internal position</li>
                <li>• Score below 2.5 = Weak internal position</li>
              </ul>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Score each item independently based on its own merit',
              'Consider both current impact and future strategic relevance',
              'Be honest about weaknesses - don\'t inflate scores',
              'Have multiple stakeholders validate scores for objectivity',
            ]}
            donts={[
              'Let optimism bias inflate strength scores',
              'Downplay weaknesses to make the organization look better',
              'Score based on effort invested rather than actual capability',
              'Rush through scoring - each item deserves careful consideration',
            ]}
          />
        </div>
      </ComponentSection>

      {/* EFE Scoring */}
      <ComponentSection title="EFE (External Factor Evaluation)" icon="📊">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              EFE Scoring evaluates how significant each external factor (Opportunity or Threat) is to
              strategic success. This assessment captures how favorable or hostile the external environment
              is, and how well-positioned the organization is to respond.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Opportunities Scoring Scale</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200 text-center">
                <div className="text-2xl font-bold text-emerald-600">4</div>
                <div className="text-xs font-medium text-emerald-700 uppercase mt-1">Transformational</div>
                <p className="text-xs text-slate-500 mt-1">Game-changing opportunity that could redefine the business</p>
              </div>
              <div className="bg-blue-50 rounded-lg p-3 border border-blue-200 text-center">
                <div className="text-2xl font-bold text-blue-600">3</div>
                <div className="text-xs font-medium text-blue-700 uppercase mt-1">Strong Opportunity</div>
                <p className="text-xs text-slate-500 mt-1">Significant potential for growth or competitive gain</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-center">
                <div className="text-2xl font-bold text-amber-600">2</div>
                <div className="text-xs font-medium text-amber-700 uppercase mt-1">Viable Opportunity</div>
                <p className="text-xs text-slate-500 mt-1">Worthwhile if resources permit and conditions align</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-2xl font-bold text-slate-600">1</div>
                <div className="text-xs font-medium text-slate-700 uppercase mt-1">Moderate Opportunity</div>
                <p className="text-xs text-slate-500 mt-1">Limited upside with minimal strategic impact</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Threats Scoring Scale</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-red-50 rounded-lg p-3 border border-red-200 text-center">
                <div className="text-2xl font-bold text-red-600">4</div>
                <div className="text-xs font-medium text-red-700 uppercase mt-1">Severe Threat</div>
                <p className="text-xs text-slate-500 mt-1">Existential risk that could jeopardize the organization</p>
              </div>
              <div className="bg-orange-50 rounded-lg p-3 border border-orange-200 text-center">
                <div className="text-2xl font-bold text-orange-600">3</div>
                <div className="text-xs font-medium text-orange-700 uppercase mt-1">Serious Threat</div>
                <p className="text-xs text-slate-500 mt-1">Major risk requiring proactive mitigation</p>
              </div>
              <div className="bg-amber-50 rounded-lg p-3 border border-amber-200 text-center">
                <div className="text-2xl font-bold text-amber-600">2</div>
                <div className="text-xs font-medium text-amber-700 uppercase mt-1">Material Threat</div>
                <p className="text-xs text-slate-500 mt-1">Notable risk that warrants monitoring and contingency</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 text-center">
                <div className="text-2xl font-bold text-slate-600">1</div>
                <div className="text-xs font-medium text-slate-700 uppercase mt-1">Moderate Threat</div>
                <p className="text-xs text-slate-500 mt-1">Minor risk with limited potential for harm</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Scoring Guidance</h4>
            <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
              <p className="text-sm text-slate-700 mb-3">Use these questions to guide your scoring:</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white rounded p-3">
                  <span className="font-bold text-emerald-700">For Opportunities, ask:</span>
                  <ul className="text-slate-600 mt-1 space-y-1">
                    <li>• Could this fundamentally transform our market position?</li>
                    <li>• Does this align with our capabilities and strategy?</li>
                    <li>• Is this realistic to pursue with available resources?</li>
                    <li>• What is the size of the addressable opportunity?</li>
                  </ul>
                </div>
                <div className="bg-white rounded p-3">
                  <span className="font-bold text-red-700">For Threats, ask:</span>
                  <ul className="text-slate-600 mt-1 space-y-1">
                    <li>• Could this endanger our viability or market position?</li>
                    <li>• How likely is this threat to materialize?</li>
                    <li>• Do we have ways to mitigate or respond?</li>
                    <li>• Is this an immediate or long-term concern?</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">EFE Score Calculation</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-700 mb-3">
                <strong>EFE = 1 + 3 × ((Opportunities Avg - Threats Avg + 3) / 6)</strong>
              </p>
              <p className="text-xs text-slate-500 mb-3">
                This formula normalizes the difference between opportunities and threats to a 1-4 scale.
              </p>
              <ul className="text-sm text-slate-600 space-y-1">
                <li>• Score range: 1.0 to 4.0</li>
                <li>• Score of 2.5 = Average external position</li>
                <li>• Score above 2.5 = Favorable external environment</li>
                <li>• Score below 2.5 = Challenging external environment</li>
              </ul>
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* IE Matrix */}
      <ComponentSection title="IE Matrix" icon="🗺️">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              The Internal-External (IE) Matrix plots IFE and EFE scores on a 3x3 grid to determine
              strategic posture. The position in the matrix indicates whether the organization should
              pursue growth (invest), stability (hold), or retrenchment (harvest/divest) strategies.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Matrix</h4>
            <div className="bg-white rounded-lg p-4 border border-slate-200">
              <div className="grid grid-cols-4 gap-1 text-center text-sm">
                <div className="p-2"></div>
                <div className="p-2 font-bold text-slate-600">Strong (3.0-4.0)</div>
                <div className="p-2 font-bold text-slate-600">Average (2.0-2.99)</div>
                <div className="p-2 font-bold text-slate-600">Weak (1.0-1.99)</div>

                <div className="p-2 font-bold text-slate-600 flex items-center">High (3.0-4.0)</div>
                <div className="p-3 bg-emerald-100 rounded font-medium text-emerald-800">1: Grow & Build</div>
                <div className="p-3 bg-emerald-100 rounded font-medium text-emerald-800">2: Grow & Build</div>
                <div className="p-3 bg-amber-100 rounded font-medium text-amber-800">3: Hold & Maintain</div>

                <div className="p-2 font-bold text-slate-600 flex items-center">Medium (2.0-2.99)</div>
                <div className="p-3 bg-emerald-100 rounded font-medium text-emerald-800">4: Grow & Build</div>
                <div className="p-3 bg-amber-100 rounded font-medium text-amber-800">5: Hold & Maintain</div>
                <div className="p-3 bg-red-100 rounded font-medium text-red-800">6: Harvest/Divest</div>

                <div className="p-2 font-bold text-slate-600 flex items-center">Low (1.0-1.99)</div>
                <div className="p-3 bg-amber-100 rounded font-medium text-amber-800">7: Hold & Maintain</div>
                <div className="p-3 bg-red-100 rounded font-medium text-red-800">8: Harvest/Divest</div>
                <div className="p-3 bg-red-100 rounded font-medium text-red-800">9: Harvest/Divest</div>
              </div>
              <p className="text-xs text-slate-500 mt-3 text-center">X-axis: IFE Score (Internal Position) | Y-axis: EFE Score (External Position)</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The 9 Cell Variations</h4>
            <div className="space-y-4">
              {/* Grow & Build Zone */}
              <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                <h5 className="font-bold text-emerald-800 mb-3">Grow & Build Zone (Cells 1, 2, 4)</h5>
                <div className="space-y-3">
                  <div className="bg-white rounded p-3 border border-emerald-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-emerald-700">Cell 1: Grow & Build</span>
                      <span className="text-xs text-slate-500">Strong Internal + Favorable External</span>
                    </div>
                    <p className="text-xs text-emerald-600 italic mb-2">"Invest, scale, innovate"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Maximize investment in growth initiatives</li>
                      <li>• Pursue market share aggressively</li>
                      <li>• Consider acquisitions to accelerate growth</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-emerald-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-emerald-700">Cell 2: Grow Selectively</span>
                      <span className="text-xs text-slate-500">Strong Internal + Neutral External</span>
                    </div>
                    <p className="text-xs text-emerald-600 italic mb-2">"Targeted initiatives, focused bets"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Focus resources on highest-potential segments</li>
                      <li>• Leverage strengths in niches where you can win</li>
                      <li>• Build optionality for market condition changes</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-emerald-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-emerald-700">Cell 4: Grow with Caution</span>
                      <span className="text-xs text-slate-500">Average Internal + Favorable External</span>
                    </div>
                    <p className="text-xs text-emerald-600 italic mb-2">"Fix while scaling"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Invest in growth while addressing internal weaknesses</li>
                      <li>• Partner or outsource where capacity is weak</li>
                      <li>• Monitor for overextension risks</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Hold & Maintain Zone */}
              <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                <h5 className="font-bold text-amber-800 mb-3">Hold & Maintain Zone (Cells 3, 5, 7)</h5>
                <div className="space-y-3">
                  <div className="bg-white rounded p-3 border border-amber-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-amber-700">Cell 3: Hold or Defend</span>
                      <span className="text-xs text-slate-500">Strong Internal + Hostile External</span>
                    </div>
                    <p className="text-xs text-amber-600 italic mb-2">"Use strength to survive or stabilize"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Defend market share without major new investment</li>
                      <li>• Optimize for efficiency and cash generation</li>
                      <li>• Consider diversification into better markets</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-amber-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-amber-700">Cell 5: Hold & Maintain</span>
                      <span className="text-xs text-slate-500">Average Internal + Neutral External</span>
                    </div>
                    <p className="text-xs text-amber-600 italic mb-2">"Stay stable, optimize"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Maintain current operations with incremental improvements</li>
                      <li>• Focus on stability and consistent cash flow</li>
                      <li>• Wait for clearer signals before major moves</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-amber-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-amber-700">Cell 7: Fix Before Growth</span>
                      <span className="text-xs text-slate-500">Weak Internal + Favorable External</span>
                    </div>
                    <p className="text-xs text-amber-600 italic mb-2">"Urgent internal improvement"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Prioritize urgent internal improvements</li>
                      <li>• Build capabilities before scaling</li>
                      <li>• Avoid overcommitting to growth you cannot execute</li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Harvest or Divest Zone */}
              <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                <h5 className="font-bold text-red-800 mb-3">Harvest or Divest Zone (Cells 6, 8, 9)</h5>
                <div className="space-y-3">
                  <div className="bg-white rounded p-3 border border-red-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-red-700">Cell 6: Harvest</span>
                      <span className="text-xs text-slate-500">Average Internal + Hostile External</span>
                    </div>
                    <p className="text-xs text-red-600 italic mb-2">"Reduce investment, monitor closely"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Minimize new investment</li>
                      <li>• Focus on cash extraction and cost reduction</li>
                      <li>• Prepare exit strategy</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-red-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-red-700">Cell 8: Fix or Exit</span>
                      <span className="text-xs text-slate-500">Weak Internal + Neutral External</span>
                    </div>
                    <p className="text-xs text-red-600 italic mb-2">"Consider restructuring"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Assess turnaround feasibility honestly</li>
                      <li>• If fixable, implement aggressive restructuring</li>
                      <li>• Do not drift—indecision is the worst outcome</li>
                    </ul>
                  </div>
                  <div className="bg-white rounded p-3 border border-red-100">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-semibold text-red-700">Cell 9: Divest or Exit</span>
                      <span className="text-xs text-slate-500">Weak Internal + Hostile External</span>
                    </div>
                    <p className="text-xs text-red-600 italic mb-2">"High risk, consider letting go"</p>
                    <ul className="text-xs text-slate-600 space-y-1">
                      <li>• Exit as soon as possible</li>
                      <li>• Minimize losses and protect stakeholders</li>
                      <li>• Do not invest further hoping for turnaround</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DosAndDonts
            dos={[
              'Accept the matrix result objectively - it reflects reality',
              'Use the position as guidance, not absolute prescription',
              'Consider the specific cell, not just the zone',
              'Update the analysis annually as conditions change',
            ]}
            donts={[
              'Manipulate scores to get a preferred matrix position',
              'Ignore an unfavorable result - it\'s diagnostic information',
              'Apply strategies blindly without context',
              'Treat the matrix as the only input to strategy',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="IE Matrix Template" format="Excel" />
              <DownloadButton label="IFE/EFE Scoring Worksheet" format="PDF" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Strategic Mindset */}
      <ComponentSection title="Strategic Mindset" icon="🧠">
        <div className="pt-4 space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Based on the IE Matrix position, the organization adopts a Strategic Mindset that shapes
              all subsequent strategic decisions. This mindset influences resource allocation, risk
              tolerance, and the types of initiatives that should be prioritized.
            </p>
          </div>

          <ExampleBox
            title="Grow & Build Mindset Example"
            context="Cell 1 or 2 position"
            type="good"
            content={
              <div>
                <p className="text-slate-700 mb-2">"We have strong capabilities and a favorable market. This is the time to invest boldly, expand aggressively, and capture market share. We should pursue opportunities that leverage our strengths before competitors catch up."</p>
                <p className="text-sm text-slate-500"><strong>Focus:</strong> Growth initiatives, market expansion, capability building, strategic acquisitions</p>
              </div>
            }
          />

          <ExampleBox
            title="Hold & Maintain Mindset Example"
            context="Cell 5 position"
            type="neutral"
            content={
              <div>
                <p className="text-slate-700 mb-2">"Our position is balanced. We need to protect our core business while selectively pursuing the most promising opportunities. Resource discipline is critical - we can't pursue everything."</p>
                <p className="text-sm text-slate-500"><strong>Focus:</strong> Selective investment, efficiency, defending market position, targeted improvement</p>
              </div>
            }
          />
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'All SWOT items have been scored using the 1-4 scale',
          'Scores have been validated by multiple stakeholders',
          'IFE score has been calculated correctly',
          'EFE score has been calculated correctly',
          'IE Matrix position has been determined',
          'Strategic mindset has been articulated',
          'Leadership team has confirmed the strategic posture',
          'Implications for resource allocation understood',
        ]}
        color="blue"
      />
    </KnowledgeLayout>
  )
}
