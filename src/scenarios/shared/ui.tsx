/**
 * Reusable SAP screens for the BMD and BNX scenarios: launchpad / Easy Access, My Inbox /
 * Business Workplace, goods receipt (F0843 / MIGO), supplier invoice (F0859 / MIRO),
 * material document with journal entry, and PDF output previews.
 * Every screen receives its business data as props, so each scenario wires its own store.
 */
import { pc } from '../../josa';
import { Fragment, ReactNode, useState } from 'react';
import { Dialog, MessageStrip } from '@ui5/webcomponents-react';
import type { StepProps } from '../../steps/types';
import { ROLE_USER } from '../../steps';
import { useSharedState } from '../../sharedState';
import { fmtAmt, fmtDate, fmtNum, fmtQty, todayIso, fiscalYear } from '../../format';
import { useOrg } from '../types';
import { FBtn, FInput, FLink, NameId, showToast, type FlowNode } from '../../components/fiori/Fiori';
import { GrPage, InboxFiori as InboxScreen, InvoicePage, JournalTable, MatDocPage, OTHER_TASKS, type InboxTask, type JournalLine } from '../../components/fiori/Documents';
import { GBtn, GCheck, GIcons, GStatus, GTable, GTreeRow, GuiWindow } from '../../components/gui/Gui';
import { G, type GlyphName } from '../../components/gui/icons';
import { FiDocument, MigoScreen, OutputScreen, MiroScreen } from '../../components/gui/Transactions';
import { Help } from '../../components/Help';

/* ================================================================= common types */
export interface DocItem {
  item: string;
  material: string;
  text: string;
  qty: number;
  unit: string;
  price: number;
  /** e.g. "K · 10101101" for consumables */
  acct?: string;
}
export const itemsValue = (items: DocItem[]) => Math.round(items.reduce((a, i) => a + i.qty * i.price, 0) * 100) / 100;

export { LaunchpadFiori, LaunchpadGui, type MenuNode, type Spaces, type Tile } from './launchpad';
export { JournalTable, type InboxTask, type JournalLine };

/* ================================================================= My Inbox / SBWP */
export const InboxFiori = ({ step, ...p }: StepProps & {
  task: InboxTask | null; done?: ReactNode; doneState?: 'Positive' | 'Negative'; approveLabel?: string; onDecide: (k: 'approve' | 'reject', note: string) => void;
}) => <InboxScreen role={step.role} {...p} />;

/** Folder tree of the Business Workplace (SBWP): [depth, text, icon, children?]. */
const SBWP_FOLDERS: [number, string, GlyphName, boolean?][] = [
  [1, '수신함', 'inbox', true], [2, '읽지 않은 문서 0', 'msgDoc'], [2, '문서 0', 'msgDoc'], [2, '워크플로우', 'wfDoc'], [2, '지연 엔트리 0', 'wfDoc'], [2, '마감 기한 메시지 0', 'wfDoc'], [2, '오류가 있는 엔트리 0', 'wfDoc'],
  [1, '발신함', 'inbox', true], [2, '문서', 'msgDoc'], [2, '시작된 워크플로우', 'wfDoc'], [2, '내가 실행한 작업 항목', 'wfDoc'], [2, '전달된 작업 항목', 'wfDoc'],
  [1, '다시 제출', 'inbox', true], [2, '문서', 'msgDoc'], [2, '워크플로우', 'wfDoc'], [1, '개인 폴더', 'folder'], [1, '공유 폴더', 'folder'], [1, '등록된 폴더', 'folder'], [1, '휴지통', 'trash'], [1, '공유 휴지통', 'trash'],
];
function SbwpTree({ count }: { count: number }) {
  const depth = (d: number) => (d === 2 ? 4 : 3); // bands as on the real screen: folders light, entries white
  return (
    <div className="g-tree">
      <GTreeRow depth={0} exp="open" open icon={G.person}>작업장: {ROLE_USER['Purchasing Manager'].name}</GTreeRow>
      {SBWP_FOLDERS.map(([d, t, i, kids], n) => (
        <div key={n} style={{ marginLeft: 0 }}><GTreeRow depth={depth(d) - 2} exp={kids ? 'open' : undefined} open={kids} icon={G[i]} selected={n === 3}>{n === 3 ? `${t} ${count}` : t}</GTreeRow></div>
      ))}
    </div>
  );
}

