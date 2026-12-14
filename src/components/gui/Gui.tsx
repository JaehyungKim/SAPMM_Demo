/**
 * SAP GUI for Windows simulation (Signature-style theme): menu bar with window controls, system
 * toolbar with command field, title bar, application toolbar, dynpro fields, ALV grid, tab strips
 * and status bar. The command field accepts real transaction codes (see TCODE_MAP).
 * `webgui` switches the same screen to SAP GUI for HTML as it runs inside the Fiori launchpad.
 */
import { jo } from '../../josa';
import { createContext, ReactNode, useContext, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useDemo, type DateFormat } from '../../store';
import { ROLE_USER, Role } from '../../steps';
import { useScenarioNav } from '../../scenarioContext';
import { fmtDate, fmtNum } from '../../format';
import { Help } from '../Help';
import { G, glyphFor, type GlyphName } from './icons';

/** Menus are transaction-specific in SAP GUI; only the last two (System, Help) are always there. */
const MENU_BY_TCODE: [RegExp, string[]][] = [
  [/^S000$/, ['메뉴(M)', '편집(X)', '즐겨찾기(F)', '추가(D)']],
  [/^ME2[123]N/, ['구매 오더(P)', '편집(X)', '이동(S)', '환경(V)']],
  [/^ME5[123]N/, ['구매 요청(P)', '편집(X)', '환경(V)']],
  [/^ME3[123]K/, ['계약(P)', '편집(X)', '헤더(H)', '품목(I)', '환경(V)']],
  [/^(ME3[1238]L?|ME38)$/, ['일정 계약(P)', '편집(X)', '헤더(H)', '품목(I)', '환경(V)']],
  [/^ME4/, ['RFQ(P)', '편집(X)', '헤더(H)', '품목(I)', '환경(V)']],
  [/^ME1/, ['정보 레코드(P)', '편집(X)', '이동(S)', '추가(D)', '환경(V)']],
  [/^(MIGO|MB03)/, ['입고(G)', '설정(P)']],
  [/^FB03/, ['전표(D)', '편집(X)', '이동(S)', '추가(D)', '설정(P)', '환경(V)']],
  [/^MR11/, ['리스트(L)', '편집(X)', '이동(S)', '설정(P)']],
  [/^(MB0|MB9|MBST|MB1)/, ['자재 문서(P)', '편집(X)', '이동(S)', '환경(V)']],
  [/^(MIRO|MIR|MRBR)/, ['송장 문서(I)', '편집(X)', '이동(S)']],
  [/^VL/, ['출고 납품(L)', '편집(X)', '이동(S)', '추가(D)', '환경(V)', '후속 기능(U)']],
  [/^SBWP/, ['워크플레이스(R)', '편집(X)', '이동(S)', '폴더(F)', '환경(V)', '설정(P)']],
  [/^(MRIS|MRRL|ME84|MD|ME9|MEMASS)/, ['프로그램(P)', '편집(X)', '이동(A)']],
];
/** `selection` = selection screen of a report, which has the program menus instead of the list menus. */
const menusFor = (tcode: string, selection?: boolean) =>
  [...(selection ? ['프로그램(P)', '편집(X)', '이동(A)'] : MENU_BY_TCODE.find(([re]) => re.test(tcode))?.[1] ?? ['리스트(L)', '편집(X)', '이동(S)', '환경(V)']), '시스템(Y)', '도움말(H)'];
/** "구매 오더(P)" with the access key underlined. */
const Mnemonic = ({ m }: { m: string }) => { const x = m.match(/^(.*\()(\w)\)$/); return x ? <>{x[1]}<u>{x[2]}</u>)</> : <>{m}</>; };

const OUT_OF_SCOPE = '기능은 이번 데모 범위에 포함되지 않습니다';
/** Functions that exist in the real transaction but not in the demo answer in the status bar. */
function useOutOfScope() {
  const setMsg = useDemo((s) => s.setGuiMessage);
  return (name: ReactNode) => setMsg({ type: 'I', text: typeof name === 'string' ? `'${name}' ${OUT_OF_SCOPE}` : `이 ${OUT_OF_SCOPE}` });
}

