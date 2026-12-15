import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  CheckCircle2,
  Database,
  Flame,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ChatWidget } from '../components/ChatWidget'
import { PropertyCard } from '../components/PropertyCard'
import { api } from '../services/api'
import type { Property } from '../types'

export function LandingPage() {
  const [properties, setProperties] = useState<Property[]>([])
  const [loadingProps, setLoadingProps] = useState(true)

  useEffect(() => {
    api
      .listProperties({ availability_status: 'available' })
      .then((res) => setProperties(res.items.slice(0, 3)))
      .catch(() => setProperties([]))
      .finally(() => setLoadingProps(false))
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-emerald-400">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-navy-900">EstateBot</span>
              <span className="ml-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-xs font-bold text-emerald-700">
                AI
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="hover:text-navy-900">
              Capabilities
            </a>
            <a href="#listings" className="hover:text-navy-900">
              Featured Listings
            </a>
            <a href="#scoring" className="hover:text-navy-900">
              Lead Qualification
            </a>
            <Link to="/chat" className="hover:text-navy-900">
              Live AI Chat
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/chat"
              className="hidden rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
            >
              Try AI Assistant
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-navy-800"
            >
              Agency Dashboard
              <ArrowRight className="h-4 w-4 text-emerald-400" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-navy-900 py-20 text-white sm:py-24">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(16,185,129,0.18),_transparent_55%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" />
                Groq LLM + pgvector RAG + Rule-Based Lead Qualification
              </div>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Turn Property Visitors into{' '}
                <span className="text-emerald-400">Qualified Real Estate Leads</span>
              </h1>
              <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-300">
                EstateBot AI connects directly to your live property inventory and agency PDF/TXT
                documents to answer buyer questions accurately, recommend matching listings, and
                score enquiries as Hot, Warm, or Cold.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/chat"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-emerald-500/25 hover:bg-emerald-600"
                >
                  <MessageSquare className="h-4 w-4" />
                  Launch AI Property Chat
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-navy-800 px-6 py-3.5 text-sm font-semibold text-white hover:bg-navy-700"
                >
                  Open Admin Console
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-3 gap-6 border-t border-slate-800 pt-8">
                <div>
                  <div className="text-2xl font-bold text-white">100% Grounded</div>
                  <div className="mt-1 text-xs text-slate-400">
                    Database prices & real RAG citations
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-emerald-400">pgvector</div>
                  <div className="mt-1 text-xs text-slate-400">
                    Local SentenceTransformer embeddings
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-white">Embeddable</div>
                  <div className="mt-1 text-xs text-slate-400">
                    Floating widget ready for any site
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/80 bg-navy-800/80 p-6 shadow-2xl backdrop-blur">
                <div className="flex items-center justify-between border-b border-slate-700 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">Live Workflow Preview</div>
                      <div className="text-xs text-slate-400">Real PostgreSQL + RAG Pipeline</div>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    Ready
                  </span>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  <div className="ml-8 rounded-2xl rounded-br-sm bg-emerald-600 p-3 text-white">
                    Do you have any 3-bedroom residences in Miami under $750k, and what are closing
                    costs?
                  </div>
                  <div className="mr-4 rounded-2xl rounded-bl-sm border border-slate-700 bg-navy-900 p-3.5 text-slate-200 space-y-2">
                    <p>
                      Yes! <strong className="text-white">[DEMO] Coral Gables Garden Residence</strong>{' '}
                      is available at <strong className="text-emerald-400">$680,000</strong> (3 beds,
                      2 baths, 1,680 sqft).
                    </p>
                    <p className="text-slate-300">
                      Per our Financing FAQ, buyer closing costs typically range between{' '}
                      <strong className="text-white">2% and 4%</strong> of the purchase price.
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-emerald-300">
                        Source: Mortgage Financing FAQ
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] text-sky-300">
                        DB Property Match
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Built for Modern Real Estate Agencies
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600">
            Every feature operates on real database records, vector search, and transparent
            qualification rules.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Database,
              title: 'Live Property Retrieval',
              desc: 'Recommendations pull directly from PostgreSQL listings with exact prices, bedrooms, and availability.',
            },
            {
              icon: BookOpen,
              title: 'pgvector RAG Knowledge Base',
              desc: 'Upload PDF & TXT agency guides, chunk text, embed locally with Sentence Transformers, and cite sources.',
            },
            {
              icon: Flame,
              title: 'Rule-Based Lead Scoring',
              desc: 'Transparent 0–100 scoring across contact info, requirements, budget, and intent signals (Hot / Warm / Cold).',
            },
            {
              icon: ShieldCheck,
              title: 'JWT Admin Console',
              desc: 'Manage properties, leads, knowledge documents, conversation logs, and website embed snippets securely.',
            },
          ].map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            )
          })}
        </div>
      </section>

      {/* Featured Demo Listings */}
      <section id="listings" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Live Database Showcase
              </span>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                Featured Demo Properties
              </h2>
            </div>
            <Link
              to="/chat"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Ask AI about all listings
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loadingProps ? (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-80 animate-pulse rounded-2xl bg-slate-100" />
              ))}
            </div>
          ) : properties.length > 0 ? (
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {properties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          ) : (
            <p className="mt-6 text-sm text-slate-500">
              Start the backend server and run the database seed script to display featured demo
              properties.
            </p>
          )}
        </div>
      </section>

      {/* Transparent Lead Scoring */}
      <section id="scoring" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-navy-900 p-8 text-white sm:p-12">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Transparent Lead Qualification
              </span>
              <h2 className="mt-2 text-3xl font-bold">
                Auditable Hot, Warm & Cold Lead Scoring
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Instead of an opaque black box, EstateBot AI evaluates each captured enquiry using
                explicit, auditable rules totaling 100 points so sales agents see exactly why a
                lead is prioritized.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-slate-200">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Contactability (Email + Phone): up to 25 points
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Requirement Clarity (Location, Type, Bedrooms, Notes): up to 35 points
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Budget Readiness & Intent Signals: up to 40 points
                </li>
              </ul>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5">
                <div className="text-xs font-bold text-rose-300">HOT (70–100)</div>
                <p className="mt-2 text-xs text-slate-300">
                  High purchase intent, clear criteria, and realistic budget ready for viewing.
                </p>
              </div>
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5">
                <div className="text-xs font-bold text-amber-300">WARM (40–69)</div>
                <p className="mt-2 text-xs text-slate-300">
                  Interested prospect actively comparing options or missing partial details.
                </p>
              </div>
              <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-5">
                <div className="text-xs font-bold text-sky-300">COLD (0–39)</div>
                <p className="mt-2 text-xs text-slate-300">
                  Early market research requiring automated nurturing before agent follow-up.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        EstateBot AI — Commercial Real Estate AI Assistant & Lead Qualification Platform
      </footer>

      {/* Live Floating Website Widget */}
      <ChatWidget />
    </div>
  )
}
