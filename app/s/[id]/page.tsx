'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { shapeVerse } from '../../poem';

type Poem = { title: string; verses: string[] };
export default function SharedPoem({ params }: { params: Promise<{ id: string }> }) {
  const [poem, setPoem] = useState<Poem | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => { params.then(({ id }) => fetch(`/api/share/${id}`).then(r => r.ok ? r.json() : Promise.reject()).then(d => setPoem(d.poem)).catch(() => setMissing(true))); }, [params]);
  return <main className="page-shell"><div className="ambient ambient-one"/><div className="ambient ambient-two"/><header className="brand"><span className="brand-mark">ش</span><span>شِعري</span></header><section className="stage stage-result">{poem ? <article className="poem-card"><div className="poem-ornament">✳</div><span className="poem-kicker">قصيدةٌ أُهديت إليك</span><h2>{poem.title}</h2><div className="poem-lines">{poem.verses.map((line, i) => <p key={i}>{shapeVerse(line, i)}</p>)}</div><Link className="again" href="/">اكتب قصيدتك <span>↶</span></Link></article> : <div className="waiting"><p>{missing ? 'عذراً، انتهت صلاحية هذه القصيدة.' : 'نبحث عن قصيدتك…'}</p><Link className="again" href="/">اكتب قصيدةً لك</Link></div>}</section><footer className="footer"><span>حروفٌ من القلب، إليك.</span><span className="footer-flower">✳</span></footer></main>;
}