/** `disabled` = greyed out, as SAP GUI does when a function is not active on the screen. */
function ToolBtn({ g, title, name, onClick, disabled }: { g: ReactNode; title: string; name?: string; onClick?: () => void; disabled?: boolean }) {
  return <button className="g-tbtn" title={title} aria-label={name ?? title} onClick={onClick} disabled={disabled}>{g}</button>;
}

type MsgType = 'S' | 'W' | 'E' | 'I';
const MSG_ICON = { S: G.msgS, W: G.msgW, E: G.msgE, I: G.msgI };

/* ------------------------------------------------------------ status bar */
const StatusSlot = createContext<HTMLElement | null>(null);
/** True inside SAP GUI for HTML, where toolbar functions show their text. */
const WebGui = createContext(false);

/**
 * Message of the current screen state, shown in the status bar (SAP GUI has no message boxes
 * inside the dynpro). A message raised by the last action takes precedence.
 */
export function GStatus({ type = 'S', children }: { type?: MsgType; children: ReactNode }) {
  const slot = useContext(StatusSlot);
  return slot && createPortal(<span className={`g-status-text g-msg-${type}`}><span className="g-msg-icon">{MSG_ICON[type]}</span><span className="g-msg-text">{children}</span></span>, slot);
}

const SYS_FIELDS = ['시스템', '클라이언트', '사용자', '프로그램', '트랜잭션', '응답 시간'] as const;

/** Right part of the status bar: help for the message, and the system data behind the ◁ handle. */
function SystemInfo({ tcode, user }: { tcode: string; user: string }) {
  const [field, setField] = useState<(typeof SYS_FIELDS)[number]>('트랜잭션');
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const val = { 시스템: 'S4H (1) 100', 클라이언트: '100', 사용자: user, 프로그램: `SAPL${tcode.slice(0, 4)}`, 트랜잭션: tcode, '응답 시간': '182 ms' };
  return (
    <div className="g-status-sys">
      <button title={shown ? '시스템 정보 숨기기' : '시스템 정보 표시'} aria-label={shown ? '시스템 정보 숨기기' : '시스템 정보 표시'} onClick={() => { setShown(!shown); setOpen(false); }}>
        <svg viewBox="0 0 14 14"><path d={shown ? 'M4.5 2.5L10 7l-5.5 4.5z' : 'M9.5 2.5L4 7l5.5 4.5z'} fill="#fff" stroke="#16345c" /></svg>
      </button>
      {shown && <>
        <button className="g-sys-x" title="시스템 정보 선택" onClick={() => setOpen(!open)}>{val[field]} <i className="g-caret" /></button>
        <span className="g-sys-x">s4hana01</span><span className="g-sys-x">INS</span>
      </>}
      {open && (
        <div className="g-sys-menu">
          {SYS_FIELDS.map((f) => (
            <button key={f} onClick={() => { setField(f); setOpen(false); }}><i>{f === field ? '✓' : ''}</i>{f}<b>{val[f]}</b></button>
          ))}
        </div>
      )}
    </div>
  );
}

const SapLogo = () => <svg className="g-logo" viewBox="0 0 40 20" role="img" aria-label="SAP"><path d="M0 0h40L20 20H0z" fill="#0a8ad6" /><text x="2.5" y="15" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="13.5" letterSpacing="-.8" fill="#fff">SAP</text></svg>;

/** Enjoy transactions carry the services-for-object button at the left of the title. */
const GOS = /^(ME[25][123]N|MIGO|MB03)$/;

