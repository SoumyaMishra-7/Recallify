import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, ArrowRight, BookOpen, CalendarDays, Check, ChevronDown, Command, Layers, LineChart, Menu, Play, Repeat2, X } from "lucide-react";
import logo from "../assets/dsa-logo.svg";
import "./LandingPage.css";

const grades = [
  { name: "Again", time: "10 min", message: "One more try soon.", color: "#e4a8b1" },
  { name: "Hard", time: "1 day", message: "A little more practice.", color: "#e7bb8e" },
  { name: "Good", time: "3 days", message: "Nice! Revisit in a few days.", color: "#bca6ed" },
  { name: "Easy", time: "7 days", message: "Give this memory some room.", color: "#a9d6b6" },
];
const examples = [
  { title: "Two Sum", label: "Arrays · Easy", prompt: "How would you find two values that add up to a target in one pass?", answer: "Store seen values in a hash map. Look up target − current value before inserting." },
  { title: "Binary Search", label: "Binary search · Easy", prompt: "What invariant must hold while you narrow the search interval?", answer: "The target, if present, always stays inside the current search interval." },
  { title: "Valid Parentheses", label: "Stacks · Easy", prompt: "Which data structure helps match each closing bracket to its opening bracket?", answer: "A stack. Push opening brackets and pop the matching opening bracket for every closing bracket." }
];
const features = [
  { name: "Problem bank", icon: Layers, title: "Make every solved problem count.", desc: "Keep your DSA practice in one place. Save problems, add your notes, organize by topic and difficulty, and mark them for review.", bullets: ["Topic and difficulty filters", "Personal notes and problem links", "Track solved and unsolved problems"] },
  { name: "Spaced review", icon: Repeat2, title: "Review it before you forget it.", desc: "A personalized FSRS-powered schedule brings problems back when they're due. Rate your recall and let the schedule adjust.", bullets: ["Adaptive spaced repetition", "Active recall and four recall ratings", "Due and upcoming review queues"] },
  { name: "Your progress", icon: LineChart, title: "See patterns in your practice.", desc: "Turn revision activity into a clearer picture of your strengths and weak topics, so your next session has a purpose.", bullets: ["Review and solved-problem metrics", "Confidence and retention signals", "Streaks and topic-level trends"] }
];

function ReviewPreview({ compact = false }) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [grade, setGrade] = useState(null);
  const reduced = useReducedMotion();
  const item = examples[index];
  function next() { setIndex((index + 1) % examples.length); setGrade(null); setRevealed(false); }
  return <div className={"rl-review" + (compact ? " rl-review-compact" : "")}>
    <div className="rl-preview-top"><span><span className="rl-live-dot"/> Interactive preview</span><span>{index + 1} / {examples.length}</span></div>
    <div className="rl-progress-track"><motion.div animate={{ width: ((index+1)/examples.length*100)+"%" }} transition={{duration:reduced?0:.35}}/></div>
    <AnimatePresence mode="wait">
      <motion.div className="rl-review-content" key={index} initial={reduced?false:{opacity:0,y:7}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}>
        <span className="rl-review-topic">{item.label}</span>
        <h3>{item.title}</h3>
        <p>{item.prompt}</p>
        <div className="rl-answer" aria-live="polite">{revealed ? item.answer : "Think through your approach before revealing the answer."}</div>
        {!revealed ? <button className="rl-reveal" onClick={()=>setRevealed(true)}>Reveal answer <ChevronDown size={15}/></button> : !grade ? <div className="rl-grades">{grades.map(g=><button style={{"--grade":g.color}} key={g.name} onClick={()=>setGrade(g)}>{g.name}<small>{g.time}</small></button>)}</div> : <div className="rl-grade-result"><Check size={17}/><span>{grade.message} <strong>Example: {grade.time}</strong></span><button onClick={next}>Next <ArrowRight size={14}/></button></div>}
      </motion.div>
    </AnimatePresence>
    <div className="rl-preview-footer">Sample intervals · your real schedule adapts to review history.</div>
  </div>;
}

