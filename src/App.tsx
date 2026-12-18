import { FormEvent, useEffect, useState } from 'react';
import { shapeVerse } from '../app/poem';

type Poem = { title: string; verses: string[] };
type PoemResponse = { kind: 'poem'; poem: Poem } | { kind: 'redirect'; message: string } | { error: string };
const waiting = ['نُنصت لما بين سطورك…', 'نبحث عن كلماتٍ تشبه شعورك', 'نرتّب الحروف على مهل…', 'اقتربت قصيدتك'];

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [poem, setPoem] = useState<Poem | null>(null);
  const [redirect, setRedirect] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(waiting[0]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => { if (!loading) return; const timer = window.setInterval(() => setMessage(waiting[Math.floor(Math.random() * waiting.length)]), 3000); return () => clearInterval(timer); }, [loading]);
  useEffect(() => {
    const match = location.pathname.match(/^\/s\/([a-z0-9]+)$/i);
    if (!match) return;
    fetch(`/api/share/${match[1]}`).then(r => r.ok ? r.json() as Promise<{ poem: Poem }> : Promise.reject()).then(d => setPoem(d.poem)).catch(() => setError('انتهت صلاحية هذه القصيدة أو لم تعد موجودة.'));
  }, []);

  async function writePoem(e: FormEvent) {
    e.preventDefault(); if (!prompt.trim() || loading) return;
    setPoem(null); setRedirect(''); setError(''); setLoading(true); setShared(false);
    try {
      const r = await fetch('/api/poem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const data = await r.json() as PoemResponse; if (!r.ok) throw new Error('error' in data ? data.error : 'تعذّرت كتابة القصيدة.');
      if ('error' in data) throw new Error(data.error);
      if (data.kind === 'redirect') setRedirect(data.message); else setPoem(data.poem);
    } catch (e) { setError(e instanceof Error ? e.message : 'تعذّر الاتصال.'); } finally { setLoading(false); }
  }
  const poemText = poem ? `${poem.title}\n\n${poem.verses.join('\n')}` : '';
  async function copy() { if (!poem) return; await navigator.clipboard.writeText(poemText); setCopied(true); setTimeout(() => setCopied(false), 1800); }
  async function publish() {
    if (!poem) return;
    try { const r = await fetch('/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ poem }) }); const d = await r.json() as { id?: string; error?: string }; if (!r.ok || !d.id) throw new Error(d.error || 'تعذّر نشر القصيدة.'); await navigator.clipboard.writeText(`${location.origin}/s/${d.id}`); setShared(true); }
    catch (e) { setError(e instanceof Error ? e.message : 'تعذّر نشر القصيدة.'); }
  }
  function download() {
    if (!poem) return; const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); if (!x) return;
    const bg = x.createLinearGradient(0, 0, 1080, 1350); bg.addColorStop(0, '#f8f4ed'); bg.addColorStop(1, '#eee6d9'); x.fillStyle = bg; x.fillRect(0, 0, 1080, 1350); x.strokeStyle = '#d7cbbb'; x.lineWidth = 2; x.strokeRect(56, 56, 968, 1238);
    x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#967958'; x.font = '28px Qomra'; x.fillText('شعري', 540, 154); x.fillStyle = '#302a27'; x.font = '54px Qomra'; x.fillText(poem.title, 540, 260); x.fillStyle = '#554940'; const step = Math.min(82, 780 / poem.verses.length); x.font = `${poem.verses.length > 14 ? 28 : 36}px Qomra`; poem.verses.forEach((v, i) => x.fillText(shapeVerse(v, i), 540, 395 + i * step, 900)); x.fillStyle = '#a08f7b'; x.font = '22px Qomra'; x.fillText('كُتبت على مقاس شعورك', 540, 1220);
    const a = document.createElement('a'); a.download = 'شعري.png'; a.href = c.toDataURL('image/png'); a.click();
  }
  const reset = () => { setPoem(null); setRedirect(''); setPrompt(''); setError(''); if (location.pathname !== '/') history.pushState({}, '', '/'); };
  return <main className="page-shell"><header className="brand">شعري</header><section className={`stage ${poem || redirect || loading || error ? 'stage-result' : ''}`}>
    {!poem && !redirect && !loading && !error && <><div className="intro"><span className="eyebrow"><i/> مساحةٌ للكلمات</span><h1>وش ودّك <em>نكتب لك؟</em></h1><p>قل لنا ما في خاطرك، ونصوغه لك قصيدة.</p></div><form className="composer" onSubmit={writePoem}><textarea value={prompt} onChange={e => setPrompt(e.target.value)} maxLength={500} placeholder="اسأل، قُل، أو أَلْهِم…" rows={3} aria-label="اكتب طلباً شعرياً"/><div className="composer-bottom"><span className="char-count">{prompt.length}/500</span><button className="send-button" disabled={!prompt.trim()} aria-label="إرسال"><svg viewBox="0 0 24 24"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button></div></form><p className="hint">شعرٌ فقط، يُكتب لك وحدك.</p></>}
    {loading && <div className="waiting" role="status"><div className="ink-loader"><span/><span/><span/></div><p>{message}</p></div>}
    {error && !poem && <div className="waiting"><p>{error}</p><button className="again" onClick={reset}>عودة <span>↶</span></button></div>}
    {redirect && <article className="poem-card"><div className="poem-ornament">✳</div><span className="poem-kicker">مساحةٌ للشعر</span><p className="redirect-message">{redirect}</p><button className="again" onClick={reset}>جرّب فكرةً شعرية <span>↶</span></button></article>}
    {poem && <article className="poem-card"><div className="poem-ornament">✳</div><span className="poem-kicker">كُتبت لك</span><h2>{poem.title}</h2><div className={`poem-lines ${poem.verses.length <= 2 ? 'poem-lines-short' : ''}`}>{poem.verses.map((v, i) => <p key={i}>{shapeVerse(v, i)}</p>)}</div><div className="poem-actions"><button onClick={download}><span>↓</span> صورة</button><button onClick={copy}><span>▢</span> {copied ? 'نُسخت' : 'نسخ'}</button><button onClick={publish}><span>⌯</span> {shared ? 'نُسخ الرابط · 30 د' : 'نشر'}</button></div><button className="again" onClick={reset}>اكتب من جديد <span>↶</span></button></article>}
  </section><footer className="footer">حروفٌ من القلب، إليك.</footer></main>;
}