export function GuiWindow({
  title, tcode, appToolbar, children, role, webgui, onSave, saveLabel = '저장', footer, menus, selection,
}: {
  title: string; tcode: string; appToolbar?: ReactNode; children: ReactNode; role: Role; webgui?: boolean;
  /** Save (Ctrl+S) in the system toolbar; greyed out when the screen has nothing to save. */
  onSave?: () => void;
  /** Name of the save function: '저장', or '전기' where the diskette posts the document (MIRO). */
  saveLabel?: string;
  /** SAP GUI for HTML only: actions at the right of the footer bar (e.g. 실행). */
  footer?: ReactNode;
  /** Working menu entries per menu, e.g. { '구매 오더(P)': [['인쇄 미리보기', open]] }. */
  menus?: Record<string, [string, (() => void)?][]>;
  /** Selection screen of a report: program menus instead of list menus. */
  selection?: boolean;
}) {
  const nav = useNavigate();
  const { tcodes, go } = useScenarioNav();
  const msg = useDemo((s) => s.guiMessage);
  const setMsg = useDemo((s) => s.setGuiMessage);
  const oos = useOutOfScope();
  const [cmd, setCmd] = useState('');
  const [cmdOpen, setCmdOpen] = useState(true);
  const [menu, setMenu] = useState('');
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => setCmd(''), [tcode]);

  const run = () => {
    const raw = cmd.trim().toUpperCase();
    if (!raw) return;
    if (raw === '/N') { setCmd(''); go('launchpad'); return; }
    const t = raw.replace(/^\/[NO]/, '');
    const id = tcodes[t];
    if (id) { setMsg(null); setCmd(''); go(id); }
    else setMsg({ type: 'E', text: `트랜잭션 ${jo(t, '이')} 존재하지 않습니다` });
  };

  const status = (
    <div className="g-status-msg">
      {msg && <span className={`g-status-text g-msg-${msg.type}`} title={msg.text}><span className="g-msg-icon">{MSG_ICON[msg.type]}</span><span className="g-msg-text">{msg.text}</span></span>}
      <span ref={setSlot} className="g-msg-slot" hidden={!!msg} />
    </div>
  );

  if (webgui) {
    return (
      <WebGui.Provider value><StatusSlot.Provider value={slot}>
        <div className="g-window g-webgui">
          <div className="g-screen-title">{title}</div>
          <div className="g-apptoolbar">
            <button className="g-btn" onClick={() => oos('메뉴')}>메뉴 <i className="g-caret" /></button>
            {appToolbar}
            <span className="g-spacer" />
            <button className="g-btn" onClick={() => go('launchpad')}>종료</button>
          </div>
          <div className="g-body">{children}</div>
          <div className="g-web-footer">{status}{footer}</div>
        </div>
      </StatusSlot.Provider></WebGui.Provider>
    );
  }

  return (
    <StatusSlot.Provider value={slot}>
      <div className="g-window">
        <div className="g-menubar" onMouseLeave={() => setMenu('')}>
          <span className="g-sysmenu">{G.sysmenu}</span>
          {menusFor(tcode, selection).map((m) => (
            <span key={m} className="g-menu-slot">
              <button className={`g-menu ${menu === m ? 'is-open' : ''}`} onClick={() => (menus?.[m] ? setMenu(menu === m ? '' : m) : oos(m.replace(/\(\w\)$/, '')))}><Mnemonic m={m} /></button>
              {menu === m && <div className="g-menu-list" role="menu">{menus?.[m].map(([t, fn]) => <button key={t} role="menuitem" onClick={() => { setMenu(''); if (fn) fn(); else oos(t); }}>{t}</button>)}</div>}
            </span>
          ))}
          <span className="g-spacer" />
          <span className="g-win-btns" aria-hidden="true">
            <span><svg viewBox="0 0 10 10"><path d="M1 5.5h8" /></svg></span>
            <span><svg viewBox="0 0 10 10"><rect x="1.5" y="1.5" width="7" height="7" /></svg></span>
            <span><svg viewBox="0 0 10 10"><path d="M1.5 1.5l7 7M8.5 1.5l-7 7" /></svg></span>
          </span>
        </div>
        <div className="g-systoolbar">
          <ToolBtn g={G.enter} title="계속 (Enter)" onClick={run} />
          {cmdOpen && (
            <div className="g-cmd">
              <input value={cmd} onChange={(e) => setCmd(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && run()} aria-label="명령 필드" title="트랜잭션 코드 입력 (예: /nME23N)" spellCheck={false} />
              <span className="g-cmd-arrow"><i className="g-caret" /></span>
            </div>
          )}
          <button className="g-tbtn g-cmd-toggle" title={cmdOpen ? '명령 필드 숨기기' : '명령 필드 표시'} onClick={() => setCmdOpen(!cmdOpen)}>{cmdOpen ? '«' : '»'}</button>
          <ToolBtn g={G.save} title={`${saveLabel} (Ctrl+S)`} name={saveLabel} onClick={onSave} disabled={!onSave} />
          <span className="g-sep" />
          <ToolBtn g={G.back} title="뒤로 (F3)" onClick={() => nav(-1)} disabled={tcode === 'S000'} />
          <ToolBtn g={G.exit} title="종료 (Shift+F3)" onClick={() => go('launchpad')} disabled={tcode === 'S000'} />
          <ToolBtn g={G.cancel} title="취소 (F12)" onClick={() => nav(-1)} disabled={tcode === 'S000'} />
          <span className="g-sep" />
          <ToolBtn g={G.print} title="인쇄 (Ctrl+P)" onClick={() => oos('인쇄')} />
          <ToolBtn g={G.find} title="찾기 (Ctrl+F)" onClick={() => oos('찾기')} />
          <ToolBtn g={G.findNext} title="다음 찾기 (Ctrl+G)" onClick={() => oos('다음 찾기')} />
          <span className="g-sep" />
          <ToolBtn g={G.first} title="첫 페이지 (Ctrl+Page Up)" disabled />
          <ToolBtn g={G.prev} title="이전 페이지 (Page Up)" disabled />
          <ToolBtn g={G.next} title="다음 페이지 (Page Down)" disabled />
          <ToolBtn g={G.last} title="마지막 페이지 (Ctrl+Page Down)" disabled />
          <span className="g-sep" />
          <ToolBtn g={G.session} title="새 세션 생성" onClick={() => oos('새 세션 생성')} />
          <ToolBtn g={G.shortcut} title="바로 가기 생성" onClick={() => oos('바로 가기 생성')} />
          <span className="g-sep" />
          <ToolBtn g={G.help} title="도움말 (F1)" onClick={() => oos('도움말')} />
          <ToolBtn g={G.layout} title="로컬 레이아웃 조정 (Alt+F12)" onClick={() => oos('로컬 레이아웃 조정')} />
        </div>
        <div className="g-frame">
          <div className="g-titlebar">
            {GOS.test(tcode) && <button className="g-btn" title="오브젝트 서비스" aria-label="오브젝트 서비스" onClick={() => oos('오브젝트 서비스')}><span className="g-btn-icon">{G.gos}</span></button>}
            <div className="g-screen-title" title={title}>{title}</div>
          </div>
          {appToolbar && <div className="g-apptoolbar">{appToolbar}</div>}
          <div className="g-body">{children}</div>
        </div>
        <div className="g-statusbar">
          {status}
          <SapLogo />
          <SystemInfo tcode={tcode} user={ROLE_USER[role].userId} />
        </div>
      </div>
    </StatusSlot.Provider>
  );
}

