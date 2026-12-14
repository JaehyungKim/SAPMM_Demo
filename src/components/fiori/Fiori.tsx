/**
 * SAP Fiori (Horizon, compact) building blocks: shell bar, list report filter bar, object page
 * with anchor navigation, grid / responsive table, form groups, process flow, footer and toast.
 * Layout and wording follow screenshots of a Korean S/4HANA system; styles in styles/sap/fiori.css.
 */
import { withBusy } from './Busy';
import { createContext, isValidElement, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create } from 'zustand';
import { Dialog, Icon, ObjectStatus } from '@ui5/webcomponents-react';
import type { DateFormat } from '../../store';
import { fmtDate } from '../../format';
import { ROLE_USER, Role } from '../../steps';
import { Help } from '../Help';
import { useScenarioNav } from '../../scenarioContext';

/* ---------------------------------------------------------------- toast */
const TOAST_MS = 3000;
const useToastStore = create<{ text: string | null; until: number; show: (t: string) => void }>((set) => ({
  text: null,
  until: 0,
  show: (text) => set({ text, until: Date.now() + TOAST_MS }),
}));
export const showToast = (t: string) => useToastStore.getState().show(t);

/** Message toast; expiry is time-based so it never resurfaces on a later screen. */
function Toast() {
  const { text, until } = useToastStore();
  const [, tick] = useState(0);
  const left = until - Date.now();
  useEffect(() => {
    if (left <= 0) return;
    const id = setTimeout(() => tick((n) => n + 1), left);
    return () => clearTimeout(id);
  }, [until, left]);
  return text && left > 0 ? <div className="f-toast">{text}</div> : null;
}

/* ---------------------------------------------------------------- shell */
export function SapLogo({ h = 22 }: { h?: number }) {
  return (
    <svg height={h} viewBox="0 0 92 45" aria-label="SAP">
      <defs>
        <linearGradient id="sapg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#00b8f1" />
          <stop offset="1" stopColor="#1e5fbb" />
        </linearGradient>
      </defs>
      <polygon points="0,0 92,0 47,45 0,45" fill="url(#sapg)" />
      <text x="7" y="33" fill="#fff" fontFamily="Arial" fontWeight="bold" fontSize="27" letterSpacing="-1">SAP</text>
    </svg>
  );
}

/** Functions that exist in the real app but not in the demo answer with a toast. */
export const outOfScope = (name: string) => showToast(`'${name}' 기능은 이번 데모 범위에 포함되지 않습니다`);

/** `split` = menu button with a separate arrow, e.g. the spreadsheet export. */
const IconBtn = ({ icon, title, onClick, disabled, caret, split, on }: { icon: string; title: string; onClick?: () => void; disabled?: boolean; caret?: boolean; split?: boolean; on?: boolean }) => (
  <button className={`f-icon-btn ${on ? 'on' : ''}`} title={title} aria-label={title} disabled={disabled} onClick={onClick ?? (() => outOfScope(title))}>
    <Icon name={icon} />{split && <i className="f-split" />}{(caret || split) && <Icon name="slim-arrow-down" className="f-caret" />}
  </button>
);

/** Back button of the shell for a page that is opened from a list inside the same app. */
export const ShellBack = createContext<(() => void) | undefined>(undefined);

const Binoculars = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
    <circle cx="4" cy="10.6" r="2.8" /><circle cx="12" cy="10.6" r="2.8" /><path d="M1.5 9.3 3 3.6c.2-.9 2.8-1 3.1 0l.5 6.2M14.5 9.3 13 3.6c-.2-.9-2.8-1-3.1 0l-.5 6.2M6.3 5.5h3.4M6.8 9.4h2.4" />
  </svg>
);

/** Digital assistant: speech bubble with sparkles. */
const Assistant = () => (
  <svg width="17" height="16" viewBox="0 0 17 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.5 2.4H3.2c-.7 0-1.2.5-1.2 1.2v6.2c0 .7.5 1.2 1.2 1.2h.6v2.8L7 11h6.2c.7 0 1.2-.5 1.2-1.2V8.6" /><path d="M5 5.4v2.4M7.6 6.6v1.2" />
    <path d="M12.6.6c.3 1.9.9 2.500 2.800 2.800-1.900.3-2.500.9-2.800 2.800-.3-1.900-.9-2.500-2.800-2.800 1.900-.3 2.500-.9 2.800-2.800z" fill="currentColor" stroke="none" />
  </svg>
);

