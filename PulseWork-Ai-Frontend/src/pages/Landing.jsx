import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BrainCircuit,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronRight,
  Circle,
  Clock3,
  Layers3,
  Menu,
  Plus,
  Sparkles,
  UsersRound,
} from "lucide-react";
import Logo from "@/components/Logo";
import { btn, heading } from "@/theme";

const features = [
  {
    icon: BrainCircuit,
    number: "01",
    title: "Turn a brief into a plan",
    description: "Drop in a project outline or syllabus. AI gives you a thoughtful first draft, ready for your review.",
  },
  {
    icon: UsersRound,
    number: "02",
    title: "Make ownership obvious",
    description: "Assign work to the right people and keep every teammate moving in the same direction.",
  },
  {
    icon: CalendarDays,
    number: "03",
    title: "Stay ahead of the deadline",
    description: "See what is due, what is moving, and what needs attention before it becomes urgent.",
  },
];

const sampleTasks = [
  { title: "Finalize product direction", owner: "AM", date: "Today", tone: "mint", status: "In progress" },
  { title: "Review research findings", owner: "JL", date: "Tomorrow", tone: "peach", status: "In progress" },
  { title: "Share first prototype", owner: "SK", date: "Fri, 12 Jun", tone: "lavender", status: "To do" },
];

