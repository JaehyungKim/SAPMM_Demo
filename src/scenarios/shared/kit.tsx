/**
 * Screen kit for the chain scenarios: one declarative spec per step is rendered both as a
 * Fiori app page and as an SAP GUI transaction, so both UIs always show the same data and
 * the presenter guide can address the same button labels.
 */
import { useState, type ReactNode } from 'react';
import { Dialog, Icon, MessageStrip } from '@ui5/webcomponents-react';
import { useDemo } from '../../store';
import type { StepProps } from '../../steps/types';
import type { Role, StepDef } from '../../steps';
import { ROLE_KO } from '../../steps';
import {
  attachments, FBtn, FilterBar, FioriShell, FooterBar, FormGroup, FTable, FVal, ObjectPage, showToast, Status, type FormField, type OpSection, type StatusState,
} from '../../components/fiori/Fiori';
import { InboxPage } from '../../components/fiori/Documents';
import { PrWorklist, type PoPreview, type PrItem } from '../../components/fiori/PrWorklist';
import { GBtn, GField, GStatus, GTable, GuiWindow } from '../../components/gui/Gui';
import { G } from '../../components/gui/icons';
import { isCommit } from '../../components/fiori/Busy';
import { InboxGui, LaunchpadFiori, LaunchpadGui, PdfDialog, type MenuNode, type Spaces } from './ui';

export interface KCol<T> { key: string; label: string; render: (r: T) => ReactNode; align?: 'right'; w?: number }
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface KTable<T = any> { title?: string; rows: T[]; rowKey: (r: T) => string; cols: KCol<T>[]; select?: boolean; empty?: string }
export interface KAction {
  label: string;
  /** SAP GUI toolbar label (defaults to label). */
  gui?: string;
  onClick: () => void;
  disabled?: boolean;
  emph?: boolean;
  toast?: string;
  /** Fiori only: a dialog that must be confirmed with `confirm.label`. */
  confirm?: { title: string; label: string; body?: ReactNode; fields?: FormField[] };
}
export interface KField extends FormField { g?: string | number }
export interface KSpec {
  app: string;
  appId: string;
  title: ReactNode;
  sub?: string;
  gtitle: string;
  status?: [StatusState, string];
  kpis?: { label: string; value: ReactNode }[];
  fields?: KField[];
  tables?: KTable[];
  actions?: KAction[];
  /** Put actions into the Fiori footer bar (create/edit pages) instead of the table toolbar. */
  footer?: boolean;
  done?: boolean;
  doneMsg?: ReactNode;
  info?: ReactNode;
  warn?: ReactNode;
  pdf?: { label: string; gui?: string; title: string; doc: ReactNode; onOpen?: () => void };
  extra?: ReactNode;
  /** Fiori: list "구매 요청 처리" with the preview dialog instead of a generic page; its action is the first of `actions`. */
  prList?: { rows: PrItem[]; preview: PoPreview['fields']; body?: ReactNode };
  /** Fiori floorplan; derived from the app when not given (see `planOf`). */
  plan?: Plan;
}
type Plan = 'list' | 'object' | 'inbox';

/** List reports and analytical pages start with a filter bar, My Inbox has its own layout, all else is an object page. */
const planOf = (s: KSpec): Plan =>
  s.plan ?? (/수신함/.test(s.app) ? 'inbox'
    : !s.footer && !/송장|일괄 변경|MRP|납품 변경/.test(s.app) && (s.title === s.app || /모니터$|모니터링$|분석$|개요$|^재고 - |비교$|콕핏$/.test(s.app)) ? 'list' : 'object');

const TONE: [RegExp, StatusState][] = [
  [/지연|반려|차단|보류|초과|미달|오류|부족|높음|위험/, 'Negative'], [/대기|승인 중|주의|예정|미결|임박|요청|진행/, 'Critical'],
  [/완료|승인됨|릴리스|정상|양호|활성|생성됨|게시|낙찰|확정|전기됨|충족|해결|해제/, 'Positive'],
];
/** Plain texts in status columns get their semantic colour, as in SAP list reports. */
const cell = (label: string, v: ReactNode): ReactNode =>
  typeof v === 'string' && v && /상태$|중요도|결과$/.test(label) ? <Status state={TONE.find(([re]) => re.test(v))?.[1] ?? 'None'} text={v} /> : v;

const TICK = /[☑☐]/;
/** Specs write ☑ / ☐ for flags; both worlds show a real checkbox. */
const ticks = (v: ReactNode, gui = false): ReactNode => (typeof v !== 'string' || !TICK.test(v) ? v
  : <span className="kit-ticks">{v.split(/([☑☐])/).filter(Boolean).map((p, i) => (!TICK.test(p) ? p
    : gui ? <input key={i} type="checkbox" checked={p === '☑'} readOnly aria-label="표시" />
      : <i key={i} className="f-check" role="checkbox" aria-checked={p === '☑'}>{p === '☑' && <Icon name="accept" />}</i>))}</span>);