export function FioriShell({ title, role, children, home, onBack }: { title: string; role: Role; children: ReactNode; home?: boolean; onBack?: () => void }) {
  const nav = useNavigate();
  const { go } = useScenarioNav();
  const back = useContext(ShellBack);
  const u = ROLE_USER[role];
  return (
    <div className="f-app">
      <header className="f-shell">
        <button className="f-shell-btn" title="메뉴" onClick={() => outOfScope('메뉴')}><Icon name="menu2" /></button>
        {!home && <button className="f-shell-btn" title="뒤로" onClick={onBack ?? back ?? (() => nav(-1))}><Icon name="nav-back" /></button>}
        <button className="f-shell-brand" onClick={() => go('launchpad')} title="홈"><SapLogo h={28} /></button>
        <span className="f-shell-sep" />
        <button className="f-shell-title" onClick={() => outOfScope('모든 내 앱')}>{title}<Icon name="slim-arrow-down" className="f-caret" /></button>
        <span className="f-shell-spacer" />
        <button className="f-shell-search" onClick={() => outOfScope('검색')} aria-label="검색">
          <span>앱</span><Icon name="slim-arrow-down" className="f-caret" /><i />
          <em>검색 위치: "앱"</em><Icon name="search" />
        </button>
        <button className="f-shell-btn" title="알림" onClick={() => outOfScope('알림')}><Icon name="bell" /></button>
        <button className="f-shell-btn" title="Joule" onClick={() => outOfScope('Joule')}><Assistant /></button>
        <button className="f-shell-btn" title="도움말" onClick={() => outOfScope('도움말')}><Binoculars /></button>
        <span className="f-avatar" title={`${u.name} (${u.userId})`}>{u.initials}</span>
      </header>
      <div className="f-content">{children}</div>
      <Toast />
    </div>
  );
}

/* ---------------------------------------------------------------- page header */
export interface Attr { label: string; value: ReactNode; help?: string }
export interface Kpi { label: string; value: ReactNode }
export interface HeaderProps {
  title: ReactNode; subtitle?: ReactNode; status?: ReactNode; attrs?: Attr[]; kpis?: Kpi[]; actions?: ReactNode;
  /** Parent pages of a sub-object page, e.g. the purchase order of an item. */
  breadcrumb?: { label: string; onClick: () => void }[];
  icon?: string;
  /** New (draft) documents have no share menu. */
  noShare?: boolean;
}

/** Object page header; `snapped` is the collapsed state after scrolling. */
export function PageHeader({ title, subtitle, status, attrs, kpis, actions, breadcrumb, icon, noShare, snapped, onToggle }: HeaderProps & { snapped?: boolean; onToggle?: () => void }) {
  const [pin, setPin] = useState(false);
  const content = !!(attrs?.length || kpis?.length || status);
  return (
    <div className={`f-page-header ${snapped ? 'is-snapped' : ''}`}>
      {breadcrumb && <div className="f-breadcrumb">{breadcrumb.map((b) => <span key={b.label}><button onClick={b.onClick}>{b.label}</button> /</span>)}</div>}
      <div className="f-title-row">
        {icon && (snapped || !content) && <span className="f-obj-img sm"><Icon name={icon} /></span>}
        <div className="f-title-text">
          <h1 className="f-title">{title}</h1>
          {subtitle && <div className="f-subtitle">{subtitle}</div>}
        </div>
        <div className="f-title-actions">{actions}{!noShare && <IconBtn icon="action" title="공유" caret />}</div>
      </div>
      {content && !snapped && (
        <div className="f-header-content">
          {icon && <span className="f-obj-img"><Icon name={icon} /></span>}
          {status && <div className="f-kpi"><span>상태</span><b>{status}</b></div>}
          {kpis?.map((k) => <div key={k.label} className="f-kpi"><span>{k.label}</span><b>{k.value}</b></div>)}
          {!!attrs?.length && (
            <div className="f-attrs">
              {attrs.map((a) => <div key={a.label} className="f-attr"><span>{a.label}:{a.help && <Help k={a.help} />}</span><b>{a.value}</b></div>)}
            </div>
          )}
        </div>
      )}
      {content && onToggle && (
        <div className="f-snap">
          <button title={snapped ? '헤더 확장' : '헤더 축소'} onClick={onToggle}><Icon name={snapped ? 'slim-arrow-down' : 'slim-arrow-up'} /></button>
          {!snapped && <button title="헤더 고정" aria-pressed={pin} onClick={() => setPin(!pin)}><Icon name={pin ? 'pushpin-on' : 'pushpin-off'} /></button>}
        </div>
      )}
    </div>
  );
}