function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-ink text-mist">
      <header className="sticky top-0 z-30 border-b border-mist/10 bg-white/90 backdrop-blur-xl">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8" aria-label="Main navigation">
          <Logo />
          <div className="hidden items-center gap-8 text-sm font-medium text-mist/60 md:flex">
            <a href="#product" className="transition hover:text-mist">Product</a>
            <a href="#how-it-works" className="transition hover:text-mist">How it works</a>
            <a href="#about" className="transition hover:text-mist">Why PulseWork</a>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link to="/login" className="rounded-xl px-3 py-2 text-sm font-semibold text-mist/70 transition hover:bg-ink-soft hover:text-mist sm:px-4">Sign in</Link>
            <Link to="/register" className={`${btn.base} ${btn.primary} !rounded-xl !px-4 !py-2.5`}>
              <span className="hidden sm:inline">Start for free</span>
              <span className="sm:hidden">Get started</span>
              <ArrowRight size={15} />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="relative isolate">
          <div className="landing-grid pointer-events-none absolute inset-0 -z-10 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
          <div className="pointer-events-none absolute -right-36 top-24 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#dcebdd] blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-16 sm:px-8 sm:pb-28 sm:pt-24 lg:grid-cols-[0.91fr_1.09fr] lg:gap-10">
            <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white/85 px-3.5 py-2 text-xs font-semibold tracking-wide text-brand shadow-sm">
                <Sparkles size={14} />
                A calmer way to get work done
              </div>
              <h1 className={`max-w-xl text-5xl font-semibold leading-[1.04] text-mist sm:text-6xl lg:text-[4.35rem] ${heading}`}>
                Big plans.
                <br />
                <span className="text-brand">Clear next steps.</span>
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-mist/65 sm:text-lg sm:leading-8">
                Turn scattered ideas into a shared plan your team can actually follow. PulseWork keeps the priorities clear and the busywork quiet.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to="/register" className={`${btn.base} ${btn.primary} !rounded-xl !px-6 !py-3.5`}>
                  Build your workspace <ArrowRight size={17} />
                </Link>
                <a href="#product" className="inline-flex items-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-mist/70 transition hover:bg-white hover:text-mist">
                  Take a look <ArrowDownRight size={16} />
                </a>
              </div>
              <div className="mt-9 flex items-center gap-3 text-sm text-mist/55">
                <div className="flex -space-x-2" aria-hidden="true">
                  {["bg-[#d5e7d8]", "bg-[#f0dfd2]", "bg-[#dedcf1]"].map((color, index) => (
                    <span key={color} className={`grid h-8 w-8 place-items-center rounded-full border-2 border-ink text-[10px] font-bold text-mist ${color}`}>
                      {["A", "J", "S"][index]}
                    </span>
                  ))}
                </div>
                <span>Made for teams that do their best work together.</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.12 }}
              className="relative mx-auto w-full max-w-[670px]"
            >
              <div className="dashboard-preview overflow-hidden rounded-[1.4rem] border border-white bg-white">
                <div className="flex items-center justify-between border-b border-[#edf0eb] px-5 py-4 sm:px-7">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf3ec] text-brand"><Layers3 size={18} /></span>
                    <div>
                      <p className="text-sm font-semibold text-mist">Studio North</p>
                      <p className="text-[11px] text-mist/45">Product team · 4 members</p>
                    </div>
                  </div>
                  <button type="button" className="hidden items-center gap-2 rounded-lg border border-[#e9eee9] px-3 py-2 text-xs font-medium text-mist/65 sm:flex">
                    <Menu size={14} /> This week <ChevronRight size={13} />
                  </button>
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#e8d7c6] text-[10px] font-bold text-[#75543b]">AM</span>
                </div>

                <div className="grid sm:grid-cols-[1fr_180px]">
                  <div className="min-w-0 px-5 py-6 sm:px-7">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand/75">Monday, June 8</p>
                        <h2 className={`mt-2 text-2xl font-semibold tracking-[-0.04em] text-mist ${heading}`}>A good week starts here.</h2>
                        <p className="mt-1 text-xs text-mist/50">Your team has a clear path forward.</p>
                      </div>
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-white"><Plus size={18} /></span>
                    </div>

                    <div className="mt-6 grid grid-cols-3 gap-2.5">
                      {[
                        ["12", "Open tasks", "text-mist"],
                        ["08", "Completed", "text-brand"],
                        ["03", "Due this week", "text-[#bf7851]"],
                      ].map(([value, label, color]) => (
                        <div key={label} className="rounded-xl bg-[#f7f9f6] px-3 py-3.5">
                          <p className={`text-xl font-semibold ${color}`}>{value}</p>
                          <p className="mt-1 text-[10px] leading-4 text-mist/50">{label}</p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-6">
                      <div className="mb-3 flex items-center justify-between">
                        <p className="text-xs font-semibold text-mist">Your priorities</p>
                        <button type="button" className="text-[10px] font-medium text-brand">View all</button>
                      </div>
                      <ul className="space-y-2.5">
                        {sampleTasks.map((task, index) => (
                          <li key={task.title} className="flex items-center gap-3 rounded-xl border border-[#edf0eb] px-3 py-3">
                            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${index === 0 ? "bg-[#eaf3ec] text-brand" : "bg-[#f7f8f6] text-mist/30"}`}>
                              {index === 0 ? <CheckCheck size={15} /> : <Circle size={14} />}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[11px] font-semibold text-mist">{task.title}</p>
                              <p className="mt-0.5 text-[10px] text-mist/45">{task.status}</p>
                            </div>
                            <div className="hidden items-center gap-2 sm:flex">
                              <span className={`grid h-6 w-6 place-items-center rounded-full text-[9px] font-bold ${task.tone === "mint" ? "bg-[#dcecdf] text-brand" : task.tone === "peach" ? "bg-[#f5e5d7] text-[#9c674b]" : "bg-[#e6e2f2] text-[#6e6192]"}`}>{task.owner}</span>
                              <span className="min-w-[67px] text-right text-[10px] text-mist/45">{task.date}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <aside className="border-t border-[#edf0eb] bg-[#f8faf7] px-5 py-5 sm:border-l sm:border-t-0 sm:px-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-mist">Weekly focus</p>
                      <ArrowUpRight size={14} className="text-mist/35" />
                    </div>
                    <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[9px] text-mist/40">
                      {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
                        <div key={`${day}-${index}`} className="py-1">
                          <span>{day}</span>
                          <span className={`mx-auto mt-2 grid h-6 w-6 place-items-center rounded-full text-[10px] ${index === 1 ? "bg-brand font-semibold text-white" : index < 5 ? "text-mist/75" : ""}`}>{8 + index}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-6 rounded-xl border border-[#e8eee8] bg-white p-3.5">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#edf4ed] text-brand"><Clock3 size={14} /></span>
                      <p className="mt-3 text-[11px] font-semibold text-mist">You’re on track</p>
                      <p className="mt-1 text-[10px] leading-4 text-mist/50">Your team is ahead of its weekly goal.</p>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#e9eee9]">
                        <div className="h-full w-[72%] rounded-full bg-brand" />
                      </div>
                      <p className="mt-1.5 text-right text-[9px] font-medium text-brand">72% complete</p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#eef4ed] px-3 py-2.5 text-[10px] font-medium text-[#477153]">
                      <Sparkles size={13} /> Plan is ready to review
                    </div>
                  </aside>
                </div>
                <div className="flex items-center gap-2 border-t border-[#edf0eb] bg-white px-5 py-3 text-[10px] text-mist/45 sm:px-7">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Workspace preview
                  <span className="ml-auto">Thoughtfully organized, never overcomplicated.</span>
                </div>
              </div>
              <div className="absolute -bottom-5 -left-4 hidden items-center gap-2.5 rounded-xl border border-[#e9eee9] bg-white px-4 py-3 shadow-xl sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#eaf3ec] text-brand"><Check size={16} /></span>
                <div><p className="text-xs font-semibold text-mist">Small wins add up</p><p className="text-[10px] text-mist/45">Your team finished 8 tasks</p></div>
              </div>
            </motion.div>
          </div>
        </section>

        <section id="product" className="border-y border-[#e8ede7] bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Less juggling, more doing</p>
                <h2 className={`mt-4 max-w-md text-3xl font-semibold leading-tight text-mist sm:text-4xl ${heading}`}>
                  Everything your team needs. Nothing it doesn’t.
                </h2>
              </div>
              <p className="max-w-xl text-sm leading-7 text-mist/60 md:justify-self-end">
                From the first rough idea to the final handoff, keep your people, priorities, and progress in one thoughtful workspace.
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {features.map(({ icon: Icon, number, title, description }) => (
                <article key={number} className="group rounded-2xl border border-[#e8ede7] bg-[#fafcf9] p-6 transition hover:-translate-y-1 hover:border-brand/25 hover:bg-white hover:shadow-xl hover:shadow-[#254e3510] sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#eaf3ec] text-brand transition group-hover:bg-brand group-hover:text-white"><Icon size={20} /></span>
                    <span className="text-xs font-medium tracking-widest text-mist/30">{number}</span>
                  </div>
                  <h3 className={`mt-8 text-lg font-semibold text-mist ${heading}`}>{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-mist/60">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">A lighter workflow</p>
            <h2 className={`mt-4 max-w-lg text-3xl font-semibold leading-tight text-mist sm:text-4xl ${heading}`}>
              A little structure makes room for great work.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-mist/60">
              No complicated setup or endless status meetings. Give your project a home, make a plan, and get on with making it happen.
            </p>
            <Link to="/register" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand hover:gap-3">
              Make your first plan <ArrowRight size={16} />
            </Link>
          </div>
          <div className="space-y-3">
            {[
              ["Give the idea a home", "Start a shared workspace and bring your people in.", "01"],
              ["Shape a plan together", "Add tasks yourself or let AI help with a first draft.", "02"],
              ["Keep the momentum", "See progress, celebrate the wins, and adjust as you go.", "03"],
            ].map(([title, text, step]) => (
              <div key={step} className="flex gap-4 rounded-2xl border border-[#e7ece6] bg-white p-5 sm:gap-5 sm:p-6">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#eaf3ec] text-xs font-semibold text-brand">{step}</span>
                <div>
                  <h3 className="text-sm font-semibold text-mist">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-mist/55">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="about" className="px-5 pb-20 sm:px-8 sm:pb-24">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[1.7rem] bg-[#203f32] px-7 py-12 text-white sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute -right-20 -top-32 h-96 w-96 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-6 -top-20 h-72 w-72 rounded-full border border-white/10" />
            <div className="relative max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b8d5be]">Your next good week starts here</p>
              <h2 className={`mt-4 text-3xl font-semibold leading-tight sm:text-4xl ${heading}`}>Make space for the work you’re proud of.</h2>
              <p className="mt-4 max-w-lg text-sm leading-7 text-white/65">Create a free workspace and give your next big idea a clear place to grow.</p>
              <Link to="/register" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#203f32] transition hover:bg-[#eff5ed]">
                Get started, it’s free <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#e7ece6] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-7 text-sm text-mist/50 sm:px-8 md:flex-row md:items-center md:justify-between">
          <Logo />
          <p>Thoughtful work starts with a little clarity.</p>
          <div className="flex gap-5">
            <Link to="/login" className="transition hover:text-mist">Sign in</Link>
            <Link to="/register" className="transition hover:text-mist">Create account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