/** Create / change pages show their header data in fields, display pages as plain text. */
const field = (f: KField, edit: boolean): FormField =>
  ({ ...f, value: typeof f.value === 'string' && TICK.test(f.value) ? ticks(f.value) : edit && typeof f.value === 'string' && f.value ? <FVal v={f.value} /> : f.value });

const gtext = (f: KField) => (f.g !== undefined ? f.g : typeof f.value === 'string' || typeof f.value === 'number' ? f.value : '');

function KFiori({ step, s }: { step: StepDef; s: KSpec }) {
  const [pending, setPending] = useState<KAction | null>(null);
  const [pdf, setPdf] = useState(false);
  const run = (a: KAction) => { a.onClick(); if (a.toast) showToast(a.toast); };
  const click = (a: KAction) => (a.confirm ? setPending(a) : run(a));
  const plan = planOf(s);
  const plant = useDemo((d) => d.config.plant);
  const isGo = (a: KAction) => plan === 'list' && a.label === '실행';
  /** Posting an invoice happens in the footer, assigning its items in the table toolbar. */
  const inFooter = (a: KAction) => !!s.footer || (plan === 'object' && /송장/.test(s.app) && a.label !== '모두 지정' && isCommit(a.label));
  const btn = (a: KAction, o: { trans?: boolean; kind?: 'accept' } = {}) => (
    <FBtn key={a.label} emph={!o.trans && !o.kind && (a.emph ?? true)} trans={o.trans} kind={o.kind} disabled={a.disabled} busy={!a.confirm && isCommit(a.label)} onClick={() => click(a)}>{a.label}</FBtn>
  );
  const acts = s.actions ?? [];
  const footer = acts.filter(inFooter);
  // Only the next step is emphasized when a page has several (저장 → 게시).
  const next = footer.find((a) => !a.disabled) ?? footer[0];
  const tools = acts.filter((a) => !inFooter(a) && !isGo(a));
  const hasTable = !!s.tables?.length;
  const pdfBtn = s.pdf && <FBtn key="pdf" trans onClick={() => { setPdf(true); s.pdf!.onOpen?.(); }}>{s.pdf.label}</FBtn>;
  const strip = <>
    {s.done && s.doneMsg && <MessageStrip design="Positive" hideCloseButton>{s.doneMsg}</MessageStrip>}
    {s.warn && <MessageStrip design="Critical" hideCloseButton>{s.warn}</MessageStrip>}
    {s.info && <MessageStrip design="Information" hideCloseButton>{s.info}</MessageStrip>}
  </>;
  const hasStrip = (s.done && s.doneMsg) || s.warn || s.info;
  const table = (t: KTable, i: number, section: boolean) => (
    <FTable key={t.title ?? i} section={section} title={t.title ?? '품목'} count={t.rows.length} rowKey={t.rowKey} rows={t.rows} empty={t.empty} minRows={section ? 3 : 8}
      selected={t.select ? t.rows.map(t.rowKey) : undefined} onSelect={t.select ? () => undefined : undefined}
      toolbar={i === 0 && plan !== 'inbox' && tools.length ? <>{tools.map((a) => btn(a, { trans: true }))}</> : undefined}
      columns={t.cols.map((c) => ({ key: c.key, label: c.label, align: c.align, render: (r) => ticks(cell(c.label, c.render(r))) }))} />
  );
  const status = s.status && <Status state={s.status[0]} text={s.status[1]} />;

  if (s.prList) {
    const a = acts[0];
    return (
      <PrWorklist role={step.role} rows={s.prList.rows} picked={s.prList.rows.map((r) => `${r.pr}/${r.item}`)} strip={hasStrip ? strip : undefined}
        po={a.disabled ? undefined : { fields: s.prList.preview, body: s.prList.body, onOrder: () => run(a) }} />
    );
  }
  let page: ReactNode;
  if (plan === 'list') {
    const go = acts.find(isGo);
    page = <>
      <FilterBar search kpis={s.kpis} right={pdfBtn} onGo={go && !go.disabled ? () => click(go) : undefined}
        fields={(s.fields ?? [{ label: '플랜트', value: plant }, { label: '공급업체', value: '' }, { label: '자재', value: '' }]).map((f) => ({ label: f.label, required: f.required, value: <FVal v={f.value} /> }))} />
      <div className="f-page-body">
        {hasStrip && strip}
        {!hasTable && tools.map((a) => btn(a))}
        {s.tables?.map((t, i) => table(t, i, false))}
        {s.extra}
      </div>
    </>;
  } else {
    const sections: OpSection[] = [
      ...(s.fields ? [{ title: '일반 정보', content: <FormGroup fields={s.fields.map((f) => field(f, !!s.footer && !s.done))} /> }] : []),
      ...(s.tables ?? []).map((t, i) => ({ title: t.title ?? '품목', bare: true, content: table(t, i, true) })),
      ...(s.extra ? [{ title: '회계 전표', content: s.extra }] : []),
      ...(s.footer ? [attachments] : []),
    ];
    page = (
      <ObjectPage icon={iconFor(step)} title={s.title} subtitle={s.sub} status={status} kpis={s.kpis} sections={sections}
        strip={hasStrip ? strip : undefined} actions={<>{!hasTable && tools.map((a) => btn(a))}{pdfBtn}</>}
        footer={footer.length > 0 && <FooterBar>{footer.map((a) => btn(a, { trans: a !== next }))}</FooterBar>} />
    );
  }
  const dialogs = <>
      {pending && (
        <Dialog open headerText={pending.confirm!.title} onClose={() => setPending(null)} style={{ width: 600 }}
          footer={<div className="f-dialog-footer">
            <FBtn emph busy onClick={() => { run(pending); setPending(null); }}>{pending.confirm!.label}</FBtn>
            <FBtn trans onClick={() => setPending(null)}>취소</FBtn>
          </div>}>
          {pending.confirm!.fields && <FormGroup cols={2} fields={pending.confirm!.fields} />}
          {pending.confirm!.body}
        </Dialog>
      )}
      {s.pdf && <PdfDialog open={pdf} onClose={() => setPdf(false)} title={s.pdf.title}>{s.pdf.doc}</PdfDialog>}
  </>;
  if (plan === 'inbox') {
    const kpi = s.kpis?.[0] ?? { label: '상태', value: status ?? '대기' };
    return (
      <InboxPage role={step.role} strip={hasStrip ? strip : undefined}
        task={{ title: String(s.title), subtitle: s.sub ?? '생성자 PURCHASER', kpiLabel: kpi.label, kpi: kpi.value, fields: s.fields ?? [], body: <>{s.tables?.map((t, i) => table(t, i, true))}{s.extra}</> }}
        footer={<>{acts.map((a) => btn(a, { kind: 'accept' }))}<FBtn kind="reject" disabled={s.done}>반려</FBtn></>}>
        {dialogs}
      </InboxPage>
    );
  }
  return <FioriShell title={s.app} role={step.role}>{page}{dialogs}</FioriShell>;
}