export function InboxGui({ step, task, preview, done, approveLabel = '릴리스(승인)', onDecide }: StepProps & {
  task: string | null; preview?: ReactNode; done?: ReactNode; approveLabel?: string; onDecide: (k: 'approve' | 'reject', note: string) => void;
}) {
  const df = useOrg().dateFormat;
  const rows = [...(task ? [{ id: 'mine', t: task, p: '높음' }] : []), ...OTHER_TASKS.map((o) => ({ id: o.id, t: o.title, p: o.prio }))];
  const [sel, setSel] = useState<string[]>([rows[0]?.id ?? '']);
  const on = !!task && sel.includes('mine');
  const row = rows.find((r) => sel.includes(r.id));
  return (
    <GuiWindow title={`${ROLE_USER['Purchasing Manager'].name} 비즈니스 워크플레이스`} tcode={step.tcode} role={step.role}
      appToolbar={<><GBtn>신규 메시지</GBtn><GBtn>폴더 찾기</GBtn><GBtn>문서 찾기</GBtn><GBtn>일정표</GBtn><GBtn icon={G.mail}>분배 리스트</GBtn></>}>
      <div className="g-split">
        <SbwpTree count={rows.length} />
        <div className="g-sbwp-list">
          <GTable alv title={`워크플로우 ${rows.length}`} rows={rows} rowKey={(r) => r.id} selected={sel} onSelect={(k) => setSel([k])}
            tools={<GIcons items={[['refresh', '새로고침'], ['execute', '실행'], ['glasses', '조회'], ['box', '예약', !on], ['box', '교체', true], null, ['reject', '작업 항목 거부', true], ['docGo', '전달'], ['messages', '로그'], null, ['print', '인쇄'], ['detail', '상세 정보'], ['columns', '레이아웃'], ['sortDesc', '정렬'], ['filter', '필터'], ['find', '찾기']]} />}
            columns={[
              { key: 'x', label: '실행', w: 28, align: 'center', render: () => <span className="g-tree-icon">{G.gearCheck}</span> },
              { key: 't', label: '제목', w: 300, render: (r) => r.t },
              { key: 's', label: '상태', w: 34, align: 'center', render: () => <span className="g-tree-icon">{G.box}</span> },
              { key: 'w', label: '작업 항목 ID', w: 70, align: 'right', render: (r) => String(6714732 + rows.indexOf(r)) },
              { key: 'd', label: '생성일', w: 78, render: () => fmtDate(todayIso(), df) },
              { key: 'h', label: '생성 시간', w: 60, render: (r) => `09:${12 + rows.indexOf(r)}:27` },
              { key: 'p', label: '우', w: 16, render: (r) => (r.p === '높음' ? '2' : r.p === '중간' ? '5' : '6') },
              { key: 'a', label: '첨부', w: 28, render: () => '' }, { key: 'c', label: '확인', w: 28, render: () => '' },
            ]} />
          {row && <div className="g-preview">
            {on && <div className="g-icons"><GBtn icon={G.check} onClick={() => onDecide('approve', 'SBWP')}>{approveLabel}</GBtn><GBtn icon={G.reject} onClick={() => onDecide('reject', 'SBWP에서 반려')}>반려</GBtn></div>}
            <h3>{row.t}</h3>
            <div className="g-preview-cols"><div><b>내역</b><br />{on ? preview : '작업 항목을 두 번 클릭하면 실행됩니다.'}</div><div><b>오브젝트 및 첨부파일</b><br />{on ? row.t.replace(/ 릴리스.*/, '') : '첨부파일 또는 오브젝트가 없습니다.'}</div></div>
          </div>}
          {done && <GStatus>{done}</GStatus>}
        </div>
      </div>
    </GuiWindow>
  );
}

/* ================================================================= PDF output */
export function PdfDialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  return (
    <Dialog open={open} headerText={title} onClose={onClose} stretch footer={<div className="f-dialog-footer"><FBtn onClick={onClose}>닫기</FBtn></div>}>
      <div className="pdf-viewer"><div className="pdf-toolbar"><span>{title}.pdf</span><span>1 / 1</span><span>100%</span></div>{children}</div>
    </Dialog>
  );
}