/* ------------------------------------------------------------ dynpro elements */
/**
 * Pushbutton: yellow on the screen, flat in the application toolbar. The icon follows the SAP
 * standard function in the text unless `icon` is given. Without text (or for "실행 (F8)", an
 * icon-only function in SAP GUI) `title` names the function.
 */
export function GBtn({ children, onClick, icon, disabled, emph, title, menu, wide }: {
  children?: ReactNode; onClick?: () => void; icon?: ReactNode; disabled?: boolean; emph?: boolean; title?: string;
  /** Small corner triangle: the button opens a menu. */
  menu?: boolean; wide?: boolean;
}) {
  const oos = useOutOfScope();
  const web = useContext(WebGui);
  const g = icon ?? glyphFor(children);
  const name = title ?? (typeof children === 'string' ? children : '');
  const iconOnly = !children || (children === '실행 (F8)' && !web);
  return (
    <button className={`g-btn ${emph ? 'g-btn-emph' : ''} ${iconOnly ? 'is-icon' : ''} ${menu ? 'has-menu' : ''} ${wide ? 'is-wide' : ''}`} title={iconOnly ? name : title} aria-label={iconOnly ? name : undefined}
      onClick={onClick ?? (() => oos(name || children))} disabled={disabled}>
      {g && <span className="g-btn-icon">{g}</span>}
      {!iconOnly && children}
    </button>
  );
}
/** Row of icon buttons: [icon, name, disabled?] or null for a gap. */
export type GIcon = [GlyphName, string, boolean?, (() => void)?] | null;
export const GIcons = ({ items }: { items: GIcon[] }) => <>{items.map((t, i) => (t ? <GBtn key={t[1] + i} icon={G[t[0]]} title={t[1]} disabled={t[2]} onClick={t[3]} /> : <span key={i} className="g-gap" />))}</>;