function KGui({ step, s }: { step: StepDef; s: KSpec }) {
  const [pdf, setPdf] = useState(false);
  const fields = s.fields ?? [];
  /** Save (and posting in MIRO) is the diskette of the system toolbar, not a button of the transaction. */
  const bySave = (a: KAction) => (a.gui ?? a.label) === '저장' || (/^MIRO/.test(step.tcode) && (a.gui ?? a.label) === '전기');
  const saves = (s.actions ?? []).filter(bySave);
  const save = saves.find((a) => !a.disabled);
  const alv = !s.footer && !/송장/.test(s.app);
  /** Create / change transactions show input-ready fields until the document is saved. */
  const open = !alv && !s.done;
  if (step.tcode.startsWith('SBWP')) {
    const a = s.actions?.[0];
    return <InboxGui step={step} approveLabel={a?.gui ?? a?.label} task={a && !a.disabled ? `${String(s.title)} 릴리스` : null} onDecide={(k) => k === 'approve' && a?.onClick()}
      done={s.done && s.doneMsg} preview={<>{fields.map((f) => <div key={f.label}>{f.label}: {gtext(f)}</div>)}{s.tables?.[0]?.rows.map((r) => <div key={s.tables![0].rowKey(r)}>{s.tables![0].cols.slice(0, 4).map((c) => <span key={c.key} style={{ marginRight: 12 }}>{c.render(r)}</span>)}</div>)}</>} />;
  }
  return (
    <GuiWindow title={s.gtitle} tcode={step.tcode} role={step.role} onSave={save?.onClick} saveLabel={saves[0]?.gui ?? saves[0]?.label}
      appToolbar={<>
        {alv && <><GBtn icon={G.detail} title="상세 정보 선택" /><span className="g-sep" /></>}
        {(s.actions ?? []).filter((a) => !bySave(a)).map((a) => <GBtn key={a.label} disabled={a.disabled} onClick={a.onClick}>{a.gui ?? a.label}</GBtn>)}
        {s.pdf && <GBtn onClick={() => { setPdf(true); s.pdf!.onOpen?.(); }}>{s.pdf.gui ?? '인쇄 미리보기'}</GBtn>}
      </>}>
      <div className="g-pad">
        {fields.length > 0 && (
          <div className="g-sel-screen" style={{ maxWidth: 900, display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: 16 }}>
            {fields.map((f) => (TICK.test(String(gtext(f)))
              ? <div key={f.label} className="g-field"><label style={{ width: 140 }}>{f.label}</label>{ticks(gtext(f), true)}</div>
              : <GField key={f.label} label={f.label} open={open} value={gtext(f)} w={240} lw={140} help={f.help} />))}
          </div>
        )}
        {s.tables?.map((t, i) => (
          <GTable key={t.title ?? i} alv={alv} title={t.title} minRows={Math.max(3, t.rows.length)} rows={t.rows} rowKey={t.rowKey}
            selected={t.select ? t.rows.map(t.rowKey) : undefined}
            columns={t.cols.map((c) => ({ key: c.key, label: c.label, w: c.w ?? 110, align: c.align, render: (r) => ticks(c.render(r), true) }))} />
        ))}
        {s.warn && !s.done && <GStatus type="W">{s.warn}</GStatus>}
        {s.done && s.doneMsg && <GStatus>{s.doneMsg}</GStatus>}
      </div>
      {s.pdf && <PdfDialog open={pdf} onClose={() => setPdf(false)} title={s.pdf.title}>{s.pdf.doc}</PdfDialog>}
    </GuiWindow>
  );
}