export function PrintDoc({ title, titleEn, partner, meta, items, terms, foot, showValue = true }: {
  title: string; titleEn: string; partner: { name: string; no: string; city: string }; meta: [string, string][];
  items: (DocItem & { extra?: string })[]; terms: [string, string][]; foot: string; showValue?: boolean;
}) {
  const c = useOrg();
  return (
    <div className="pdf-page">
      <div className="pdf-head">
        <div><div className="pdf-company">{c.companyName}</div><div className="pdf-small">Company Code {c.companyCode} · Purch. Org. {c.purchasingOrg}</div></div>
        <div className="pdf-doc-title">{title}<br /><span>{titleEn}</span></div>
      </div>
      <div className="pdf-cols">
        <div className="pdf-box"><div className="pdf-label">공급업체</div><b>{partner.name}</b><br />공급업체 번호 {partner.no}<br />{partner.city}, Germany</div>
        <div className="pdf-box"><div className="pdf-grid">{meta.map(([k, v]) => <Fragment key={k}><span>{k}</span><b>{v}</b></Fragment>)}</div></div>
      </div>
      <table className="pdf-table" style={{ marginTop: 18 }}>
        <thead><tr><th>품목</th><th>자재 / 내역</th><th className="r">수량</th><th className="r">단가</th>{showValue && <th className="r">금액</th>}</tr></thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.item}><td>{i.item.padStart(5, '0')}</td><td><b>{i.material || '(텍스트 품목)'}</b><br />{i.text}{i.extra && <div className="pdf-small">{i.extra}</div>}</td>
              <td className="r">{fmtQty(i.qty)} {i.unit}</td><td className="r">{fmtNum(i.price)}</td>{showValue && <td className="r">{fmtNum(i.qty * i.price)}</td>}</tr>
          ))}
        </tbody>
        {showValue && <tfoot><tr><td colSpan={4} className="r">순 총액</td><td className="r"><b>{fmtAmt(itemsValue(items), c.currency)}</b></td></tr></tfoot>}
      </table>
      <div className="pdf-terms">{terms.map(([k, v]) => <div key={k}><span className="pdf-label">{k}</span>{v}</div>)}</div>
      <div className="pdf-sign"><div>{c.companyName} – 구매 담당</div><div>{partner.name}</div></div>
      <div className="pdf-foot">{foot}</div>
    </div>
  );
}

/* ================================================================= goods receipt */
export interface GrPosted { docNo: string; fiDocNo: string; date: string; dn: string; qty: Record<string, number> }

function useGrForm(key: string, items: DocItem[], defaultDn: string) {
  const [dn, setDn] = useSharedState(key + ':dn', defaultDn);
  const [qty, setQty] = useSharedState<Record<string, number>>(key + ':qty', Object.fromEntries(items.map((i) => [i.item, i.qty])));
  const [ok, setOk] = useSharedState(key + ':ok', true);
  return { dn, setDn, qty, setQty, ok, setOk };
}

export function GrFiori({ step, po, supplier, items, posted, consumption, onPost, onShowDoc }: StepProps & {
  po: string; supplier: string; items: DocItem[]; posted: GrPosted | null; consumption?: boolean; onPost: (dn: string, qty: Record<string, number>) => void; onShowDoc?: () => void;
}) {
  const c = useOrg();
  const f = useGrForm(`gr:${po}`, items, 'DN-' + po.slice(-4));
  return (
    <GrPage role={step.role} po={po} supplier={supplier} dn={posted ? posted.dn : f.dn} onDn={posted ? undefined : f.setDn} date={posted?.date ?? todayIso()}
      strip={posted && <MessageStrip design="Positive" hideCloseButton>자재 문서 {posted.docNo} / {fiscalYear()}{pc(fiscalYear(), '이')} 전기되었습니다. {onShowDoc && <FLink onClick={onShowDoc}>자재 문서 표시</FLink>}</MessageStrip>}
      footer={!posted && <><FBtn emph disabled={!f.ok} onClick={() => { onPost(f.dn, f.qty); showToast('자재 문서가 전기되었습니다'); }}>전기</FBtn></>}
      items={{
        rows: items, rowKey: (i) => i.item, selected: f.ok ? items.map((i) => i.item) : [], onSelect: () => !posted && f.setOk(!f.ok), columns: [
          { key: 'm', label: '자재', render: (i) => <NameId stack n={i.text} id={i.material || '(자재 번호 없음)'} /> },
          { key: 'o', label: '미결 수량', align: 'right', render: (i) => `${fmtQty(posted ? i.qty - (posted.qty[i.item] ?? 0) : i.qty)} ${i.unit}` },
          { key: 'q', label: '납품됨', render: (i) => posted ? `${fmtQty(posted.qty[i.item] ?? 0)} ${i.unit}`
            : <span className="f-nowrap" onClick={(e) => e.stopPropagation()}><FInput label="납품됨" value={f.qty[i.item] ?? 0} w={80} align="right" onChange={(v) => f.setQty({ ...f.qty, [i.item]: Number(v) || 0 })} /> {i.unit}</span> },
          { key: 'p', label: '플랜트', render: () => `${c.plantName} (${c.plant})` },
          consumption
            ? { key: 'a', label: '계정 지정', render: (i) => <>{i.acct}<Help k="costCenter" /></> }
            : { key: 's', label: '저장 장소', render: () => c.storageLocation },
          { key: 't', label: '재고 유형', render: () => (consumption ? '소비' : '가용 재고') },
        ],
      }} />
  );
}