/** Rough text width (Hangul ≈ 12px, Latin ≈ 6.8px, fixed-width font 7.9px) so fields never cut their value. */
const textPx = (v: string | number) => (isMono(v) ? String(v).length * 7.9 + 11 : [...String(v)].reduce((a, ch) => a + (ch.charCodeAt(0) > 0x1100 ? 12 : 6.8), 12));

/** Codes, numbers and dates are printed in the fixed-width font, texts in the proportional one. */
export const isMono = (v: unknown) => /^[\d.,:%/+\-A-Z_ ]*$/.test(String(v));

export function GField({
  label, value, onChange, w = 120, lw = 150, required, help, suffix, align, type = 'text', open, calc, cur, link,
}: {
  /** Display field that opens the object by double-click: underlined. */ link?: boolean;
  label: string; value: string | number; onChange?: (v: string) => void; w?: number; lw?: number; required?: boolean; help?: string; suffix?: ReactNode; align?: 'right'; type?: string;
  /** Ready for input on the real dynpro (white), although the demo keeps its value fixed. */
  open?: boolean;
  /** Value calculated by the system (blue). */
  calc?: boolean;
  /** Shown as the field that holds the cursor: yellow inside red corner brackets. */
  cur?: boolean;
}) {
  return (
    <div className={`g-field ${required ? 'is-req' : ''}`}>
      <label style={{ width: lw }}>{label}{help && <Help k={help} />}</label>
      <span className={`g-inputwrap ${required && value === '' ? 'g-req' : ''} ${cur ? 'is-cur' : ''}`}>
        <input
          className={`g-input ${onChange ? '' : open ? 'g-open' : 'g-ro'} ${isMono(value) ? 'g-mono' : ''} ${calc ? 'g-calc' : ''} ${link ? 'is-link' : ''}`}
          style={{ width: onChange ? w : Math.max(w, Math.min(textPx(value), 420)), textAlign: align }}
          value={value}
          type={type}
          aria-label={label}
          readOnly={!onChange}
          onChange={(e) => onChange?.(e.target.value)}
        />
      </span>
      {suffix && <span className="g-suffix">{suffix}</span>}
    </div>
  );
}

/** Date cell in the user's date format with the F4 calendar (not the browser's mm/dd/yyyy field). */
export function GDate({ value, onChange, df }: { value: string; onChange: (iso: string) => void; df: DateFormat }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <span className="g-date">
      <input className="g-cell-input" value={fmtDate(value, df)} readOnly onClick={() => ref.current?.showPicker?.()} aria-label="날짜" />
      <button className="g-f4" title="입력 도움말 (F4)" onClick={() => ref.current?.showPicker?.()} />
      <input ref={ref} className="date-native" type="date" tabIndex={-1} aria-hidden="true" value={value} onChange={(e) => e.target.value && onChange(e.target.value)} />
    </span>
  );
}

/** Amount in SAP GUI notation: the minus sign stands behind the number (2,500.00-). */
export const gAmt = (n: number) => (n < 0 ? `${fmtNum(-n)}-` : fmtNum(n));

