import { FormEvent, useEffect, useState } from 'react';
import { createPoemPath, readPoemPath } from './poem-route';

type Poem = { form: 'quote' | 'couplet' | 'poem'; title: string; verses: string[] };
type PoemResponse = { kind: 'poem'; poem: Poem } | { kind: 'redirect'; message: string } | { error: string };
const waiting = ['نُنصت لما بين سطورك…', 'نبحث عن كلماتٍ تشبه شعورك', 'نرتّب الحروف على مهل…', 'اقتربت قصيدتك'];

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [poem, setPoem] = useState<Poem | null>(null);
  const [redirect, setRedirect] = useState('');
  const [loading, setLoading] = useState(() => location.pathname.startsWith('/s-arab/'));
  const [message, setMessage] = useState(waiting[0]);
  const [error, setError] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewNote, setReviewNote] = useState('');

  useEffect(() => { if (!loading) return; const timer = window.setInterval(() => setMessage(waiting[Math.floor(Math.random() * waiting.length)]), 3000); return () => clearInterval(timer); }, [loading]);

  useEffect(() => {
    if (!location.pathname.startsWith('/s-arab/')) return;
    let active = true;
    readPoemPath(location.pathname).then(record => {
      if (!active) return;
      if (record) setPoem(record.poem);
      else setError('انتهت صلاحية رابط النص أو أنه غير صالح.');
    }).catch(() => { if (active) setError('انتهت صلاحية رابط النص أو أنه غير صالح.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const onPopState = () => {
      if (!location.pathname.startsWith('/s-arab/')) {
        setPoem(null); setRedirect(''); setError(''); setPrompt(''); setLoading(false);
        return;
      }
      setLoading(true); setError('');
      readPoemPath(location.pathname).then(record => {
        if (record) setPoem(record.poem);
        else { setPoem(null); setError('انتهت صلاحية رابط النص أو أنه غير صالح.'); }
      }).catch(() => { setPoem(null); setError('انتهت صلاحية رابط النص أو أنه غير صالح.'); })
        .finally(() => setLoading(false));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  async function writePoem(e: FormEvent) {
    e.preventDefault(); if (!prompt.trim() || loading) return;
    setPoem(null); setRedirect(''); setError(''); setLoading(true);
    try {
      const r = await fetch('/api/poem', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const data = await r.json() as PoemResponse; if (!r.ok) throw new Error('error' in data ? data.error : 'تعذّرت كتابة القصيدة.');
      if ('error' in data) throw new Error(data.error);
      if (data.kind === 'redirect') setRedirect(data.message);
      else {
        const path = await createPoemPath(data.poem);
        try { history.pushState({}, '', path); } catch { /* Keep the poem visible if a browser rejects a long or unsupported URL. */ }
        setPoem(data.poem);
      }
    } catch (e) {
      const reason = e instanceof Error ? e.message : '';
      setError(/[\u0600-\u06FF]/u.test(reason) ? reason : 'تعذّر إنشاء رابط النص. حاول مرة أخرى.');
    } finally { setLoading(false); }
  }
  async function reviewPrompt() {
    if (!prompt.trim() || reviewing || loading) return;
    setReviewing(true); setReviewNote(''); setError('');
    try {
      const response = await fetch('/api/refine', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt }) });
      const result = await response.json() as { kind?: string; prompt?: string; note?: string; error?: string };
      if (!response.ok) throw new Error(result.error || 'تعذّر تدقيق الطلب.');
      if (result.kind === 'blocked') { setReviewNote(result.note || 'هذا الطلب يحتاج صياغة آمنة.'); return; }
      if (result.kind !== 'ok' || !result.prompt) throw new Error('تعذّر تدقيق الطلب.');
      setPrompt(result.prompt); setReviewNote(result.note || 'تم تدقيق صياغة طلبك.');
    } catch (e) { setReviewNote(e instanceof Error && /[\u0600-\u06FF]/u.test(e.message) ? e.message : 'تعذّر تدقيق الطلب حالياً.'); }
    finally { setReviewing(false); }
  }
  const reset = () => { setPoem(null); setRedirect(''); setPrompt(''); setError(''); if (location.pathname !== '/') history.pushState({}, '', '/'); };
  const isHome = !poem && !redirect && !loading && !error;
  return <main className={`page-shell${isHome ? ' home' : ''}`}><header className="brand">شعري</header><section className={`stage ${poem || redirect || loading || error ? 'stage-result' : ''}`}>
    {!poem && !redirect && !loading && !error && <><div className="intro"><h1>وش ودّك <em>نكتب لك؟</em></h1></div><form className="composer" onSubmit={writePoem}><textarea value={prompt} onChange={e => {setPrompt(e.target.value);setReviewNote('');}} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} enterKeyHint="send" maxLength={500} placeholder="اسأل، قُل، أو أَلْهِم…" rows={1} aria-label="اكتب طلباً شعرياً"/><button className="review-button" type="button" onClick={reviewPrompt} disabled={!prompt.trim() || reviewing || loading}>{reviewing ? 'يدقّق…' : 'تحقّق ودقّق'}</button><div className="composer-bottom"><button className="send-button" disabled={!prompt.trim() || reviewing} aria-label="إرسال"><svg viewBox="0 0 24 24"><path d="M12 19V5m-7 7 7-7 7 7"/></svg></button></div></form>{reviewNote && <p className="review-note" role="status">{reviewNote}</p>}</>}
    {loading && <div className="waiting" role="status"><div className="ink-loader"><span/><span/><span/></div><p>{message}</p></div>}
    {error && !poem && <div className="waiting"><p>{error}</p><button className="again" onClick={reset}>عودة <span>↶</span></button></div>}
    {redirect && <article className="poem-card"><span className="poem-kicker">مساحةٌ للشعر</span><p className="redirect-message">{redirect}</p><button className="again" onClick={reset}>جرّب فكرةً شعرية</button></article>}
    {poem && <article className={`poem-card poem-${poem.form}`} lang="ar" dir="rtl" aria-label={poem.form === 'quote' ? 'قول شعري' : poem.form === 'couplet' ? 'بيتان شعريان' : 'قصيدة'}><span className="poem-kicker">{poem.form === 'quote' ? 'قولٌ شعري' : poem.form === 'couplet' ? 'بيتان مترابطان' : 'قصيدة'}</span><h2>{poem.title}</h2><div className="poem-lines">{poem.verses.map((v, i) => <p key={i}>{v}</p>)}</div><button className="again" onClick={reset}>اكتب من جديد</button></article>}
  </section><footer className="footer">حروفٌ من القلب، إليك.</footer></main>;
}