export function GrGui({ step, po, supplier, items, posted, consumption, onPost }: StepProps & {
  po: string; supplier: string; items: DocItem[]; posted: GrPosted | null; consumption?: boolean; onPost: (dn: string, qty: Record<string, number>) => void;
}) {
  const c = useOrg();
  const f = useGrForm(`gr:${po}`, items, 'DN-' + po.slice(-4));
  return (
    <MigoScreen step={step} po={po} user={ROLE_USER['Warehouse Clerk'].name} supplier={supplier} date={posted?.date ?? todayIso()} df={c.dateFormat} plant={c.plantName}
      dn={posted ? posted.dn : f.dn} setDn={posted ? undefined : f.setDn} ok={f.ok} setOk={posted ? undefined : f.setOk} posted={posted ? [posted.docNo] : []}
      setQty={posted ? undefined : (k, q) => f.setQty({ ...f.qty, [k]: q })}
      rows={items.map((i) => ({ key: i.item, text: i.text, material: i.material, qty: posted ? posted.qty[i.item] ?? 0 : f.qty[i.item] ?? 0, ordered: i.qty, open: posted ? i.qty - (posted.qty[i.item] ?? 0) : i.qty, unit: i.unit, sloc: c.storageLocation, acct: consumption ? i.acct ?? '' : undefined }))}
      stock={consumption ? null : { value: '가용 재고', options: ['가용 재고'] }} onPost={posted || !f.ok ? undefined : () => onPost(f.dn, f.qty)}
      message={posted && <>자재 문서 {posted.docNo}{pc(posted.docNo, '이')} 전기되었습니다</>} />
  );
}

/* ================================================================= material document */
export function MatDocFiori({ step, doc, items, journal, po, slip }: StepProps & {
  doc: GrPosted; items: DocItem[]; journal: JournalLine[]; po: string; slip: ReactNode; focusOutput?: boolean;
}) {
  const c = useOrg();
  const [pdf, setPdf] = useState(false);
  const link = `${items.length} 품목`;
  const flow: FlowNode[] = [
    { lane: '구매 오더', icon: 'sales-document', id: po, link }, { lane: '자재 문서', icon: 'documents', id: doc.docNo, link, cur: true },
    { lane: '회계 전표', icon: 'accounting-document-verification', id: doc.fiDocNo },
  ];
  return (
    <MatDocPage role={step.role} doc={{ docNo: doc.docNo, fiDocNo: doc.fiDocNo, date: doc.date, dn: doc.dn }} flow={flow} journal={journal}
      lines={items.map((i) => ({ item: String(Number(i.item) / 10), text: i.text, material: i.material, qty: `${fmtQty(doc.qty[i.item] ?? 0)} ${i.unit}`, plant: `${c.plantName} (${c.plant})`, sloc: i.acct ?? c.storageLocation }))}
      outputs={[{ type: 'GOODS_RECEIPT_PO_SLIP', onOpen: () => setPdf(true) }]}>
      <PdfDialog open={pdf} onClose={() => setPdf(false)} title={`입고 전표 ${doc.docNo}`}>{slip}</PdfDialog>
    </MatDocPage>
  );
}