export function GCheck({ label, checked, onChange, open }: { label: string; checked: boolean; onChange?: (v: boolean) => void; open?: boolean }) {
  return (
    <label className="g-check">
      <input type="checkbox" className={onChange || open ? '' : 'is-ro'} checked={checked} readOnly={!onChange} onChange={(e) => onChange?.(e.target.checked)} />
      {label}
    </label>
  );
}

export function GRadio({ label, checked, onChange }: { label: string; checked: boolean; onChange?: () => void }) {
  return <label className="g-check"><input type="radio" checked={checked} readOnly={!onChange} onChange={() => onChange?.()} />{label}</label>;
}

/** Selection-screen row: label, from, 종료, to and the multiple-selection button. */
export function GRange({ label, value = '', to = '', w = 90, single, cur, multi = true, suffix, button }: {
  /** Multiple-selection button although there is only one field. */ button?: boolean;
  label: string; value?: string; to?: string; w?: number;
  /** Parameter instead of a range: one field only. */
  single?: boolean; cur?: boolean; multi?: boolean; suffix?: ReactNode;
}) {
  const input = (v: string, name: string, c?: boolean) => <span className={`g-inputwrap ${c ? 'is-cur' : ''}`} style={{ width: 'max-content' }}><input className="g-input g-open g-mono" style={{ width: v ? Math.max(w, textPx(v)) : w }} value={v} readOnly aria-label={name} /></span>;
  return (
    <div className="g-selrow">
      <label>{label}</label>
      <span className="g-field">{input(value, label, cur)}{suffix && <span className="g-suffix">{suffix}</span>}</span>
      {single && button && <span style={{ gridColumn: 3 }}><GBtn icon={G.multi} title={`${label} 다중 선택`} /></span>}
      {!single && <><span className="g-to">종료</span>{input(to, `${label} 종료`)}{multi && <GBtn icon={G.multi} title={`${label} 다중 선택`} />}</>}
    </div>
  );
}

/** Screen area that the yellow button at its left edge collapses and expands. */
export function GSect({ name, children, closed }: { name: string; children: ReactNode; closed?: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="g-sect">
      <GBtn icon={G.sect} title={`${name} ${open ? '축소' : '확장'}`} onClick={() => setOpen(!open)} />
      <div className="g-sect-body">{open ? children : closed ?? <span className="g-lbl-inline">{name}</span>}</div>
    </div>
  );
}

/** Text types at the left, continuous-text editor at the right. */
export function GEditor({ types, text, onChange }: { types: string[]; text: string; onChange?: (v: string) => void }) {
  const [sel, setSel] = useState(types[0]);
  return (
    <div className="g-editor">
      <div className="g-editor-types"><div />{types.map((t) => <div key={t} className={t === sel ? 'is-selected' : ''} onClick={() => setSel(t)}>{G.document}{t}</div>)}</div>
      <div>
        <textarea aria-label={sel} value={sel === types[0] ? text : ''} readOnly={!onChange || sel !== types[0]} onChange={(e) => onChange?.(e.target.value)} />
        <select className="g-select" aria-label="편집기"><option>연속텍스트편집기</option></select>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ ABAP list */
/** Text at a character column; with `w` it is right-aligned in that width. */
export type ListCell = [at: number, text: ReactNode, w?: number];
export interface ListLine { tone: 'cyan' | 'orange' | 'po' | 'blue' | 'white' | 'green' | 'none' | 'rule'; cells?: ListCell[]; cur?: boolean; onClick?: () => void }
export function GList({ cols, lines }: { cols: number; lines: ListLine[] }) {
  return (
    <div className="g-list" style={{ ['--cols' as string]: cols }}>
      {lines.map((l, i) => (
        <div key={i} className={`g-list-line t-${l.tone} ${l.cur ? 'is-cur' : ''}`} onClick={l.onClick}>
          {l.cells?.map(([at, t, w], j) => <span key={j} className={w ? 'r' : ''} style={{ left: `${at}ch`, width: w ? `${w}ch` : undefined }}>{t}</span>)}
        </div>
      ))}
    </div>
  );
}

export function GGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="g-group" role="group" aria-label={title}>
      <div className="g-group-title">{title}</div>
      <div className="g-group-body">{children}</div>
    </div>
  );
}