function BankPreview() {
 const [filter,setFilter]=useState("All");
 const rows=[["Two Sum","Arrays","Easy","Solved"],["Binary Search","Search","Easy","Review"],["Valid Parentheses","Stacks","Easy","Solved"],["Longest Substring","Strings","Medium","Review"],["Merge Intervals","Arrays","Medium","Unsolved"]];
 return <div className="rl-mini"><div className="rl-mini-head"><div><span>EXAMPLE WORKSPACE</span><h3>Problem bank</h3></div><BookOpen size={24}/></div><div className="rl-filters">{["All","Easy","Medium"].map(v=><button aria-pressed={filter===v} key={v} onClick={()=>setFilter(v)}>{v}</button>)}</div><div className="rl-mini-rows">{rows.filter(r=>filter==="All"||r[2]===filter).map(r=><div className="rl-mini-row" key={r[0]}><div><strong>{r[0]}</strong><small>{r[1]} · {r[2]}</small></div><span className={"rl-status "+r[3].toLowerCase()}>{r[3]}</span></div>)}</div></div>;
}
function AnalyticsPreview() {
 const [period,setPeriod]=useState("Week");
 const values=period==="Week"?[35,58,44,69,55,83,73]:[25,40,35,66,45,71,90];
 return <div className="rl-mini"><div className="rl-mini-head"><div><span>EXAMPLE WORKSPACE</span><h3>Review activity</h3></div><LineChart size={24}/></div><div className="rl-filters">{["Week","Month"].map(v=><button aria-pressed={v===period} key={v} onClick={()=>setPeriod(v)}>{v}</button>)}</div><div className="rl-chart">{values.map((v,i)=><div key={i}><motion.span animate={{height:v+"%"}} transition={{type:"spring",stiffness:110,damping:18}}/><small>{period==="Week"?["M","T","W","T","F","S","S"][i]:i+1}</small></div>)}</div><div className="rl-mini-row"><div><strong>Focus next</strong><small>Example weak topic</small></div><span className="rl-status review">Dynamic programming</span></div></div>;
}

