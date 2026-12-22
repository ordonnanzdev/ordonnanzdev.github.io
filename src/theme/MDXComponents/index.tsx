import React, {Children, isValidElement, useState, type ComponentProps, type ReactNode} from 'react';
import Original from '@theme-original/MDXComponents';
import styles from './catalogue.module.css';

function content(node: ReactNode) {
  return isValidElement<{children?: ReactNode}>(node) ? node.props.children : node;
}

function elements(node: ReactNode) {
  return Children.toArray(content(node)).filter(isValidElement);
}

function text(node: ReactNode): string {
  return Children.toArray(node).map(child =>
    isValidElement(child) ? text(content(child)) : String(child),
  ).join('');
}

// Only enhance the two catalogue tables. Keep the Markdown usable outside the site.
function Table(props: ComponentProps<'table'>) {
  const [head, body] = Children.toArray(props.children).filter(isValidElement);
  const headers = elements(elements(head)[0]).map(text);
  if (!['Game', 'Application'].includes(headers[0]) ||
      headers.slice(1).join('|') !== 'Search ID|Group|Service test') {
    return <table {...props} />;
  }
  return <Catalogue kind={headers[0].toLowerCase() + 's'} rows={elements(body).map(elements)} />;
}

function iconSource(label: ReactNode) {
  return text(label).includes(' · Unofficial') ? 'Unofficial' : 'Original';
}

function Title({label}: {label: ReactNode}) {
  const [icon, link] = elements(label);
  const source = iconSource(label);
  const webOnly = text(label).endsWith(' · Web only');
  return (
    <div className={styles.title}>
      <span className={styles.icon} data-source={source} title={source + ' icon'}>
        {icon}
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          strokeLinecap="round" strokeLinejoin="round">
          {source === 'Original' ? <path d="M3 8l3 3 7-7" strokeWidth="2.4"/> :
            <path d="M3 13l3-1 7-7-2-2-7 7z" strokeWidth="1.8"/>}
        </svg>
      </span>
      <span>{link}<span className={styles.source}>{source} icon{webOnly && ' · Web only'}</span></span>
    </div>
  );
}

function Catalogue({kind, rows}: {kind: string; rows: ReactNode[][]}) {
  const [query, setQuery] = useState('');
  const terms = query.toLowerCase().trim().split(/\s+/);
  const visible = rows.filter(row => {
    const value = [iconSource(row[0]), ...row.map(text)].join(' ').toLowerCase();
    return terms.every(term => value.includes(term));
  });
  return (
    <div className={styles.catalogue}>
      <div className={styles.tools}>
        <input type="search" aria-label={'Search ' + kind} placeholder={'Search ' + kind + ', IDs or groups'}
          value={query} onChange={event => setQuery(event.target.value)} />
        {query && <button className="button button--secondary button--sm" onClick={() => setQuery('')}>Clear</button>}
        <span role="status">{visible.length} of {rows.length}</span>
      </div>
      {!visible.length && <p>No matches. Try a shorter name or clear the search.</p>}
      <ul className={styles.grid}>
        {visible.map(([label, id, group, serviceTest]) => (
          <li key={text(id)}>
            <Title label={label} />
            <div>{content(id)} {text(group) !== '—' && content(group)}</div>
            <div>Service test {text(serviceTest).toLowerCase()}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default {...Original, table: Table};