/** Builds the Fiori and SAP GUI screen components for one step from a spec hook. */
export function pair(useSpec: (p: StepProps) => KSpec) {
  const F = (p: StepProps) => <KFiori step={p.step} s={useSpec(p)} />;
  const G = (p: StepProps) => <KGui step={p.step} s={useSpec(p)} />;
  return [F, G] as const;
}

const ICONS: [RegExp, string][] = [
  [/approve|release$|inbox/, 'inbox'], [/ovp/, 'newspaper'], [/contract|sa$|create|inforecord/, 'documents'], [/rfq|bidder|quot|award/, 'customer-and-supplier'],
  [/pr$|catalog|reserve|masschange|mass/, 'cart'], [/invoice|credit|reduce|settle|autorate/, 'receipt'], [/pgi|delivery|ibd|replace/, 'shipping-status'], [/gr$|receive|confirm|ses/, 'inventory'],
  [/workload/, 'org-chart'], [/ppv|spend|trend|period|analy|score|weight|eval/, 'vertical-bar-chart'], [/monitor|coverage|review|check|tracking|items|overdue/, 'monitor-payments'],
  [/stock|transfer|scrap|slow|dead|initial|block|move/, 'product'], [/mrp|schedule|plan|quota|job/, 'calendar'], [/print|preview|slip|output|quest|request|respond/, 'document-text'], [/supplier/, 'supplier'], [/po/, 'sales-document'],
];
const iconFor = (st: StepDef) => ICONS.find(([re]) => re.test(st.id))?.[1] ?? 'activity-items';

/** Launchpad space of each role, named as on the real launchpad. */
const SPACE: Partial<Record<Role, string>> = {
  Purchaser: '구매', 'Purchasing Manager': '구매 관리', 'Warehouse Clerk': '재고 처리', 'Inventory Manager': '재고 관리', 'Accounts Payable Accountant': '채무 - 조달',
  'Shipping Specialist': '출하', 'Receiving Specialist': '입하', 'Production Planner': '생산 계획', Employee: '내 구매', Manager: '관리자',
};

/** Launchpad (Fiori spaces per role, SAP Easy Access tree per role) generated from the step list. */
export function autoLaunchpad(steps: StepDef[], hint: ReactNode) {
  const apps = steps.filter((s) => s.appId !== 'Shell');
  const roles = [...new Set(apps.map((s) => s.role))];
  const spaces: Spaces = Object.fromEntries(roles.map((r) => [SPACE[r] ?? ROLE_KO[r], [{
    section: '빠른 액세스', tiles: apps.filter((s) => s.role === r).map((s) => ({ title: s.title, sub: '', icon: iconFor(s), to: s.id })),
  }]]));
  const tree: MenuNode[] = [{ id: 'sap', label: 'SAP 메뉴', children: roles.map((r) => ({
    id: r, label: ROLE_KO[r], children: apps.filter((s) => s.role === r).map((s) => ({ id: s.id, label: s.title, tcode: s.tcode, to: s.id })),
  })) }];
  const F = ({ step }: StepProps) => <LaunchpadFiori step={step} spaces={spaces} />;
  const G = ({ step }: StepProps) => <LaunchpadGui step={step} tree={tree} hint={hint} />;
  return [F, G] as const;
}