export default function LandingPage({ onNavigate }) {
 const [tab,setTab]=useState(1);
 const [menu,setMenu]=useState(false);
 const reduced=useReducedMotion();
 const feature=features[tab];
 const reveal=reduced?{}:{initial:{opacity:0,y:22},whileInView:{opacity:1,y:0},viewport:{once:true,amount:.2},transition:{duration:.6,ease:[.2,.8,.2,1]}};
 return <div className="rl-home">
  <header className="rl-nav"><a className="rl-brand" href="#top" aria-label="Recallify home"><img src={logo} alt=""/><span>recallify<span className="rl-brand-period">.</span></span></a><nav aria-label="Main navigation" className={menu?"rl-nav-links open":"rl-nav-links"}><a href="#how" onClick={()=>setMenu(false)}>How it works</a><a href="#features" onClick={()=>setMenu(false)}>Features</a></nav><div className="rl-nav-actions"><button className="rl-text-button" onClick={()=>onNavigate("sign-in")}>Sign in</button><button className="rl-button rl-nav-cta" onClick={()=>onNavigate("sign-up")}>Get started <ArrowUpRight size={16}/></button><button className="rl-menu" aria-label={menu?"Close menu":"Open menu"} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div></header>
  <main id="top">
    <section className="rl-hero">
      <div className="rl-hero-copy"><motion.div {...reveal}><div className="rl-overline"><span className="rl-line"/> BUILT FOR DSA PRACTICE</div><h1>Solve it once.<br/>Remember it<br/><em>for longer.</em></h1><p>Recallify turns your solved coding problems into a personal revision system. Spend less time deciding what to study and more time remembering what matters.</p><div className="rl-hero-actions"><button className="rl-button" onClick={()=>onNavigate("sign-up")}>Start revising <ArrowRight size={19}/></button><a href="#features" className="rl-secondary"><Play size={15} fill="currentColor"/> Explore the features</a></div></motion.div></div>
      <motion.div className="rl-hero-visual" {...reveal}><div className="rl-orbit one"/><div className="rl-orbit two"/><div className="rl-orbit three"/><span className="rl-orbit-dot"/><div className="rl-window"><div className="rl-window-bar"><div className="rl-window-dots"><i/><i/><i/></div><span>Recallify / Spaced review</span><Command size={15}/></div><ReviewPreview/></div><div className="rl-float rl-float-top"><CalendarDays size={19}/><div><strong>Adaptive schedule</strong><small>Review when it matters</small></div></div><div className="rl-float rl-float-bottom"><div className="rl-float-check"><Check size={18}/></div><div><strong>Build lasting recall</strong><small>One problem at a time</small></div></div></motion.div>
    </section>
    <motion.div className="rl-strip" {...reveal}><span><BookOpen size={18}/> Practice with purpose</span><span><Repeat2 size={18}/> Review at the right time</span><span><LineChart size={18}/> Understand your progress</span></motion.div>
    <motion.section id="how" className="rl-how rl-section" {...reveal}><div className="rl-section-intro"><div className="rl-overline"><span className="rl-line"/> HOW IT WORKS</div><h2>Build a habit.<br/><em>Not another spreadsheet.</em></h2></div><div className="rl-steps">{[{icon:BookOpen,title:"Solve",text:"Add a problem you've practiced, along with the pattern or approach you want to remember."},{icon:Repeat2,title:"Recall",text:"Open your due review queue, recall the solution without looking, then rate your confidence."},{icon:LineChart,title:"Improve",text:"Watch your progress and return to weaker topics as your schedule adapts."}].map((s)=><article key={s.title}><div className="rl-step-marker"><s.icon size={25}/></div><h3>{s.title}</h3><p>{s.text}</p></article>)}</div></motion.section>
    <section id="features" className="rl-section rl-feature-section"><motion.div className="rl-section-intro center" {...reveal}><div className="rl-overline"><span className="rl-line"/> INSIDE RECALLIFY</div><h2>Everything in its <em>right place.</em></h2><p>Explore the tools that make revision feel manageable.</p></motion.div><div className="rl-feature-tabs" role="group" aria-label="Feature previews">{features.map((f,i)=><button key={f.name} aria-pressed={i===tab} onClick={()=>setTab(i)}><f.icon size={19}/>{f.name}</button>)}</div><div className="rl-feature-panel"><AnimatePresence mode="wait"><motion.div className="rl-feature-copy" key={tab} initial={reduced?false:{opacity:0,x:-10}} animate={{opacity:1,x:0}} exit={{opacity:0}} transition={{duration:.2}}><div className="rl-feature-icon"><feature.icon size={27}/></div><h3>{feature.title}</h3><p>{feature.desc}</p><ul>{feature.bullets.map(b=><li key={b}><Check size={17}/>{b}</li>)}</ul><button className="rl-text-link" onClick={()=>onNavigate("sign-up")}>Try it in your workspace <ArrowUpRight size={17}/></button></motion.div></AnimatePresence><div className="rl-feature-demo"><AnimatePresence mode="wait"><motion.div key={tab} initial={reduced?false:{opacity:0,y:8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2}}>{tab===0?<BankPreview/>:tab===1?<ReviewPreview compact/>:<AnalyticsPreview/>}</motion.div></AnimatePresence></div></div></section>
    <motion.section className="rl-cta" {...reveal}><div className="rl-cta-inner"><div className="rl-overline"><span className="rl-line"/> YOUR NEXT STUDY SESSION</div><h2>Practice today.<br/><em>Remember tomorrow.</em></h2><p>Make your next revision session count.</p><button className="rl-button" onClick={()=>onNavigate("sign-up")}>Create your account <ArrowRight size={19}/></button></div></motion.section>
  </main>
  <footer className="rl-footer"><a className="rl-brand" href="#top"><img src={logo} alt=""/><span>recallify<span className="rl-brand-period">.</span></span></a><span>Built for the long game.</span><button onClick={()=>onNavigate("sign-in")}>Sign in <ArrowUpRight size={16}/></button></footer>
 </div>;
}