/** MB90 (selection, output list with preview) and, from there, the material document in MB03. */
export function MatDocGui({ step, doc, items, journal, slip, po, supplier }: StepProps & { doc: GrPosted; items: DocItem[]; journal: JournalLine[]; slip: ReactNode; po: string; supplier: string }) {
  const c = useOrg();
  const [pdf, setPdf] = useState(false);
  const [show, setShow] = useState(false);
  const year = String(fiscalYear());
  if (!show) {
    return (
      <OutputScreen step={step} doc={{ docNo: doc.docNo, year }} rows={[{ type: 'GOODS_RECEIPT_PO_SLIP', material: items[0].material }]} onPreview={() => setPdf(true)} onDoc={() => setShow(true)}>
        <PdfDialog open={pdf} onClose={() => setPdf(false)} title={`입고 전표 ${doc.docNo}`}>{slip}</PdfDialog>
      </OutputScreen>
    );
  }
  return (
    <MigoScreen step={step} po={po} user="WAREHOUSE_CLERK" supplier={supplier} date={doc.date} df={c.dateFormat} dn={doc.dn} ok posted={[doc.docNo]} plant={c.plantName}
      rows={items.map((i) => ({ key: i.item, text: i.text, material: i.material, qty: doc.qty[i.item] ?? 0, ordered: i.qty, open: 0, unit: i.unit, sloc: i.acct ? '' : c.storageLocation, acct: i.acct }))} stock={items.some((i) => i.acct) ? null : { value: '가용', options: ['가용'] }}
      display={{ docNo: doc.docNo, year, user: 'WAREHOUSE_CLERK', fi: <FiDocument no={doc.fiDocNo} company={c.companyCode} year={year} type="WE" cur={c.currency} date={fmtDate(doc.date, c.dateFormat)} reference={doc.dn}
        lines={journal.map((l, n) => ({ key: String(n), pk: l.dc === '차변' ? '81' : '96', acc: l.acc, text: l.text, amt: l.dc === '차변' ? l.amt : -l.amt, cc: l.cc }))} /> }} />
  );
}

export function GrSlipDoc({ doc, items, po, supplier }: { doc: GrPosted; items: DocItem[]; po: string; supplier: { name: string; no: string; city: string } }) {
  const c = useOrg();
  return (
    <PrintDoc title="입고 전표" titleEn="Goods Receipt Slip" partner={supplier} showValue={false}
      meta={[['자재 문서', doc.docNo], ['전기일', fmtDate(doc.date, c.dateFormat)], ['구매 오더', po], ['납품서', doc.dn]]}
      items={items.map((i) => ({ ...i, qty: doc.qty[i.item] ?? 0, extra: i.acct }))}
      terms={[['플랜트', `${c.plant} ${c.plantName}`], ['이동 유형', '101 – 구매 오더 입고']]} foot="수령 확인 서명 후 보관하십시오." />
  );
}

/* ================================================================= supplier invoice */
export interface InvPosted { doc: string; fi: string; ref: string; amount: number; date: string; blocked: boolean }

function useInvForm(po: string, expected: number, blockDefault: boolean) {
  const k = `inv:${po}:`;
  const [ref, setRef] = useSharedState(k + 'ref', `INV-${fiscalYear()}-0${po.slice(-2)}`);
  const [gross, setGross] = useSharedState(k + 'gross', expected.toFixed(2));
  const [poRef, setPoRef] = useSharedState(k + 'po', po);
  const [added, setAdded] = useSharedState(k + 'added', false);
  const [block, setBlock] = useSharedState(k + 'block', blockDefault);
  const items = added ? expected : 0;
  const balance = Math.round(((Number(gross.replace(/,/g, '')) || 0) - items) * 100) / 100;
  const add = () => { if (poRef.trim() === po) { setAdded(true); return true; } return false; };
  return { ref, setRef, gross, setGross, poRef, setPoRef, added, assign: setAdded, add, block, setBlock, balance };
}

