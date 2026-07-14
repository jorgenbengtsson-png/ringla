// Ringla – startskärm med instruktioner per variant (spec §8)

const INFO = {
  1: {
    title: 'Variant 1 · Roterande',
    lead: 'Ringarna snurrar hela tiden. Dra ett streck rakt ut från mitten och fånga tre brickor i linje som delar minst en egenskap.',
    rules: [
      'Börja alltid draget i navet – släpp utanför för att låsa riktningen.',
      'Riktningen låses och utvärderas i samma ögonblick du lämnar navet.',
      'Träff = minst en gemensam egenskap (bakgrund, symbol eller färg) på alla tre.',
      'Den egenskap som gav poäng låses i ett drag.',
      'Töm alla 30 brickor så snabbt du kan – lägst tid vinner.',
    ],
  },
  2: {
    title: 'Variant 2 · Tempo',
    lead: 'Linjen kl 12 står stilla. Vrid ringarna så att tre brickor på linjen delar en egenskap, och tryck LÅS IN innan tiden tar slut.',
    rules: [
      'Dra i en ring för att vrida den – ringen väljs av var du sätter fingret.',
      'Tryck på navet (LÅS IN) för att utvärdera linjen.',
      'Träff ger +1 poäng. Låt tiden gå ut med en giltig serie = safe, +0,5 p.',
      'Använd egenskap låses i två drag – panelen visar räknaren.',
      'Tiden krymper för varje omgång. Flest poäng vinner.',
    ],
  },
};

export default function StartScreen({ variant, onStart, onLeaderboard }) {
  const info = INFO[variant];
  return (
    <div className="overlay">
      <div className="panel">
        <h2>Så spelar du</h2>
        <div className="instructions">
          <span className="lead">{info.lead}</span>
          <ul>
            {info.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
        <button className="btn" onClick={onStart}>
          Starta spel
        </button>
        <button className="btn secondary" onClick={onLeaderboard}>
          Topplista
        </button>
      </div>
    </div>
  );
}