export interface OpSection { title: string; content: ReactNode; actions?: ReactNode; /** The content shows its own title (tables with toolbar). */ bare?: boolean }

/**
 * Object page: all sections stand below each other, the anchor bar scrolls to a section and
 * follows the scroll position, and the header snaps while scrolling. `jump` scrolls on change.
 */
export function ObjectPage({ sections, strip, footer, jump, ...header }: HeaderProps & { sections: OpSection[]; strip?: ReactNode; footer?: ReactNode; jump?: string }) {
  const scroller = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(sections[0]?.title);
  const [snapped, setSnapped] = useState(false);
  const lock = useRef(0);
  const find = (t: string) => scroller.current?.querySelector<HTMLElement>(`[data-sec="${t}"]`);
  const goTo = (t: string) => {
    const box = scroller.current, el = find(t);
    if (!box || !el) return;
    lock.current = Date.now() + 700;
    setCur(t);
    if (t === sections[0].title) { box.scrollTo({ top: 0, behavior: 'smooth' }); setSnapped(false); return; }
    setSnapped(true);
    requestAnimationFrame(() => box.scrollTo({ top: el.offsetTop - box.offsetTop, behavior: 'smooth' }));
  };
  useEffect(() => { if (jump) goTo(jump); }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  const onScroll = () => {
    const box = scroller.current;
    if (!box || Date.now() < lock.current) return;
    const top = box.scrollTop;
    if (top < 2) setSnapped(false);
    // Only snap when enough remains to scroll; otherwise the taller body would jump back to the top.
    else if (top > 30 && box.scrollHeight - box.clientHeight > 160) setSnapped(true);
    // The last sections can be too short to reach the top.
    if (top + box.clientHeight >= box.scrollHeight - 2) { setCur(sections[sections.length - 1].title); return; }
    const passed = sections.filter((s) => { const el = find(s.title); return el && el.offsetTop - box.offsetTop <= top + 60; });
    setCur((passed[passed.length - 1] ?? sections[0]).title);
  };
  return (
    <div className="op">
      <PageHeader {...header} snapped={snapped} onToggle={() => setSnapped(!snapped)} />
      {sections.length > 1 && <AnchorBar tabs={sections.map((s) => s.title)} active={cur} onChange={goTo} />}
      <div className="op-scroll" ref={scroller} onScroll={onScroll}>
        {strip && <div className="op-strip">{strip}</div>}
        {sections.map((s) => (
          <div key={s.title} data-sec={s.title} className="op-sec">
            {s.bare ? s.content : <Section title={s.title} actions={s.actions}>{s.content}</Section>}
          </div>
        ))}
      </div>
      {footer}
    </div>
  );
}

export type StatusState = 'None' | 'Positive' | 'Critical' | 'Negative' | 'Information';
export function Status({ state, text }: { state: StatusState; text: string; large?: boolean }) {
  return <ObjectStatus state={state} className="f-status">{text}</ObjectStatus>;
}

/* ---------------------------------------------------------------- filter bar */
export interface FilterField { label: string; value: ReactNode; required?: boolean }

/** List report header: the variant is the page title, filters below, collapse / pin on the edge. */
export function FilterBar({ fields, onGo, variant = '표준', kpis, search, right, saveTile }: { /** Action "타일로 저장" instead of the share menu. */ saveTile?: boolean; fields: FilterField[]; onGo?: () => void; variant?: string; kpis?: Kpi[]; search?: boolean; right?: ReactNode }) {
  const [open, setOpen] = useState(true);
  const [pin, setPin] = useState(false);
  // Only filters that restrict the result count, as in "필터 적용(3)".
  const applied = fields.filter(({ value }) => {
    const p = isValidElement<{ v?: unknown; value?: unknown }>(value) ? value.props : { v: value };
    const v = p.v ?? p.value;
    return v !== '' && v !== '모두' && v !== null && v !== undefined;
  }).length;
  return (
    <div className="f-filterbar">
      <div className="f-title-row">
        <button className="f-variant" onClick={() => outOfScope('내 뷰')}>{variant} <Icon name="slim-arrow-down" /></button>
        {!!kpis?.length && <div className="f-kpi-tags">{kpis.map((k) => <span key={k.label}>{k.label} <b>{k.value}</b></span>)}</div>}
        <div className="f-title-actions">{right}{saveTile ? <FBtn trans icon="add-favorite">타일로 저장</FBtn> : <IconBtn icon="action" title="공유" caret />}</div>
      </div>
      {open && (
        <div className="f-filters">
          {search && <div className="f-filter"><span>&nbsp;</span><span className="f-vh ph"><em>검색</em><Icon name="search" /></span></div>}
          {fields.map((f) => <div key={f.label} className="f-filter"><span>{f.label}:{f.required && <i className="f-req">*</i>}</span>{f.value}</div>)}
          <div className="f-filter-btns">
            <FBtn emph onClick={onGo ?? (() => showToast('필터가 적용되었습니다'))}>실행</FBtn>
            <FBtn trans onClick={() => outOfScope('필터 적용')}>필터 적용{applied > 0 && `(${applied})`}</FBtn>
          </div>
        </div>
      )}
      <div className="f-snap">
        <button title={open ? '필터 축소' : '필터 확장'} onClick={() => setOpen(!open)}><Icon name={open ? 'slim-arrow-up' : 'slim-arrow-down'} /></button>
        {open && <button title="필터 고정" aria-pressed={pin} onClick={() => setPin(!pin)}><Icon name={pin ? 'pushpin-on' : 'pushpin-off'} /></button>}
      </div>
    </div>
  );
}

/** Filled field with its Fiori end icon: value help (default), calendar for dates and periods. `onHelp` opens a value help dialog. */
export const FVal = ({ v, icon, ph, onHelp, label }: { v: ReactNode; icon?: string; ph?: string; onHelp?: () => void; label?: string }) => {
  const auto = typeof v === 'string' && /^\d{2,4}\.\d{2}\.\d{2,4}/.test(v) ? 'appointment-2' : 'value-help';
  return <span className="f-vh" title={typeof v === 'string' ? v : undefined}>{v ? <span>{v}</span> : <em>{ph}</em>}{onHelp ? <button aria-label={`${label ?? ''} 값 도움말`} onClick={onHelp}><Icon name={icon ?? auto} /></button> : <Icon name={icon ?? auto} />}</span>;
};

/** Select with a popover list; its options are buttons, so the guide can point at them. */
export function FCombo({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="f-combo" onMouseLeave={() => setOpen(false)}>
      <button className="f-vh" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}><span>{value}</span><Icon name="slim-arrow-down" /></button>
      {open && <span className="f-combo-list">{options.map((o) => <button key={o} className={o === value ? 'on' : ''} onClick={() => { onChange(o); setOpen(false); }}>{o || ' '}</button>)}</span>}
    </span>
  );
}