export function InvoiceFiori({ step, po, supplier, items, posted, blockOption, blockDefault = false, journal, onPost, onShowNext }: StepProps & {
  po: string; supplier: string; items: DocItem[]; posted: InvPosted | null; blockOption?: boolean; blockDefault?: boolean; journal: JournalLine[];
  onPost: (ref: string, amount: number, blocked: boolean) => void; onShowNext?: ReactNode;
}) {
  const c = useOrg();
  const expected = itemsValue(items);
  const f = useInvForm(po, expected, blockDefault);
  const [sim, setSim] = useState(false);
  return (
    <InvoicePage role={step.role} po={po} supplier={supplier} form={f} posted={posted} rows={items} rowKey={(i) => i.item} assigned={f.added} taxBase={f.added || posted ? expected : 0} payTerm="14일 3%, 30일 2%, 45일 순액 (0003)"
      onSim={() => setSim(true)} onPost={() => { onPost(f.ref, Number(f.gross.replace(/,/g, '')) || 0, !!blockOption && f.block); showToast('송장이 전기되었습니다'); }}
      strip={posted && <MessageStrip design={posted.blocked ? 'Critical' : 'Positive'} hideCloseButton>
        공급업체 송장 {posted.doc} / {fiscalYear()}{pc(fiscalYear(), '이')} 전기되었습니다 (분개 {posted.fi}). {posted.blocked && '품목이 수동 보류되어 지급이 차단되었습니다.'} {onShowNext}
      </MessageStrip>}
      below={blockOption && (f.added || posted) && (
        <label className="setup-check" style={{ margin: '10px 8px 0' }}>
          <input type="checkbox" checked={posted ? posted.blocked : f.block} disabled={!!posted} onChange={(e) => f.setBlock(e.target.checked)} />
          품목 수동 보류 (Manually Blocked)<Help k="paymentBlock" />
        </label>
      )}
      columns={[
        { key: 'm', label: '내역', render: (i) => <NameId n={i.text} id={i.material || i.acct} /> },
        { key: 'po', label: '구매 문서/항목', render: (i) => `${po}/${i.item}` },
        { key: 'a', label: '금액', align: 'right', render: (i) => fmtAmt(i.qty * i.price, c.currency) },
        { key: 'q', label: '수량', align: 'right', render: (i) => `${fmtQty(i.qty)} ${i.unit}` },
        { key: 't', label: '세금 코드', render: () => 'V0 (매입세 0%)' },
      ]}>
      <Dialog open={sim} headerText="시뮬레이션" onClose={() => setSim(false)} className="f-dialog" style={{ width: 640 }} footer={<div className="f-dialog-footer"><FBtn onClick={() => setSim(false)}>닫기</FBtn></div>}>
        <JournalTable lines={journal} />
      </Dialog>
    </InvoicePage>
  );
}

export function InvoiceGui({ step, po, supplier, items, posted, blockOption, blockDefault = false, onPost }: StepProps & {
  po: string; supplier: string; items: DocItem[]; posted: InvPosted | null; blockOption?: boolean; blockDefault?: boolean;
  onPost: (ref: string, amount: number, blocked: boolean) => void;
}) {
  const c = useOrg();
  const expected = itemsValue(items);
  const f = useInvForm(po, expected, blockDefault);
  const ok = f.added && f.balance === 0;
  const sup = supplier.match(/^(.*) \((\d+)\)$/);
  return (
    <MiroScreen step={step} company={{ code: c.companyCode, name: c.companyName }} cur={c.currency} df={c.dateFormat} po={po} poRef={f.poRef} setPoRef={f.setPoRef} onApply={f.add}
      date={posted?.date ?? todayIso()} reference={posted ? posted.ref : f.ref} setReference={posted ? undefined : f.setRef} gross={posted ? fmtNum(posted.amount) : f.gross} setGross={posted ? undefined : f.setGross}
      balance={f.balance} ready={f.added} posted={!!posted} supplier={{ no: sup?.[2] ?? supplier.match(/\d{6,}/)?.[0] ?? '', name: sup?.[1] ?? supplier, city: 'Berlin' }} payTerm={{ code: '0003', text: '14일 3%, 30일 2%, 45일 순액' }} taxCode="V0"
      lines={f.added || posted ? items.map((i) => ({ key: i.item, amount: i.qty * i.price, qty: i.qty, unit: i.unit, poItem: i.item, text: i.text, taxCode: 'V0' })) : []} selected={f.added}
      onPost={posted || !ok ? undefined : () => onPost(f.ref, Number(f.gross.replace(/,/g, '')) || 0, !!blockOption && f.block)}
      below={blockOption && <div style={{ marginTop: 6 }}><GCheck label="품목 수동 보류 (지급 차단)" checked={posted ? posted.blocked : f.block} onChange={posted ? undefined : f.setBlock} /></div>}
      message={posted && <>전표 번호 {posted.doc}{pc(posted.doc, '이')} 생성되었습니다{posted.blocked ? ' (지급 보류)' : ''}</>} />
  );
}
