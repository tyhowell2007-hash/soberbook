import { CATS, catLabel, checkedLine, WHEEL } from '../../../lib/rm/community';
import { splitPhone, miles } from '../../../lib/rm/words';

/* Community resources near the search, under the treatment results.
   Category chips are plain links, so it works with no JavaScript. */
/* Recovery help first, then everyday needs, then places and services in town; nearest first within each. */
export const FIRST = ['crisis_hotline','meetings','treatment','moud','recovery_housing','harm_reduction','recovery_support','peer_support','mental_health','healthcare','food','housing'];
export const rank = (c) => { const i = FIRST.indexOf(c); return i < 0 ? 99 : i; };

export default function Community({ rows, cat, counts, href, L }) {
  const es = L === 'es';
  if (!rows.length && !cat) return null;
  return (
    <section className="results" aria-labelledby="rm-comm" style={{ marginTop: 18 }}>
      <h2 id="rm-comm" style={{ fontSize: 20 }}>{es ? 'Recursos comunitarios cerca' : 'Community resources nearby'}</h2>
      <p className="small">{es ? 'Reuniones, comida, vivienda y más, de las listas de los consejos ROSC de Illinois.' : 'Meetings, food, housing and more, from Illinois ROSC council resource lists.'}</p>
      <div className="rm-chips cm-chips">
        <a className="rm-chip" href={href(null)} aria-current={!cat ? 'true' : undefined}>{es ? 'Todo' : 'All'}</a>
        {Object.keys(CATS).filter((k) => counts[k]).sort((a, b) => rank(a) - rank(b)).map((k) => (
          <a key={k} className="rm-chip" href={href(k)} aria-current={cat === k ? 'true' : undefined}>{catLabel(k, L)} <span className="rm-ct">{counts[k]}</span></a>
        ))}
      </div>
      {rows.map((x) => {
        const ph = splitPhone(x.phone || ''), ph2 = x.phone_alt ? splitPhone(x.phone_alt) : null;
        return (
          <article className="res" key={'c' + x.id}>
            <div style={{ display: 'grid', gap: 6, minWidth: 0 }}>
              <span className={`pill ${rank(x.category) < 12 ? 'p-cm' : 'p-cx'}`}>{catLabel(x.category, L)}</span>
              <h3>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.name}</a> : x.name}</h3>
              <p className="meta">
                {x.hotline_only ? (es ? 'Llame a la línea directa; dirección confidencial' : 'Call the hotline; address kept private')
                  : <><span className="mi">{miles(x.miles, L)}</span> · {x.address || `${x.city || ''}${x.city ? ', ' : ''}${x.state || 'IL'}`}{x.location_approx ? (es ? ' · ubicación aproximada' : ' · approximate location') : ''}</>}
              </p>
              {x.schedule && <p className="small">{x.schedule}</p>}
              {x.opening_hours && <p className="small">{es ? 'Horario: ' : 'Hours: '}{x.opening_hours}</p>}
              {x.wheelchair && WHEEL[x.wheelchair] && <p className="small">{WHEEL[x.wheelchair][es ? 1 : 0]}</p>}
              {x.details && <p className="small">{x.details.length > 220 ? x.details.slice(0, 220) + '…' : x.details}</p>}
              <span className="src">{es ? 'De la lista de recursos ROSC de ' : 'From the '}{x.council}{es ? '' : ' ROSC council list'} · {checkedLine(x.last_checked, L)}{x.source_url ? <> · <a href={x.source_url} target="_blank" rel="noopener noreferrer">{es ? 'fuente' : 'source'}</a></> : null}</span>
            </div>
            <div className="right">
              {ph.dial && <a className="phone" href={`tel:${ph.dial.replace(/\D/g, '')}`}>{ph.dial}</a>}
              {ph2 && ph2.dial && <a className="small" href={`tel:${ph2.dial.replace(/\D/g, '')}`}>{ph2.dial}</a>}
            </div>
          </article>
        );
      })}
    </section>
  );
}
