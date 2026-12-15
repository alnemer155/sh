'use client';

import { FormEvent, useEffect, useState } from 'react';
import { shapeVerse } from './poem';

type Poem = { title: string; verses: string[] };
const moods = ['غزلي', 'فصيح', 'عامي', 'أدبي', 'شوق', 'أمل'];
const waiting = [
  'دقايق يا شاعرنا… نرتّب لك الكلام اللي يشبهك',
  'خلّ القصيدة تاخذ نفسَها… الحلو ما يستعجل',
  'نفتّش بين الحروف عن كلمةٍ تليق بشعورك',
  'كل بيتٍ جميل يبدأ بانتظارٍ صغير',
  'اقتربنا… بقي أن نصغي لما بين السطور',
  'نعتذر عن التأخير يا صديق الحرف، قصيدتك تستحق العناية',
  'لحظة من فضلك… ننسج لك من المعنى قصيدة',
];

export default function Home() {
  const [prompt, setPrompt] = useState('');
  const [mood, setMood] = useState('غزلي');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(waiting[0]);
  const [poem, setPoem] = useState<Poem | null>(null);
  const [redirect, setRedirect] = useState('');
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading) return;
    const timer = window.setInterval(() => setMessage(waiting[Math.floor(Math.random() * waiting.length)]), 3900);
    return () => window.clearInterval(timer);
  }, [loading]);

  async function writePoem(event: FormEvent) {
    event.preventDefault();
    if (!prompt.trim() || loading) return;
    setPoem(null); setRedirect(''); setError(''); setLoading(true); setShared(false);
    try {
      const response = await fetch('/api/poem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt, mood }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'تعذّر إكمال القصيدة. حاول مرة أخرى.');
      if (data.kind === 'redirect' && typeof data.message === 'string') setRedirect(data.message);
      else setPoem(data.poem);
    } catch (e) { setError(e instanceof Error ? e.message : 'حدث خطأ غير متوقع.'); }
    finally { setLoading(false); }
  }

  const poemText = poem ? `${poem.title}\n\n${poem.verses.join('\n')}` : '';

  async function copyPoem() {
    if (!poem) return;
    await navigator.clipboard.writeText(poemText); setCopied(true); window.setTimeout(() => setCopied(false), 1800);
  }

  async function downloadPoem() {
    if (!poem) return;
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1350;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const bg = ctx.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#f8f4ed'); bg.addColorStop(1, '#eee6d9');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1080, 1350);
    ctx.strokeStyle = '#d7cbbb'; ctx.lineWidth = 2; ctx.strokeRect(56, 56, 968, 1238);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.fillStyle = '#967958'; ctx.font = '28px Qomra, serif'; ctx.fillText('شِعري', 540, 154);
    ctx.fillStyle = '#302a27'; ctx.font = '54px Qomra, serif'; ctx.fillText(poem.title, 540, 260);
    ctx.fillStyle = '#b9a58e'; ctx.fillRect(505, 302, 70, 2);
    ctx.fillStyle = '#554940'; ctx.font = '38px Qomra, serif';
    const lineStep = Math.min(82, 780 / Math.max(poem.verses.length, 1));
    poem.verses.forEach((line, i) => ctx.fillText(shapeVerse(line, i), 540, 395 + i * lineStep, 900));
    ctx.fillStyle = '#a08f7b'; ctx.font = '22px Qomra, serif'; ctx.fillText('كُتبت على مقاس شعورك', 540, 1220);
    const link = document.createElement('a'); link.download = 'شعري.png'; link.href = canvas.toDataURL('image/png'); link.click();
  }

  async function publishPoem() {
    if (!poem) return;
    try {
      const response = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ poem }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error);
      await navigator.clipboard.writeText(`${location.origin}/s/${data.id}`); setShared(true); window.setTimeout(() => setShared(false), 2800);
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذّر نشر القصيدة.'); }
  }

  return <main className="page-shell">
    <div className="ambient ambient-one" /><div className="ambient ambient-two" />
    <header className="brand"><span className="brand-mark">ش</span><span>شِعري</span></header>
    <section className={`stage ${poem || redirect || loading ? 'stage-result' : ''}`}>
      {!poem && !redirect && !loading && <>
        <div className="intro"><span className="eyebrow"><i /> مساحةٌ للكلمات</span><h1>وش ودّك <em>نكتب لك؟</em></h1><p>قل لنا ما في خاطرك، ونصوغه لك قصيدة.</p></div>
        <form className="composer" onSubmit={writePoem}>
          <textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={500} placeholder="اكتب شعورك، حكايتك، أو حتى كلمة…" rows={3} aria-label="اكتب ما تريد أن تكون عنه القصيدة" />
          <div className="composer-bottom"><div className="moods" aria-label="نوع القصيدة">{moods.map(item => <button type="button" onClick={() => setMood(item)} className={mood === item ? 'mood active' : 'mood'} key={item}>{item}</button>)}</div><div className="send-wrap"><span className="char-count">{prompt.length}/500</span><button className="send-button" type="submit" disabled={!prompt.trim()} aria-label="اكتب القصيدة"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7" /></svg></button></div></div>
        </form>
        {error && <p className="error-note">{error}</p>}
        <p className="hint">قصيدةٌ صغيرة، قد تقول أشياء كثيرة.</p>
      </>}
      {loading && <div className="waiting" role="status"><div className="ink-loader"><span /><span /><span /></div><p key={message}>{message}</p><small>نكتبها لك بعناية</small></div>}
      {redirect && <article className="poem-card redirect-card"><div className="poem-ornament">✳</div><span className="poem-kicker">مساحةٌ للشعر</span><p className="redirect-message">{redirect}</p><button className="again" onClick={() => { setRedirect(''); setPrompt(''); }}>جرّب فكرةً شعرية <span>↶</span></button></article>}
      {poem && <article className="poem-card"><div className="poem-ornament">✳</div><span className="poem-kicker">{mood} · كُتبت لك</span><h2>{poem.title}</h2><div className="poem-lines">{poem.verses.map((line, i) => <p key={i}>{shapeVerse(line, i)}</p>)}</div><div className="poem-actions"><button onClick={downloadPoem} aria-label="تحميل القصيدة كصورة" title="تحميل صورة"><svg viewBox="0 0 24 24"><path d="M12 3v12m-5-5 5 5 5-5M5 17v3h14v-3" /></svg><span>صورة</span></button><button onClick={copyPoem} aria-label="نسخ القصيدة" title="نسخ"><svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg><span>{copied ? 'نُسخت' : 'نسخ'}</span></button><button onClick={publishPoem} aria-label="نشر القصيدة لمدة 30 دقيقة" title="نشر"><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.4" /></svg><span>{shared ? 'نُسخ الرابط · 30 د' : 'نشر'}</span></button></div>{error && <p className="error-note">{error}</p>}<button className="again" onClick={() => { setPoem(null); setPrompt(''); setError(''); }}>اكتب قصيدة أخرى <span>↶</span></button></article>}
    </section>
    <footer className="footer"><span>حروفٌ من القلب، إليك.</span><span className="footer-flower">✳</span></footer>
  </main>;
}