export function GTabs({ tabs, active, onChange, children, icons }: { /** Tabs that show an icon instead of their name. */ icons?: Record<string, ReactNode>; tabs: string[]; active: string; onChange: (t: string) => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const [over, setOver] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setOver(el.scrollWidth > el.clientWidth + 1 || el.scrollLeft > 0));
    ro.observe(el);
    return () => ro.disconnect();
  }, [tabs.length]);
  // Keep the active tab visible when the strip is wider than the screen.
  useEffect(() => {
    const el = ref.current, t = el?.querySelector<HTMLElement>('.active');
    if (el && t && (t.offsetLeft + t.offsetWidth > el.scrollLeft + el.clientWidth || t.offsetLeft < el.scrollLeft)) el.scrollLeft = t.offsetLeft - 30;
  }, [active, over]);
  const step = (d: number) => ref.current?.scrollBy({ left: d * 160 });
  return (
    <div className="g-tabs">
      <div className="g-tabhead">
        <div className="g-tabstrip" role="tablist" ref={ref}>
          {tabs.map((t) => (
            <button key={t} role="tab" aria-controls={id} aria-selected={t === active} className={t === active ? 'active' : ''} onClick={() => onChange(t)} aria-label={icons?.[t] ? t : undefined} title={icons?.[t] ? t : undefined}>{icons?.[t] ? <span className="g-tree-icon">{icons[t]}</span> : t}</button>
          ))}
        </div>
        {over && <div className="g-tabnav"><button aria-label="이전 탭" onClick={() => step(-1)}>◀</button><button aria-label="다음 탭" onClick={() => step(1)}>▶</button></div>}
      </div>
      <div className="g-tabbody" role="tabpanel" id={id}>{children}</div>
    </div>
  );
}

const ALV_TOOLS: ([GlyphName, string, boolean?] | null)[] = [
  ['detail', '상세 정보'], null, ['sortAsc', '오름차순 정렬'], ['sortDesc', '내림차순 정렬'], ['find', '찾기'], ['filter', '필터 설정', true], null,
  ['sum', '합계', true], ['subtotal', '소계', true], null, ['print', '인쇄'], ['display', '보기', true], ['export', '내보내기', true], null, ['columns', '레이아웃 선택', true], null, ['info', '정보'],
];

/** ALV grid toolbar (yellow icon buttons, like CL_GUI_ALV_GRID in the Signature theme). */
function AlvToolbar() {
  return (
    <div className="g-alv-tools" role="toolbar" aria-label="ALV 도구 모음">
      {ALV_TOOLS.map((t, i) => (t ? <GBtn key={i} icon={G[t[0]]} title={t[1]} menu={t[2]} /> : <span key={i} className="g-sep" />))}
    </div>
  );
}

export interface GCol<T> {
  key: string; label: ReactNode; render: (r: T) => ReactNode; w?: number; align?: 'right' | 'center';
  /** Column of yellow buttons (also in the empty rows). */
  btn?: boolean;
}

/**
 * Table control (default: empty rows, scroll bars, configuration button) or ALV grid list
 * (`alv`: own toolbar on a blue area). `edit` = input-ready rows are white.
 * Columns keep their defined width; the remaining area stays empty, as in SAP GUI.
 */
