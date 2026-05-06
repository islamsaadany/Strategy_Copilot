import {
  KnowledgeLayout,
  ComponentSection,
  DosAndDonts,
  ExampleBox,
  DownloadButton,
  ChecklistSection,
} from '@/components/knowledge/KnowledgeLayout'

const phaseInfo = {
  number: '01',
  title: 'Strategic Foundation',
  subtitle: 'Define Your Identity',
  description: 'The Strategic Foundation phase establishes the core identity elements that guide all strategic decisions. This is where you define who you are as an organization, why you exist beyond making profit, what winning looks like, how you measure success, and what principles guide your behavior. These elements become the north star for all subsequent strategic choices.',
  color: 'indigo',
  icon: '🏛️',
}

const sections = [
  { id: 'who-we-are', label: 'Who We Are', icon: '🏢' },
  { id: 'purpose', label: 'Purpose', icon: '💡' },
  { id: 'winning-aspiration', label: 'Winning Aspiration', icon: '🏆' },
  { id: 'north-star', label: 'North Star', icon: '⭐' },
  { id: 'core-values', label: 'Core Values', icon: '💎' },
]

export default function FoundationKnowledgePage() {
  return (
    <KnowledgeLayout phase={phaseInfo} sections={sections}>
      {/* Key Outputs */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 mb-8">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Key Outputs of This Phase</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {['Who We Are', 'Purpose', 'Winning Aspiration', 'North Star', 'Core Values'].map((output) => (
            <div key={output} className="text-center p-3 bg-indigo-50 rounded-lg">
              <span className="text-sm font-medium text-indigo-700">{output}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Components */}
      <h2 className="text-xl font-bold text-slate-900 mb-4">Components</h2>

      {/* Who We Are */}
      <ComponentSection id="who-we-are" title="Who We Are" icon="🏢">
        <div className="space-y-6">
          {/* Purpose & Logic */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              "Who We Are" defines the organization's identity statement - not what you do, but who you fundamentally are
              as a company. This includes your market position, your role in the competitive landscape, and what makes
              you distinct. It answers the question: "If someone asked what your company is, how would you describe it
              in a way that captures your essence?"
            </p>
          </div>

          {/* Important Note */}
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <div className="flex items-start gap-2">
              <span className="text-amber-500 text-lg">⚠️</span>
              <div>
                <h4 className="text-sm font-bold text-amber-800 mb-1">Important: Raw Statement, Not Marketing</h4>
                <p className="text-sm text-amber-700">
                  "Who We Are" is a <strong>raw, factual statement</strong> about your organization's current reality -
                  not a polished marketing message or aspirational branding. It should be honest, direct, and recognizable
                  to employees and stakeholders. Save the inspiring language for Purpose and Winning Aspiration.
                </p>
              </div>
            </div>
          </div>

          {/* The Framework - 7 Sub-Questions */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Seven Questions Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">A complete "Who We Are" statement should answer these seven questions:</p>
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">1.</span>
                  <span><strong>Company Type:</strong> What type of organization are you? (e.g., "technology company," "manufacturing firm," "professional services consultancy")</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">2.</span>
                  <span><strong>What We Provide:</strong> What products, services, or solutions do you offer? What value do you deliver?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">3.</span>
                  <span><strong>Target Segment:</strong> Who are your customers? What industries, demographics, or market segments do you serve?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">4.</span>
                  <span><strong>Geographic Location:</strong> Where do you operate? Local, regional, national, or international? Which specific markets?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">5.</span>
                  <span><strong>How We Get Clients:</strong> What are your primary channels? Direct sales, partnerships, digital, referrals, retail?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">6.</span>
                  <span><strong>How We Operate:</strong> How do you internally deliver value? What's your operational model or approach?</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">7.</span>
                  <span><strong>Competitive Proposition:</strong> What makes you different from competitors? What's your unique edge?</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Examples */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Examples</h4>
            <ExampleBox
              title="Strong Example"
              context="Fictional: AlphaTech Solutions - B2B Software Company"
              type="good"
              content={
                <p>
                  "We are a mid-market enterprise software company specializing in supply chain optimization for
                  manufacturing companies in North America. With 15 years of domain expertise and 200+ implementations,
                  we bridge the gap between complex global supply chains and practical, user-friendly technology that
                  operations teams actually adopt."
                </p>
              }
            />
            <ExampleBox
              title="Weak Example"
              context="Too generic, could apply to anyone"
              type="bad"
              content={
                <p>
                  "We are a company that provides solutions to help businesses succeed. We focus on customer satisfaction
                  and delivering quality products and services."
                </p>
              }
            />
          </div>

          {/* Dos and Don'ts */}
          <DosAndDonts
            dos={[
              'Be specific about your market position and competitive space',
              'Include what makes you genuinely different',
              'Ground it in reality - this should be recognizable to employees',
              'Keep it concise - aim for 2-3 sentences maximum',
            ]}
            donts={[
              'Use generic corporate speak that could apply to any company',
              'Confuse "Who We Are" with "What We Do" (activities vs. identity)',
              'Make aspirational claims that don\'t reflect current reality',
              'Include buzzwords without substance ("innovative," "world-class")',
            ]}
          />

          {/* Common Pitfalls */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Common Pitfalls</h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Identity Crisis:</strong> Trying to be everything to everyone results in a bland statement that inspires no one.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Aspiration Confusion:</strong> Describing who you want to be instead of who you actually are today.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-amber-500">⚠️</span>
                <span><strong>Activity Focus:</strong> Listing what you do rather than capturing your essential identity.</span>
              </li>
            </ul>
          </div>

          {/* Templates */}
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Who We Are Worksheet" format="PDF" />
              <DownloadButton label="Identity Statement Template" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Purpose */}
      <ComponentSection id="purpose" title="Purpose" icon="💡">
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Purpose answers the fundamental question: "Why does this organization exist beyond making money?"
              It captures the deeper motivation that drives the company - the impact you want to have on customers,
              employees, communities, or the world. A strong purpose creates emotional connection and provides
              meaning to work.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Purpose should address:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">•</span>
                  <span><strong>The "Why":</strong> The fundamental reason for existence beyond profit</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">•</span>
                  <span><strong>Impact Focus:</strong> Who benefits and how their lives/work improve</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">•</span>
                  <span><strong>Emotional Resonance:</strong> Should inspire and motivate stakeholders</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">•</span>
                  <span><strong>Timelessness:</strong> Should remain relevant regardless of products or markets</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Strong Example"
            context="Fictional: MediCare Plus - Healthcare Technology Company"
            type="good"
            content={
              <p>
                "We exist to give healthcare professionals back their time so they can focus on what matters most -
                their patients. By eliminating administrative burden through intelligent automation, we help doctors
                and nurses rediscover the joy in medicine."
              </p>
            }
          />

          <ExampleBox
            title="Weak Example"
            context="Too focused on activities, not impact"
            type="bad"
            content={
              <p>
                "Our purpose is to develop and sell healthcare software solutions that improve operational efficiency
                for medical practices and hospitals."
              </p>
            }
          />

          <DosAndDonts
            dos={[
              'Focus on impact and benefit to others, not just business outcomes',
              'Make it emotionally resonant and inspiring',
              'Ensure it\'s authentic to your organization\'s history and culture',
              'Keep it simple enough to remember and repeat',
            ]}
            donts={[
              'Make it about shareholder value or financial returns',
              'Use corporate jargon that lacks emotional weight',
              'Copy another company\'s purpose statement',
              'Make it so broad it could apply to any organization',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Purpose Discovery Workshop" format="PDF" />
              <DownloadButton label="Purpose Statement Framework" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Winning Aspiration */}
      <ComponentSection id="winning-aspiration" title="Winning Aspiration" icon="🏆">
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Winning Aspiration defines what "winning" looks like for your organization over a 2-3 year horizon.
              It's your vision of victory - a clear, compelling picture of the future state you're working toward.
              Unlike purpose (which is timeless), Winning Aspiration is time-bound and achievement-oriented.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">A strong Winning Aspiration includes:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">1.</span>
                  <span><strong>Time Horizon:</strong> Typically 2-3 years - far enough to be ambitious, close enough to be actionable</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">2.</span>
                  <span><strong>Clear Success Criteria:</strong> You should be able to know when you've achieved it</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">3.</span>
                  <span><strong>Stretch Element:</strong> Ambitious enough to require significant effort and change</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">4.</span>
                  <span><strong>Market Position:</strong> Where you want to stand relative to competition</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Strong Example"
            context="Fictional: GreenLogistics - Sustainable Supply Chain Company"
            type="good"
            content={
              <p>
                "By 2028, we will be the #1 choice for Fortune 500 companies seeking to decarbonize their supply chains,
                with 100+ enterprise clients, proven carbon reduction of 40%+ per client, and recognized as the industry
                thought leader in sustainable logistics."
              </p>
            }
          />

          <ExampleBox
            title="Weak Example"
            context="Too vague, no clear success criteria"
            type="bad"
            content={
              <p>
                "We aspire to be a leading company in our industry, known for excellence and customer satisfaction,
                while growing profitably year over year."
              </p>
            }
          />

          <DosAndDonts
            dos={[
              'Be specific about what success looks like',
              'Include measurable elements where possible',
              'Make it ambitious but achievable',
              'Ensure alignment with your purpose and identity',
            ]}
            donts={[
              'Use vague terms like "leading" or "best" without definition',
              'Set it so far in the future it feels irrelevant',
              'Make it purely financial (revenue/profit targets)',
              'Copy competitors\' vision statements',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Vision Development Guide" format="PDF" />
              <DownloadButton label="Winning Aspiration Canvas" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* North Star */}
      <ComponentSection id="north-star" title="North Star" icon="⭐">
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              North Star metrics are the 3-5 key performance indicators that tell you whether you're on track to
              achieve your Winning Aspiration. They should cover different dimensions of success - typically financial
              performance, customer outcomes, operational excellence, and people/culture metrics.
            </p>
          </div>

          {/* Required Format */}
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
            <h4 className="text-sm font-bold text-indigo-800 mb-2">Required Format</h4>
            <p className="text-sm text-indigo-700 mb-3">
              North Star metrics must be written as <strong>bullet points</strong>, each starting with a dash. Each bullet should contain a specific, measurable metric.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded p-3">
                <p className="text-xs font-bold text-emerald-600 uppercase mb-2">✓ Correct Format</p>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>- 100 retail outlets in operation</li>
                  <li>- $50M annual recurring revenue</li>
                  <li>- 90% customer retention rate</li>
                  <li>- Employee NPS score above 50</li>
                </ul>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs font-bold text-red-600 uppercase mb-2">✗ Incorrect Format</p>
                <div className="text-sm text-slate-600">
                  <p>Our North Star is to achieve significant growth across all our retail operations while maintaining high customer satisfaction and employee engagement...</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Balanced North Star metrics typically include:</p>
              <div className="grid grid-cols-2 gap-4 mt-3">
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-xs font-bold text-blue-600 uppercase">Financial</span>
                  <p className="text-sm text-slate-600 mt-1">Revenue, profit, growth rate, market share</p>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-xs font-bold text-emerald-600 uppercase">Customer</span>
                  <p className="text-sm text-slate-600 mt-1">NPS, retention, satisfaction, acquisition cost</p>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-xs font-bold text-purple-600 uppercase">Operational</span>
                  <p className="text-sm text-slate-600 mt-1">Efficiency, quality, cycle time, innovation rate</p>
                </div>
                <div className="bg-white p-3 rounded-lg border border-slate-200">
                  <span className="text-xs font-bold text-amber-600 uppercase">People</span>
                  <p className="text-sm text-slate-600 mt-1">Engagement, retention, capability development</p>
                </div>
              </div>
            </div>
          </div>

          <ExampleBox
            title="Strong Example"
            context="Fictional: TechStart - SaaS Platform Company"
            type="good"
            content={
              <ul className="space-y-1">
                <li>• <strong>ARR Growth:</strong> Reach $50M ARR by 2027 (from $15M today)</li>
                <li>• <strong>Net Revenue Retention:</strong> Maintain 120%+ NRR</li>
                <li>• <strong>Customer Success:</strong> 90%+ customers achieving documented ROI within 6 months</li>
                <li>• <strong>Team Health:</strong> Employee engagement score above 80</li>
              </ul>
            }
          />

          <DosAndDonts
            dos={[
              'Balance across multiple dimensions (financial, customer, operational, people)',
              'Make each metric specific and measurable',
              'Limit to 3-5 metrics - if everything is a priority, nothing is',
              'Ensure metrics are leading indicators, not just lagging',
            ]}
            donts={[
              'Focus only on financial metrics',
              'Include metrics you can\'t actually measure',
              'Have so many metrics that focus is lost',
              'Choose metrics that conflict with each other',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="North Star Metrics Framework" format="PDF" />
              <DownloadButton label="KPI Selection Worksheet" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Core Values */}
      <ComponentSection id="core-values" title="Core Values" icon="💎">
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Purpose & Logic</h4>
            <p className="text-slate-600">
              Core Values are the fundamental beliefs and principles that guide behavior across the organization.
              Unlike generic corporate values, effective core values are distinctive, actionable, and have real
              teeth - they influence hiring, firing, promotion, and daily decision-making.
            </p>
          </div>

          {/* Required Format */}
          <div className="bg-indigo-50 rounded-lg p-4 border border-indigo-200">
            <h4 className="text-sm font-bold text-indigo-800 mb-2">Required Format</h4>
            <p className="text-sm text-indigo-700 mb-3">
              Core Values must follow this specific structure: <strong>"Value X: Name"</strong> followed by behavior bullets.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded p-3">
                <p className="text-xs font-bold text-emerald-600 uppercase mb-2">✓ Correct Format</p>
                <div className="text-sm text-slate-600 space-y-2">
                  <div>
                    <p className="font-bold">Value 1: Radical Transparency</p>
                    <ul className="ml-4 space-y-0.5">
                      <li>- Share information openly by default</li>
                      <li>- Give direct feedback quickly</li>
                      <li>- Admit mistakes publicly</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-bold">Value 2: Customer Obsession</p>
                    <ul className="ml-4 space-y-0.5">
                      <li>- Start every decision with customer impact</li>
                      <li>- Respond to issues within 4 hours</li>
                    </ul>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded p-3">
                <p className="text-xs font-bold text-red-600 uppercase mb-2">✗ Incorrect Format</p>
                <div className="text-sm text-slate-600">
                  <p><strong>Integrity</strong> - We believe in doing the right thing.</p>
                  <p className="mt-2"><strong>Excellence</strong> - We strive for excellence in all we do.</p>
                  <p className="mt-2 text-xs text-red-500">(Missing "Value X:" prefix, no specific behaviors)</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">The Framework</h4>
            <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
              <p className="text-sm text-slate-600 mb-3">Each core value should have:</p>
              <ul className="space-y-2 text-sm text-slate-700">
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">1.</span>
                  <span><strong>Clear Name:</strong> A memorable label for the value</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">2.</span>
                  <span><strong>Definition:</strong> What this value means in your context</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">3.</span>
                  <span><strong>Observable Behaviors:</strong> 3-5 specific behaviors that demonstrate this value</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-indigo-500 font-bold">4.</span>
                  <span><strong>Counter-Behaviors:</strong> What violating this value looks like</span>
                </li>
              </ul>
            </div>
          </div>

          <ExampleBox
            title="Strong Example"
            context="Fictional: DataFirst Analytics"
            type="good"
            content={
              <div>
                <p className="font-bold text-slate-800 mb-2">Value: Radical Transparency</p>
                <p className="text-slate-600 mb-2">We believe the best decisions come from shared information, even when it's uncomfortable.</p>
                <p className="text-sm text-slate-500 mb-1">Observable behaviors:</p>
                <ul className="text-sm text-slate-600 space-y-1">
                  <li>• Share bad news quickly and completely - no sugar-coating</li>
                  <li>• Make data and decisions visible to all team members by default</li>
                  <li>• Give direct, specific feedback within 24 hours</li>
                  <li>• Admit mistakes publicly and share learnings</li>
                </ul>
              </div>
            }
          />

          <ExampleBox
            title="Weak Example"
            context="Generic, no observable behaviors"
            type="bad"
            content={
              <div>
                <p className="font-bold text-slate-800 mb-2">Value: Integrity</p>
                <p className="text-slate-600">We act with integrity in everything we do.</p>
              </div>
            }
          />

          <DosAndDonts
            dos={[
              'Limit to 3-5 values - more than that dilutes focus',
              'Make values distinctive to your organization',
              'Define specific, observable behaviors for each value',
              'Use values in hiring, performance reviews, and promotions',
            ]}
            donts={[
              'Use generic values that any company would claim (integrity, excellence, teamwork)',
              'Have values that don\'t influence actual decisions',
              'Create values by committee that please everyone but inspire no one',
              'Let values become wall decorations that no one references',
            ]}
          />

          <div>
            <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wide mb-2">Templates</h4>
            <div className="flex flex-wrap gap-3">
              <DownloadButton label="Values Discovery Workshop" format="PDF" />
              <DownloadButton label="Values Behavior Matrix" format="Excel" />
            </div>
          </div>
        </div>
      </ComponentSection>

      {/* Phase Checklist */}
      <ChecklistSection
        items={[
          'Who We Are statement clearly defines identity, market position, and competitive distinction',
          'Purpose articulates why the organization exists beyond profit',
          'Winning Aspiration sets a clear, time-bound vision of success',
          'North Star includes 3-5 balanced metrics across different dimensions',
          'Core Values have specific, observable behaviors defined',
          'All elements are aligned and reinforce each other',
          'Leadership team has reviewed and validated all elements',
        ]}
        color="indigo"
      />
    </KnowledgeLayout>
  )
}