/* ---------------------------------------------------------------- table */
export interface Col<T> { key: string; label: string; render: (r: T) => ReactNode; align?: 'right' | 'center'; width?: string }

/** "Trading Good 0011 (TG0011)" as in SAP lists; `stack` = name above the ID (responsive table). */
export function NameId({ n, id, stack, plain }: { n: ReactNode; id?: ReactNode; stack?: boolean; /** Black name: it is not a link. */ plain?: boolean }) {
  if (stack) return <span className={`f-stack ${plain ? 'plain' : ''}`}><b>{n}</b><span>{id}</span></span>;
  return <>{n}{id && (typeof id === 'string' && id.startsWith('(') ? ` ${id}` : <> ({id})</>)}</>;
}

/** "100 PC" / "2,500.00 EUR" → number and unit in their own aligned columns. */
const splitUnit = (v: ReactNode) => {
  const m = typeof v === 'string' && /^(-?[\d.,]+) ([A-Za-z가-힣%]{1,3})$/.exec(v);
  return m ? <span className="f-qty">{m[1]} <i>{m[2]}</i></span> : v;
};

/**
 * Grid table (default, vertical lines, number/unit columns) or responsive table (`resp`).
 * `section` puts title and toolbar on the page background, as on object pages.
 */
export function FTable<T>({
  title, count, columns, rows, rowKey, selected, onSelect, onRowClick, toolbar, nav, empty, resp, section, minRows = 0, draft, issue, variant, radio, rowClass, exportable,
}: {
  title?: string; count?: number; columns: Col<T>[]; rows: T[]; rowKey: (r: T) => string;
  selected?: string[]; onSelect?: (k: string) => void; onRowClick?: (r: T) => void; toolbar?: ReactNode; nav?: boolean; empty?: string;
  resp?: boolean; section?: boolean; minRows?: number;
  /** Table of a document in edit mode: row selector column in front, height handle below. */ draft?: boolean;
  /** Message strip above the table and marker in front of the rows. */ issue?: 'error' | 'warning';
  /** Table variant also outside of object page sections. */ variant?: boolean;
  /** Single selection with radio buttons. */ radio?: boolean; /** Responsive table with copy / settings / export instead of sort / filter. */ exportable?: boolean; rowClass?: (r: T) => string;
}) {
  const [strip, setStrip] = useState(true);
  const [picked, setPicked] = useState('');
  const [q, setQ] = useState('');
  const shown = q ? rows.filter((r) => typeof r !== 'object' || JSON.stringify(r).toLowerCase().includes(q.toLowerCase())) : rows;
  const all = rows.length > 0 && rows.every((r) => selected?.includes(rowKey(r)));
  const toggleAll = () => rows.map(rowKey).filter((k) => all || !selected?.includes(k)).forEach((k) => onSelect?.(k));
  const fill = resp ? 0 : Math.max(0, minRows - shown.length);
  const span = columns.length + (onSelect ? 1 : 0) + (nav ? 1 : 0) + (draft ? 1 : 0) + (radio ? 1 : 0);
  return (
    <div className={`f-table-card ${resp ? 'is-resp' : ''} ${section ? 'in-section' : ''} ${draft ? 'is-draft-table' : ''}`}>
      {issue && strip && (
        <div className={`f-issue ${issue}`}><Icon name={issue === 'error' ? 'message-error' : 'message-warning'} />테이블에 {issue === 'error' ? '이슈가' : '경고가'} 있습니다. <FLink onClick={() => outOfScope('항목 필터링')}>항목 필터링</FLink><button aria-label="메시지 닫기" onClick={() => setStrip(false)}><Icon name="decline" /></button></div>
      )}
      {(title || toolbar) && (
        <div className="f-table-toolbar">
          {title && <span className="f-table-title">{title}{count !== undefined && <b> ({count})</b>}</span>}
          {title && ((section && !resp) || variant) && <button className="f-table-variant" onClick={() => outOfScope('내 뷰')}>표준 <Icon name="slim-arrow-down" className="f-caret" /></button>}
          <span className="f-shell-spacer" />
          {section && <label className="f-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="검색" aria-label={`${title ?? ''} 검색`} /><Icon name="search" /></label>}
          {toolbar}
          {resp && !variant && !exportable ? <><IconBtn icon="sort" title="정렬" /><IconBtn icon="filter" title="필터" /></> : <IconBtn icon="copy" title="복사" disabled />}
          <IconBtn icon="action-settings" title="설정" />
          {(!resp || variant || exportable) && <><IconBtn icon="excel-attachment" title="스프레드시트로 내보내기" split disabled={!!draft && rows.length === 0} />{!section && !variant && !exportable && <IconBtn icon="full-screen" title="전체 화면" />}</>}
          {draft && <span className="f-overflow"><IconBtn icon="overflow" title="추가 옵션" /></span>}
        </div>
      )}
      <div className="f-table-scroll">
        <table className="f-table">
          <thead>
            <tr>
              {draft && <th className="f-rowsel" />}
              {radio && <th className="f-sel" />}
              {onSelect && <th className="f-sel"><button className={`f-check ${all ? 'on' : ''}`} aria-label="모두 선택" onClick={toggleAll}>{all && <Icon name="accept" />}</button></th>}
              {columns.map((c) => <th key={c.key} style={{ textAlign: c.align, width: c.width }}>{c.label}</th>)}
              {nav && <th className="f-navcol" />}
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && <tr><td colSpan={span} className="f-empty">{empty ?? '항목을 사용할 수 없습니다.'}</td></tr>}
            {shown.map((r) => {
              const k = rowKey(r);
              const sel = selected?.includes(k);
              return (
                <tr key={k} className={`${sel ? 'is-selected' : ''} ${onRowClick ? 'is-clickable' : ''} ${rowClass?.(r) ?? ''}`} onClick={() => onRowClick?.(r)}>
                  {radio && <td className="f-sel" onClick={(e) => { e.stopPropagation(); setPicked(k); }}><span className={`f-radio ${picked === k ? 'on' : ''}`} role="radio" aria-checked={picked === k} /></td>}
                  {draft && <td className={`f-rowsel ${issue ?? ''}`} />}
                  {onSelect && (
                    <td className="f-sel" onClick={(e) => { e.stopPropagation(); onSelect(k); }}>
                      <span className={`f-check ${sel ? 'on' : ''}`} role="checkbox" aria-checked={!!sel}>{sel && <Icon name="accept" />}</span>
                    </td>
                  )}
                  {columns.map((c) => <td key={c.key} style={{ textAlign: c.align }}>{c.align === 'right' ? splitUnit(c.render(r)) : c.render(r)}</td>)}
                  {nav && <td className="f-navcol"><Icon name="slim-arrow-right" className="f-nav-arrow" /></td>}
                </tr>
              );
            })}
            {shown.length > 0 && Array.from({ length: fill }, (_, i) => (
              <tr key={'f' + i} className="f-fill">{Array.from({ length: span }, (_, j) => <td key={j} />)}</tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && <div className="f-resize" aria-hidden="true"><i /></div>}
    </div>
  );
}

/* ---------------------------------------------------------------- object page bits */
export function AnchorBar({ tabs, active, onChange }: { tabs: string[]; active: string; onChange: (t: string) => void }) {
  return (
    <div className="f-anchorbar">
      {tabs.map((t) => (
        <button key={t} className={t === active ? 'active' : ''} onClick={() => onChange(t)}>{t}</button>
      ))}
    </div>
  );
}

/** Section title on the page background, content in a white card. */
export function Section({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="f-section">
      <div className="f-section-head"><h2>{title}</h2>{actions}</div>
      <div className="f-card">{children}</div>
    </section>
  );
}

export interface FormField { label: string; value: ReactNode; help?: string; required?: boolean }
/** Label above value, up to four columns (like sap.ui.layout.form on object pages); `side` = label left. */
export function FormGroup({ title, fields, cols = 4, side }: { title?: string; fields: FormField[]; cols?: number; side?: boolean }) {
  return (
    <div className="f-formgroup">
      {title && <h3>{title}</h3>}
      <div className={`f-form c${cols > 2 ? 4 : cols} ${side ? 'is-side' : ''}`}>
        {fields.map((f) => (
          <div key={f.label} className="f-field">
            <label>{f.label}:{f.required && <span className="f-req">*</span>}{f.help && <Help k={f.help} />}</label>
            <div className="f-field-v">{f.value === '' || f.value === null || f.value === undefined || f.value === '-' ? '–' : f.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Form groups next to each other in one card ("기본 데이터 | 조직 | 추가 정보"); `span` = columns used. */
export function FormGrid({ groups }: { groups: { title?: string; span?: number; fields: FormField[] }[] }) {
  return (
    <div className="f-formgrid">
      {groups.map((g, i) => <div key={i} style={{ gridColumn: `span ${g.span ?? 1}` }} className={`s${g.span ?? 1}`}><FormGroup title={g.title} fields={g.fields} cols={g.span ?? 1} /></div>)}
    </div>
  );
}

/** Attachments facet shown at the end of most transactional object pages. */
export const attachments: OpSection = {
  title: '첨부파일', bare: true, content: (
    <div className="f-table-card in-section f-attach">
      <div className="f-table-toolbar"><span className="f-table-title">첨부파일<b> (0)</b></span><span className="f-shell-spacer" /><FBtn trans>업로드</FBtn><FBtn trans>링크 추가</FBtn></div>
      <div className="f-attach-drop"><b>파일이 없습니다.</b><span>업로드할 파일을 드롭하거나 "업로드" 버튼을 사용하십시오.</span></div>
    </div>
  ),
};

/** The same facet of a page in display mode: the functions are inactive. */
export const attachmentsDisplay: OpSection = {
  title: '첨부파일', bare: true, content: (
    <div className="f-table-card in-section f-attach">
      <div className="f-table-toolbar"><span className="f-table-title">첨부파일<b> (0)</b></span><span className="f-shell-spacer" />
        {['업로드', '링크 추가', '문서 지정', '체크인', '체크아웃', '체크아웃 재설정'].map((l) => <FBtn key={l} trans disabled>{l}</FBtn>)}
        <IconBtn icon="download" title="다운로드" disabled /><IconBtn icon="sort" title="정렬" />
      </div>
      <div className="f-attach-drop"><b>파일이 없습니다.</b></div>
    </div>
  ),
};

export interface FlowNode { /** Not finished yet, e.g. waiting for approval. */ open?: boolean; /** Further lines of the node, e.g. creation date and supplier. */ lines?: string[]; lane: string; icon: string; id: string; text?: string; link?: string; cur?: boolean; onClick?: () => void }
/** sap.suite.ui.commons.ProcessFlow: lane header with status ring, document nodes, labelled connections. */
export function ProcessFlow({ nodes }: { nodes: FlowNode[] }) {
  return (
    <div className="pflow">
      <div className="pflow-tools"><IconBtn icon="zoom-out" title="축소" /><IconBtn icon="zoom-in" title="확대" /><IconBtn icon="reset" title="확대/축소 재설정" /></div>
      <div className="pflow-grid" style={{ gridTemplateColumns: `repeat(${nodes.length}, 200px)` }}>
        {nodes.map((n, i) => (
          <div key={n.lane} className="pflow-lane">
            <div className="pflow-ring"><Icon name={n.icon} /></div>
            {i < nodes.length - 1 && <span className="pflow-more">›››</span>}
            <span className="pflow-t">{n.lane}</span>
          </div>
        ))}
        {nodes.map((n, i) => (
          <div key={n.lane + n.id} className="pflow-cell">
            <div className={`pflow-node ${n.cur ? 'cur' : ''} ${n.lines ? 'tall' : ''}`}>
              <div className="pflow-n">{n.onClick ? <FLink onClick={n.onClick}>{n.id}</FLink> : n.id}</div>
              <div className={`pflow-s ${n.open ? 'open' : ''}`}><Icon name={n.open ? 'message-warning' : 'message-success'} /> {n.text ?? 'OK'}</div>
              {n.lines?.map((l) => <div key={l} className="pflow-l">{l}</div>)}
            </div>
            {i < nodes.length - 1 && <span className="pflow-conn"><b>{n.link ?? '1 품목'}</b></span>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** `info` / `errors` = message button on the left, `note` = draft indicator in front of the actions. */
export function FooterBar({ children, message, info, errors, note }: { children: ReactNode; message?: ReactNode; info?: number; errors?: number; note?: string }) {
  return (
    <div className="f-footer">
      {!!info && <button className="f-msg-btn" title="메시지" onClick={() => outOfScope('메시지')}><Icon name="message-information" /> {info}</button>}
      {!!errors && <button className="f-msg-btn is-error" title="메시지" onClick={() => outOfScope('메시지')}><Icon name="message-error" /> {errors}</button>}
      {message && <div className="f-footer-msg">{message}</div>}
      <span className="f-shell-spacer" />
      {note && <em className="f-draft-note">{note}</em>}
      {children}
    </div>
  );
}

/** Primary buttons that commit a document show the busy dialog before their action runs. */
const AUTO_BUSY = ['저장', '오더', '전기', '제출', '생성', '계약 생성'];

export function FBtn({ children, emph, trans, kind, onClick, disabled, icon, busy, title }: {
  children?: ReactNode; emph?: boolean; trans?: boolean; kind?: 'accept' | 'reject'; onClick?: () => void; disabled?: boolean; icon?: string; busy?: boolean; title?: string;
}) {
  const label = typeof children === 'string' ? children : undefined;
  const busyOn = busy ?? (!!emph && !!label && AUTO_BUSY.includes(label));
  const click = onClick ?? (() => outOfScope(label ?? title ?? '선택한'));
  return (
    <button className={`f-btn ${emph ? 'f-btn-emph' : ''} ${trans ? 'f-btn-trans' : ''} ${kind ? `f-btn-${kind}` : ''}`} title={title} onClick={busyOn && onClick ? () => withBusy(onClick) : click} disabled={disabled}>
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

/** Small native input styled as a Fiori input (fast, fully controlled). `vh` adds the value help icon. */
export function FInput({ value, onChange, type = 'text', w, align, readOnly, vh, onEnter, label, error }: {
  value: string | number; onChange?: (v: string) => void; type?: string; w?: number | string; align?: 'right'; readOnly?: boolean; vh?: boolean; onEnter?: () => void; label?: string; error?: boolean;
}) {
  const input = (
    <input className={`f-input ${error ? 'is-error' : ''}`} type={type} value={value} readOnly={readOnly || !onChange} style={{ width: vh ? undefined : w, textAlign: align }} aria-label={label}
      onChange={(e) => onChange?.(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onEnter?.()} />
  );
  return vh ? <span className="f-vh is-edit" style={{ width: w }}>{input}<button title="값 도움말" onClick={() => outOfScope('값 도움말')}><Icon name="value-help" /></button></span> : input;
}

/** Date picker in the user's date format (a native picker opens behind it). */
export function FDate({ value, onChange, w, df }: { value: string; onChange?: (iso: string) => void; w?: number | string; df: DateFormat }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <span className="f-vh f-date" style={{ width: w }} onClick={() => onChange && ref.current?.showPicker?.()}>
      <span>{fmtDate(value, df)}</span><Icon name="appointment-2" />
      {onChange && <input ref={ref} className="date-native" type="date" tabIndex={-1} aria-hidden="true" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />}
    </span>
  );
}

/** Link-styled text, e.g. document numbers that are navigable in Fiori. */
export const FLink = ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
  <span className="f-link" onClick={(e) => { if (onClick) { e.stopPropagation(); onClick(); } }}>{children}</span>
);

/** Field of a draft that the demo does not evaluate: keeps its own text. */
export function FEdit({ label, init = '', vh, align, w }: { label: string; init?: string; vh?: boolean; align?: 'right'; w?: number | string }) {
  const [v, setV] = useState(init);
  return <FInput label={label} value={v} onChange={setV} vh={vh} align={align} w={w} />;
}

/** Value help dialog "선택: …" with search and result list; a click on a row takes the value over. */
export function ValueHelp<T>({ label, rows, rowKey, columns, onPick, onClose }: { label: string; rows: T[]; rowKey: (r: T) => string; columns: Col<T>[]; onPick: (r: T) => void; onClose: () => void }) {
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const hits = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Dialog open headerText={`선택: ${label}`} onClose={onClose} className="f-dialog f-valuehelp" style={{ width: 'min(1060px, 92vw)' }} resizable
      footer={<div className="f-dialog-footer"><FBtn trans onClick={onClose}>취소</FBtn></div>}>
      <div className="f-vhd-search">
        <label className="f-search"><input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQ(text)} placeholder="검색" aria-label={`${label} 검색`} /><Icon name="search" /></label>
        <span className="f-shell-spacer" /><FBtn emph onClick={() => setQ(text)}>실행</FBtn><FBtn trans>필터 표시</FBtn>
      </div>
      <p className="f-vhd-count">항목 <b>({hits.length})</b></p>
      <FTable rows={hits} rowKey={rowKey} columns={columns} onRowClick={(r) => { onPick(r); onClose(); }} />
    </Dialog>
  );
}

const NOTE_TYPES = ['헤더 텍스트', '헤더 노트', '가격결정 유형', '마감 기한', '납품 조건', '출하 지시', '지급 조건', '보증', '계약 위반 위약금', '계약 추가 조항', '자산', '기타 계약 조항', '입하', '공급업체 메모(일반)', '공급업체 메모(특별)', 'CUP', 'CIG', 'MGO', '공급업체 주석', 'MY: 일회성 공급업체 TIN', 'NOC'];
/** Text types of a purchase order item. */
export const ITEM_NOTE_TYPES = ['품목 텍스트', '정보 레코드 구매 오더 텍스트', '자재 구매 오더 텍스트', '납품 텍스트', '정보 레코드 노트', 'MRP 텍스트', 'SPEC2000 항목 텍스트', '공급업체 주석'];
/** Notes facet of purchasing documents: one tab per text type (those that do not fit open from "더 보기"), editor below. */
export function Notes({ editable, text: init = '', types = NOTE_TYPES }: { editable: boolean; text?: string; types?: string[] }) {
  const [tab, setTab] = useState(types[0]);
  const [texts, setTexts] = useState<Record<string, string>>({ [types[0]]: init });
  const [more, setMore] = useState(false);
  const [fit, setFit] = useState(types.length);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const measure = () => setFit([...el.children].filter((c) => (c as HTMLElement).offsetTop < 20).length);
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const rest = types.slice(fit);
  return (
    <div className="f-notes">
      <div className="f-notes-bar" onMouseLeave={() => setMore(false)}>
        <div className="f-icon-tabs" ref={bar}>{types.map((t) => <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>)}</div>
        {rest.length > 0 && <button className={`lp-more ${rest.includes(tab) ? 'on' : ''}`} aria-expanded={more} onClick={() => setMore(!more)}>{rest.includes(tab) ? tab : '더 보기'} <Icon name="slim-arrow-down" className="f-caret" /></button>}
        {more && <div className="f-combo-list">{rest.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => { setTab(t); setMore(false); }}>{t}</button>)}</div>}
      </div>
      <textarea className={`f-textarea ${editable ? '' : 'is-ro'}`} rows={8} aria-label={tab} readOnly={!editable} value={texts[tab] ?? ''} onChange={(e) => setTexts({ ...texts, [tab]: e.target.value })} />
    </div>
  );
}