export function GTable<T>({
  columns, rows, rowKey, selected, onSelect, onRowDblClick, minRows = 6, title, alv, edit, tools, noSel,
}: {
  /** Table without row-selection column. */ noSel?: boolean;
  columns: GCol<T>[]; rows: T[]; rowKey: (r: T) => string; selected?: string[]; onSelect?: (k: string) => void; onRowDblClick?: (r: T) => void; minRows?: number; title?: string; alv?: boolean; edit?: boolean;
  /** Replaces the standard ALV toolbar. */
  tools?: ReactNode;
}) {
  const oos = useOutOfScope();
  const fill = alv && !edit ? 0 : Math.max(0, minRows - rows.length);
  const cell = (c: GCol<T>, r: T) => {
    const v = c.render(r);
    return <td key={c.key} className={c.btn ? 'g-colbtn' : typeof v === 'string' && /^[\d.,:\- ]+$/.test(v) ? 'g-mono' : undefined} style={{ textAlign: c.align }}>{v}</td>;
  };
  return (
    <div className={`g-grid-wrap ${alv ? 'g-alv' : 'g-tc'} ${noSel ? 'is-nosel' : ''}`}>
      {alv && (tools ? <div className="g-alv-tools">{tools}</div> : <AlvToolbar />)}
      {title && <div className="g-grid-title">{title}</div>}
      <div className="g-grid-scroll">
        {!alv && <button className="g-tc-cfg" style={title ? { top: 26 } : undefined} title="테이블 설정" aria-label="테이블 설정" onClick={() => oos('테이블 설정')}>{G.columns}</button>}
        <table className={`g-grid ${edit ? 'is-edit' : ''}`}>
          <thead>
            <tr>
              <th className="g-rowsel">{G.selCfg}</th>
              {columns.map((c) => <th key={c.key} className={c.btn ? 'g-colbtn-h' : undefined} style={{ minWidth: c.w, textAlign: c.align === 'center' ? 'center' : undefined }}>{c.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const k = rowKey(r);
              const sel = selected?.includes(k);
              return (
                <tr key={k} className={sel ? 'is-selected' : ''} onClick={() => onSelect?.(k)} onDoubleClick={() => onRowDblClick?.(r)}>
                  <td className="g-rowsel" />
                  {columns.map((c) => cell(c, r))}
                </tr>
              );
            })}
            {Array.from({ length: fill }).map((_, i) => (
              <tr key={'f' + i} className="g-empty-row">
                <td className="g-rowsel" />
                {columns.map((c) => <td key={c.key} className={c.btn ? 'g-colbtn' : undefined} />)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Traffic light: three outlined signals (red circle, yellow triangle, green square), the active one filled. */
export function GLight({ state }: { state: 'green' | 'yellow' | 'red' | 'off' }) {
  const f = (on: boolean, c: string) => (on ? c : '#fff');
  return (
    <span className="g-light" role="img" aria-label={{ green: '녹색', yellow: '노란색', red: '빨간색', off: '꺼짐' }[state]}>
      <svg viewBox="0 0 32 12">
        <circle cx="6" cy="6" r="4.4" fill={f(state === 'red', '#e8140c')} stroke="#222" />
        {state === 'yellow' ? <path d="M16 1l5 9.6H11z" fill="#ffd400" stroke="#222" /> : <circle cx="16" cy="6" r="4.4" fill="#fff" stroke="#222" />}
        {state === 'green' ? <rect x="21.8" y="1.6" width="8.8" height="8.8" fill="#3fae2a" stroke="#222" /> : <circle cx="26" cy="6" r="4.4" fill="#fff" stroke="#222" />}
      </svg>
    </span>
  );
}

/** Easy Access tree icon: closed/open folder or transaction. */
export const GTreeIcon = ({ leaf, open }: { leaf: boolean; open: boolean }) => <span className="g-tree-icon">{leaf ? G.box : open ? G.folderOpen : G.folder}</span>;

/** One line of a tree control. `depth` sets indent and band colour. */
export function GTreeRow({ depth, exp, icon, children, selected, open, onClick, onDoubleClick, title }: {
  depth: number; exp?: 'open' | 'closed'; icon?: ReactNode; children: ReactNode; selected?: boolean; open?: boolean; onClick?: () => void; onDoubleClick?: () => void; title?: string;
}) {
  return (
    <div className={`g-tree-row ${selected ? 'is-selected' : ''} ${open ? 'is-open' : ''}`} data-d={Math.min(depth, 4)} style={{ paddingLeft: 6 + depth * 16 }} onClick={onClick} onDoubleClick={onDoubleClick} title={title}>
      <span className="g-tree-exp"><i className={exp === 'open' ? 'o' : exp === 'closed' ? 'c' : 'd'} /></span>
      {icon && <span className="g-tree-icon">{icon}</span>}
      <span className="g-tree-txt">{children}</span>
    </div>
  );
}
